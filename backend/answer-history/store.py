"""Persistence port. All reads are strong; transactions are conditional and atomic."""

from typing import Mapping, Protocol, Sequence

Key = tuple[str, str]
Row = dict
# None requires the item to be absent; a mapping requires an existing item
# with every named attribute equal to its supplied value.
Conditions = Mapping[Key, Mapping | None]


class Store(Protocol):
    def get_many(self, keys: Sequence[Key]) -> dict[Key, Row | None]: ...
    def transact(self, conditions: Conditions, puts: Mapping[Key, Row],
                 deletes: Sequence[Key] = ()) -> bool: ...
    def query(self, pk: str, prefix: str, limit: int,
              after: str | None = None) -> tuple[list[tuple[Key, Row]], str | None]: ...
    def batch_delete(self, keys: Sequence[Key]) -> list[Key]: ...
