'use strict';

// Small in-memory limiter. Enough for one owner and one process; it is not a
// substitute for a real reverse-proxy limit if this ever faces the internet.
function createRateLimiter({ windowMs, max }) {
  const hits = new Map();

  const sweeper = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, Math.min(Math.max(windowMs, 10_000), 60_000));
  if (typeof sweeper.unref === 'function') sweeper.unref();

  function check(key) {
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    return {
      allowed: entry.count <= max,
      remaining: Math.max(0, max - entry.count),
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  return { check };
}

module.exports = { createRateLimiter };
