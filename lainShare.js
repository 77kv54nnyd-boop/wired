/*
 * Lain License 1.0
 * Copyright (c) 2026 rnk4k5. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
(function () {
var a = document.getElementById("shareRow");
if (!a)
return;
var b = a.getAttribute("data-url");
var c = a.getAttribute("data-title");
var d = document.getElementById("shareCopy");
var e = document.getElementById("shareNative");
d.addEventListener("click", function () {
var f = function () { d.textContent = "Copied"; setTimeout(function () { d.textContent = "Copy link"; }, 1500); };
if (navigator.clipboard)
navigator.clipboard.writeText(b).then(f, function () { });
});
if (navigator.share) {
e.hidden = false;
e.addEventListener("click", function () {
navigator.share({ title: c, url: b }).catch(function () { });
});
}
})();
