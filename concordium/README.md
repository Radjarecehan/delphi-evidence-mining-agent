# Concordium Trusted Agents — Delphi integration

Hackathon: **Encode Club × Concordium — Trusted Agents**.
Deadline submit: **9 Des 2026 23:59 UTC = 10 Des 2026 06:59 WIB**.
Branch: `concordium` (built from `master`; master stays the ETHGlobal submission repo).

## What this is

The Delphi evidence-mining agent, made accountable on Concordium testnet with
three components at once:

1. **Agent Registry (CIS-8004)** — the agent is minted as an on-chain NFT
   identity; its Agent Card is pinned by SHA-256.
2. **Verified by Concordium badge** — automatic once the agent is Active;
   anyone can verify it at the public badge-check endpoint.
3. **x402** — the agent sells Delphi evidence packs for 1 CCD (testnet) per
   pack; the facilitator sponsors the fee, so the buyer needs no CCD for fees.

Testnet only. No KYC, no mainnet transactions, no accounts created by the
agent — the user steps below are done by the user in their own wallet.

## Layout

```
concordium/
  README.md                  this file
  RUNBOOK.md                 exact step-by-step (done / blocked / how-to)
  EVIDENCE.md                all evidence links, ready for the submission
  mcp.mjs                    MCP client (initialize handshake first!)
  build-card.mjs             builds agent-card.json via MCP build_agent_card
  agent-card.content.json    Delphi card content
  agent-card.buyer.content.json  demo buyer card content
  contracts.testnet.json     confirmed testnet contract addresses
  testnet-accounts/          identity + demo accounts (buyer/sponsor) + buy.mjs
  x402-sidecar/              Hono + @x402/concordium evidence-pack shop
    src/                     server, gateway, registry, settler, audit, anchor,
                             policy, evidence, sign-submit, smoke
    data/evidence-pack-sample.json
```

## Re-running the live demo (for the video)

```sh
# sidecar (from concordium/x402-sidecar; sponsor key from testnet-accounts/keys/accounts.json — never print it)
DELPHI_PAY_TO=41AEdvgc34kNerwyjdPBdtt4B1yeAqJwz6LxhJ2u8jGWf3tJT7 \
DELPHI_SPONSOR_ADDRESS=3RLUgoSJi5372ayfXseti7YLdpaDn17jSTDub6PinvrsqguFB9 \
DELPHI_SPONSOR_KEY=<sponsor 64-hex key> npm start
# buyer (from concordium/testnet-accounts)
DELPHI_BUYER_BADGE=JyP9XuZFjuibkmv33gFeY \
DELPHI_BUYER_ADDRESS=3jLbQS9eQyn75fHe1ev6mgXd2JWvnnGn7e3MRiMJmmZdK1k1XT \
DELPHI_BUYER_KEY=<buyer 64-hex key> DELPHI_BUY_COUNT=1 node buy.mjs
# then: curl -s http://localhost:4022/audit
```

## Status (4 Des 2026 ~21:30 WIB)

| Step | Status |
|---|---|
| 1. Wallet + faucet | **DONE ✓ 3 Des 23:38** — owner `41AEdvgc…` (20.000 CCD faucet, tx `9c6f4254…f61`) |
| 2. Encode project page | **DONE ✓ 3 Des** — "Delphi Evidence-Mining Agent — Trusted Agent with Verified Identity + x402"; Checkpoint 1 question sent via "Ask Yashar" (answer to abidilumam09@gmail.com); Discord question still needs user's Discord login |
| 3. Testnet identity | **DONE ✓ 4 Des ~21:00** — identity issued via testnet IP 0 (no KYC); demo accounts created on this VM in `concordium/testnet-accounts/` (buyer + sponsor, each faucet-funded 20.000 CCD) |
| 4. Testnet contracts | **DONE** — CIS-8004 `<12802,0>`, CIS-8 `<12801,0>` (MCP `contract_info` + REST badge-check, two sources agree) |
| 5. Agent Card | **DONE ✓** — Delphi card pinned (sha256 `ce21d714…`, token 1707); buyer card pinned (sha256 `b4eedf3c…`, token 1749) |
| 6. CIS-8 binding | **SKIPPED** — EVM private key holder unknown; native-only registration remains valid (noted as follow-up in the submission) |
| 7. Register on chain | **DONE ✓** — Delphi agent **#1707** (tx `8edf43e2…`, block 51.628.602) + buyer agent **#1749** (tx `adc8968c…`, block 51.666.923) |
| 8. Verify badge | **DONE ✓** — Delphi badge `JyP9X7b2cpmcuXwF1VmGY` badge-check VALID; buyer badge `JyP9XuZFjuibkmv33gFeY` badge-check VALID (both: all checks true, hash matches) |
| 9. x402 sidecar | **DONE ✓ LIVE** — sidecar running on `http://localhost:4022` (testnet); smoke 6/6; sponsor = demo sponsor account, fee sponsored |
| 10. Live demo test | **DONE ✓ 4 Des ~21:16–21:21 WIB** — buyer agent #1749 bought **5 packs × 1 CCD** end-to-end (402 → pay → served); all 5 payment txs finalized `success`; owner received exactly +5 CCD; audit chain `ok: true` (10 records) + 1 `RegisterData` anchor tx |
| 11. Evidence links | **DONE ✓** — see `EVIDENCE.md` (all tx hashes, badge-checks, cards, repo) |
| 12. Video demo | **TODO — user** (needs step 11 — ready; see RUNBOOK step 12) |
| 13. Encode submit | **TODO — user** (needs step 12; deadline **10 Des 06:59 WIB**) |

## Confirmed testnet facts (no guessing)

- CIS-8004 `<12802,0>` (module `0e574737…`), CIS-8 `<12801,0>` (module
  `3236c12f…`). Source: MCP `contract_info` + REST badge-check `expected`.
- Explorer: https://testnet.ccdscan.io ; gRPC: `grpc.testnet.concordium.com:20000`.
- MCP endpoint `https://agent-registry-mcp.concordium.com/mcp` requires an
  `initialize` handshake before `tools/call` (without it, calls hang).
- `build_agent_card` accepts `token_id: null` pre-mint; the final card is
  rebuilt with the real `token_id` and pinned via `build_set_agent_uri`.
- `build_register`'s `external_reference` (Cis10 variant) currently rejects
  on testnet — do NOT pass it; do CIS-8 binding separately via
  `build_cis8_register` after registration (Warrant's flow).
- The registry is live on testnet: 1,392 agents Active (3 Des 2026).

## Rules

- Never hardcode mainnet `<10082,0>` / `<10081,0>` for testnet.
- Never print, log, commit or paste a private key. Signing keys live only in
  env vars / the user's wallet, never in the repo (`keys/` is gitignored).
- The mining runtime (`~/workspace/delphi-arena/agent/`, `state.json`, the
  mining cron) is untouched by this work.
