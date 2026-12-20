// ==UserScript==
// @name         Save to Wired
// @namespace    Robert J. Tomsons
// @version      1.2
// @description  Chevron button on every page: opens Wired with the page link
// @match        https://*/*
// @exclude      https://77kv54nnyd-boop.github.io/wired/*
// @exclude      https://77kv54nnyd-boop.github.io/wired-preview/*
// @noframes
// @grant        none
// ==/UserScript==
(function () {
  "use strict";
  const WIRED = "https://77kv54nnyd-boop.github.io/wired/wired.html";
  if (document.getElementById("wired-save-host")) return;

  // The button lives in a closed shadow root, so the page's own CSS cannot change it.
  // It is built with DOM calls, not innerHTML: pages that send a Trusted Types policy
  // (for example YouTube) block innerHTML with a string, which would stop the script before the button is added.
  const host = document.createElement("div");
  host.id = "wired-save-host";
  const root = host.attachShadow({ mode: "closed" });

  const style = document.createElement("style");
  style.textContent =
    "button{position:fixed;right:16px;top:calc(16px + env(safe-area-inset-top, 0px));" +
    "width:52px;height:52px;padding:0;border:0;border-radius:14px;background:#f29650;color:#000;" +
    "display:grid;place-items:center;box-shadow:0 4px 14px rgba(0,0,0,0.35);cursor:pointer;z-index:2147483647}" +
    "button:active{transform:scale(0.96)}" +
    "svg{width:26px;height:26px}";

  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", "Save link to Wired");
  button.setAttribute("title", "Save link to Wired");

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.5");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M9 6l6 6-6 6");
  svg.appendChild(path);
  button.appendChild(svg);

  button.addEventListener("click", () => {
    // The page address is the link that is saved
    window.open(WIRED + "?link=" + encodeURIComponent(location.href), "_blank", "noopener");
  });
  root.append(style, button);
  document.documentElement.appendChild(host);
})();
