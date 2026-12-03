// Append-only, hash-chained request log. Each record commits to the one
// before it, so anchoring the head hash on chain fixes the whole history
// up to that point. (Pattern: public Warrant reference, same hackathon.)

import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";

export const GENESIS = "0".repeat(64);

function canonical(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  return `{${Object.keys(value)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`)
    .join(",")}}`;
}

export function hashRecord(record) {
  return createHash("sha256").update(canonical(record)).digest("hex");
}

export function verifyChain(records) {
  let prev = GENESIS;
  for (let i = 0; i < records.length; i++) {
    const { hash, ...rest } = records[i];
    if (rest.seq !== i + 1) return { ok: false, brokenAt: i + 1, why: "sequence gap" };
    if (rest.prev !== prev) return { ok: false, brokenAt: rest.seq, why: "previous hash does not match" };
    if (hashRecord(rest) !== hash) return { ok: false, brokenAt: rest.seq, why: "record was altered" };
    prev = hash;
  }
  return { ok: true, length: records.length, head: prev };
}

export class AuditLog {
  constructor(file) {
    this.file = file;
    this.records = [];
    if (file && existsSync(file)) {
      this.records = readFileSync(file, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line));
    } else if (file) {
      mkdirSync(dirname(file), { recursive: true });
    }
  }
  append(event) {
    const rest = { ...event, seq: this.records.length + 1, at: new Date().toISOString(), prev: this.head() };
    const record = { ...rest, hash: hashRecord(rest) };
    this.records.push(record);
    if (this.file) appendFileSync(this.file, `${JSON.stringify(record)}\n`);
    return record;
  }
  head() {
    return this.records.at(-1)?.hash ?? GENESIS;
  }
  all() {
    return [...this.records];
  }
  verify() {
    return verifyChain(this.records);
  }
}
