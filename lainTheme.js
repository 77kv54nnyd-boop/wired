(function () { try {
var t = localStorage.getItem("wired_theme");
if (t === "light" || t === "dark")
document.documentElement.setAttribute("data-theme", t);
}
catch { } })();
(function () { try {
if (sessionStorage.getItem("wired_open_settings") === "1")
document.documentElement.setAttribute("data-open-settings", "");
}
catch { } })();
