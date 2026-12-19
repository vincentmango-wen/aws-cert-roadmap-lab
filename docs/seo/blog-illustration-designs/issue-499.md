# Issue #499: Service introduction illustrations

[Approved three-language preview and review](https://app.slack.com/archives/C0CR5EBERDM/p1797494009828869).
Composition was established in UI UX Designer before the approved Pillow rendering. AWS service icons and colors share the same source as #498. Text and alternatives are localized in the editable [figure source](../../../scripts/illustrations/blog-499-design.json).

Generate with `python3 scripts/illustrations/blog-499.py`; pass `--output /tmp/blog-499-preview` to keep a comparison outside the site tree.

## blog-005: dynamodb-vs-rds-beginner

- **database-models:** Matched side-by-side storage models: a keyed item on the left and joined row sets on the right.
  - Placement (ZH / JA / EN): 兩項服務定義之後、比較表之前。 / サービスの定義の直後、比較表の前。 / After the service definitions and before the comparison table.
  - Teaching goal: DynamoDB accesses items by key, while RDS uses SQL to query rows and join related tables.
- **contact-storage-choice:** A receipt folds form fields into one DynamoDB item; a no-join note explains the design choice.
  - Placement (ZH / JA / EN): 本網站選擇 DynamoDB 的理由 段落下方。 / このサイトでDynamoDBを選ぶ理由 の直下。 / Immediately below “Why we choose DynamoDB on this site”.
  - Teaching goal: The contact-form design stores simple records in DynamoDB because they don't require complex joins.

## blog-016: s3-beginner-object-storage

- **bucket-object-key:** Nested bucket cutaway: the object key labels a capsule containing data and metadata.
  - Placement (ZH / JA / EN): 文章標題後的第一段下方，結論之前。 / 冒頭の第１段落の後、結論の前。 / After the opening paragraph, before Summary.
  - Teaching goal: A key identifies an object inside an S3 bucket, and the object holds data and metadata.
- **private-s3-delivery:** A dashed trust boundary divides viewers from the OAC-authorized origin, without drawing a direct viewer-to-S3 path.
  - Placement (ZH / JA / EN): 安全注意事項 段落下方。 / セキュリティ注意点 の直下。 / Immediately below “Security Considerations”.
  - Teaching goal: CloudFront serves viewers and uses OAC to access the private S3 bucket.

## blog-017: lambda-beginner-serverless

- **event-to-function:** An event pulse leads into the handler frame, focusing the eye on invocation rather than infrastructure.
  - Placement (ZH / JA / EN): 文章標題後的第一段下方，結論之前。 / 冒頭の第１段落の後、結論の前。 / After the opening paragraph, before Summary.
  - Teaching goal: An event invokes a Lambda function, and the function code handles that event.
- **contact-handler:** A validation diamond splits the write path from the no-write path so receipt does not imply persistence.
  - Placement (ZH / JA / EN): 與 API Gateway 的組合 段落下方。 / API Gatewayとの組み合わせ の直下。 / Immediately below “Combining Lambda with API Gateway”.
  - Teaching goal: API Gateway accepts the form submission; Lambda validates the input and stores it in DynamoDB.

## blog-018: apigateway-beginner-http-api

- **request-to-integration:** The request strips down into a route row inside the gateway; the matched route names its integration.
  - Placement (ZH / JA / EN): 文章標題後的第一段下方，結論之前。 / 冒頭の第１段落の後、結論の前。 / After the opening paragraph, before Summary.
  - Teaching goal: API Gateway accepts the browser's POST /contact and invokes the configured contact-submit Lambda function.
- **api-type-choice:** An inquiry fork compares categories, while the same icon and color identify both as API Gateway.
  - Placement (ZH / JA / EN): HTTP API 與 REST API 段落下方。 / HTTP APIとREST API の直下。 / Immediately below “HTTP API vs REST API”.
  - Teaching goal: Consider HTTP API for a small API and compare REST API if the project needs additional features.

## blog-019: dynamodb-beginner-nosql

- **access-pattern-first:** A numbered staircase back-plans retrieval to a suitable key and shows the resulting keyed lookup.
  - Placement (ZH / JA / EN): 文章標題後的第一段下方，結論之前。 / 冒頭の第１段落の後、結論の前。 / After the opening paragraph, before Summary.
  - Teaching goal: With DynamoDB, decide how the app needs to read data first, then choose a key that supports that access pattern.
- **partition-key-examples:** A key directory pairs two use cases with candidate keys, not an assertion that a key fits all queries.
  - Placement (ZH / JA / EN): Partition Key 段落下方。 / パーティションキー の直下。 / Immediately below “Partition Keys”.
  - Teaching goal: A contact inquiry can use contactId, while userId is a candidate partition key for per-user study history.

## blog-020: cloudfront-beginner-cdn

- **edge-hit-miss:** An upper return arc shows a hit; a second path crosses from the edge toward origin only when needed.
  - Placement (ZH / JA / EN): 文章標題後的第一段下方，結論之前。 / 冒頭の第１段落の後、結論の前。 / After the opening paragraph, before Summary.
  - Teaching goal: CloudFront can serve a cache hit at the edge and fetches from the origin when the response cannot be served from cache.
- **cached-update:** Three snapshots preserve source/cache distinctions and show invalidation as its own time event.
  - Placement (ZH / JA / EN): 什麼是 Invalidation 段落下方。 / Invalidationとは の直下。 / Immediately below “What Is Invalidation?”.
  - Teaching goal: An S3 file update may leave an older CloudFront cache entry; invalidation clears the affected path from the cache.
