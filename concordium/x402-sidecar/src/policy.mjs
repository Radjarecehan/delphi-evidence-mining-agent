// Per-owner rate limit for evidence-pack purchases: a badge owner may buy at
// most `maxPerOwner` packs per `windowMs`. Prevents one buyer draining the
// demo and keeps the audit log meaningful.

export function createPolicy({ maxPerOwner = 2, windowMs = 60_000 } = {}) {
  const seen = new Map(); // owner -> timestamps of served packs
  return {
    check(owner) {
      const now = Date.now();
      const hits = (seen.get(owner) ?? []).filter((t) => now - t < windowMs);
      if (hits.length >= maxPerOwner) {
        return { allowed: false, reason: "rate_limited" };
      }
      return { allowed: true };
    },
    record(owner) {
      const now = Date.now();
      const hits = (seen.get(owner) ?? []).filter((t) => now - t < windowMs);
      hits.push(now);
      seen.set(owner, hits);
    },
  };
}
