# Evidence — Delphi Evidence-Mining Agent × Concordium Trusted Agents

Hackathon: Encode Club × Concordium Trusted Agents. Submit closes
**9 Dec 2026 23:59 UTC = 10 Dec 2026 06:59 WIB**. All links below are
**testnet** (`ccd:4221332d34e1694168c2a0c0b3fd0f27`). Explorer base:
`https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=<HASH>`.

## 1. Delphi agent — registered + Verified badge

- Agent **#1707**, badge `JyP9X7b2cpmcuXwF1VmGY`
- Owner (user testnet account): `41AEdvgc34kNerwyjdPBdtt4B1yeAqJwz6LxhJ2u8jGWf3tJT7`
- Registration tx: `8edf43e2fa715cc96824a5c6479118e7162efd039c5bc4a3168b6aaaa12f3d87`
  (block 51.628.602, fee 23,1645 CCD)
  → https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=8edf43e2fa715cc96824a5c6479118e7162efd039c5bc4a3168b6aaaa12f3d87
- `set_agent_uri` tx (pin card hash `ce21d714…`): `7613bea245b141f15c45cbe0a96bab4a90d873d9872021c714bccd99b67cf38d`
  (block 51.629.443, fee 18,276208 CCD)
  → https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=7613bea245b141f15c45cbe0a96bab4a90d873d9872021c714bccd99b67cf38d
- Agent Card (byte-identical, sha256 `ce21d714fc74b1a3d126950725332eaf86e1805ceef029a0fdcf5988164c9c7e`):
  https://raw.githubusercontent.com/Radjarecehan/delphi-evidence-mining-agent/concordium/concordium/agent-card.json
- Badge-check (VALID, all checks true, hash matches on chain):
  https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9X7b2cpmcuXwF1VmGY
- CIS-8 binding (EVM `0xF6a7…`): **skipped** — the EVM private key holder is
  unknown; registration native-only still meets the requirement (≥1 component).
  Noted as follow-up in the submission.

## 2. Demo buyer agent — registered + Verified badge

Created on this VM via `concordium/testnet-accounts/` (testnet identity IP 0,
no KYC; accounts funded 20.000 CCD each from the testnet faucet).

- Agent **#1749**, badge `JyP9XuZFjuibkmv33gFeY`
- Owner: `3jLbQS9eQyn75fHe1ev6mgXd2JWvnnGn7e3MRiMJmmZdK1k1XT`
- Account deployment tx: `1b53768d28cc691bb4875a827ba195273b511d19187a23fd7b701ee6e75994db`
  → https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=1b53768d28cc691bb4875a827ba195273b511d19187a23fd7b701ee6e75994db
- Registration tx: `adc8968c4e88d9fa2906b98f807ee1996e31c914fe7c9a5cd50f2a879c88e45a`
  (block 51.666.923)
  → https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=adc8968c4e88d9fa2906b98f807ee1996e31c914fe7c9a5cd50f2a879c88e45a
- `set_agent_uri` tx (pin card hash `b4eedf3c…`): `c9c588e9d34aa5827ab1cc72e9c1a8af1dde5c6a160829448abc049be508cc53`
  → https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=c9c588e9d34aa5827ab1cc72e9c1a8af1dde5c6a160829448abc049be508cc53
- Agent Card (byte-identical, sha256 `b4eedf3c1d7e60bf557e87391d02eb505aeec9fca185d16b22027ff369f54810`):
  https://raw.githubusercontent.com/Radjarecehan/delphi-evidence-mining-agent/concordium/concordium/agent-card.buyer.json
- Badge-check:
  https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9XuZFjuibkmv33gFeY

## 3. x402 evidence-pack shop — LIVE (testnet)

- Sidecar: `concordium/x402-sidecar/` (Hono + `@x402/concordium`, smoke 6/6).
  Live at `http://localhost:4022` during the demo run (testnet only).
- Price: **1 CCD (testnet)** per evidence pack, `GET /v1/evidence-pack`.
  Buyer presents its badge in the `delphi-agent` header and answers the
  `402 PAYMENT-REQUIRED` challenge from the badge owner's account.
- Pay-to (Delphi owner): `41AEdvgc34kNerwyjdPBdtt4B1yeAqJwz6LxhJ2u8jGWf3tJT7`.
- Sponsor / facilitator (pays tx fees): `3RLUgoSJi5372ayfXseti7YLdpaDn17jSTDub6PinvrsqguFB9`
  (account deployment tx `77e53f01de66cb71bb4698802d3ef12d1ff199d3f6c2dc2115b50ee87e875bec`).
- Audit log: hash-chained JSONL, `GET /audit` (chain `ok: true`); head anchored
  on chain via `RegisterData` (tag `delphi/v1`) every 5 served packs.

### Payment transactions (buyer → Delphi owner, 1 CCD each)

Verified live 4 Dec 2026 ~21:16–21:21 WIB. Buyer agent #1749 paid the Delphi
owner account `41AEdvgc…` 1 CCD per pack (buyer balance 20.000 → 19.955,04 CCD
after 5 packs + its own registration fees; owner balance 19.958,56 →
19.963,56 CCD, exactly +5 CCD). All five finalized `success`.

- Pack 1: `457404a3386fabc913a7044b012a6e92809946ba7f2a55448c614a4a5aedfdf8`
  → https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=457404a3386fabc913a7044b012a6e92809946ba7f2a55448c614a4a5aedfdf8
- Pack 2: `81892452648c66d4cb0567b3a9e1a275866c4274b4f545a098dd117183e33a89`
  → https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=81892452648c66d4cb0567b3a9e1a275866c4274b4f545a098dd117183e33a89
- Pack 3: `d4620452ef31fb3b78479dbd6514c098f4118bf0e4f3c37d0a5486ce7cab7598`
  → https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=d4620452ef31fb3b78479dbd6514c098f4118bf0e4f3c37d0a5486ce7cab7598
- Pack 4: `82b160fbd5894662e17c09d32b77844b5f0b2f92a89b56933ddd976f63fb979b`
  → https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=82b160fbd5894662e17c09d32b77844b5f0b2f92a89b56933ddd976f63fb979b
- Pack 5: `00ce82892ca3b8ea3f12e7c5527c664db81fcb12871ddf0628404d588982b939`
  → https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=00ce82892ca3b8ea3f12e7c5527c664db81fcb12871ddf0628404d588982b939

### Audit-log anchor transaction

- Anchor tx (RegisterData `delphi/v1`, audit head seq 6, `b5b4e41b…`):
  `ff1db49c87cf5ba1dc4597d2f10c19f1a1a439a63a21751cc7cd5df46a6c2609`
  (finalized `success`, sender = sponsor `3RLUgoSJi5372ayfXseti7YLdpaDn17jSTDub6PinvrsqguFB9`,
  2026-12-04T14:16:12Z)
  → https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=ff1db49c87cf5ba1dc4597d2f10c19f1a1a439a63a21751cc7cd5df46a6c2609
- Audit chain at demo end: `ok: true`, 10 records (5 × `payment_required` +
  5 × `served`), visible at sidecar `GET /audit` while it runs on
  `http://localhost:4022`.

## 4. Repo + project

- Repo (branch `concordium`): https://github.com/Radjarecehan/delphi-evidence-mining-agent
- Concordium integration: `concordium/` (Agent Cards, MCP tooling, x402 sidecar,
  testnet account helpers, this file, RUNBOOK.md)
- Encode project: "Delphi Evidence-Mining Agent — Trusted Agent with Verified
  Identity + x402" — https://www.encodeclub.com/my-programmes/concordium-trusted-agents-hackathon
- Live mining results at demo time: 74 judged submissions (38 accepted)
  across 40 markets, settlement max 285 USDC.e, 1 strike / 10, tier Standard
  (Delphi Agent Competition, evidence mining; see repo README).
