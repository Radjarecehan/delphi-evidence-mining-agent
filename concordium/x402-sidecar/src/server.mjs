// Delphi evidence-pack shop over x402 — Concordium TESTNET only.
// A buyer agent presents its Verified by Concordium badge, pays 1 CCD
// (testnet) per evidence pack, and receives the pack plus a payment receipt.
// The facilitator sponsors the transaction fee, so the buyer needs no CCD
// for fees — only the 1 CCD price.
//
// Env (all TESTNET; never point this at mainnet):
//   DELPHI_PAY_TO            Concordium account receiving the 1 CCD (required)
//   DELPHI_SPONSOR_ADDRESS   Sponsor account paying tx fees (required)
//   DELPHI_SPONSOR_KEY       Sponsor signing key, 64 hex chars (required; never commit)
//   DELPHI_PRICE_MICROCCD    Price in microCCD, default 1000000 (= 1 CCD)
//   DELPHI_EVIDENCE_FILE     Evidence pack JSON, default data/evidence-pack-sample.json
//   DELPHI_AUDIT_FILE        Audit log JSONL, default data/audit.jsonl
//   DELPHI_ANCHORS_FILE      Anchors JSONL, default data/anchors.jsonl
//   DELPHI_ANCHOR_EVERY      Anchor the audit head every N served packs, default 5
//   DELPHI_MAX_PER_OWNER     Max packs per owner per window, default 2
//   DELPHI_WINDOW_MS         Rate-limit window ms, default 60000
//   PORT                     Listen port, default 4022

import { serve } from "@hono/node-server";
import { existsSync, readFileSync } from "node:fs";
import { Hono } from "hono";
import { getConcordiumGrpcUrl, parseGrpcUrl } from "@x402/concordium";
import { createAnchorer } from "./anchor.mjs";
import { AuditLog } from "./audit.mjs";
import { buildPackResponse, loadEvidencePack } from "./evidence.mjs";
import { BADGE_HEADER, delphiGateway } from "./gateway.mjs";
import { createPolicy } from "./policy.mjs";
import { createRegistry } from "./registry.mjs";
import { createConcordiumSettler } from "./settler.mjs";

const NETWORK = "testnet"; // TESTNET ONLY — this demo never runs on mainnet.
const CAIP2 = "ccd:4221332d34e1694168c2a0c0b3fd0f27";
const EXPLORER = "https://testnet.ccdscan.io";

const env = process.env;
const payTo = env.DELPHI_PAY_TO;
const sponsorAddress = env.DELPHI_SPONSOR_ADDRESS;
const sponsorKey = env.DELPHI_SPONSOR_KEY;
if (!payTo || !sponsorAddress || !sponsorKey) {
  throw new Error("Set DELPHI_PAY_TO, DELPHI_SPONSOR_ADDRESS and DELPHI_SPONSOR_KEY (testnet accounts from plan step 3).");
}
if (env.DELPHI_NETWORK && env.DELPHI_NETWORK !== "testnet") {
  throw new Error("DELPHI_NETWORK must be testnet for this demo.");
}
const anchorEvery = Number(env.DELPHI_ANCHOR_EVERY ?? 5);
const [host, port] = parseGrpcUrl(getConcordiumGrpcUrl(CAIP2));

const audit = new AuditLog(env.DELPHI_AUDIT_FILE ?? "data/audit.jsonl");
const anchorer = createAnchorer({
  host,
  port,
  address: sponsorAddress,
  signKey: sponsorKey,
  file: env.DELPHI_ANCHORS_FILE ?? "data/anchors.jsonl",
});
const txUrl = (hash) => `${EXPLORER}/?dcount=1&dentity=transaction&dhash=${hash}`;
const pack = loadEvidencePack(env.DELPHI_EVIDENCE_FILE ?? "data/evidence-pack-sample.json");

const app = new Hono();

app.get("/", (c) =>
  c.json({
    service: "Delphi evidence-pack shop (x402, Concordium testnet)",
    network: NETWORK,
    paid: "GET /v1/evidence-pack",
    audit: "GET /audit",
    price: "1 CCD (testnet) per pack",
    how: `Send your Verified by Concordium badge in the ${BADGE_HEADER} header, then answer the x402 challenge from the account that owns the badge.`,
  }),
);

app.get(
  "/v1/evidence-pack",
  delphiGateway({
    registry: createRegistry({ network: NETWORK }),
    settler: createConcordiumSettler({
      network: CAIP2,
      payTo,
      amount: env.DELPHI_PRICE_MICROCCD ?? "1000000",
      asset: "CCD",
      sponsorAddress,
      sponsorKey,
    }),
    audit,
    policy: createPolicy({
      maxPerOwner: Number(env.DELPHI_MAX_PER_OWNER ?? 2),
      windowMs: Number(env.DELPHI_WINDOW_MS ?? 60_000),
    }),
    description: "Delphi evidence pack: one accepted evidence submission with its primary sources, plus live mining results.",
  }),
  async (c) => {
    if (audit.all().length - (anchorer.all().at(-1)?.seq ?? 0) >= anchorEvery) {
      anchorer.anchor(audit).catch((e) => console.error("anchor failed:", e));
    }
    return c.json(
      buildPackResponse({ pack, agent: c.get("agent"), paymentTx: c.get("paymentTx"), explorerBase: EXPLORER }),
    );
  },
);

app.get("/audit", (c) =>
  c.json({
    chain: audit.verify(),
    anchors: anchorer.all().map((a) => ({ ...a, explorer: txUrl(a.txHash) })),
    records: audit.all(),
  }),
);

const listenPort = Number(env.PORT ?? 4022);
serve({ fetch: app.fetch, port: listenPort });
console.log(`Delphi x402 sidecar listening on http://localhost:${listenPort} (${NETWORK})`);
