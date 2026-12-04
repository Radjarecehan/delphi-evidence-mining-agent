// x402 buyer client for the Delphi evidence-pack shop (Concordium TESTNET).
// Presents the buyer agent's Verified badge, answers the 402 challenge by
// signing a 1 CCD transfer from the badge owner's account, and prints the
// payment tx + pack. The facilitator (sidecar sponsor) pays the tx fee.
//
// Usage (keys from keys/accounts.json — pass via env, never print them):
//   DELPHI_BUYER_BADGE=<badge> DELPHI_BUYER_ADDRESS=<addr> DELPHI_BUYER_KEY=<64-hex> \
//   DELPHI_SIDECAR_URL=http://localhost:4022 DELPHI_BUY_COUNT=5 node buy.mjs
// DELPHI_BUY_COUNT>1 waits DELPHI_BUY_DELAY_MS (default 65000) between buys to
// respect the sidecar's per-owner rate limit (2 per 60 s window).

import { AccountAddress, buildBasicAccountSigner } from "@concordium/web-sdk";
import { ExactConcordiumScheme } from "@x402/concordium/exact/client";
import { decodePaymentRequiredHeader, encodePaymentSignatureHeader } from "@x402/core/http";

const badge = process.env.DELPHI_BUYER_BADGE;
const address = process.env.DELPHI_BUYER_ADDRESS;
const key = process.env.DELPHI_BUYER_KEY;
const base = (process.env.DELPHI_SIDECAR_URL ?? "http://localhost:4022").replace(/\/$/, "");
const count = Number(process.env.DELPHI_BUY_COUNT ?? 1);
const delayMs = Number(process.env.DELPHI_BUY_DELAY_MS ?? 65000);
if (!badge || !address || !key || !/^[0-9a-fA-F]{64}$/.test(key)) {
  console.error("Set DELPHI_BUYER_BADGE, DELPHI_BUYER_ADDRESS and DELPHI_BUYER_KEY (64 hex, testnet).");
  process.exit(2);
}

const scheme = new ExactConcordiumScheme({
  accountAddress: AccountAddress.fromBase58(address),
  signer: buildBasicAccountSigner(key),
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 1; i <= count; i++) {
  const first = await fetch(`${base}/v1/evidence-pack`, { headers: { "delphi-agent": badge } });
  if (first.status !== 402) {
    console.error(`buy ${i}: expected 402, got ${first.status}: ${(await first.text()).slice(0, 400)}`);
    process.exit(1);
  }
  const required = decodePaymentRequiredHeader(first.headers.get("PAYMENT-REQUIRED"));
  const req = required.accepts[0];
  console.log(`buy ${i}: 402 price ${req.amount} ${req.asset} payTo ${req.payTo} feePayer ${req.extra?.feePayer ?? "?"}`);
  const { payload } = await scheme.createPaymentPayload(2, req);
  // The v2 PaymentPayload the facilitator verifies is { x402Version, accepted,
  // payload }: `accepted` is the requirements the client accepted — without it
  // the facilitator cannot check scheme/network and rejects the payload.
  const paid = await fetch(`${base}/v1/evidence-pack`, {
    headers: {
      "delphi-agent": badge,
      "payment-signature": encodePaymentSignatureHeader({ x402Version: 2, accepted: req, payload }),
    },
  });
  const text = await paid.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    console.error(`buy ${i}: expected JSON, got HTTP ${paid.status}:`, text.slice(0, 500));
    process.exit(1);
  }
  if (paid.status !== 200) {
    console.error(`buy ${i}: expected 200, got ${paid.status}:`, JSON.stringify(body).slice(0, 500));
    process.exit(1);
  }
  console.log(`buy ${i}: SERVED pack=${body.pack.id} paymentTx=${body.payment.tx}`);
  console.log(`buy ${i}: explorer=${body.payment.explorer}`);
  if (i < count) {
    console.log(`buy ${i}: waiting ${delayMs} ms for the rate-limit window...`);
    await sleep(delayMs);
  }
}
console.log(`done: ${count} pack(s) bought`);
