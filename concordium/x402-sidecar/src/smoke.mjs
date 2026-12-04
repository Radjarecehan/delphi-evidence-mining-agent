// Smoke test for the Delphi x402 sidecar — fully offline, no keys, no chain.
// Starts the server with throwaway addresses/keys (random bytes, no owner),
// then checks: GET / (200), GET /v1/evidence-pack without badge (401),
// with a malformed badge (403), GET /audit (200, hash chain intact).
// Usage: npm run smoke   (run from concordium/x402-sidecar after npm install)

import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { AccountAddress } from "@concordium/web-sdk";

const PORT = 4029;
const dummyAddress = () => AccountAddress.fromBuffer(randomBytes(32).buffer).toString();
const env = {
  ...process.env,
  PORT: String(PORT),
  DELPHI_PAY_TO: dummyAddress(),
  DELPHI_SPONSOR_ADDRESS: dummyAddress(),
  DELPHI_SPONSOR_KEY: randomBytes(32).toString("hex"),
  DELPHI_AUDIT_FILE: "data/audit.smoke.jsonl",
  DELPHI_ANCHORS_FILE: "data/anchors.smoke.jsonl",
};

// Start from a clean smoke log: the audit file persists across runs, and the
// "2 refused requests" check counts all records in it. Clear BEFORE spawn so
// the server loads an empty log.
rmSync("data/audit.smoke.jsonl", { force: true });
rmSync("data/anchors.smoke.jsonl", { force: true });
const child = spawn("node", ["src/server.mjs"], { env, stdio: ["ignore", "pipe", "pipe"] });
let serverLog = "";
child.stdout.on("data", (d) => (serverLog += d));
child.stderr.on("data", (d) => (serverLog += d));

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}

async function waitForServer(tries = 30) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(`http://localhost:${PORT}/`);
      if (r.ok) return true;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

try {
  const up = await waitForServer();
  check("server starts", up, up ? "" : serverLog.slice(-500));
  if (up) {
    const root = await (await fetch(`http://localhost:${PORT}/`)).json();
    check("GET / returns service info", root.service?.includes("Delphi"), JSON.stringify(root).slice(0, 120));

    const noBadge = await fetch(`http://localhost:${PORT}/v1/evidence-pack`);
    const noBadgeBody = await noBadge.json();
    check("GET /v1/evidence-pack without badge -> 401", noBadge.status === 401 && noBadgeBody.error === "badge_missing", `HTTP ${noBadge.status}`);

    const badBadge = await fetch(`http://localhost:${PORT}/v1/evidence-pack`, {
      headers: { "delphi-agent": "!!!not-a-badge!!!" },
    });
    const badBadgeBody = await badBadge.json();
    check("GET /v1/evidence-pack malformed badge -> 403", badBadge.status === 403 && badBadgeBody.error === "badge_invalid", `HTTP ${badBadge.status}`);

    const audit = await (await fetch(`http://localhost:${PORT}/audit`)).json();
    check("GET /audit chain intact", audit.chain?.ok === true, JSON.stringify(audit.chain));
    check("audit recorded the 2 refused requests", audit.records?.length === 2, `records=${audit.records?.length}`);
  }
} finally {
  child.kill("SIGTERM");
}

const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0 ? "SMOKE OK" : `SMOKE FAILED (${failed})`);
process.exit(failed === 0 ? 0 : 1);
