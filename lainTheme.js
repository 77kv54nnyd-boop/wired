  // Settings: the chosen theme (light or dark) is saved in this browser. Without a choice, the device setting is used.
  (function () { try { var t = localStorage.getItem("wired_theme"); if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t); } catch { /* storage blocked: the device setting is used */ } })();
  // After a language change the page reloads; Settings must be on screen from the first paint, not only after the load
  (function () { try { if (sessionStorage.getItem("wired_open_settings") === "1") document.documentElement.setAttribute("data-open-settings", ""); } catch { /* storage blocked: Settings opens after the load */ } })();
