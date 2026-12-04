# Testnet accounts — Delphi Concordium demo (testnet ONLY)

Helpers to create the demo's own testnet accounts, so the x402 shop can be
verified end-to-end without touching the user's Browser Wallet keys.

- `identity.mjs` — creates a testnet identity (IP index 0, issued without
  verification, no documents/KYC) from a fresh seed. Writes
  `keys/seed.txt` + `keys/identity.json` (mode 0600).
- `accounts.mjs` — deploys two accounts from that identity: `buyer`
  (registers as a second demo agent, buys packs) and `sponsor` (x402
  facilitator co-signer + audit-log anchorer). Writes `keys/accounts.json`
  (mode 0600).
- `buy.mjs` — x402 buyer client: presents the buyer badge, answers the 402
  challenge, prints the payment tx + explorer link.

## Setup

```sh
npm install
npm run identity    # once
npm run accounts    # once
# fund both new accounts from the testnet faucet (20.000 CCD each, once):
#   PUT https://wallet-proxy.testnet.concordium.com/v0/testnetGTUDrop/<ADDR>
```

## Buyer flow (sidecar must be running live)

```sh
DELPHI_BUYER_BADGE=<buyer badge> DELPHI_BUYER_ADDRESS=<buyer addr> \
DELPHI_BUYER_KEY=<buyer 64-hex key> DELPHI_BUY_COUNT=5 node buy.mjs
```

**Security:** `keys/` is gitignored (root `.gitignore`) and every key file is
mode 0600. Never commit, print, or paste a seed / signKey anywhere. These
accounts hold testnet CCD only (worthless) and must never be used on mainnet.
