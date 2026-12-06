(function () { try {
var t = localStorage.getItem("wired_theme");
if (t === "light" || t === "dark")
document.documentElement.setAttribute("data-theme", t);
}
catch { } })();
