// Firestore-backed bump counter. Everything lives in one document:
//
//   counters/bumps = {
//     count: 42,
//     updatedAt: <Timestamp>,
//     history: [<Timestamp>, ...],   // oldest first, newest 200 kept
//   }
//
// A bump is a transaction: read the document, add one, append the time. Two tabs
// bumping at the same moment therefore serialise instead of overwriting each
// other. The page subscribes with onSnapshot, so a write shows up locally before
// the server acknowledges it and other open screens catch up on their own.
//
// Security rules must allow read + create/update on this one document — see
// AGENTS.md for the exact rule.

import { doc, onSnapshot, runTransaction, Timestamp } from "firebase/firestore";
import { BUMP_COUNTER } from "../config.js";
import { db } from "./firebase.js";

/** How many bump times the document keeps. Older ones fall off the front. */
export const HISTORY_LIMIT = 200;

/**
 * The longest sit is measured over the last 10 gaps, dropping any gap longer
 * than 10 minutes: a break that long is a walk away from the desk, not a sit,
 * and it just shrinks the sample instead of being backfilled.
 */
const SIT_WINDOW = 10;
const SIT_MAX_GAP_MS = 10 * 60 * 1000;

export { SIT_WINDOW, SIT_MAX_GAP_MS };

/**
 * Longest gap among the last `window` gaps, ignoring gaps over `maxGapMs`.
 * Returns 0 when nothing qualifies yet.
 */
export function longestSit(times, window = SIT_WINDOW, maxGapMs = SIT_MAX_GAP_MS) {
  let longest = 0;

  for (let i = times.length - 1; i > 0 && times.length - 1 - i < window; i -= 1) {
    const gap = times[i] - times[i - 1];
    if (gap <= maxGapMs && gap > longest) longest = gap;
  }

  return longest;
}

const counterRef = () => doc(db, BUMP_COUNTER.collection, BUMP_COUNTER.doc);

/** Firestore Timestamp | number | missing -> epoch ms. */
const toMillis = (value) => {
  if (typeof value?.toMillis === "function") return value.toMillis();
  return typeof value === "number" ? value : 0;
};

const readHistory = (data) =>
  (Array.isArray(data?.history) ? data.history : []).map(toMillis).filter(Boolean);

const toState = (snapshot) => {
  const data = snapshot.data() ?? {};
  return {
    count: Number(data.count) || 0,
    times: readHistory(data),
  };
};

/**
 * Watches the counter. Calls `onData({ count, times }, hasPendingWrites)` on
 * every local or remote change; `onError` fires if the listener dies (usually
 * rules or a missing database).
 */
export const subscribeCounter = (onData, onError) =>
  onSnapshot(
    counterRef(),
    (snapshot) => onData(toState(snapshot), snapshot.metadata.hasPendingWrites),
    onError,
  );

/** Adds one bump and its timestamp. Resolves once the server has them. */
export async function addBump() {
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(counterRef());
    const data = snapshot.data() ?? {};
    const now = Timestamp.now();
    const history = readHistory(data).map(Timestamp.fromMillis);

    history.push(now);
    if (history.length > HISTORY_LIMIT) history.splice(0, history.length - HISTORY_LIMIT);

    transaction.set(
      counterRef(),
      { count: (Number(data.count) || 0) + 1, updatedAt: now, history },
      { merge: true },
    );
  });
}

/** Drops the newest bump and its time, so the count and the sits rewind with it. */
export async function removeBump() {
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(counterRef());
    const data = snapshot.data() ?? {};
    const history = readHistory(data).map(Timestamp.fromMillis);

    if (!history.length) return;
    history.pop();

    transaction.set(
      counterRef(),
      { count: Math.max(0, (Number(data.count) || 0) - 1), history },
      { merge: true },
    );
  });
}
