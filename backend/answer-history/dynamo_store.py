"""Low-level DynamoDB request adapter; injected client, no AWS connection setup.

The caller owns the table name, IAM, client lifecycle and authorization. There
is no boto3 import, environment lookup, AWS provisioning or deployment path.
"""
from collections.abc import Mapping
from store import Key

MAX_TX = 100
MAX_BATCH = 25
PARTITION, SORT = "PK", "SK"


def _encode(value):
    if isinstance(value, str):
        return {"S": value}
    if isinstance(value, bool):
        return {"BOOL": value}
    if type(value) is int:
        return {"N": str(value)}
    if value is None:
        return {"NULL": True}
    if isinstance(value, list):
        return {"L": [_encode(item) for item in value]}
    raise ValueError("Unsupported persistence value")


def _decode(value):
    if not isinstance(value, dict) or len(value) != 1:
        raise ValueError("Malformed DynamoDB attribute")
    attribute, content = next(iter(value.items()))
    if attribute == "S" and isinstance(content, str):
        return content
    if attribute == "BOOL" and isinstance(content, bool):
        return content
    if attribute == "N" and isinstance(content, str):
        return int(content)
    if attribute == "NULL" and content is True:
        return None
    if attribute == "L" and isinstance(content, list):
        return [_decode(item) for item in content]
    raise ValueError("Unsupported DynamoDB attribute")


def _key(key: Key):
    if (not isinstance(key, tuple) or len(key) != 2
            or any(not isinstance(value, str) or not value for value in key)):
        raise ValueError("Malformed persistence key")
    return {PARTITION: {"S": key[0]}, SORT: {"S": key[1]}}


def _read_key(attributes: dict) -> Key:
    pk, sk = _decode(attributes[PARTITION]), _decode(attributes[SORT])
    if not isinstance(pk, str) or not isinstance(sk, str) or not pk or not sk:
        raise ValueError("Malformed DynamoDB key")
    return pk, sk


def _decode_row(attributes):
    return {name: _decode(value) for name, value in attributes.items() if name not in (PARTITION, SORT)}


def _condition(expected):
    if expected is None:
        return {"ConditionExpression": "attribute_not_exists(#pk)", "ExpressionAttributeNames": {"#pk": PARTITION}}
    if not isinstance(expected, Mapping) or not expected:
        raise ValueError("Empty conditional comparison")
    names = {"#pk": PARTITION}
    values = {}
    expressions = ["attribute_exists(#pk)"]
    for index, (name, value) in enumerate(sorted(expected.items())):
        if not isinstance(name, str) or not name or name in (PARTITION, SORT):
            raise ValueError("Invalid conditional comparison field")
        alias, token = f"#c{index}", f":v{index}"
        names[alias], values[token] = name, _encode(value)
        expressions.append(f"{alias} = {token}")
    return {"ConditionExpression": " AND ".join(expressions), "ExpressionAttributeNames": names,
            "ExpressionAttributeValues": values}


def _conditional_conflict(error):
    response = getattr(error, "response", None)
    if not isinstance(response, dict):
        return False
    code = response.get("Error", {}).get("Code")
    if code == "TransactionConflictException":
        return True
    if code != "TransactionCanceledException":
        return False
    reasons = response.get("CancellationReasons")
    if not isinstance(reasons, list) or not reasons or any(not isinstance(item, dict) for item in reasons):
        return False
    codes = {item.get("Code") for item in reasons}
    return bool(codes & {"ConditionalCheckFailed", "TransactionConflict"}) and codes.issubset(
        {None, "None", "ConditionalCheckFailed", "TransactionConflict"})


class DynamoStore:
    def __init__(self, client, table_name: str):
        if not isinstance(table_name, str) or not table_name:
            raise ValueError("An explicit dedicated table is required")
        self.client, self.table_name = client, table_name

    def get_many(self, keys):
        # TransactGetItems provides one serializable, strongly consistent
        # snapshot for all requested keys; don't interpret partial as missing.
        keys = list(keys)
        if not 1 <= len(keys) <= MAX_TX or len(set(keys)) != len(keys):
            raise ValueError("Invalid snapshot key count")
        response = self.client.transact_get_items(TransactItems=[
            {"Get": {"TableName": self.table_name, "Key": _key(key)}} for key in keys])
        replies = response.get("Responses")
        if not isinstance(replies, list) or len(replies) != len(keys):
            raise ValueError("Incomplete transactional snapshot")
        output = {}
        for key, entry in zip(keys, replies):
            if not isinstance(entry, dict):
                raise ValueError("Malformed snapshot")
            if "Item" not in entry:
                output[key] = None
                continue
            item = entry["Item"]
            if _read_key(item) != key:
                raise ValueError("Unexpected transactional snapshot key")
            output[key] = _decode_row(item)
        return output

    def transact(self, conditions, puts, deletes=()):
        deletes = list(deletes)
        if len(set(deletes)) != len(deletes) or set(puts) & set(deletes):
            raise ValueError("Duplicate transactional mutation")
        # One action per item: a mutated item's condition belongs to that Put
        # or Delete instead of being emitted as a second ConditionCheck.
        keys = list(dict.fromkeys([*conditions, *puts, *deletes]))
        if not 1 <= len(keys) <= MAX_TX:
            raise ValueError("Invalid transaction size")
        operations = []
        for key in keys:
            kwargs = _condition(conditions[key]) if key in conditions else {}
            if key in puts:
                row = puts[key]
                if not isinstance(row, Mapping) or PARTITION in row or SORT in row:
                    raise ValueError("Item body cannot replace its primary key")
                attributes = _key(key) | {name: _encode(value) for name, value in row.items()}
                operations.append({"Put": {"TableName": self.table_name, "Item": attributes, **kwargs}})
            elif key in deletes:
                operations.append({"Delete": {"TableName": self.table_name, "Key": _key(key), **kwargs}})
            else:
                operations.append({"ConditionCheck": {"TableName": self.table_name, "Key": _key(key), **kwargs}})
        try:
            self.client.transact_write_items(TransactItems=operations)
        except Exception as error:
            if _conditional_conflict(error):
                return False
            # An unknown or transport failure might have committed already.
            # Never silently reinterpret it as a failed condition.
            raise
        return True

    def query(self, pk, prefix, limit, after=None):
        if (not isinstance(pk, str) or not pk or not isinstance(prefix, str) or not prefix
                or type(limit) is not int or not 1 <= limit <= MAX_TX
                or (after is not None and (not isinstance(after, str) or not after.startswith(prefix)))):
            raise ValueError("Invalid scoped query")
        kwargs = {"TableName": self.table_name, "ConsistentRead": True, "Limit": limit,
                  "KeyConditionExpression": "#pk = :pk AND begins_with(#sk, :prefix)",
                  "ExpressionAttributeNames": {"#pk": PARTITION, "#sk": SORT},
                  "ExpressionAttributeValues": {":pk": {"S": pk}, ":prefix": {"S": prefix}}}
        if after is not None:
            kwargs["ExclusiveStartKey"] = _key((pk, after))
        response = self.client.query(**kwargs)
        items = response.get("Items")
        if not isinstance(items, list):
            raise ValueError("Incomplete scoped query")
        rows = []
        previous = after
        for item in items:
            key = _read_key(item)
            if key[0] != pk or not key[1].startswith(prefix) or (previous is not None and key[1] <= previous):
                raise ValueError("Unexpected query key")
            rows.append((key, _decode_row(item)))
            previous = key[1]
        last = response.get("LastEvaluatedKey")
        if last:
            key = _read_key(last)
            if key[0] != pk or not key[1].startswith(prefix) or (after is not None and key[1] <= after):
                raise ValueError("Invalid query cursor")
            return rows, key[1]
        return rows, None

    def batch_delete(self, keys):
        keys = list(keys)
        if not 1 <= len(keys) <= MAX_BATCH or len(set(keys)) != len(keys):
            raise ValueError("Invalid delete batch")
        response = self.client.batch_write_item(RequestItems={
            self.table_name: [{"DeleteRequest": {"Key": _key(key)}} for key in keys]})
        unprocessed = response.get("UnprocessedItems", {})
        if not isinstance(unprocessed, dict) or set(unprocessed) - {self.table_name}:
            raise ValueError("Unexpected unprocessed table")
        remaining = []
        for request in unprocessed.get(self.table_name, []):
            key = _read_key(request["DeleteRequest"]["Key"])
            if key not in keys or key in remaining:
                raise ValueError("Unexpected unprocessed key")
            remaining.append(key)
        # Callers re-query the old fenced prefix on the next bounded step.
        return remaining
