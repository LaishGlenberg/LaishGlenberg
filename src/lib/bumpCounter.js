// Abacus (abacus.jasoncameron.dev) — free, unlisted counters, no account or key.
// Namespace is the site's domain, per their docs. Rate limit: 30 req / 10 s per
// IP, and a miss is either a not-yet-created key (404) or a transient 5xx, so
// every call retries once before it gives up.

import { BUMP_COUNTER } from "../config.js";

const BASE = "https://abacus.jasoncameron.dev";
const RETRY_CAP_MS = 3000;

const endpoint = (action) =>
  `${BASE}/${action}/${BUMP_COUNTER.namespace}/${BUMP_COUNTER.name}`;

async function request(url, allowRetry = true) {
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  const body = await res.json().catch(() => null);

  if (res.ok && typeof body?.value === "number") return body.value;
  // Nothing has bumped this counter yet — that is a zero, not a failure.
  if (res.status === 404) return 0;

  if (allowRetry) {
    const wait = Math.min(Number(res.headers.get("Retry-After")) || 800, RETRY_CAP_MS);
    await new Promise((resolve) => setTimeout(resolve, wait));
    return request(url, false);
  }

  throw new Error(body?.error || `Counter API responded ${res.status}`);
}

/** Current count, without changing it. */
export const readCount = () => request(endpoint("get"));

/** Adds one bump (creating the counter if it is the first) and returns the total. */
export const incrementCount = () => request(endpoint("hit"));
