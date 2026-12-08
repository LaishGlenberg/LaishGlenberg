import { useCallback, useEffect, useRef, useState } from "react";
import { BUMP_COUNTER } from "../config.js";
import { incrementCount, readCount } from "../lib/bumpCounter.js";

const POLL_MS = 4000;

export default function BumpCounter() {
  const [count, setCount] = useState(null);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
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
    setTick((t) => t + 1);
    setCount((current) => (current ?? 0) + 1);
    pendingRef.current += 1;
    setPending((p) => p + 1);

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
      </section>

      <footer className="bump__foot">
        <p className={`bump__status ${status}`}>
          {error || (pending ? "Saving…" : "Live count")}
        </p>
      </footer>
    </main>
  );
}
