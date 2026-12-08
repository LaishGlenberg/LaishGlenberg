import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { isBumpRoute } from "./lib/route.js";
import "./index.css";

// /bump-counter replaces the whole poster — no nav, no reveal observers. It is
// lazy because it is the only page that pulls in the Firestore SDK.
const BumpCounter = lazy(() => import("./components/BumpCounter.jsx"));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {isBumpRoute() ? (
      <Suspense fallback={null}>
        <BumpCounter />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
