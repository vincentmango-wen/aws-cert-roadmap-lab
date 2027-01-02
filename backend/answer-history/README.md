# Answer History (#694) — offline backend contract

This directory implements the owner-approved #694 A–D contract for Public
Question Bank Attempts. It is not a deployed backend. It contains no Lambda
entry point, AWS client initialization, infrastructure, auth/session handling,
publication workflow, packaged artifact or actual grading bank. The future #692
BFF must authenticate and authorize the Member before invoking this service;
the current frontend and anonymous answering remain unchanged.

## Domain and persistence

Use the same dedicated Standard On-demand membership table proposed by #692,
with string keys PK and SK. The identifier comes exclusively from the future
trusted server principal (Cognito subject). The code accepts that principal as
an internal argument; no public route is allowed to accept a Member ID.

- Member: PK `MEMBER#<sub>`, SK `PROFILE`, status ACTIVE or DELETING.
- Exam control: same PK, SK `HISTORY#<exam>#CONTROL`.
- Attempt: same PK, SK `HISTORY#<exam>#GEN#<epoch>#A#<attemptId>`.
- Question projection: same PK, SK `HISTORY#<exam>#GEN#<epoch>#Q#<questionId>`.
- Pending clear job: PK `JOB_QUEUE#0`, SK operation UUID. It carries only the
  Member sub, exam, old/new epoch and internal lease version/timing.
- Sitting data has a separate prefix; no operation in this implementation
  deletes a Sitting. The future full account deletion coordinator owns that
  separate data, identity removal and final profile deletion.

The default exam state is active, epoch `0`, revision zero, all counts zero.
A read does not create a profile or control row. Every intentional submission
creates one immutable Attempt; a retry uses the same UUID. The transaction
checks the active profile, expected exam epoch/state/revision, absent Attempt
key and expected question projection sequence. It commits the three writes in
one transaction (Attempt, question projection and exam control). A repeated
exact request returns the original Attempt with current projections; a mismatch
is a conflict. The provider's ten-minute transaction token alone is not used
for long-term deduplication.

The awarded result and grading version are frozen. The server assigns UTC time
and an accepted revision sequence; the latter orders results across devices.
The same question ID counts together for zh-TW, ja and en. Current frontend
zh maps to zh-TW at the future integration boundary. Single choice accepts one
choice; multiple choice accepts exactly two distinct choices; order is
canonicalized. No history is recorded or backfilled for anonymous answers.

No item stores Email or name. Do not emit principal, tokens, answer details or
identifiable history into analytics or ordinary logs.

## Grading and publication

`GradingManifest` is an immutable, injected version plus a mapping of public,
published question IDs to exam, ordered choice IDs and exact correct IDs.
The tests use synthetic questions only. The future trusted publication process
must derive the manifest from the exact owner-approved static release, validate
all three locale answer keys match, and bind the page's questionVersion to it.
That producer, deployment ordering, transition and publication workflow are
explicitly outside this PR.

New submissions with the wrong manifest version return 409
QUESTION_VERSION_MISMATCH; the frontend should ask the reader to reload, not
silently use a newer key. An exact retry of an already committed Attempt still
returns its original result even after a manifest revision. Earlier judgments
are never regraded.

## Internal route adapter (future BFF only)

The pure `api.dispatch(service, principal, method, path, body)` returns a
status, JSON object and headers including `Cache-Control: no-store`. There is
no HTTP handler or direct runtime binding in this change. All reader routes
require an active profile; the future BFF owns session integrity, CSRF, origin
checks, request limits and authenticated principal construction.

| Method | Path | Success response |
| --- | --- | --- |
| GET | /v1/answer-history/exams | 200, four exam-code keyed summaries |
| GET | /v1/answer-history/exams/{exam}/questions/{questionId} | 200, epoch/revision and question projection |
| POST | /v1/answer-history/exams/{exam}/markers:batch | 200, epoch/revision and marker map |
| POST | /v1/answer-history/exams/{exam}/attempts | 201 first accepted / 200 exact replay |
| DELETE | /v1/answer-history/exams/{exam} | 202 clearing / 200 exact latest completed-operation replay |
| GET | /v1/answer-history/exams/{exam}/clear/{operationId} | 200, latest matching operation state |

Exam enum: CLF-C02, SAA-C03, AIF-C01, DVA-C03.

Attempt body (example, synthetic values):
```json
{
  "attemptId": "00000000-0000-4000-8000-000000000001",
  "questionId": "saa-035",
  "selectedChoiceIds": ["D"],
  "locale": "zh-TW",
  "questionVersion": "synthetic-v1",
  "epoch": "0"
}
```
Response contains `attempt` (normalized original request plus exam, isCorrect,
submittedAt and sequence), `question` and `exam`. No stored Member ID is
returned. Duplicate ID with changed request fields returns ATTEMPT_CONFLICT.

A question projection has `attempts`, `correct`, `wrong`, `lastResult`,
`lastSequence`, `epoch` and `revision`. Markers accept a unique array of 1–50
currently published question IDs: `{"questionIds":["saa-035"]}`. Marker values:
not_answered, last_correct, last_wrong.

An active exam summary has `state`, `epoch`, `revision`,
`questionsAnswered` (distinct question count), `attempts`, `correct`,
`wrong` and `accuracyPercent` (correct / total Attempts, one decimal,
round-half-up, null for no Attempts). For one correct, one correct, one wrong
across three languages of the same question: 1 question, 3 Attempts, 2 correct,
1 wrong, 66.7%, last_wrong. Zero progress is never substituted for an unavailable
read. A clearing summary exposes only state and operationId, not stale counts.

Clear body:
```json
{
  "operationId": "00000000-0000-4000-8000-000000000002",
  "epoch": "0",
  "revision": 3,
  "confirm": true
}
```
The confirmation screen should obtain current epoch/revision and preserve
one operation UUID for retries. Response contains operationId, state
(clearing or complete), and the new, server-generated epoch. The status endpoint
retains the latest operation only; an older or other Member's operation is not
exposed. All relevant views remain pending until verified completion.

Typical errors: 400 invalid input, 401 missing trusted principal, 403
MEMBER_INACTIVE, 404 unknown route/clear operation, 409
QUESTION_VERSION_MISMATCH / ATTEMPT_CONFLICT / HISTORY_CHANGED /
HISTORY_CLEARING / CLEAR_CONFLICT, 503 HISTORY_UNAVAILABLE. On uncertain 503
do not show "saved"; retry the same logical ID rather than generate another.

## Permanent clear and account deletion boundary

The clear transaction locks the exam, creates a new server-generated UUID
epoch independently of the client operation ID, and atomically stores a durable
job. An old request cannot repopulate a cleared generation. No successful
response is produced before that transaction commits.

The future #692 scheduler may call `process_clear_step(operationId)` after
enumerating its dedicated queue partition. This is not a reader route. Each
call conditionally acquires or takes over an expired lease, queries up to 25
keys in the exact Member/exam/old-generation prefix, and accepts only Attempt
and projection key shapes before deleting. The durable checkpoint is the
remaining old-generation keys: query from the front again after each bounded
batch rather than skipping unprocessed keys with a cursor. On transient or
partial batch failure the operation remains clearing. No physical delete
is performed on a current-generation key. Lease version prevents stale
completion, and a future poll can recover from a crashed worker.

Only a strong query with no items and no continuation cursor permits the
conditional transaction that resets counters to zero, marks completion and
deletes the job. Clear status never reports zero/complete merely because a
batch was attempted. Unrecognized item shapes stop cleanup, rather than
delete data beyond the approved scope.

For full account deletion, only the internal `purge_member_history_step(sub)`
fragment is provided. It requires a DELETING profile and deletes all History
items in bounded, strongly scoped batches; any outstanding per-exam job is
removed atomically with its control row. An active profile cannot be purged,
nor may a deleting profile accept new Attempts. No Sitting/profile/user-pool
deletion is implemented here: #692 and future Sitting integration must perform
that broader cascade and final verification. Do not wire the fragment into a
public endpoint.

The approved MVP policy does not enable PITR, backups, Streams or exports of
member data. This change creates no resources and does not set any AWS options.
Consequences and operational approval remain in #692/#696, including no
recovery after intentional permanent deletion.

## Read/cost boundaries

`DynamoStore` uses an injected low-level DynamoDB client. Transactional reads
are a consistent snapshot; incomplete, unexpected or malformed results fail
closed. Query uses exact key prefix, strong consistency and bounded pages.
Only known conditional and transaction conflicts are retried in the domain;
unknown write outcomes remain failures until a same-ID retry reconciles them.

Estimate assuming each transactional write item <= 1 KiB and each read item
<= 4 KiB: one accepted Attempt uses three transactional writes (6 WRUs),
two transactional snapshots over 2 then 4 records (12 RRUs) plus a transactional
active-profile condition check (budget conservatively another 2 RRUs). One
50-ID marker read is up to 108 RRUs and a four-exam overview about 10 RRUs.
Retry, worker, larger items and other services are extra; the #692 monthly
budget remains US$3 warning / US$7 stop-review / US$10 target total. These are
design estimates, not observed AWS usage or a hard billing cap.

Official references:

- [Transactions](https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_TransactWriteItems.html)
- [Query pagination](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Query.Pagination.html)
- [BatchWriteItem](https://docs.aws.amazon.com/cli/latest/reference/dynamodb/batch-write-item.html)
- [Read/write consumption](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/read-write-operations.html)

## Offline verification

From repository root:
```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s backend/answer-history -p 'test_*.py' -v
```
Only test-only in-memory storage and an injected recording client are used.
No live DynamoDB, Cognito, BFF, Scheduler or API Gateway behavior is claimed
verified. Future runtime-specific wiring and staging tests require #692 and
separate owner approval. No manifest production or deployment script is
included.
