/*
 * Lain License 1.0
 * Copyright (c) 2026 rnk4k5. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Share page: the Copy link button and the Share button (where the device has a share sheet).
(function () {
  var row = document.getElementById("shareRow");
  if (!row) return;
  var url = row.getAttribute("data-url");
  var title = row.getAttribute("data-title");
  var copy = document.getElementById("shareCopy");
  var native = document.getElementById("shareNative");
  copy.addEventListener("click", function () {
    var done = function () { copy.textContent = "Copied"; setTimeout(function () { copy.textContent = "Copy link"; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () {});
  });
  // Services that cannot take the address: the address is copied, then the service opens (paste it into a post)
  document.querySelectorAll("[data-open]").forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener("click", function () {
      window.open(btn.getAttribute("data-open"), "_blank", "noopener,noreferrer");
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { btn.textContent = "Link copied"; setTimeout(function () { btn.textContent = label; }, 1500); }, function () {});
    });
  });
  if (navigator.share) {
    native.hidden = false;
    native.addEventListener("click", function () {
      navigator.share({ title: title, url: url }).catch(function () {});
    });
  }
})();
