# Mock Exam questions are served by an authenticated API, not the static build

The site is a static Next.js export on S3 and CloudFront, and everything in the build can be read by anyone, even if the UI hides it. Mock Exam Sets are meant to stay separate from the Public Question Bank and available only to Members (and, later, Paid Sets only to entitled Members), so their questions, answers and explanations are never included in the static build. After login, an authenticated API delivers a Sitting's questions, and the server owns the Sitting's start time and time limit so the client clock cannot extend it. The public intro page for each Mock Exam Set stays static.

## Considered Options

- **Bundle Mock Exam questions into the static build and gate them in the UI.** Rejected: anyone can read them from the built files, which defeats both "separate from the Public Question Bank" and future paid access.
- **Serve one question at a time with rate limits to stop Members copying.** Deferred: a Member sees every question in the Sitting Review anyway, so the MVP only keeps non-Members out. Revisit when Paid Sets arrive.

## Consequences

This is the first reader-facing content that depends on a backend at request time, so a backend outage makes Mock Exams unavailable while the rest of the site keeps working.
