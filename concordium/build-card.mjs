// Builds the Delphi Agent Card via the Agent Registry MCP `build_agent_card`
// tool and writes it to concordium/agent-card.json.
//
// Usage:
//   DELPHI_OWNER_ACCOUNT=<base58 Concordium testnet account> node concordium/build-card.mjs
//   DELPHI_OWNER_ACCOUNT=<...> DELPHI_TOKEN_ID=<n> node concordium/build-card.mjs
//
// - DELPHI_OWNER_ACCOUNT is REQUIRED: the Concordium account that owns / will
//   own the agent NFT. It comes from the user's Browser Wallet (step 1 of the
//   plan). There is no valid placeholder.
// - DELPHI_TOKEN_ID is optional: leave unset pre-mint; pass it after
//   registration so the tool computes the canonical token_address.
// - DELPHI_CARD_URL overrides agent_uri (default: the raw.githubusercontent URL
//   in agent-card.content.json, branch `concordium`).
//
// The script verifies locally that SHA-256(card bytes) equals the MCP's
// metadata_hash_hex, and prints both. The card MUST be served byte-identical
// at agent_uri, or verify_agent_card / badge-check will report a hash mismatch.

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { mcpCall } from "./mcp.mjs";

const dir = dirname(fileURLToPath(import.meta.url));
// DELPHI_CARD_CONTENT overrides the content file (default agent-card.content.json);
// DELPHI_CARD_OUT overrides the output file (default agent-card.json).
const contentFile = process.env.DELPHI_CARD_CONTENT ?? "agent-card.content.json";
const outFile = process.env.DELPHI_CARD_OUT ?? "agent-card.json";
const content = JSON.parse(readFileSync(join(dir, contentFile), "utf8"));

const owner = process.env.DELPHI_OWNER_ACCOUNT;
if (!owner) {
  console.error(
    "DELPHI_OWNER_ACCOUNT is required (Base58 Concordium testnet account).\n" +
      "It comes from the Browser Wallet created in plan step 1 (user step).",
  );
  process.exit(2);
}
const tokenId = process.env.DELPHI_TOKEN_ID ?? null;
const agentUri = process.env.DELPHI_CARD_URL ?? content.agent_uri;

const built = await mcpCall("build_agent_card", {
  name: content.name,
  description: content.description,
  agent_uri: agentUri,
  owner_account: owner,
  token_id: tokenId,
  version: content.version,
  skills: content.skills,
  provider: content.provider,
  documentation_url: content.documentation_url,
  services: content.services,
});

const json = built.agent_card_json;
const localHash = createHash("sha256").update(json).digest("hex");
console.log("sha256 local / MCP:", localHash, built.metadata_hash_hex);
if (localHash !== built.metadata_hash_hex) {
  console.error("HASH MISMATCH — do not host this card.");
  process.exit(1);
}
if (built.token_address) console.log("token_address:", built.token_address);

writeFileSync(join(dir, outFile), json);
console.log(`wrote concordium/${outFile} (${Buffer.byteLength(json)} bytes)`);
console.log("Host it byte-identical at:", agentUri);
console.log("Then pin it on chain with build_set_agent_uri (see RUNBOOK.md step 7).");
