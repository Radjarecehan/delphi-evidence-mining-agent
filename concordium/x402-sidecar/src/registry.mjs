// Badge verification against the CIS-8004 Agent Registry (testnet only).
// A badge is valid only if the agent is Active on chain and its hosted
// Agent Card hashes to the on-chain anchor (checked by the registry service).
// Uses the public REST badge-check plus the MCP agent_by_token_address tool.

import { mcpCall } from "../../mcp.mjs";

const REGISTRY_BASE =
  process.env.DELPHI_REGISTRY_URL ?? "https://agent-registry-mcp.concordium.com";
const TOKEN_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{10,64}$/;

export function createRegistry({ network = "testnet", cacheTtlMs = 60_000 } = {}) {
  const cache = new Map();
  async function resolve(tokenAddress) {
    const res = await fetch(
      `${REGISTRY_BASE}/v1/check-badge/${encodeURIComponent(tokenAddress)}?network=${network}`,
    );
    if (!res.ok) return { valid: false, issues: [`registry_http_${res.status}`] };
    const check = await res.json();
    if (check.network && check.network !== network) {
      return { valid: false, issues: ["wrong_network"] };
    }
    if (check.badge_valid !== true) {
      const issues =
        Array.isArray(check.issues) && check.issues.length
          ? check.issues.map((i) => (typeof i === "string" ? i : String(i?.message ?? i?.field ?? "badge_invalid")))
          : ["badge_invalid"];
      return { valid: false, issues };
    }
    const agent = await mcpCall("agent_by_token_address", { token_address: tokenAddress });
    if (!agent || agent.status !== "Active") {
      return { valid: false, issues: ["agent_not_active"] };
    }
    return {
      valid: true,
      agent: {
        tokenAddress: agent.token_address,
        tokenId: String(agent.token_id),
        ownerAccount: agent.owner_account,
        agentWallet: agent.agent_wallet ?? null,
        agentUri: agent.agent_uri ?? null,
      },
    };
  }
  return {
    async verify(tokenAddress) {
      if (!TOKEN_ADDRESS.test(tokenAddress)) {
        return { valid: false, issues: ["malformed_badge"] };
      }
      const hit = cache.get(tokenAddress);
      if (hit && Date.now() - hit.at < cacheTtlMs) return hit.verdict;
      const verdict = await resolve(tokenAddress);
      cache.set(tokenAddress, { at: Date.now(), verdict });
      return verdict;
    },
  };
}
