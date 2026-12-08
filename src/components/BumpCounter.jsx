import { useCallback, useEffect, useMemo, useState } from "react";
import { BUMP_COUNTER } from "../config.js";
import {
  addBump,
  longestSit,
  removeBump,
  SIT_MAX_GAP_MS,
  SIT_WINDOW,
  subscribeCounter,
} from "../lib/bumpCounter.js";

/** "just now", "42s ago", "7m ago", "3h ago", "2d ago". */
function timeAgo(then, now) {
  const seconds = Math.round((now - then) / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

/** Gap between two bumps: "340 ms", "4.2 s", "57 s", "2 m 04 s", "1 h 12 m". */
function formatGap(ms) {
  if (ms < 1000) return `${ms} ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)} s`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  if (minutes < 60) return rest ? `${minutes} m ${String(rest).padStart(2, "0")} s` : `${minutes} m`;
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  return restMinutes ? `${hours} h ${restMinutes} m` : `${hours} h`;
}

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

/** Clock time, with the date when the bump is not from today. */
function formatTime(ms, now) {
  const time = new Date(ms).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  if (sameDay(ms, now)) return time;
  const date = new Date(ms).toLocaleDateString([], { month: "short", day: "numeric" });
  return `${date} ${time}`;
}

export default function BumpCounter() {
  const [count, setCount] = useState(null);
  const [times, setTimes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const bump = useCallback(() => {
    setTick((t) => t + 1);
    // No optimistic editing: onSnapshot echoes the local write straight away,
    // so the number moves as fast as a local bump would anyway.
    addBump().catch(() => {
      setError("Couldn't save that bump — the counter will catch up when Firestore is reachable.");
    });
  }, []);

  // Backspace takes the last bump back — the count, the log and the sits all
  // rewind, because everything is derived from `times`.
  const undo = useCallback(() => {
    setTick((t) => t + 1);
    removeBump().catch(() => {
      setError("Couldn't undo that bump — the counter will catch up when Firestore is reachable.");
    });
  }, []);

  // One live subscription does the polling, multi-tab sync and the initial read.
  useEffect(() => {
    const unsubscribe = subscribeCounter(
      (next, hasPendingWrites) => {
        setCount(next.count);
        setTimes(next.times);
        setSaving(hasPendingWrites);
        setError("");
      },
      () => setError("Lost touch with the counter — check the Firestore rules and connection."),
    );

    return unsubscribe;
  }, []);

  useEffect(() => {
    document.title = `${BUMP_COUNTER.label} — Laish Glenberg`;
  }, []);

  // Keeps "3m ago" honest without touching the network.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      const isBump = event.code === "Space" || event.key === " ";
      const isUndo = event.key === "Backspace";
      if (!isBump && !isUndo) return;
      if (event.repeat) return;

      const tag = event.target.tagName;
      if (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;

      event.preventDefault();
      if (isBump) bump();
      else undo();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bump, undo]);

  // Newest first, each with the wait since the bump before it.
  const rows = useMemo(() => {
    const newestFirst = [...times].reverse();
    return newestFirst.map((at, index) => ({
      at,
      gap: index + 1 < newestFirst.length ? at - newestFirst[index + 1] : null,
    }));
  }, [times]);

  const lastBump = times.length ? times[times.length - 1] : 0;
  const longest = useMemo(() => longestSit(times), [times]);
  const status = error ? "is-error" : saving ? "is-saving" : "";

  return (
    <main className="bump">
      <header className="bump__top">
        <a className="bump__mark" href={import.meta.env.BASE_URL}>
          Laish's Portfolio Site
        </a>
        <a className="bump__back" href={import.meta.env.BASE_URL}>
          Back to the site
        </a>
      </header>

      <section className="bump__stage">
        <div className="bump__counter">
          {longest > 0 && (
            <p className="bump__sit">
              <span className="bump__sit-label">Longest sit</span>
              <span className="bump__sit-value">{formatGap(longest)}</span>
              <span className="bump__sit-note">
                for last {SIT_WINDOW} sits (&lt;{formatGap(SIT_MAX_GAP_MS)})
              </span>
            </p>
          )}
          <h1 className="bump__label">{BUMP_COUNTER.label}</h1>
          <p key={tick} className={tick ? "bump__count is-tick" : "bump__count"}>
            {count === null ? <span className="bump__loading">Loading…</span> : count.toLocaleString()}
          </p>
          {count !== null && (
            <p className="bump__meta">
              {lastBump ? `Last bump ${timeAgo(lastBump, now)}` : "No bumps yet"}
            </p>
          )}
        </div>

        <aside className="bump__history" aria-label="Bump history">
          <h2 className="bump__history-title">Bump log</h2>
          {rows.length ? (
            <ol className="bump__history-list">
              {rows.map(({ at, gap }) => (
                <li key={at} className="bump__history-row">
                  <time className="bump__history-time" dateTime={new Date(at).toISOString()}>
                    {formatTime(at, now)}
                  </time>
                  <span className="bump__history-gap">{gap === null ? "first" : `+${formatGap(gap)}`}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="bump__history-empty">
              {count === null ? "Loading…" : "Nothing logged yet — hit space."}
            </p>
          )}
          {rows.length > 0 && (
            <p className="bump__history-note">
              Newest first · gap since the bump before it
            </p>
          )}
        </aside>
      </section>

      <footer className="bump__foot">
        <p className={`bump__status ${status}`}>
          {error || (saving ? "Saving…" : "Live count")}
        </p>
      </footer>
    </main>
  );
}
