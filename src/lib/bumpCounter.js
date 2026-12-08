// Abacus (abacus.jasoncameron.dev) — free, unlisted counters, no account.
// Namespace is the site's domain, per their docs. Rate limit: 30 req / 10 s per
// IP, and a miss is either a not-yet-created key (404) or a transient 5xx, so
// every call retries once before it gives up.
//
// Abacus only stores one integer per key, so "time since the last bump" is a
// second counter: `last-bump` holds an epoch-ms value written with /set, the one
// endpoint that needs the counter's admin key (it is public in the bundle and
// controls that key only).

import { BUMP_COUNTER } from "../config.js";

const BASE = "https://abacus.jasoncameron.dev";
const RETRY_CAP_MS = 3000;

const endpoint = (action, key = BUMP_COUNTER.name) =>
  `${BASE}/${action}/${BUMP_COUNTER.namespace}/${key}`;

async function request(url, init = {}, allowRetry = true) {
  const res = await fetch(url, {
    ...init,
    headers: { Accept: "application/json", ...init.headers },
    cache: "no-store",
  });
  const body = await res.json().catch(() => null);

  if (res.ok && typeof body?.value === "number") return body.value;
  // Nothing has touched this counter yet — that is a zero, not a failure.
  if (res.status === 404) return 0;

  if (allowRetry) {
    const wait = Math.min(Number(res.headers.get("Retry-After")) || 800, RETRY_CAP_MS);
    await new Promise((resolve) => setTimeout(resolve, wait));
    return request(url, init, false);
  }

  throw new Error(body?.error || `Counter API responded ${res.status}`);
}

/** Current count, without changing it. */
export const readCount = () => request(endpoint("get"));

/** Adds one bump (creating the counter if it is the first) and returns the total. */
export const incrementCount = () => request(endpoint("hit"));

/** Epoch ms of the last bump, or 0 if no bump has been recorded yet. */
export const readLastBump = () => request(endpoint("get", BUMP_COUNTER.clockName));

/** Stamps the last-bump counter with `timestamp`. */
export const markBump = (timestamp) =>
  request(endpoint("set", BUMP_COUNTER.clockName) + `?value=${timestamp}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${BUMP_COUNTER.clockKey}`,
      "Content-Type": "application/json",
    },
  });
