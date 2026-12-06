(function () { try {
var a = localStorage.getItem("wired_theme");
if (a === "light" || a === "dark")
document.documentElement.setAttribute("data-theme", a);
}
catch { } })();
