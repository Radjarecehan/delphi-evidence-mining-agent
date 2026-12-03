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
  mcp.mjs                    MCP client (initialize handshake first!)
  build-card.mjs             builds agent-card.json via MCP build_agent_card
  agent-card.content.json    card content (name, description, skills, services)
  contracts.testnet.json     confirmed testnet contract addresses
  x402-sidecar/              Hono + @x402/concordium evidence-pack shop
    src/                     server, gateway, registry, settler, audit, anchor,
                             policy, evidence, sign-submit, smoke
    data/evidence-pack-sample.json
```

## Status (4 Des 2026 ~00:15 WIB)

| Step | Status |
|---|---|
| 4. Testnet contracts | **DONE** — CIS-8004 `<12802,0>`, CIS-8 `<12801,0>` (MCP `contract_info` + REST badge-check, two sources agree) |
| 5. Agent Card | **SCAFFOLDED** — content + `build-card.mjs` ready; needs `DELPHI_OWNER_ACCOUNT` (user wallet, step 1) |
| 9. x402 sidecar | **DONE (scaffolded + smoke-tested 6/6)** — needs testnet accounts to run live (step 3) |
| 1. Wallet + faucet | **BLOCKED — user** (see RUNBOOK step 1) |
| 2. Encode project page | **BLOCKED — user** (see RUNBOOK step 2; Checkpoint 1 eligibility still unverified — ask in Discord/office hours) |
| 3. Testnet identity | **BLOCKED — user** (see RUNBOOK step 3) |
| 6. CIS-8 binding | **BLOCKED — needs EVM key** (see RUNBOOK step 6; native-only registration remains valid without it) |
| 7. Register on chain | **BLOCKED — needs steps 1, 3, 5** |
| 8. Verify badge | **BLOCKED — needs step 7** |
| 10. Live demo test | **BLOCKED — needs step 9 live + a second buyer agent** |
| 11. Evidence links | **BLOCKED — needs step 10** |
| 12. Video demo | **BLOCKED — user** (needs step 11) |
| 13. Encode submit | **BLOCKED — user** (needs step 12) |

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
