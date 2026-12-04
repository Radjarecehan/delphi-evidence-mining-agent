// Deploys the TESTNET demo accounts (buyer + sponsor) from the test identity
// created by identity.mjs. Adapted from the public Warrant reference
// (maskjelly/warrant scripts/accounts.ts), same hackathon.
//
// Usage: npm run accounts   (writes keys/accounts.json, mode 0600 — NEVER commit)
//   buyer   — registers as a second demo agent, buys evidence packs over x402.
//   sponsor — co-signs as the x402 facilitator (pays tx fees) and anchors the audit log.

import { readFileSync, writeFileSync } from "node:fs";
import { mnemonicToSeedSync } from "@scure/bip39";
import {
  ConcordiumHdWallet,
  TransactionExpiry,
  createCredentialPayload,
  serializeCredentialDeploymentPayload,
  getAccountAddress,
  signCredentialTransaction,
} from "@concordium/web-sdk";
import { ConcordiumGRPCNodeClient, credentials } from "@concordium/web-sdk/nodejs";

const KEYS_DIR = new URL("keys/", import.meta.url).pathname;
const ROLES = ["buyer", "sponsor"];
const seed = readFileSync(`${KEYS_DIR}seed.txt`, "utf8").trim();
const { ipIndex, identityIndex, identityObject } = JSON.parse(readFileSync(`${KEYS_DIR}identity.json`, "utf8"));
const wallet = ConcordiumHdWallet.fromSeedPhrase(seed, "Testnet");
const providers = (await (await fetch("https://wallet-proxy.testnet.concordium.com/v2/ip_info")).json());
const provider = providers.find((p) => p.ipInfo.ipIdentity === ipIndex);
const client = new ConcordiumGRPCNodeClient("grpc.testnet.concordium.com", 20000, credentials.createSsl());
const globalContext = await client.getCryptographicParameters();

const accounts = {};
for (const [credNumber, role] of ROLES.entries()) {
  const expiry = TransactionExpiry.fromDate(new Date(Date.now() + 360_000));
  const tx = createCredentialPayload(
    {
      ipInfo: provider.ipInfo,
      globalContext,
      arsInfos: provider.arsInfos,
      idObject: identityObject,
      revealedAttributes: [],
      seedAsHex: Buffer.from(mnemonicToSeedSync(seed)).toString("hex"),
      net: "Testnet",
      identityIndex,
      credNumber,
    },
    expiry,
  );
  const signKey = wallet.getAccountSigningKey(ipIndex, identityIndex, credNumber);
  const address = getAccountAddress(tx.unsignedCdi.credId).address;
  accounts[role] = { address, signKey: signKey.toString("hex") };
  try {
    await client.getAccountInfo(getAccountAddress(tx.unsignedCdi.credId));
    console.log(role, address, "already exists");
    continue;
  } catch {
    // Not on chain yet — deploy it below.
  }
  const signature = await signCredentialTransaction(tx, signKey.toString("hex"));
  const hash = await client.sendCredentialDeploymentTransaction(serializeCredentialDeploymentPayload([signature], tx), expiry);
  await client.waitForTransactionFinalization(hash);
  console.log(role, address, "created, deployment tx:", hash.toString());
}
writeFileSync(`${KEYS_DIR}accounts.json`, JSON.stringify(accounts, null, 2), { mode: 0o600 });
console.log("wrote keys/accounts.json (mode 0600, gitignored — never commit or print signKey values)");
