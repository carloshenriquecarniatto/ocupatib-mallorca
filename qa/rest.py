"""Run only inside local-stack.sh against its fresh disposable database."""
import json
import os
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

url = os.environ["QA_REST_URL"] + "/reports"


def request(method, payload=None, query=""):
    req = Request(url + query, method=method,
                  data=None if payload is None else json.dumps(payload).encode(),
                  headers={"Content-Type": "application/json"})
    try:
        with urlopen(req, timeout=3) as res:
            return res.status, res.read()
    except HTTPError as err:
        return err.code, err.read()


for _ in range(40):
    try:
        if request("GET")[0] == 200:
            break
    except (URLError, ConnectionError):
        pass
    time.sleep(.25)

assert request("GET") == (200, b"[]")
valid = {"stop_index": 0, "level": "available"}
assert request("POST", valid)[0] == 201
rows = json.loads(request("GET")[1])
assert len(rows) == 1 and rows[0]["id"] and rows[0]["created_at"]
for override in ({"stop_index": -1}, {"stop_index": 4}, {"level": "unknown"}):
    status, body = request("POST", {**valid, **override})
    assert status == 400 and json.loads(body)["code"] == "23514", (status, body)
for method, payload, query in (
    ("PATCH", {"level": "full"}, "?stop_index=eq.0"),
    ("DELETE", None, "?stop_index=eq.0"),
    ("POST", {**valid, "created_at": "2026-01-01T00:00:00Z"}, ""),
):
    status, body = request(method, payload, query)
    assert status in (401, 403) and json.loads(body)["code"] == "42501", (status, body)
assert json.loads(request("GET")[1]) == rows
print("PASS: anonymous PostgREST read/write, generated fields, constraints and permissions.")
