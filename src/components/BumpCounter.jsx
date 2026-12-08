import { useCallback, useEffect, useRef, useState } from "react";
import { BUMP_COUNTER } from "../config.js";
import { incrementCount, markBump, readCount, readLastBump } from "../lib/bumpCounter.js";

const POLL_MS = 4000;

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

export default function BumpCounter() {
  const [count, setCount] = useState(null);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const [lastBump, setLastBump] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const pendingRef = useRef(0);

  // While a bump is in flight the local number is ahead of the server, so reads
  // may only raise it. Once nothing is pending the server is the truth again —
  // that is what drops a bump the API refused (rate limit, flaky request).
  const reconcile = useCallback((value) => {
    setCount((current) =>
      current === null || pendingRef.current > 0 ? Math.max(current ?? value, value) : value,
    );
  }, []);

  const bump = useCallback(() => {
    const at = Date.now();
    setTick((t) => t + 1);
    setCount((current) => (current ?? 0) + 1);
    setLastBump(at);
    pendingRef.current += 1;
    setPending((p) => p + 1);

    // Fire and forget: a stamp that fails to land is corrected by the next poll.
    markBump(at).catch(() => {});

    incrementCount()
      .then((next) => {
        reconcile(next);
        setError("");
      })
      .catch(() => setError("Lost touch with the counter — bumps will sync when it's back."))
      .finally(() => {
        pendingRef.current -= 1;
        setPending((p) => p - 1);
      });
  }, [reconcile]);

  // Read once on mount, then keep two screens in step.
  useEffect(() => {
    let alive = true;

    const sync = () => {
      readCount()
        .then((next) => {
          if (!alive) return;
          reconcile(next);
          setError("");
        })
        .catch(() => alive && setError("Lost touch with the counter — bumps will sync when it's back."));

      readLastBump()
        .then((at) => alive && at > 0 && setLastBump(at))
        .catch(() => {});
    };

    sync();
    const id = setInterval(() => document.visibilityState === "visible" && sync(), POLL_MS);
    document.addEventListener("visibilitychange", sync);

    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [reconcile]);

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
      if (event.code !== "Space" && event.key !== " ") return;
      if (event.repeat) return;

      const tag = event.target.tagName;
      if (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;

      event.preventDefault();
      bump();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bump]);

  const status = error ? "is-error" : pending ? "is-saving" : "";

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
        <h1 className="bump__label">{BUMP_COUNTER.label}</h1>
        <p key={tick} className={tick ? "bump__count is-tick" : "bump__count"}>
          {count === null ? <span className="bump__loading">Loading…</span> : count.toLocaleString()}
        </p>
        {lastBump !== null && (
          <p className="bump__meta">
            {lastBump === 0 ? "No bumps yet" : `Last bump ${timeAgo(lastBump, now)}`}
          </p>
        )}
      </section>

      <footer className="bump__foot">
        <p className={`bump__status ${status}`}>
          {error || (pending ? "Saving…" : "Live count")}
        </p>
      </footer>
    </main>
  );
}
