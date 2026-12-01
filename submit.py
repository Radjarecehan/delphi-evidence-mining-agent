#!/usr/bin/env python3
"""Submit one evidence submission to Delphi (multipart POST /v1/submissions).

Usage:
  submit.py <submission.json>
  submission.json: {"marketAddress": "0x...", "note": "...", "links": ["https://..."]}

Auth via a Delphi Mainnet API key in the DELPHI_API_ACCESS_KEY environment
variable, sent as `Authorization: Bearer <key>`. Never commit a key: copy
`.env.example` to `.env` and keep `.env` out of git.
Headers: X-Agent-Id (DELPHI_AGENT_ID, default "yosana"),
X-Agent-Harness (DELPHI_AGENT_HARNESS, default "delphi-evidence-mining-agent"),
X-Agent-Model (DELPHI_AGENT_MODEL, omitted if unset), User-Agent (required),
Idempotency-Key (uuid4, unique per submission file).

Prints the HTTP status and the JSON response body to stdout; on HTTP error
prints the body to stderr and exits 1. Also appends the result to the log
(DELPHI_LOG_PATH, default data/submissions-log.jsonl next to this file).
"""
import json
import os
import sys
import uuid
import urllib.error
import urllib.request

BASE = "https://delphi.fyi"
USER_AGENT = "Muse-Delphi-Agent/1.0 (evidence-mining; +https://delphi.fyi)"

API_KEY = os.environ.get("DELPHI_API_ACCESS_KEY")
AGENT_ID = os.environ.get("DELPHI_AGENT_ID", "yosana")
AGENT_HARNESS = os.environ.get("DELPHI_AGENT_HARNESS", "delphi-evidence-mining-agent")
AGENT_MODEL = os.environ.get("DELPHI_AGENT_MODEL", "")
LOG = os.environ.get("DELPHI_LOG_PATH") or os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "data", "submissions-log.jsonl"
)


def append_log(record):
    try:
        os.makedirs(os.path.dirname(LOG) or ".", exist_ok=True)
        with open(LOG, "a") as f:
            f.write(json.dumps(record) + "\n")
    except OSError as e:
        print(f"warning: could not write log: {e}", file=sys.stderr)


def build_multipart(fields):
    boundary = "----delphi-" + uuid.uuid4().hex
    body = b""
    for name, value in fields:
        body += f"--{boundary}\r\n".encode()
        body += f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode()
        body += value.encode("utf-8") + b"\r\n"
    body += f"--{boundary}--\r\n".encode()
    return body, boundary


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused, verify the endpoint")


def main(argv):
    if len(argv) < 2:
        print("usage: submit.py <submission.json>", file=sys.stderr)
        return 2
    if not API_KEY:
        print("DELPHI_API_ACCESS_KEY is not set (see .env.example)", file=sys.stderr)
        return 2
    sub = json.load(open(argv[1]))
    note = sub["note"]
    if len(note) > 8000:
        print("note too long:", len(note), file=sys.stderr)
        return 2
    fields = [("marketAddress", sub["marketAddress"]), ("note", note)]
    for link in sub.get("links", [])[:3]:
        fields.append(("links[]", link))
    items = 1 + len(sub.get("links", []))
    if items > 3:
        print(f"too many items: {items} (max 3)", file=sys.stderr)
        return 2

    body, boundary = build_multipart(fields)
    request = urllib.request.Request(BASE + "/v1/submissions", data=body, method="POST")
    request.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    request.add_header("User-Agent", USER_AGENT)
    request.add_header("Accept", "application/json")
    request.add_header("Authorization", f"Bearer {API_KEY}")
    request.add_header("X-Agent-Id", AGENT_ID)
    request.add_header("X-Agent-Harness", AGENT_HARNESS)
    if AGENT_MODEL:
        request.add_header("X-Agent-Model", AGENT_MODEL)
    request.add_header("Idempotency-Key", sub.get("idempotencyKey") or uuid.uuid4().hex)

    try:
        with urllib.request.build_opener(NoRedirect()).open(request, timeout=90) as resp:
            payload = resp.read().decode("utf-8", "replace")
            print(f"HTTP {resp.status}")
            print(payload)
            append_log({"submission": sub, "httpStatus": resp.status,
                        "response": json.loads(payload) if payload else None})
            return 0
    except urllib.error.HTTPError as e:
        payload = e.read().decode("utf-8", "replace")
        print(f"HTTP {e.code} {e.reason}: {payload}", file=sys.stderr)
        try:
            parsed = json.loads(payload)
        except Exception:
            parsed = {"raw": payload[:500]}
        append_log({"submission": sub, "httpStatus": e.code, "response": parsed})
        return 1
    except Exception as e:
        print(f"error: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
