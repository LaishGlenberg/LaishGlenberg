import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import BumpCounter from "./components/BumpCounter.jsx";
import { isBumpRoute } from "./lib/route.js";
import "./index.css";

// /bump-counter replaces the whole poster — no nav, no reveal observers.
createRoot(document.getElementById("root")).render(
  <StrictMode>{isBumpRoute() ? <BumpCounter /> : <App />}</StrictMode>,
);
