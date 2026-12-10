// Wired updates page: reads feed.xml from this site and shows each update as a card.
// The feed's own "Updated the RSS feed" commits are left out, so only the changes to Wired are shown.
// Built with textContent only, so no text from the feed is run as markup.
(function () {
  var list = document.getElementById("feedList");
  var status = document.getElementById("feedStatus");
  var SKIP = /Updated the RSS feed/;

  function fail() {
    status.textContent = "The updates could not be loaded. Check the internet connection and try again.";
  }
  function childText(item, name) {
    var el = item.getElementsByTagName(name)[0];
    return el ? el.textContent : "";
  }
  function safeLink(url) {
    return /^https:\/\/github\.com\//.test(url) ? url : "";
  }
  function dateText(pub) {
    var d = new Date(pub);
    if (isNaN(d.getTime())) return "";
    // Date and time in the reader's own time zone
    return d.toLocaleString(undefined, { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  fetch("feed.xml", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
    .then(function (xml) {
      var doc = new DOMParser().parseFromString(xml, "application/xml");
      if (doc.getElementsByTagName("parsererror").length) throw new Error("bad feed");
      var items = Array.prototype.slice.call(doc.getElementsByTagName("item")).filter(function (it) {
        return !SKIP.test(childText(it, "title"));
      });
      if (!items.length) { status.textContent = "No updates yet."; return; }
      status.remove();
      items.forEach(function (it) {
        var card = document.createElement("section");
        card.className = "card feedItem";

        var title = document.createElement("h2");
        var link = safeLink(childText(it, "link"));
        if (link) {
          var a = document.createElement("a");
          a.href = link;
          a.target = "_blank";
          a.rel = "noopener";
          a.textContent = childText(it, "title");
          title.appendChild(a);
        } else {
          title.textContent = childText(it, "title");
        }
        card.appendChild(title);

        var meta = document.createElement("p");
        meta.className = "feedMeta";
        meta.textContent = dateText(childText(it, "pubDate"));
        card.appendChild(meta);

        var body = childText(it, "description").trim();
        if (body) {
          var p = document.createElement("p");
          p.className = "feedBody";
          p.textContent = body;
          card.appendChild(p);
        }
        list.appendChild(card);
      });
    })
    .catch(fail);
})();
