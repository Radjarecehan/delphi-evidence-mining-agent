// In-process x402 facilitator on Concordium (testnet): it checks the buyer
// agent's sender-signed transfer, co-signs it as sponsor (so the buyer needs
// no CCD for fees), submits it and waits for finality.
// Pattern follows the public Warrant reference (same hackathon); the Delphi
// sidecar only sells evidence packs, it does not re-implement the facilitator.

import { ExactConcordiumScheme as FacilitatorScheme } from "@x402/concordium/exact/facilitator";
import { ExactConcordiumScheme as ServerScheme } from "@x402/concordium/exact/server";
import {
  getConcordiumGrpcUrl,
  parseGrpcUrl,
  toConcordiumFacilitatorSigner,
} from "@x402/concordium";

export function createConcordiumSettler({ network, payTo, amount, asset = "CCD", sponsorAddress, sponsorKey }) {
  const [host, port] = parseGrpcUrl(getConcordiumGrpcUrl(network));
  const signer = toConcordiumFacilitatorSigner(sponsorAddress, sponsorKey, {
    host,
    port,
    useTls: true,
  });
  const facilitator = new FacilitatorScheme({ signer });
  const server = new ServerScheme();
  let cached;

  return {
    requirements() {
      cached ??= (async () => {
        const price = await server.parsePrice({ amount, asset }, network);
        const draft = {
          scheme: "exact",
          network,
          payTo,
          amount: price.amount,
          asset: price.asset,
          maxTimeoutSeconds: 300,
          extra: price.extra ?? {},
        };
        return server.enhancePaymentRequirements(
          draft,
          {
            x402Version: 2,
            scheme: "exact",
            network,
            extra: facilitator.getExtra(network),
          },
          [],
        );
      })();
      return cached;
    },
    async verify(payload, requirements) {
      const result = await facilitator.verify(payload, requirements);
      return { ok: result.isValid, reason: result.invalidReason ?? result.invalidMessage };
    },
    async settle(payload, requirements) {
      const result = await facilitator.settle(payload, requirements);
      return {
        ok: result.success,
        txHash: result.transaction || undefined,
        reason: result.errorReason ?? result.errorMessage,
      };
    },
  };
}
