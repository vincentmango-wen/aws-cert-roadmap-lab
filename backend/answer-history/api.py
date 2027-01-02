"""Reader-facing route contract only; future #692 BFF must supply the principal.

Do not expose this module directly as a Lambda/API Gateway handler.
"""
from dataclasses import dataclass
from history import HistoryError, require_member

BASE = "/v1/answer-history/exams"
NO_STORE = {"Cache-Control": "no-store", "Content-Type": "application/json"}


@dataclass(frozen=True)
class Response:
    status: int
    body: dict
    headers: dict


def response(status: int, body: dict):
    return Response(status, body, dict(NO_STORE))


def dispatch(service, principal, method: str, path: str, body=None) -> Response:
    """Pure internal adapter. Principal must come from the future trusted BFF.

    Request body and path are untrusted. No actor/owner is accepted from either.
    Error contents intentionally exclude identity, selected answers and logs.
    """
    try:
        require_member(principal)
        if method == "GET" and body not in (None, {}):
            raise HistoryError(400, "INVALID_REQUEST")
        if method == "GET" and path == BASE:
            return response(200, service.get_exams(principal))
        if not isinstance(path, str) or not path.startswith(BASE + "/"):
            raise HistoryError(404, "NOT_FOUND")
        parts = path[len(BASE) + 1:].split("/")
        if any(not part for part in parts):
            raise HistoryError(404, "NOT_FOUND")
        exam = parts[0]
        if len(parts) == 1 and method == "DELETE":
            status, result = service.clear(principal, exam, body)
            return response(status, result)
        if len(parts) == 2 and method == "POST":
            if parts[1] == "attempts":
                status, result = service.submit(principal, exam, body)
                return response(status, result)
            if parts[1] == "markers:batch":
                if not isinstance(body, dict) or set(body) != {"questionIds"}:
                    raise HistoryError(400, "INVALID_MARKERS")
                return response(200, service.markers(principal, exam, body["questionIds"]))
        if len(parts) == 3 and method == "GET":
            if parts[1] == "questions":
                return response(200, service.get_question(principal, exam, parts[2]))
            if parts[1] == "clear":
                return response(200, service.clear_status(principal, exam, parts[2]))
        raise HistoryError(404, "NOT_FOUND")
    except HistoryError as error:
        return response(error.status, {"code": error.code})
    except Exception:
        # Unknown transaction outcome requires the client to retry the same
        # attemptId/operationId. Never claim success or reveal service internals.
        return response(503, {"code": "HISTORY_UNAVAILABLE"})
