class Store:
    def __init__(self):
        self.pending_rows, self.public_rows, self.rates, self.intents = {}, {}, {}, {}

    def enqueue(self, row, rate_id, window, intent_id, binding, now):
        if intent_id in self.intents:
            expires, recorded = self.intents[intent_id]
            if expires > now:
                return "accepted" if recorded == binding else "conflict"
        limits = [(rate_id, 3), (f"global#{window}", 40)]
        if any(self.rates.get(key, 0) >= limit for key, limit in limits):
            return "limited"
        for key, _ in limits:
            self.rates[key] = self.rates.get(key, 0) + 1
        self.pending_rows[row["id"]] = row
        self.intents[intent_id] = (now + 86400, binding)
        return "accepted"

    def queue(self, now, after=None):
        scanned = [(key, row) for key, row in sorted(self.pending_rows.items(), reverse=True)
                   if after is None or key < after]
        page = scanned[:25]
        return [row for _, row in page if row["expiresAt"] > now], page[-1][0] if len(scanned) > 25 else None

    def pending(self, key):
        return self.pending_rows.get(key)

    def approve(self, key, now, item, actor):
        if not self.reject(key, now, actor):
            return False
        self.public_rows[(item["locale"], item["postId"], item["id"])] = item
        return True

    def reject(self, key, now, actor):
        if key not in self.pending_rows or self.pending_rows[key]["expiresAt"] <= now:
            return False
        del self.pending_rows[key]
        return True

    def read(self, locale, article):
        rows = [row for (l, q, _), row in self.public_rows.items() if (l, q) == (locale, article)]
        return sorted(rows, key=lambda row: row["id"], reverse=True)[:20]

    def reply(self, locale, article, key, reply, actor):
        item = self.public_rows.get((locale, article, key))
        if not item or "reply" in item:
            return False
        item["reply"] = reply
        return True

    def unpublish(self, locale, article, key, actor):
        return self.public_rows.pop((locale, article, key), None) is not None
