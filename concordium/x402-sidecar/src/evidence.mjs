// Builds the evidence pack sold over x402.
// Default source is data/evidence-pack-sample.json (public example + live
// stats snapshot). For live packs, point DELPHI_EVIDENCE_FILE at a JSON file
// generated from the mining runtime's state.json / submissions log — the
// sidecar never touches the mining runtime itself.

import { readFileSync } from "node:fs";

export function loadEvidencePack(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

export function buildPackResponse({ pack, agent, paymentTx, explorerBase }) {
  return {
    pack: {
      id: pack.id,
      generated_at: pack.generated_at,
      note: pack.note,
      submissions: pack.submissions,
      live_results: pack.live_results,
      primary_sources: pack.primary_sources,
    },
    served_to: {
      badge: agent.tokenAddress,
      token_id: agent.tokenId,
      accountable_owner: agent.ownerAccount,
    },
    payment: {
      tx: paymentTx,
      explorer: `${explorerBase}/?dcount=1&dentity=transaction&dhash=${paymentTx}`,
    },
  };
}
