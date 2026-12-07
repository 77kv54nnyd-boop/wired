// Doc and FAQ pages: every section is a headline with a small triangle in front of it.
// Tapping the triangle or the headline opens or closes the text of the section. All sections start closed.
(function () {
  "use strict";
  var sections = document.querySelectorAll("section.card");
  for (var i = 0; i < sections.length; i++) {
    var sec = sections[i];
    var head = sec.querySelector("h2");
    if (!head) continue;
    var body = document.createElement("div");
    body.className = "foldBody";
    body.id = "fold" + i;
    while (head.nextSibling) body.appendChild(head.nextSibling);
    sec.appendChild(body);

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "foldBtn";
    btn.setAttribute("aria-controls", body.id);
    btn.setAttribute("aria-label", "Open or close");
    btn.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 2l6 4-6 4z" fill="currentColor"/></svg>';
    head.insertBefore(btn, head.firstChild);
    head.classList.add("foldHead");

    (function (sec, body, btn) {
      var setOpen = function (open) {
        body.hidden = !open;
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        sec.classList.toggle("open", open);
      };
      setOpen(false);
      var toggle = function () { setOpen(body.hidden); };
      btn.addEventListener("click", function (ev) { ev.stopPropagation(); toggle(); });
      sec.querySelector("h2").addEventListener("click", toggle);
    })(sec, body, btn);
  }
})();
