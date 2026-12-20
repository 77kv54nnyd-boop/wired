// Stats page: charts of the user's posts. It reads the posts in this browser and draws them as SVG.
// Nothing is sent to a server. Locked posts count for dates and media, but their text is not read.
(() => {
  "use strict";

  const LANG = () => window.wiredLang || "en";
  const TEXT = {
    en: { title: "Wired Stats", subtitle: "A snapshot of your writing", activity: "Your activity", rhythm: "When you write", daysShort: "Days", streakShort: "Streak", back: "Back to Wired", posts: "Posts", characters: "Characters", words: "Words", days: "Days posted", streak: "Best streak (days)", locked: "Locked", capsules: "Capsules", byMonth: "Monthly posting activity", heat: "Last 12 months", weekdays: "Posts per weekday", hours: "Posts per hour", length: "Average writing length", tags: "Top tags and mentions", media: "What you post", none: "No posts yet.", lockedNote: "Posts behind your passkey are counted, but not read here. Unlock them in Wired to see their text.", noText: "No text to read yet.", text: "Text only", photos: "Photos", videos: "Videos", sound: "Sound", pdfs: "PDFs", capsuleNote: "Capsules are not counted in the text figures until they open." },
    es: { subtitle: "Una instantánea de lo que escribes", activity: "Tu actividad", rhythm: "Cuándo escribes", daysShort: "Días", streakShort: "Racha", title: "Wired Stats", back: "Volver a Wired", posts: "Publicaciones", characters: "Caracteres", words: "Palabras", days: "Días publicados", streak: "Mejor racha (días)", locked: "Bloqueadas", capsules: "Cápsulas", byMonth: "Actividad mensual de publicaciones", heat: "Últimos 12 meses", weekdays: "Publicaciones por día de la semana", hours: "Publicaciones por hora", length: "Longitud media de escritura", tags: "Etiquetas y menciones principales", media: "Lo que publicas", none: "Aún no hay publicaciones.", lockedNote: "Las publicaciones protegidas con tu llave se cuentan, pero no se leen aquí. Desbloquéalas en Wired para ver su texto.", noText: "Aún no hay texto que leer.", text: "Solo texto", photos: "Fotos", videos: "Vídeos", sound: "Sonido", pdfs: "PDF", capsuleNote: "Las cápsulas no cuentan en las cifras de texto hasta que se abren." },
    fr: { subtitle: "Un aperçu de votre écriture", activity: "Votre activité", rhythm: "Quand vous écrivez", daysShort: "Jours", streakShort: "Série", title: "Wired Stats", back: "Retour à Wired", posts: "Publications", characters: "Caractères", words: "Mots", days: "Jours publiés", streak: "Meilleure série (jours)", locked: "Verrouillées", capsules: "Capsules", byMonth: "Activité mensuelle de publication", heat: "12 derniers mois", weekdays: "Publications par jour", hours: "Publications par heure", length: "Longueur moyenne des textes", tags: "Principaux tags et mentions", media: "Ce que vous publiez", none: "Aucune publication pour l’instant.", lockedNote: "Les publications protégées par votre clé sont comptées, mais pas lues ici. Déverrouillez-les dans Wired pour voir leur texte.", noText: "Aucun texte à lire pour l’instant.", text: "Texte seul", photos: "Photos", videos: "Vidéos", sound: "Son", pdfs: "PDF", capsuleNote: "Les capsules ne comptent pas dans les chiffres du texte avant leur ouverture." },
    de: { subtitle: "Ein Überblick über deine Texte", activity: "Deine Aktivität", rhythm: "Wann du schreibst", daysShort: "Tage", streakShort: "Serie", title: "Wired Stats", back: "Zurück zu Wired", posts: "Beiträge", characters: "Zeichen", words: "Wörter", days: "Tage mit Beiträgen", streak: "Beste Serie (Tage)", locked: "Gesperrt", capsules: "Kapseln", byMonth: "Monatliche Schreibaktivität", heat: "Letzte 12 Monate", weekdays: "Beiträge pro Wochentag", hours: "Beiträge pro Stunde", length: "Durchschnittliche Textlänge", tags: "Top-Tags und Erwähnungen", media: "Was du postest", none: "Noch keine Beiträge.", lockedNote: "Beiträge hinter deinem Passkey werden gezählt, hier aber nicht gelesen. Entsperre sie in Wired, um ihren Text zu sehen.", noText: "Noch kein Text zum Lesen.", text: "Nur Text", photos: "Fotos", videos: "Videos", sound: "Ton", pdfs: "PDFs", capsuleNote: "Kapseln zählen in den Textzahlen erst, wenn sie sich öffnen." },
    pt: { subtitle: "Um retrato da sua escrita", activity: "A sua atividade", rhythm: "Quando escreve", daysShort: "Dias", streakShort: "Sequência", title: "Wired Stats", back: "Voltar ao Wired", posts: "Publicações", characters: "Caracteres", words: "Palavras", days: "Dias com publicações", streak: "Melhor sequência (dias)", locked: "Bloqueadas", capsules: "Cápsulas", byMonth: "Atividade mensal de publicações", heat: "Últimos 12 meses", weekdays: "Publicações por dia da semana", hours: "Publicações por hora", length: "Extensão média dos textos", tags: "Principais etiquetas e menções", media: "O que publica", none: "Ainda não há publicações.", lockedNote: "As publicações protegidas pela sua chave são contadas, mas não são lidas aqui. Desbloqueie-as no Wired para ver o texto.", noText: "Ainda não há texto para ler.", text: "Só texto", photos: "Fotos", videos: "Vídeos", sound: "Som", pdfs: "PDF", capsuleNote: "As cápsulas não contam nos números de texto até abrirem." },
    nl: { subtitle: "Een momentopname van wat je schrijft", activity: "Je activiteit", rhythm: "Wanneer je schrijft", daysShort: "Dagen", streakShort: "Reeks", title: "Wired Stats", back: "Terug naar Wired", posts: "Berichten", characters: "Tekens", words: "Woorden", days: "Dagen met berichten", streak: "Beste reeks (dagen)", locked: "Vergrendeld", capsules: "Capsules", byMonth: "Maandelijkse schrijfactiviteit", heat: "Laatste 12 maanden", weekdays: "Berichten per weekdag", hours: "Berichten per uur", length: "Gemiddelde tekstlengte", tags: "Top tags en vermeldingen", media: "Wat je plaatst", none: "Nog geen berichten.", lockedNote: "Berichten achter je passkey worden geteld, maar hier niet gelezen. Ontgrendel ze in Wired om de tekst te zien.", noText: "Nog geen tekst om te lezen.", text: "Alleen tekst", photos: "Foto’s", videos: "Video’s", sound: "Geluid", pdfs: "PDF’s", capsuleNote: "Capsules tellen pas mee in de tekstcijfers als ze openen." },
  };
  const PREVIEW_TEXT = { title: "Wired Stats", byMonth: "Monthly posting activity", length: "Average writing length" };
  const S = (key) => (document.body && document.body.dataset.statsPreview === "dark" && PREVIEW_TEXT[key]) || (TEXT[LANG()] && TEXT[LANG()][key]) || TEXT.en[key] || key;
  const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
  const DB_MARK = "⁣db1:"; // the mark of a post text sealed in the database (same as wired.js)
  const CAPSULE_LINE = /^\[capsule \d{4}-\d{2}-\d{2}(?: \d{2}:\d{2})?\]\n?/;
  const TIME_TEXT = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/; // "Fri 13. Nov 2026 @ 07:59 AM"
  const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const SVG_NS = "http://www.w3.org/2000/svg";

  // ---- small helpers ----
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (date) => date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  const monthKey = (date) => date.getFullYear() + "-" + pad(date.getMonth() + 1);
  function addDays(date, count) { const copy = new Date(date); copy.setDate(copy.getDate() + count); return copy; }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function svg(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attrs || {})) node.setAttribute(name, String(value));
    return node;
  }
  function monthLabel(date) {
    return date.toLocaleDateString(DATE_LOCALES[LANG()] || "en-GB", { month: "short" });
  }

  // ---- reading the posts ----
  function parseTime(time) {
    const match = TIME_TEXT.exec(time || "");
    if (!match) return null;
    const month = MONTHS_EN.indexOf(match[2]);
    if (month < 0) return null;
    let hour = Number(match[4]) % 12;
    if (match[6] === "PM") hour += 12;
    return new Date(Number(match[3]), month, Number(match[1]), hour, Number(match[5]));
  }
  async function loadPostList() {
    let list = null;
    try { list = await LainDB.get("list", "posts"); } catch { list = null; }
    if (!Array.isArray(list)) {
      try { list = JSON.parse(localStorage.getItem("wired_chat") || "[]"); } catch { list = []; }
    }
    return Array.isArray(list) ? list : [];
  }
  function openKeyStore() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("wiredKeys", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("keys");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function readKeyStore(name) {
    const db = await openKeyStore();
    return new Promise((resolve, reject) => {
      const request = db.transaction("keys").objectStore("keys").get(name);
      request.onsuccess = () => { db.close(); resolve(request.result); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  }
  // The key of database posts is readable here only while passkey protection is off
  async function readablePostKey() {
    try {
      const mode = await readKeyStore("mode");
      if (mode && mode !== "off") return null;
      const key = await readKeyStore("capsule");
      return key || null;
    } catch { return null; }
  }
  async function decryptPostText(text, key) {
    if (!key) return null;
    try {
      const bytes = Uint8Array.from(atob(text.slice(DB_MARK.length)), (c) => c.charCodeAt(0));
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12), additionalData: new TextEncoder().encode("post"), tagLength: 128 }, key, bytes.subarray(12));
      return new TextDecoder().decode(plain);
    } catch { return null; }
  }
  // One record per post: its date, its text if it can be read here, and which media it has
  async function readRecords() {
    const list = await loadPostList();
    const key = await readablePostKey();
    const records = [];
    for (const entry of list) {
      const date = parseTime(entry.time);
      if (!date) continue;
      let text = null;
      if (typeof entry.text === "string") {
        text = entry.text.startsWith(DB_MARK) ? await decryptPostText(entry.text, key) : entry.text;
      }
      // A capsule keeps its text out of every figure, and it is counted as a capsule instead of a locked post
      const isCapsule = text !== null && CAPSULE_LINE.test(text);
      const hasText = typeof entry.text === "string" && entry.text.length > 0;
      records.push({
        date,
        text: isCapsule ? null : text,
        capsule: isCapsule,
        locked: !isCapsule && text === null && hasText,
        photo: Boolean(entry.photo), video: Boolean(entry.video), audio: Boolean(entry.audio), pdf: Boolean(entry.pdf),
      });
    }
    return records;
  }

  // ---- figures ----
  function figures(records) {
    const readable = records.filter((r) => r.text !== null);
    const characters = readable.reduce((sum, r) => sum + [...r.text].length, 0);
    const words = readable.reduce((sum, r) => sum + r.text.split(/\s+/).filter(Boolean).length, 0);
    const dayKeys = [...new Set(records.map((r) => dayKey(r.date)))].sort();
    let best = 0; let run = 0; let previous = null;
    for (const key of dayKeys) {
      const [y, m, d] = key.split("-").map(Number);
      const current = new Date(y, m - 1, d);
      run = previous && dayKey(addDays(previous, 1)) === key ? run + 1 : 1;
      best = Math.max(best, run);
      previous = current;
    }
    return {
      posts: records.length, characters, words, days: dayKeys.length, streak: best,
      locked: records.filter((r) => r.locked).length, capsules: records.filter((r) => r.capsule).length,
      readable,
    };
  }
  function monthsBack(count) {
    const months = [];
    const today = new Date();
    for (let i = count - 1; i >= 0; i--) months.push(new Date(today.getFullYear(), today.getMonth() - i, 1));
    return months;
  }
  function perMonth(records, months) {
    const counts = new Map(months.map((m) => [monthKey(m), 0]));
    for (const r of records) { const k = monthKey(r.date); if (counts.has(k)) counts.set(k, counts.get(k) + 1); }
    return months.map((m) => ({ label: monthLabel(m), value: counts.get(monthKey(m)) }));
  }
  function averageLengthPerMonth(readable, months) {
    return months.map((m) => {
      const inMonth = readable.filter((r) => monthKey(r.date) === monthKey(m));
      const total = inMonth.reduce((sum, r) => sum + [...r.text].length, 0);
      return { label: monthLabel(m), value: inMonth.length ? Math.round(total / inMonth.length) : 0 };
    });
  }
  function topTags(readable, limit) {
    const counts = new Map();
    for (const r of readable) {
      for (const m of r.text.matchAll(/(?:^|[^\p{L}\p{N}_.&\/])([#@])([\p{L}\p{N}_]{1,32})/gu)) {
        const name = m[1] + m[2].toLowerCase();
        counts.set(name, (counts.get(name) || 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([label, value]) => ({ label, value }));
  }
  function weekdayCounts(records) {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    for (const r of records) counts[(r.date.getDay() + 6) % 7]++; // Monday first
    const monday = new Date(2024, 0, 1); // a Monday, only used for the names
    return counts.map((value, index) => ({ label: addDays(monday, index).toLocaleDateString(DATE_LOCALES[LANG()] || "en-GB", { weekday: "short" }), value }));
  }
  function hourCounts(records) {
    const counts = new Array(24).fill(0);
    for (const r of records) counts[r.date.getHours()]++;
    return counts.map((value, hour) => ({ label: String(hour), value }));
  }
  function mediaMix(records) {
    const mix = { text: 0, photos: 0, videos: 0, sound: 0, pdfs: 0 };
    for (const r of records) {
      if (r.photo) mix.photos++;
      if (r.video) mix.videos++;
      if (r.audio) mix.sound++;
      if (r.pdf) mix.pdfs++;
      if (!r.photo && !r.video && !r.audio && !r.pdf) mix.text++;
    }
    return mix;
  }
  function heatCounts(records, days) {
    const counts = new Map();
    for (const r of records) { const k = dayKey(r.date); counts.set(k, (counts.get(k) || 0) + 1); }
    const today = new Date();
    const out = [];
    for (let i = days - 1; i >= 0; i--) { const d = addDays(today, -i); out.push({ date: d, value: counts.get(dayKey(d)) || 0 }); }
    return out;
  }

  // ---- drawing ----
  function barChart(items, width, height, options = {}) {
    const rawMax = Math.max(1, ...items.map((i) => i.value));
    const showAxis = Boolean(options.axis);
    const left = showAxis ? 30 : 0;
    const plotWidth = width - left;
    const targetStep = rawMax / 3;
    const stepMagnitude = Math.pow(10, Math.floor(Math.log10(targetStep)));
    const stepRatio = targetStep / stepMagnitude;
    const niceRatio = stepRatio <= 1 ? 1 : stepRatio <= 2 ? 2 : stepRatio <= 5 ? 5 : 10;
    const tickStep = options.tickStep || Math.max(1, niceRatio * stepMagnitude);
    const max = showAxis ? Math.max(tickStep * 3, Math.ceil(rawMax / tickStep) * tickStep) : rawMax;
    const slotWidth = plotWidth / items.length;
    const barWidth = Math.min(options.barWidth || slotWidth * 0.68, slotWidth * 0.82);
    const chart = svg("svg", { class: "statsChart", viewBox: "0 0 " + (width + left) + " " + (height + 19), role: "img", "aria-label": options.label || "Bar chart" });
    [0, 1, 2, 3].forEach((tick) => {
      const y = Math.round(height - height * tick / 3);
      chart.appendChild(svg("line", { class: "statsGridLine", x1: left, x2: width + left, y1: y, y2: y }));
      if (showAxis) { const label = svg("text", { class: "statsAxisLabel", x: left - 6, y: y + 4, "text-anchor": "end" }); label.textContent = String(Math.round(max * tick / 3)); chart.appendChild(label); }
    });
    chart.appendChild(svg("line", { class: "statsBaseline", x1: left, x2: width + left, y1: height, y2: height }));
    items.forEach((item, index) => {
      const h = item.value ? Math.max(2, Math.round((item.value / max) * height)) : 0;
      const x = left + index * slotWidth + (slotWidth - barWidth) / 2;
      const rect = svg("rect", { class: "statsBar" + (index === options.highlightIndex ? " statsBarCurrent" : ""), x: x.toFixed(1), y: height - h, width: Math.max(1, barWidth).toFixed(1), height: h, rx: options.rounded ? Math.min(7, barWidth / 2) : 2 });
      const title = svg("title", {}); title.textContent = item.label + ": " + item.value; rect.appendChild(title); chart.appendChild(rect);
      if (items.length <= 12 || index % 4 === 0) { const label = svg("text", { class: "statsAxisLabel", x: (x + barWidth / 2).toFixed(1), y: height + 14, "text-anchor": "middle" }); label.textContent = item.label; chart.appendChild(label); }
    });
    return chart;
  }
  function horizontalBars(items) {
    const max = Math.max(1, ...items.map((i) => i.value));
    const box = el("div", "statsTags");
    for (const item of items) {
      const row = el("div", "statsTagRow");
      const label = el("span", "statsTagLabel", item.label);
      const track = el("div", "statsTagTrack");
      const fill = el("div", "statsTagFill");
      fill.style.width = Math.round((item.value / max) * 100) + "%";
      track.appendChild(fill);
      const count = el("span", "statsTagCount", String(item.value));
      row.append(label, track, count); box.appendChild(row);
    }
    return box;
  }
  function lineChart(items, width, height) {
    const rawMax = Math.max(1, ...items.map((i) => i.value));
    const max = Math.max(2000, Math.ceil(rawMax / 1000) * 1000);
    const left = 30; const plotWidth = width - left;
    const step = plotWidth / Math.max(1, items.length - 1);
    const coords = items.map((item, index) => ({ x: left + index * step, y: height - Math.round((item.value / max) * (height - 12)) - 6, item }));
    const chart = svg("svg", { class: "statsChart", viewBox: "0 0 " + (width + left) + " " + (height + 19), role: "img", "aria-label": "Average characters per month" });
    [0, 1, 2].forEach((tick) => {
      const y = Math.round(height - height * tick / 2);
      chart.appendChild(svg("line", { class: "statsGridLine", x1: left, x2: width + left, y1: y, y2: y }));
      const label = svg("text", { class: "statsAxisLabel", x: left - 6, y: y + 4, "text-anchor": "end" });
      label.textContent = tick === 0 ? "0" : (max * tick / 2 >= 1000 ? (max * tick / 2000) + "k" : String(max * tick / 2));
      chart.appendChild(label);
    });
    chart.appendChild(svg("polyline", { class: "statsLine", points: coords.map((p) => p.x.toFixed(1) + "," + p.y).join(" ") }));
    coords.forEach(({ x, y, item }, index) => {
      const point = svg("circle", { class: "statsPoint" + (index === coords.length - 1 ? " statsPointCurrent" : ""), cx: x.toFixed(1), cy: y, r: 3.6 });
      const title = svg("title", {}); title.textContent = item.label + ": " + item.value + " characters"; point.appendChild(title); chart.appendChild(point);
      if (index % 3 === 0 || items.length <= 12) { const label = svg("text", { class: "statsAxisLabel", x: x.toFixed(1), y: height + 14, "text-anchor": "middle" }); label.textContent = item.label; chart.appendChild(label); }
    });
    return chart;
  }
  function heatmap(cells) {
    const gap = 1.5;
    const first = cells[0].date;
    const offset = (first.getDay() + 6) % 7; // Monday row
    const weeks = Math.ceil((cells.length + offset) / 7);
    // Fit the complete year into the available mobile chart width instead of
    // creating a wide SVG that forces horizontal scrolling.
    const width = 360;
    const cell = (width - (weeks - 1) * gap) / weeks;
    const height = 7 * (cell + gap);
    const chart = svg("svg", { class: "statsChart statsHeatmap", viewBox: "0 0 " + width + " " + height, role: "img", "aria-label": "Daily posting activity" });
    const max = Math.max(1, ...cells.map((c) => c.value));
    cells.forEach((c, index) => {
      const position = index + offset;
      const week = Math.floor(position / 7); const row = position % 7;
      const level = c.value === 0 ? 0 : Math.min(4, Math.ceil((c.value / max) * 4));
      const rect = svg("rect", { x: week * (cell + gap), y: row * (cell + gap), width: cell, height: cell, rx: Math.min(2, cell * 0.22) });
      rect.style.fill = level === 0 ? "var(--line)" : "var(--send)";
      if (level > 0) rect.setAttribute("fill-opacity", String(0.25 + level * 0.18));
      const title = svg("title", {}); title.textContent = dayKey(c.date) + ": " + c.value;
      rect.appendChild(title);
      chart.appendChild(rect);
    });
    return chart;
  }
  function donut(mix) {
    const entries = [[S("text"), mix.text], [S("photos"), mix.photos], [S("videos"), mix.videos], [S("sound"), mix.sound], [S("pdfs"), mix.pdfs]];
    const total = entries.reduce((sum, e) => sum + e[1], 0) || 1;
    const size = 120; const radius = 46; const circumference = 2 * Math.PI * radius;
    const wrap = el("div", "statsRow");
    const chart = svg("svg", { viewBox: "0 0 " + size + " " + size, width: 120, height: 120 });
    chart.style.width = "120px"; chart.style.height = "120px"; chart.style.flex = "0 0 auto";
    let offset = 0;
    entries.forEach(([, value], index) => {
      const length = (value / total) * circumference;
      const seg = svg("circle", { cx: 60, cy: 60, r: radius, fill: "none", "stroke-width": 16, "stroke-dasharray": length + " " + (circumference - length), "stroke-dashoffset": -offset, transform: "rotate(-90 60 60)" });
      seg.style.stroke = "var(--stats-series-" + (index + 1) + ")";
      chart.appendChild(seg);
      offset += length;
    });
    const legend = el("div", "statsLegend");
    entries.forEach(([label, value], index) => {
      const item = el("span", "");
      const swatch = el("i");
      swatch.style.background = "var(--stats-series-" + (index + 1) + ")";
      item.append(swatch, document.createTextNode(label + " " + value));
      legend.appendChild(item);
    });
    wrap.append(chart, legend);
    return wrap;
  }
  function card(title, content, note) {
    const box = el("section", "statsCard");
    box.appendChild(el("h2", "", title));
    box.appendChild(content);
    if (note) box.appendChild(el("p", "statsNote", note));
    return box;
  }
  function tile(value, label, iconName) {
    const box = el("div", "statsTile");
    if (iconName) {
      const holder = el("span", "statsTileIcon " + iconName);
      const paths = {
        posts: '<svg viewBox="0 0 36 36" aria-hidden="true"><path class="icon-paper" d="M8 3h13l8 8v22H8z"/><path class="icon-fold" d="M21 3v8h8z"/><path class="icon-lines" d="M13 17h11M13 22h11M13 27h8" fill="none" stroke-width="2" stroke-linecap="round"/></svg>',
        words: '<svg viewBox="0 0 36 36" aria-hidden="true"><text x="18" y="29" text-anchor="middle" font-family="Georgia,serif" font-size="31" font-weight="bold" fill="currentColor">T</text></svg>',
        days: '<svg viewBox="0 0 36 36" aria-hidden="true"><rect class="icon-calendar" x="4" y="6" width="28" height="27" rx="4"/><path class="icon-bindings" d="M11 3v8M25 3v8M4 14h28" fill="none" stroke-width="2.4" stroke-linecap="round"/><path class="icon-dates" d="M11 20h2M18 20h2M25 20h1M11 26h2M18 26h2" fill="none" stroke-width="2.8" stroke-linecap="round"/></svg>'
      };
      holder.innerHTML = paths[iconName];
      box.appendChild(holder);
    }
    box.append(el("b", "", String(value)), el("span", "", label));
    return box;
  }

  async function render() {
    document.getElementById("statsTitle").textContent = S("title");
    document.getElementById("statsSubtitle").textContent = S("subtitle");
    document.getElementById("statsBack").onclick = () => { location.href = "wired.html"; };
    const records = await readRecords();
    const tiles = document.getElementById("statsTiles");
    const body = document.getElementById("statsBody");
    tiles.replaceChildren(); body.replaceChildren();
    if (records.length === 0) { body.appendChild(el("p", "statsEmpty", S("none"))); return; }
    const f = figures(records);
    const primary = el("div", "statsPrimaryMetrics");
    primary.append(tile(f.posts, S("posts"), "posts"), tile(f.words, S("words"), "words"), tile(f.days, S("daysShort"), "days"));
    const secondary = el("div", "statsSecondaryMetrics");
    secondary.append(tile(f.characters, S("characters")), tile(f.streak, S("streakShort")), tile(f.locked, S("locked")));
    tiles.appendChild(el("h2", "statsActivityTitle", S("activity")));
    tiles.append(primary, secondary);

    const months = monthsBack(12);
    const monthly = perMonth(records, months);
    body.appendChild(card(S("byMonth"), barChart(monthly, 360, 132, { axis: true, highlightIndex: monthly.length - 1, barWidth: 18.5, label: S("byMonth") })));
    if (f.readable.length) body.appendChild(card(S("length"), lineChart(averageLengthPerMonth(f.readable, months), 330, 112)));

    const rhythm = el("section", "statsCard");
    rhythm.appendChild(el("h2", "", S("rhythm")));
    rhythm.appendChild(el("h3", "", S("weekdays")));
    rhythm.appendChild(barChart(weekdayCounts(records), 360, 92, { label: S("weekdays") }));
    rhythm.appendChild(el("h3", "", S("hours")));
    rhythm.appendChild(barChart(hourCounts(records), 360, 84, { label: S("hours") }));
    rhythm.appendChild(el("h3", "", S("heat")));
    rhythm.appendChild(heatmap(heatCounts(records, 364)));
    body.appendChild(rhythm);

    if (f.readable.length) {
      const tags = topTags(f.readable, 10);
      body.appendChild(card(S("tags"), tags.length ? horizontalBars(tags) : el("p", "statsNote", S("noText"))));
    }
    const notes = [];
    if (f.locked) notes.push(S("lockedNote"));
    if (f.capsules) notes.push(S("capsuleNote"));
    if (notes.length) body.appendChild(el("p", "statsNote statsNotes", notes.join(" ")));
    body.appendChild(card(S("media"), donut(mediaMix(records))));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => render().catch(() => {}));
  else render().catch(() => {});
})();
