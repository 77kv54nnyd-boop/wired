// Wired updates page: reads feed.xml from this site and shows each update as a card.
// The feed's own "Updated the RSS feed" commits are left out, so only the changes to Wired are shown.
// Built from DOM nodes only. A description may hold HTML links (written by the feed builder): it is parsed with DOMParser, which
// runs no scripts, and only validated HTTPS links with <br> line breaks are kept. Everything else is written as plain text.
(function () {
  var list = document.getElementById("feedList");
  var status = document.getElementById("feedStatus");
  var SKIP = /Updated the RSS feed/;
  var BIDI = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

  function fail() {
    status.textContent = "The updates could not be loaded. Check the internet connection and try again.";
  }
  function childText(item, name) {
    var el = item.getElementsByTagName(name)[0];
    return el ? el.textContent : "";
  }
  function safeLink(url) {
    return window.LainUtils.safeGitHubUrl(url);
  }
  function visibleLinkLabel(label, href) {
    // Always show the actual destination host, and remove bidi controls from
    // untrusted labels so they cannot visually reorder the host annotation.
    return String(label || "").replace(BIDI, "") + " — " + new URL(href).hostname;
  }
  function dateText(pub) {
    var d = new Date(pub);
    if (isNaN(d.getTime())) return "";
    // Date and time in the reader's own time zone
    return d.toLocaleString(undefined, { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  // Copies the description into the card as nodes: validated links become real links, everything else is text.
  function appendDescription(parent, html) {
    var parsed = new DOMParser().parseFromString(html, "text/html");
    Array.prototype.forEach.call(parsed.body.childNodes, function (node) {
      var href = node.nodeName === "A" ? node.getAttribute("href") || "" : "";
      var safeHref = href ? window.LainUtils.safeWebUrl(href) : "";
      if (node.nodeName === "BR") {
        parent.appendChild(document.createElement("br"));
      } else if (safeHref) {
        var a = document.createElement("a");
        a.href = safeHref;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.title = "Opens " + new URL(safeHref).hostname;
        a.textContent = visibleLinkLabel(node.textContent, safeHref);
        parent.appendChild(a);
      } else {
        parent.appendChild(document.createTextNode(node.textContent));
      }
    });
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
          a.rel = "noopener noreferrer";
          a.title = "Opens " + new URL(link).hostname;
          a.textContent = visibleLinkLabel(childText(it, "title"), link);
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
          appendDescription(p, body);
          card.appendChild(p);
        }
        list.appendChild(card);
      });
    })
    .catch(fail);
})();
