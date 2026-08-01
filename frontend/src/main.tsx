import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Clear potentially corrupted localStorage before hydration
try {
  const raw = localStorage.getItem('trainflow-state');
  if (raw) {
    JSON.parse(raw); // validate
  }
} catch {
  console.warn('[main] Corrupted trainflow-state in localStorage — clearing');
  localStorage.removeItem('trainflow-state');
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
