// ==UserScript==
// @name         Save to Wired
// @namespace    rnk4k5
// @version      1.0
// @description  Chevron button on every page: opens Wired with the page link
// @match        https://*/*
// @match        http://*/*
// @exclude      https://77kv54nnyd-boop.github.io/wired/*
// @noframes
// @grant        none
// ==/UserScript==
(function () {
  "use strict";
  const WIRED = "https://77kv54nnyd-boop.github.io/wired/wired.html";
  if (document.getElementById("wired-save-host")) return;

  // The button lives in a closed shadow root, so the page's own CSS cannot change it
  const host = document.createElement("div");
  host.id = "wired-save-host";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      button {
        position: fixed;
        right: 16px;
        bottom: calc(24px + env(safe-area-inset-bottom, 0px));
        width: 52px;
        height: 52px;
        padding: 0;
        border: 0;
        border-radius: 14px;
        background: #f29650;
        color: #000;
        display: grid;
        place-items: center;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
        cursor: pointer;
        z-index: 2147483647;
      }
      button:active { transform: scale(0.96); }
      svg { width: 26px; height: 26px; }
    </style>
    <button type="button" aria-label="Save link to Wired" title="Save link to Wired">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
           stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>
    </button>`;

  root.querySelector("button").addEventListener("click", () => {
    // The page address is the link that is saved
    window.open(WIRED + "?link=" + encodeURIComponent(location.href), "_blank", "noopener");
  });
  document.documentElement.appendChild(host);
})();
