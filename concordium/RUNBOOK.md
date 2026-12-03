# RUNBOOK — Concordium integration, step by step

Hackathon: Encode Club × Concordium Trusted Agents. Submit closes
**9 Des 2026 23:59 UTC = 10 Des 2026 06:59 WIB**. All work is on
**testnet**. Statuses as of 4 Des 2026 ~00:15 WIB.

Conventions: `<ADDR>` = your Concordium testnet account (Base58, from the
Browser Wallet). Never paste a private key into chat, a file, or a log.
`keys/` is gitignored everywhere in this repo.

---

## Step 1 — Wallet + faucet [USER, ~30 mnt] — BLOCKED

1. Install the **Concordium Browser Wallet** (Chrome extension) and switch
   it to **testnet**.
2. Create an account. Record its address — this is `<ADDR>` and becomes
   `DELPHI_OWNER_ACCOUNT` for every step below.
3. Claim the faucet (**20.000 CCD, once per account**): in the wallet,
   Accounts → Activity → **Request CCD**. Alternative (same result):
   `PUT https://wallet-proxy.testnet.concordium.com/v0/testnetGTUDrop/<ADDR>`.
4. Do NOT send any CCD to this account before claiming (faucet only works
   for accounts with no incoming tx).

## Step 2 — Encode project page [USER, ~30 mnt] — BLOCKED

1. Create the project on Encode Club
   (https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon),
   add the team, write the idea (Delphi + verified identity + x402).
2. **Checkpoint 1 (22 Nov) already passed — eligibility UNVERIFIED.** Ask in
   the Encode Discord / office hours (Tue & Fri 15:00 UTC; last one
   8 Des 15:00 UTC) whether a project created after Checkpoint 1 is still
   eligible. Do this immediately after creating the page.

## Step 3 — Testnet identity [USER, ~1 jam] — BLOCKED

Create an identity in the Browser Wallet via the **testnet Identity Provider**
(IP index 0). Testnet identities are issued **without verification — no
documents, no KYC** (official docs + concordium.blog). The wallet stores
`identity.json`; keep it safe, never share it.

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

## Step 5 — Build the Agent Card — SCAFFOLDED (needs step 1)

Content is fixed in `concordium/agent-card.content.json` (name, description,
skills, services, provider). Build it once the owner account exists:

```sh
DELPHI_OWNER_ACCOUNT=<ADDR> node concordium/build-card.mjs
# writes concordium/agent-card.json, prints SHA-256 (local == MCP's hash)
```

Then commit + push this branch so the card is served byte-identical at
`https://raw.githubusercontent.com/Radjarecehan/delphi-evidence-mining-agent/concordium/concordium/agent-card.json`,
and verify:

```sh
curl -s <card-url> | sha256sum   # must equal the printed metadata_hash_hex
```

## Step 6 — CIS-8 binding (EVM `0xF6a7…`) — BLOCKED (needs EVM key)

Binds the Delphi EVM wallet `0xF6a720cf9E54a33DfBb425AE0e9087A96eFA55F3` to
the Concordium account, so the badge also proves the Ethereum agent.

1. Get the canonical bytes (pure off-chain, no key needed):
   `build_cis8_canonical_bytes` with `concordium_account=<ADDR>`,
   `external_namespace="eip155:1"`, `external_key_namespace="eip155:1"`,
   `external_key_type="secp256k1-uncompressed"`,
   `external_public_key_hex=<uncompressed pubkey hex, no 0x>`,
   `proof_scheme="ethereum-personal-sign"`.
2. Sign those bytes with the EVM key via **personal-sign** (ethereum
   `personal_sign`, i.e. `\x19Ethereum Signed Message:\n<len>` prefix).
   The key holder signs locally (vault / local signer) — **never paste the
   key anywhere**.
3. `build_cis8_register` with the external key + proof `{scheme:
   "ethereum-personal-sign", signature_hex}` + `sender=<ADDR>`, then sign +
   submit the payload with `x402-sidecar/src/sign-submit.mjs` (step 7's tool).
4. **If the EVM private key is not available: SKIP THIS STEP.** Registration
   native-only (step 7) is still valid and still meets the hackathon
   requirement (≥1 Concordium component). Note it in the submission as a
   follow-up (needs the key owner's signature).

## Step 7 — Register the agent on chain — BLOCKED (needs steps 1, 3, 5)

1. Build the register payload (sign-ready, no key needed):
   `build_register` with `sender=<ADDR>` and, if the card is already built,
   `agent_uri=<card-url>` + `metadata_hash_hex=<sha256>`.
   **Do NOT pass `external_reference`** — the Cis10 variant currently
   rejects on testnet (tool note, verified in schema 4 Des 2026). CIS-8
   binding is done separately (step 6), as in the Warrant reference flow.
2. Save the payload JSON, sign + submit (user-operated, testnet only):
   ```sh
   DELPHI_SIGN_KEY=<64-hex testnet account key> \
   DELPHI_SIGN_ADDRESS=<ADDR> \
   node concordium/x402-sidecar/src/sign-submit.mjs register-payload.json
   # prints the tx hash + CCDScan testnet link
   ```
   (Or sign in the Browser Wallet with the same payload.)
3. Record the `token_id` + badge (Base58Check) from the result
   (`agents_by_owner` with `owner_account=<ADDR>` lists it).
4. If the card was built before registration, rebuild it with the token id
   and pin it:
   ```sh
   DELPHI_OWNER_ACCOUNT=<ADDR> DELPHI_TOKEN_ID=<n> node concordium/build-card.mjs
   # then build_set_agent_uri { token_id, agent_uri, metadata_hash_hex, sender }
   # and submit the payload the same way as above
   ```

## Step 8 — Verify end-to-end — BLOCKED (needs step 7)

```sh
# MCP verify (token_id from step 7)
node -e "
import('./concordium/mcp.mjs').then(async ({ mcpCall }) => {
  console.log(await mcpCall('verify_agent_card', { token_id: <n> }));
});"
# expect match: true
curl -s "https://agent-registry-mcp.concordium.com/v1/badge-check/<badge>"
# expect badge_valid: true, on_chain.status: "Active", hash_matches_on_chain: true
```

Then add the badge to the repo README (badge string + badge-check link).

## Step 9 — x402 sidecar — SCAFFOLDED + SMOKE-TESTED 6/6 (needs step 3 to run live)

See `concordium/x402-sidecar/README.md`. Install + smoke test (offline):

```sh
cd concordium/x402-sidecar && npm install && npm run smoke
```

Live run needs the testnet accounts from step 3 (pay-to + sponsor):

```sh
DELPHI_PAY_TO=<ADDR> DELPHI_SPONSOR_ADDRESS=<sponsor ADDR> \
DELPHI_SPONSOR_KEY=<sponsor 64-hex key> npm start
# http://localhost:4022 — GET /v1/evidence-pack is x402-protected (1 CCD)
```

## Step 10 — Live demo test — BLOCKED (needs step 9 live + a buyer agent)

1. Register a second testnet agent (buyer) the same way (steps 1, 3, 7) or
   reuse any registered testnet agent whose owner account you control.
2. Buyer flow: `GET /v1/evidence-pack` with header `delphi-agent: <badge>`
   → answer the `402 PAYMENT-REQUIRED` challenge from the badge owner's
   account → receive the pack.
3. Check: payment tx on CCDScan testnet; `GET /audit` shows the served
   record and a chain `ok: true`; an anchor tx appears after every 5 packs.

## Step 11 — Collect evidence links — BLOCKED (needs step 10)

Minimum 3 CCDScan testnet links: registration tx, x402 payment tx, audit-log
anchor tx (+ CIS-8 binding tx if step 6 was done, + `set_agent_uri` tx).
Plus: badge-check link, agent-card URL, repo URL.

## Step 12 — Video demo ≤3 min [USER] — BLOCKED (needs step 11)

Screen recording: registration → badge-check → pay 1 CCD → pack received
(+ audit log). Keep under 3 minutes.

## Step 13 — Submit on Encode [USER] — BLOCKED (needs step 12)

Submit via the Encode project page: description + public repo + video +
explorer links + path to production (mainnet: ID card + liveness via an
Identity Provider; KTP as the ID-card option — mark as unverified which IDP
accepts it; no promises beyond that).
