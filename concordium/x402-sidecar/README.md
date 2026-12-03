# Delphi x402 sidecar — evidence-pack shop (Concordium testnet)

A buyer agent presents its **Verified by Concordium** badge, pays **1 CCD
(testnet)** per evidence pack over x402, and receives the pack plus a payment
receipt. The facilitator sponsors the transaction fee, so the buyer needs no
CCD for fees — only the 1 CCD price. Every outcome (served or refused) is
written to a hash-chained audit log, whose head is anchored on chain via
`RegisterData` every N served packs.

**Testnet only.** This demo never runs on mainnet.

## Run

```sh
npm install
DELPHI_PAY_TO=<Concordium testnet account receiving the 1 CCD> \
DELPHI_SPONSOR_ADDRESS=<sponsor account paying tx fees> \
DELPHI_SPONSOR_KEY=<sponsor signing key, 64 hex — never commit> \
npm start
# listening on http://localhost:4022
```

| Env | Default | Notes |
|---|---|---|
| `DELPHI_PAY_TO` | — (required) | Concordium testnet account |
| `DELPHI_SPONSOR_ADDRESS` | — (required) | Sponsor account (fees) |
| `DELPHI_SPONSOR_KEY` | — (required) | 64-hex signing key, never committed |
| `DELPHI_PRICE_MICROCCD` | `1000000` (= 1 CCD) | Price in microCCD |
| `DELPHI_EVIDENCE_FILE` | `data/evidence-pack-sample.json` | Pack JSON; point at a live pack to sell real packs |
| `DELPHI_AUDIT_FILE` | `data/audit.jsonl` | Hash-chained log (gitignored) |
| `DELPHI_ANCHORS_FILE` | `data/anchors.jsonl` | On-chain anchors (gitignored) |
| `DELPHI_ANCHOR_EVERY` | `5` | Anchor head every N served packs |
| `DELPHI_MAX_PER_OWNER` | `2` | Max packs per badge owner per window |
| `DELPHI_WINDOW_MS` | `60000` | Rate-limit window (ms) |
| `PORT` | `4022` | Listen port |

## Endpoints

- `GET /` — service info.
- `GET /v1/evidence-pack` — x402-protected. Buyer sends its badge in the
  `delphi-agent` header, answers the `402 PAYMENT-REQUIRED` challenge from
  the account that owns the badge, and receives the evidence pack.
- `GET /audit` — audit chain verification, anchors (with explorer links),
  and all records.

## Smoke test (offline, no keys, no chain)

```sh
npm run smoke
```

Starts the server with throwaway addresses/keys and checks: `GET /` (200),
`GET /v1/evidence-pack` without badge (401), with a malformed badge (403),
`GET /audit` (chain intact, 2 refused requests recorded). Verified
4 Des 2026 ~00:10 WIB: **6/6 PASS**.

## Signing helper

`src/sign-submit.mjs` signs + submits a sign-ready contract-call payload
built by an MCP `build_*` tool (e.g. `build_register`,
`build_cis8_register`, `build_set_agent_uri`). Testnet only, never prints
the key. See `../RUNBOOK.md` steps 6–7.

## Layout

```
src/
  server.mjs    Hono app: /, /v1/evidence-pack, /audit
  gateway.mjs   badge + x402 + audit middleware
  registry.mjs  badge verification (REST badge-check + MCP agent_by_token_address)
  settler.mjs   in-process x402 facilitator (sponsored fees)
  audit.mjs     hash-chained JSONL log
  anchor.mjs    RegisterData anchorer (tag "delphi/v1")
  policy.mjs    per-owner rate limit
  evidence.mjs  evidence-pack loading + response shaping
  sign-submit.mjs  sign + submit MCP build_* payloads (user-operated)
  smoke.mjs     offline smoke test
data/
  evidence-pack-sample.json  sample pack (public example + live stats snapshot)
```
