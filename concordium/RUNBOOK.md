# RUNBOOK — Concordium integration, step by step

Hackathon: Encode Club × Concordium Trusted Agents. Submit closes
**9 Des 2026 23:59 UTC = 10 Des 2026 06:59 WIB**. All work is on
**testnet**. Statuses as of 4 Des 2026 ~00:15 WIB.

Conventions: `<ADDR>` = your Concordium testnet account (Base58, from the
Browser Wallet). Never paste a private key into chat, a file, or a log.
`keys/` is gitignored everywhere in this repo.

---

## Step 1 — Wallet + faucet — DONE ✓ 3 Des 2026 23:38 WIB (user)

Owner account `41AEdvgc34kNerwyjdPBdtt4B1yeAqJwz6LxhJ2u8jGWf3tJT7`, faucet
20.000 CCD (tx `9c6f4254…f61`). This is `<ADDR>` / `DELPHI_OWNER_ACCOUNT`
for every step below.

## Step 2 — Encode project page — DONE ✓ 3 Des 2026 (via browser task)

Project created: "Delphi Evidence-Mining Agent — Trusted Agent with Verified Identity + x402". Dashboard: https://www.encodeclub.com/my-programmes/concordium-trusted-agents-hackathon. Team join code f937b5a3 (valid to 10 Dec 23:19). Checkpoint 1 question sent via "Ask Yashar" form — answer to abidilumam09@gmail.com; page says "Programme has started but you can still apply!" (no disqualification statement found). Discord question still needs user's Discord login.

## Step 3 — Testnet identity — DONE ✓

- Delphi owner: identity created by the user in the Browser Wallet via the
  testnet Identity Provider (IP index 0), issued **without verification — no
  documents, no KYC**.
- Demo accounts (buyer + sponsor): identity created on this VM 4 Des ~21:00 WIB
  via `concordium/testnet-accounts/identity.mjs` (adapted from Warrant's
  `scripts/identity.ts`; seed + identity in `testnet-accounts/keys/`, mode 0600,
  gitignored). Accounts deployed via `accounts.mjs` (buyer
  `3jLbQS9eQyn75fHe1ev6mgXd2JWvnnGn7e3MRiMJmmZdK1k1XT`, sponsor
  `3RLUgoSJi5372ayfXseti7YLdpaDn17jSTDub6PinvrsqguFB9`), each faucet-funded
  20.000 CCD via `PUT /v0/testnetGTUDrop/<ADDR>`.

## Step 4 — Confirm testnet contracts — DONE ✓

Confirmed 4 Des 2026 ~00:01 WIB from two official sources (see
`contracts.testnet.json`):

| Contract | Testnet |
|---|---|
| CIS-8004 Agent Registry | `<12802, 0>` (module `0e57473715d1c2a364fa626b8783688db32b7fac9d0e2fc97043da91e1a7d3eb`) |
| CIS-8 External Key Registry | `<12801, 0>` (module `3236c12fade1b559935906df2e0e43a372234eac5d40599d6e6cb12cdd6b9afd`) |

Re-verify any time with:

```sh
node -e "
import('./concordium/mcp.mjs').then(async ({ mcpCall }) => {
  console.log(JSON.stringify(await mcpCall('contract_info', {}), null, 2));
});"
```

Note: the MCP endpoint needs an `initialize` handshake before `tools/call`
(`concordium/mcp.mjs` does this; a bare `curl tools/call` hangs).

## Step 5 — Build the Agent Card — DONE ✓

- Delphi card: `concordium/agent-card.json`, sha256
  `ce21d714fc74b1a3d126950725332eaf86e1805ceef029a0fdcf5988164c9c7e`,
  served byte-identical at
  `https://raw.githubusercontent.com/Radjarecehan/delphi-evidence-mining-agent/concordium/concordium/agent-card.json`.
- Buyer card: `concordium/agent-card.buyer.json`, sha256
  `b4eedf3c1d7e60bf557e87391d02eb505aeec9fca185d16b22027ff369f54810`,
  served byte-identical at the matching raw.githubusercontent URL.
- `build-card.mjs` accepts `DELPHI_CARD_CONTENT` / `DELPHI_CARD_OUT` overrides
  for the buyer card; both cards were rebuilt with their real `token_id` and
  pinned via `build_set_agent_uri` (step 7). Verify any time:
  `curl -s <card-url> | sha256sum` — must equal the on-chain metadata hash.

## Step 6 — CIS-8 binding (EVM `0xF6a7…`) — SKIPPED (EVM key unknown)

Binds the Delphi EVM wallet `0xF6a720cf9E54a33DfBb425AE0e9087A96eFA55F3` to
the Concordium account, so the badge also proves the Ethereum agent. The
key holder is unknown and the key is never hunted or requested via chat.
Registration native-only (step 7) is still valid and still meets the
hackathon requirement (≥1 Concordium component). Noted in the submission as
a follow-up (needs the key owner's personal-sign).

## Step 7 — Register the agent on chain — DONE ✓

- Delphi agent **#1707**, badge `JyP9X7b2cpmcuXwF1VmGY` — registration tx
  `8edf43e2fa715cc96824a5c6479118e7162efd039c5bc4a3168b6aaaa12f3d87`
  (block 51.628.602, fee 23,1645 CCD, 3 Des 23:45 WIB); `set_agent_uri` tx
  `7613bea245b141f15c45cbe0a96bab4a90d873d9872021c714bccd99b67cf38d`
  (block 51.629.443, fee 18,276208 CCD, 4 Des 00:13 WIB).
- Buyer agent **#1749**, badge `JyP9XuZFjuibkmv33gFeY` — registration tx
  `adc8968c4e88d9fa2906b98f807ee1996e31c914fe7c9a5cd50f2a879c88e45a`
  (block 51.666.923); `set_agent_uri` tx
  `c9c588e9d34aa5827ab1cc72e9c1a8af1dde5c6a160829448abc049be508cc53`
  (both 4 Des ~21:02 WIB, signed with the buyer key via
  `x402-sidecar/src/sign-submit.mjs`).
- Notes: `build_register` was called WITHOUT `external_reference` (the Cis10
  variant rejects on testnet); the card is rebuilt with the real `token_id`
  and pinned via `build_set_agent_uri` afterwards. Payloads saved as
  `concordium/register-payload.json`, `set-agent-uri-payload.json`,
  `register-payload-buyer.json`, `set-agent-uri-payload-buyer.json`.

## Step 8 — Verify end-to-end — DONE ✓

- Delphi badge: `curl -s "https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9X7b2cpmcuXwF1VmGY"`
  → `badge_valid: true`, `issues: []`, `on_chain.status: "Active"`,
  `hash_matches_on_chain: true` (re-verified 4 Des ~21:00 WIB).
- Buyer badge: `.../badge-check/JyP9XuZFjuibkmv33gFeY` → `badge_valid: true`,
  `issues: []` (4 Des ~21:12 WIB, after the badge-check cache caught up with
  the rebuilt card — see step 10 note).
- Badge strings + badge-check links are in `concordium/README.md` and
  `concordium/EVIDENCE.md`.

## Step 9 — x402 sidecar — DONE ✓ LIVE 4 Des 2026 ~21:00 WIB

See `concordium/x402-sidecar/README.md`. Install + smoke test (offline):

```sh
cd concordium/x402-sidecar && npm install && npm run smoke
# SMOKE OK 6/6 (re-verified 4 Des ~21:10 WIB after a fix: smoke.mjs now clears
# the persisted smoke audit log first, so the "2 refused requests" count is exact)
```

Live run (demo sponsor + buyer accounts from `concordium/testnet-accounts/`,
created 4 Des ~21:00 WIB — testnet identity IP 0, no KYC; each faucet-funded
20.000 CCD):

```sh
DELPHI_PAY_TO=41AEdvgc34kNerwyjdPBdtt4B1yeAqJwz6LxhJ2u8jGWf3tJT7 DELPHI_SPONSOR_ADDRESS=3RLUgoSJi5372ayfXseti7YLdpaDn17jSTDub6PinvrsqguFB9 \
DELPHI_SPONSOR_KEY=<sponsor 64-hex key> npm start
# http://localhost:4022 — GET /v1/evidence-pack is x402-protected (1 CCD)
```

Fixes found during the live run (4 Des ~21:15 WIB):
- **F1 — buyer `PaymentPayload` must include `accepted`:** the facilitator's
  `verify()` reads `payload.accepted.scheme`; `buy.mjs` first sent only
  `{x402Version, payload}` and the sidecar 500'd. Fixed in
  `testnet-accounts/buy.mjs` (sends `{x402Version, accepted: req, payload}`)
  and hardened `x402-sidecar/src/settler.mjs` (verify/settle wrapped in
  try/catch → malformed payloads now return 402, never 500).
- **F2 — smoke audit file persists:** `smoke.mjs` now deletes
  `data/audit.smoke.jsonl` + `anchors.smoke.jsonl` before spawning.

## Step 10 — Live demo test — DONE ✓ 4 Des 2026 ~21:16–21:21 WIB

Buyer agent **#1749** (`JyP9XuZFjuibkmv33gFeY`, owner
`3jLbQS9eQyn75fHe1ev6mgXd2JWvnnGn7e3MRiMJmmZdK1k1XT`) bought **5 packs × 1 CCD**
via `concordium/testnet-accounts/buy.mjs` (`DELPHI_BUY_COUNT=5`):

1. `GET /v1/evidence-pack` with header `delphi-agent: <badge>` → answer the
   `402 PAYMENT-REQUIRED` challenge from the badge owner's account → pack served.
2. Payment txs (all finalized `success`): `457404a3…`, `81892452…`,
   `d4620452…`, `82b160fb…`, `00ce8289…` (full hashes in `EVIDENCE.md`).
3. Check: owner balance 19.958,56 → 19.963,56 CCD (exactly +5 CCD);
   `GET /audit` shows chain `ok: true`, 10 records (5 × `payment_required` +
   5 × `served`); anchor tx `ff1db49c…` (`RegisterData` `delphi/v1`, head seq 6)
   after the 3rd pack.

Note: the buyer badge-check initially returned `badge_valid: false` for ~10
minutes after `set_agent_uri` — the REST badge-check service was serving the
stale (pre-rebuild) card from GitHub's raw CDN cache / its own cache, while
MCP `agents_by_owner` already showed the new hash. It resolved itself
(`badge_valid: true`, `issues: []`); no code change was needed. If it recurs,
wait + re-check `verify-agent-card` (fetched `sha256_hex` is the signal).

## Step 11 — Collect evidence links — DONE ✓ 4 Des 2026 ~21:30 WIB

All links in `concordium/EVIDENCE.md`: Delphi registration tx, `set_agent_uri`
tx, buyer registration + `set_agent_uri` txs, 5 x402 payment txs, audit-log
anchor tx, both badge-check links, both agent-card URLs, repo URL.
Minimum 3 CCDScan testnet links exceeded (9 txs total).

## Step 12 — Video demo ≤3 min [USER] — READY TO RECORD (needs step 11 — done)

Screen recording: registration → badge-check → pay 1 CCD → pack received
(+ audit log). Keep under 3 minutes. The sidecar is running live on
`http://localhost:4022` on the VM; re-run the buyer flow any time with the
commands in `concordium/README.md` ("Re-running the live demo"). Suggested
shots: (1) badge-check JSON for `JyP9X7b2cpmcuXwF1VmGY` showing
`badge_valid: true`; (2) `GET /v1/evidence-pack` returning 402, then the paid
200 with `payment.tx` + explorer link; (3) `GET /audit` showing chain
`ok: true` + the anchor; (4) CCDScan testnet page of one payment tx.

## Step 13 — Submit on Encode [USER] — READY (needs step 12)

Submit via the Encode project page: description + public repo + video +
explorer links + path to production (mainnet: ID card + liveness via an
Identity Provider; KTP as the ID-card option — mark as unverified which IDP
accepts it; no promises beyond that). All links are collected in
`concordium/EVIDENCE.md` — copy them into the submission. Deadline:
**10 Des 2026 06:59 WIB**.
