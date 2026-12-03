// Sign + submit a sign-ready contract-call payload built by an MCP `build_*`
// tool (build_register, build_cis8_register, build_set_agent_uri, ...).
//
// TESTNET ONLY. This script is operated by the USER (or by an agent session
// the user explicitly hands keys to) — it never prints, logs or stores the
// signing key, and it refuses to run against any network other than testnet.
//
// Usage:
//   DELPHI_SIGN_KEY=<64-hex signing key> \
//   DELPHI_SIGN_ADDRESS=<base58 Concordium testnet account> \
//   node src/sign-submit.mjs <payload.json>
//
// payload.json is the JSON returned by an MCP build_* tool, e.g.:
//   { "contract_address": { "index": 12802, "subindex": 0 },
//     "receive_name": "register",
//     "parameter_hex": "...",
//     "suggested_energy": 30000 }
//
// Output: transaction hash + CCDScan testnet link. Exits non-zero if the
// transaction is rejected on chain.

import { readFileSync } from "node:fs";
import {
  AccountAddress,
  AccountTransactionType,
  CcdAmount,
  ContractAddress,
  Energy,
  Parameter,
  ReceiveName,
  TransactionExpiry,
  buildBasicAccountSigner,
  signTransaction,
} from "@concordium/web-sdk";
import { ConcordiumGRPCNodeClient, credentials } from "@concordium/web-sdk/nodejs";

const NETWORK = process.env.DELPHI_NETWORK ?? "testnet";
if (NETWORK !== "testnet") {
  console.error("Refusing: DELPHI_NETWORK must be testnet.");
  process.exit(2);
}
const key = process.env.DELPHI_SIGN_KEY;
const address = process.env.DELPHI_SIGN_ADDRESS;
if (!key || !/^[0-9a-fA-F]{64}$/.test(key)) {
  console.error("DELPHI_SIGN_KEY is required (64 hex chars, testnet account key).");
  process.exit(2);
}
if (!address) {
  console.error("DELPHI_SIGN_ADDRESS is required (Base58 Concordium testnet account).");
  process.exit(2);
}
const payloadPath = process.argv[2];
if (!payloadPath) {
  console.error("Usage: node src/sign-submit.mjs <payload.json>");
  process.exit(2);
}
const built = JSON.parse(readFileSync(payloadPath, "utf8"));
if (!built.contract_address || !built.receive_name || !built.parameter_hex) {
  console.error("payload.json must contain contract_address, receive_name and parameter_hex.");
  process.exit(2);
}

const client = new ConcordiumGRPCNodeClient("grpc.testnet.concordium.com", 20000, credentials.createSsl());
const sender = AccountAddress.fromBase58(address);
const { nonce } = await client.getNextAccountNonce(sender);
const tx = {
  header: { expiry: TransactionExpiry.futureMinutes(10), nonce, sender },
  type: AccountTransactionType.Update,
  payload: {
    amount: CcdAmount.zero(),
    address: ContractAddress.create(built.contract_address.index, built.contract_address.subindex),
    receiveName: ReceiveName.fromString(built.receive_name),
    message: Parameter.fromHexString(built.parameter_hex),
    maxContractExecutionEnergy: Energy.create(built.suggested_energy ?? 30000),
  },
};
const hash = await client.sendAccountTransaction(tx, await signTransaction(tx, buildBasicAccountSigner(key)));
const outcome = await client.waitForTransactionFinalization(hash);
const summary = outcome.summary;
if (summary?.transactionType === "failed") {
  console.error("Transaction rejected:", JSON.stringify(summary.rejectReason));
  process.exit(1);
}
console.log("tx:", hash.toString());
console.log("explorer: https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=" + hash.toString());
