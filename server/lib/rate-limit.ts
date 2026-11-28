// Simple in-memory fixed-window limiter (resets on restart; one app process).
const hits = new Map<string, { count: number; first: number }>();

/** True when another hit for `key` is allowed now (and records it). */
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const e = hits.get(key);
  const entry = !e || now - e.first > windowMs ? { count: 0, first: now } : e;
  if (entry.count >= max) return false;
  entry.count += 1;
  hits.set(key, entry);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (now - v.first > windowMs) hits.delete(k);
    if (hits.size > 10000) hits.clear(); // hard cap on memory
  }
  return true;
}
