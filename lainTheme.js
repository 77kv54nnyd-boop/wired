  // Settings: the chosen theme (light or dark) is saved in this browser. Without a choice, the device setting is used.
  (function () { try { var t = localStorage.getItem("wired_theme"); if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t); } catch { /* storage blocked: the device setting is used */ } })();
