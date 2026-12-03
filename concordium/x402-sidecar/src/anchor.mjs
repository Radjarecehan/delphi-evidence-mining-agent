// Writes the audit log's head hash on chain as a RegisterData transaction,
// fixing every record up to that point. (Pattern: public Warrant reference.)

import {
  AccountAddress,
  AccountTransactionType,
  DataBlob,
  TransactionExpiry,
  buildBasicAccountSigner,
  signTransaction,
} from "@concordium/web-sdk";
import { ConcordiumGRPCNodeClient, credentials } from "@concordium/web-sdk/nodejs";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";

const TAG = "delphi/v1";

/** `delphi/v1` + sequence number (u64 BE) + head hash: 49 bytes as RegisterData. */
export function encodeAnchor(seq, head) {
  const out = Buffer.alloc(TAG.length + 8 + 32);
  out.write(TAG, 0, "ascii");
  out.writeBigUInt64BE(BigInt(seq), TAG.length);
  Buffer.from(head, "hex").copy(out, TAG.length + 8);
  return out;
}

export function decodeAnchor(data) {
  const buf = Buffer.from(data);
  if (buf.length !== TAG.length + 40 || buf.subarray(0, TAG.length).toString("ascii") !== TAG) return null;
  return { seq: Number(buf.readBigUInt64BE(TAG.length)), head: buf.subarray(TAG.length + 8).toString("hex") };
}

export function createAnchorer({ host, port, address, signKey, file }) {
  const client = new ConcordiumGRPCNodeClient(host, port, credentials.createSsl());
  const sender = AccountAddress.fromBase58(address);
  const signer = buildBasicAccountSigner(signKey);
  const anchors =
    file && existsSync(file)
      ? readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l))
      : [];
  if (file) mkdirSync(dirname(file), { recursive: true });
  let pending = Promise.resolve(null);

  async function submit(audit) {
    const seq = audit.all().length;
    const head = audit.head();
    if (seq === 0 || anchors.at(-1)?.seq === seq) return anchors.at(-1) ?? null;
    const { nonce } = await client.getNextAccountNonce(sender);
    const data = encodeAnchor(seq, head);
    const tx = {
      header: { expiry: TransactionExpiry.futureMinutes(10), nonce, sender },
      type: AccountTransactionType.RegisterData,
      payload: { data: new DataBlob(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)) },
    };
    const hash = await client.sendAccountTransaction(tx, await signTransaction(tx, signer));
    await client.waitForTransactionFinalization(hash);
    const anchor = { seq, head, txHash: hash.toString(), at: new Date().toISOString() };
    anchors.push(anchor);
    if (file) appendFileSync(file, `${JSON.stringify(anchor)}\n`);
    return anchor;
  }

  return {
    // Serialised so two anchors never race for the same account nonce.
    anchor(audit) {
      pending = pending.catch(() => null).then(() => submit(audit));
      return pending;
    },
    all: () => [...anchors],
  };
}
