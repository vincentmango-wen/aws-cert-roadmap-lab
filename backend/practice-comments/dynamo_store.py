"""DynamoDB persistence. The read Lambda is never given the private table."""
import time
import uuid


def attrs(values):
    result = {}
    for key, value in values.items():
        if isinstance(value, str):
            result[key] = {"S": value}
        elif isinstance(value, int) and not isinstance(value, bool):
            result[key] = {"N": str(value)}
        elif isinstance(value, dict):
            result[key] = {"M": attrs(value)}
        else:
            raise ValueError("Unsupported DynamoDB value type")
    return result


def unmarshal(item):
    if item is None:
        return None
    result = {}
    for key, value in item.items():
        if "S" in value:
            result[key] = value["S"]
        elif "N" in value:
            result[key] = int(value["N"])
        elif "M" in value:
            result[key] = unmarshal(value["M"])
    return result


class DynamoStore:
    def __init__(self, client, private_table, public_table):
        self.client = client
        self.private_table = private_table
        self.public_table = public_table

    @staticmethod
    def key(partition, identifier):
        return {"pk": partition, "sk": identifier}

    @staticmethod
    def question(locale, question_id):
        return f"QUESTION#{locale}#{question_id}"

    def audit(self, action, identifier, actor):
        now = int(time.time())
        return {"Put": {
            "TableName": self.private_table,
            "Item": attrs({
                **self.key(f"AUDIT#{now // 86400}", f"{now:010d}#{uuid.uuid4().hex}"),
                "action": action, "target": identifier, "actor": actor,
                "recordedAt": now, "expiresAt": now + 30 * 86400,
            }),
            "ConditionExpression": "attribute_not_exists(pk)",
        }}

    def txn(self, *items):
        try:
            self.client.transact_write_items(TransactItems=list(items))
        except Exception as exc:
            data = getattr(exc, "response", {})
            reasons = {item.get("Code", "None") for item in data.get("CancellationReasons", [])}
            if (data.get("Error", {}).get("Code") == "TransactionCanceledException"
                    and "ConditionalCheckFailed" in reasons and reasons <= {"None", "ConditionalCheckFailed"}):
                return False
            raise
        return True

    def enqueue(self, row, rate_id, window, intent_id, binding, now):
        intent_key = self.key("INTENT", intent_id)

        def prior():
            seen = unmarshal(self.client.get_item(
                TableName=self.private_table, Key=attrs(intent_key), ConsistentRead=True,
            ).get("Item"))
            if seen and seen["expiresAt"] > now:
                return "accepted" if seen["binding"] == binding else "conflict"
            return None

        observed = prior()
        if observed:
            return observed
        counters = []
        for key, limit in ((rate_id, 3), (f"global#{window}", 40)):
            counters.append({"Update": {
                "TableName": self.private_table, "Key": attrs(self.key("RATE", key)),
                "UpdateExpression": "SET expiresAt = :ttl ADD hitCount :one",
                "ConditionExpression": "attribute_not_exists(hitCount) OR hitCount < :limit",
                "ExpressionAttributeValues": attrs({":one": 1, ":limit": limit, ":ttl": (window + 2) * 600}),
            }})
        reserved = self.txn(*counters, {"Put": {
            "TableName": self.private_table,
            "Item": attrs({**intent_key, "binding": binding, "expiresAt": now + 86400}),
            "ConditionExpression": "attribute_not_exists(pk) OR expiresAt <= :now",
            "ExpressionAttributeValues": attrs({":now": now}),
        }}, {"Put": {
            "TableName": self.private_table, "Item": attrs({**self.key("QUEUE", row["id"]), **row}),
            "ConditionExpression": "attribute_not_exists(pk)",
        }})
        return "accepted" if reserved else prior() or "limited"

    def queue(self, now, after=None):
        conditions = "pk = :queue"
        values = {":queue": "QUEUE", ":now": now}
        if after:
            conditions += " AND sk < :after"
            values[":after"] = after
        result = self.client.query(
            TableName=self.private_table, KeyConditionExpression=conditions,
            FilterExpression="expiresAt > :now", ExpressionAttributeValues=attrs(values),
            ScanIndexForward=False, ConsistentRead=True, Limit=25,
        )
        cursor = unmarshal(result.get("LastEvaluatedKey"))
        return [unmarshal(row) for row in result.get("Items", [])], cursor["sk"] if cursor else None

    def pending(self, identifier):
        result = self.client.get_item(
            TableName=self.private_table, Key=attrs(self.key("QUEUE", identifier)), ConsistentRead=True,
        )
        return unmarshal(result.get("Item"))

    def remove_pending(self, identifier, now):
        return {"Delete": {
            "TableName": self.private_table, "Key": attrs(self.key("QUEUE", identifier)),
            "ConditionExpression": "attribute_exists(pk) AND expiresAt > :now",
            "ExpressionAttributeValues": attrs({":now": now}),
        }}

    def approve(self, identifier, now, item, actor):
        return self.txn(
            self.remove_pending(identifier, now),
            {"Put": {
                "TableName": self.public_table,
                "Item": attrs({**self.key(self.question(item["locale"], item["questionId"]), item["id"]),
                               **{key: item[key] for key in ("id", "text", "publishedAt")}}),
                "ConditionExpression": "attribute_not_exists(pk)",
            }},
            self.audit("approve", identifier, actor),
        )

    def reject(self, identifier, now, actor):
        return self.txn(self.remove_pending(identifier, now), self.audit("reject", identifier, actor))

    def read(self, locale, question_id):
        result = self.client.query(
            TableName=self.public_table, KeyConditionExpression="pk = :question",
            ExpressionAttributeValues=attrs({":question": self.question(locale, question_id)}),
            ProjectionExpression="id, #text, publishedAt, reply", ExpressionAttributeNames={"#text": "text"},
            ScanIndexForward=False, ConsistentRead=True, Limit=20,
        )
        return [unmarshal(row) for row in result.get("Items", [])]

    def reply(self, locale, question_id, identifier, reply, actor):
        return self.txn({"Update": {
            "TableName": self.public_table, "Key": attrs(self.key(self.question(locale, question_id), identifier)),
            "ConditionExpression": "attribute_exists(pk) AND attribute_not_exists(reply)",
            "UpdateExpression": "SET reply = :reply", "ExpressionAttributeValues": attrs({":reply": reply}),
        }}, self.audit("reply", identifier, actor))

    def unpublish(self, locale, question_id, identifier, actor):
        return self.txn({"Delete": {
            "TableName": self.public_table, "Key": attrs(self.key(self.question(locale, question_id), identifier)),
            "ConditionExpression": "attribute_exists(pk)",
        }}, self.audit("unpublish", identifier, actor))
