// Hono middleware: serves a route only to an agent that
// (1) carries a valid Verified by Concordium badge,
// (2) pays 1 CCD (testnet) from an account the badge's owner controls,
// (3) is inside the owner's rate limits.
// Every outcome, served or refused, is written to the audit log.
// (Pattern: public Warrant reference, adapted for Delphi evidence packs.)

import {
  decodePaymentSignatureHeader,
  encodePaymentRequiredHeader,
  encodePaymentResponseHeader,
} from "@x402/core/http";

export const BADGE_HEADER = "delphi-agent";

/** The account the transfer is signed by. A separately claimed `sender` field is not trusted. */
function payerOf(payload) {
  const sender = payload?.payload?.signedTransaction?.header?.sender;
  return typeof sender === "string" ? sender : null;
}

export function delphiGateway({ registry, settler, audit, policy, description = "" }) {
  return async (c, next) => {
    const url = new URL(c.req.url);
    const base = {
      decision: "denied",
      reason: "",
      method: c.req.method,
      path: url.pathname,
      badge: null,
      owner: null,
      payer: null,
      amount: null,
      asset: null,
      paymentTx: null,
    };
    const refuse = (status, reason, extra = {}, detail) => {
      const record = audit.append({ ...base, ...extra, reason });
      return c.json({ error: reason, detail, audit: { seq: record.seq, hash: record.hash } }, status);
    };

    const badge = c.req.header(BADGE_HEADER)?.trim();
    if (!badge) {
      return refuse(401, "badge_missing", {}, `Send your Verified by Concordium badge in the ${BADGE_HEADER} header.`);
    }
    base.badge = badge;

    let verdict;
    try {
      verdict = await registry.verify(badge);
    } catch {
      return refuse(502, "registry_unavailable");
    }
    if (!verdict.valid) return refuse(403, "badge_invalid", {}, verdict.issues);
    const agent = verdict.agent;
    base.owner = agent.ownerAccount;

    const allowed = policy.check(agent.ownerAccount);
    if (!allowed.allowed) return refuse(429, allowed.reason);

    const requirements = await settler.requirements();
    base.amount = requirements.amount;
    base.asset = requirements.asset;

    const signature = c.req.header("payment-signature");
    if (!signature) {
      const record = audit.append({ ...base, decision: "payment_required", reason: "payment_required" });
      const required = {
        x402Version: 2,
        error: "payment_required",
        resource: { url: c.req.url, description, mimeType: "application/json" },
        accepts: [requirements],
      };
      c.header("PAYMENT-REQUIRED", encodePaymentRequiredHeader(required));
      return c.json({ ...required, audit: { seq: record.seq, hash: record.hash } }, 402);
    }

    let payload;
    try {
      payload = decodePaymentSignatureHeader(signature);
    } catch {
      return refuse(402, "payment_malformed");
    }
    const payer = payerOf(payload);
    base.payer = payer;
    // The payment is the proof of control: only an account bound to the badge
    // on chain may pay for it.
    if (!payer || (payer !== agent.ownerAccount && payer !== agent.agentWallet)) {
      return refuse(403, "payer_not_bound_to_badge", {}, "Pay from the badge owner's account or the agent wallet registered on chain.");
    }

    const verified = await settler.verify(payload, requirements);
    if (!verified.ok) return refuse(402, "payment_invalid", {}, verified.reason);
    const settled = await settler.settle(payload, requirements);
    if (!settled.ok || !settled.txHash) return refuse(402, "settlement_failed", {}, settled.reason);

    policy.record(agent.ownerAccount);
    const record = audit.append({ ...base, decision: "served", reason: "paid", paymentTx: settled.txHash });
    c.set("agent", agent);
    c.set("paymentTx", settled.txHash);
    c.header(
      "PAYMENT-RESPONSE",
      encodePaymentResponseHeader({ success: true, transaction: settled.txHash, network: requirements.network, payer }),
    );
    c.header("Delphi-Audit", `${record.seq}:${record.hash}`);
    await next();
  };
}
