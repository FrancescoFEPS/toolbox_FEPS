"use strict";
const $ = id => document.getElementById(id);
let pdfjs = null, files = [], nextId = 1;

/* ---------- What is NOT collected, per type of template (everything else is) ---------- */
const SHARED_OUT = [
  n => n.includes("hashtags"),                      // Relevant #hashtags & "influencers" suggestions
  n => n.includes("commsrelatedcomments"),          // Comms related comments
  n => n.includes("partnerscommscontact")           // Partners' comms contact person
];
const LEFT_OUT = {
  events: SHARED_OUT,
  publications: [
    n => n.includes("whatmakesthispublicationdifferent"),   // Added value - What makes this publication different from others?
    n => n.startsWith("keyfindings"),
    n => n.startsWith("argument"),
    n => n.startsWith("methodology"),
    n => n.startsWith("casestudies"),
    ...SHARED_OUT
  ]
};
/* Rows that are only titles of a section, and answers that are the text already written in the template. */
const SECTION_TITLES = new Set(["basics", "publicationsaddedvalueimpact"]);
const TEMPLATE_HINTS = new Set(["shutterstocklinkofthepicture", "onlyifdirectlyconnectedserieslauncheventetc"]);
/* Titles of the free-text parts under the table. */
const BLURB = /^(BLURB NEWSLETTER|BLURB WEBSITE|SOCIAL MEDIA KEY MESSAGES|Any suggestions\?)\s*:?\s*/i;
const TYPE_TITLE = { events: "Events", publications: "Publications" };
const squash = s => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
/* The type comes from the file name ("template - events" or "template - publications"); the title inside the file is the back-up. */
function typeOf(name, head) {
  for (const s of [squash(name), squash(head)]) {
    if (s.includes("templateevents") || s.includes("eventstemplate")) return "events";
    if (s.includes("templatepublications") || s.includes("publicationstemplate")) return "publications";
  }
  return null;
}
const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
function setStatus(t, k) { $("status").textContent = t; $("status").className = k || ""; }

/* ---------- Word (.docx): the first cell of a row is the label, the other cells are the answer ---------- */
const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
function paraText(p) {
  let s = "";
  const walk = n => {
    for (const c of n.childNodes) {
      if (c.nodeType !== 1) continue;
      const t = c.localName;
      if (t === "t") s += c.textContent;
      else if (t === "tab") s += " ";
      else if (t === "br" || t === "cr") s += "\n";
      else if (t === "noBreakHyphen") s += "-";
      else if (t === "pPr" || t === "del" || t === "moveFrom" || t === "delText" || t === "instrText") continue;   // deleted text (tracked changes) is not read
      else walk(c);
    }
  };
  walk(p);
  return s;
}
function cellText(tc) {
  const out = [];
  for (const p of tc.getElementsByTagNameNS(W, "p"))
    for (const l of paraText(p).replace(/[ \t\u00A0]+/g, " ").split("\n")) if (l.trim()) out.push(l.trim());
  return out.join("\n");
}
async function readDocx(buf) {
  const zip = await JSZip.loadAsync(buf), f = zip.file("word/document.xml");
  if (!f) throw new Error("docx");
  const xml = new DOMParser().parseFromString(await f.async("string"), "application/xml");
  if (xml.getElementsByTagName("parsererror").length) throw new Error("docx");
  const rows = [];
  for (const tr of xml.getElementsByTagNameNS(W, "tr")) {
    const cells = [...tr.children].filter(c => c.localName === "tc");
    if (cells.length < 2) continue;   // a row with one cell is a title of a section
    rows.push({ label: cellText(cells[0]).replace(/\n/g, " "), answer: cells.slice(1).map(cellText).filter(Boolean).join("\n") });
  }
  /* Free text under the table: "BLURB WEBSITE:", "SOCIAL MEDIA KEY MESSAGES:"... then the paragraphs that follow. */
  const body = xml.getElementsByTagNameNS(W, "body")[0];
  let cur = null;
  for (const p of body ? [...body.children].filter(c => c.localName === "p") : []) {
    const t = paraText(p).replace(/[ \t\u00A0]+/g, " ").replace(/\n/g, " ").trim(), m = BLURB.exec(t);
    if (m) { cur = { label: m[1], lines: [] }; rows.push(cur); if (t.slice(m[0].length)) cur.lines.push(t.slice(m[0].length)); }
    else if (cur && t) cur.lines.push(t);
  }
  for (const r of rows) if (r.lines) { r.answer = r.lines.join("\n"); delete r.lines; }
  const head = [...xml.getElementsByTagNameNS(W, "p")].slice(0, 6).map(paraText).join(" ");
  return { rows, head };
}

/* ---------- PDF: the table is rebuilt from the position of each piece of text ---------- */
async function lib() {
  if (!pdfjs) {
    pdfjs = await import("../assets/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("../assets/pdf.worker.min.mjs", location.href).href;
  }
  return pdfjs;
}
function joinItems(its) {
  let out = "", prev = null;
  for (const i of its) {
    if (prev && !/\s$/.test(out) && !/^\s/.test(i.s) && i.x - (prev.x + prev.w) > Math.max(1, i.h * 0.12)) out += " ";
    out += i.s; prev = i;
  }
  return out.replace(/\s+/g, " ").trim();
}
const BULLET = /^(?:[●○■▪◦‣•]\s*|[-–—*]\s+|\d+[.)]\s+)/;
/* Lines of one answer: wrapped lines are glued back, a bullet or a blank line starts a new paragraph. */
function answerText(lns) {
  const paras = []; let prev = null;
  for (const ln of lns) {
    const h = Math.max(...ln.right.map(i => i.h), 10);
    let t = ln.rightText;
    const fresh = !prev || BULLET.test(t) || (prev.p === ln.p && prev.y - ln.y > 1.45 * Math.max(h, prev.h));
    t = t.replace(/^[●○■▪◦‣]\s*/, "• ");
    if (fresh) paras.push(t);
    else {
      const last = paras[paras.length - 1];
      paras[paras.length - 1] = last + (/\p{L}-$/u.test(last) && /^\p{Ll}/u.test(t) ? "" : " ") + t;   // "well-" + "known": the hyphen is real, so it stays
    }
    prev = { p: ln.p, y: ln.y, h };
  }
  return paras.join("\n");
}
function pdfRows(items) {
  const byPage = new Map();
  for (const i of items) { if (!byPage.has(i.p)) byPage.set(i.p, []); byPage.get(i.p).push(i); }
  const lines = [];
  for (const p of [...byPage.keys()].sort((a, b) => a - b)) {
    const arr = byPage.get(p).sort((a, b) => b.y - a.y || a.x - b.x); let cur = null;
    for (const it of arr) {
      if (cur && Math.abs(cur.y - it.y) <= 3) cur.items.push(it);
      else { cur = { p, y: it.y, items: [it] }; lines.push(cur); }
    }
  }
  for (const ln of lines) ln.items.sort((a, b) => a.x - b.x);
  /* The free text under the table starts at the first title like "BLURB WEBSITE:". */
  const first = lines.findIndex(l => BLURB.test(joinItems(l.items)));
  const tableLines = first < 0 ? lines : lines.slice(0, first), tailLines = first < 0 ? [] : lines.slice(first);
  const L = Math.min(...items.filter(i => i.s.trim()).map(i => i.x));
  /* Where does the answer column start? On a line that starts in the label column, the first big gap is the border of the cell. */
  const cands = [];
  for (const ln of tableLines) {
    const its = ln.items.filter(i => i.s.trim());
    if (!its.length || its[0].x >= L + 30) continue;
    for (let k = 1; k < its.length; k++) if (its[k].x - (its[k - 1].x + its[k - 1].w) >= 7) { cands.push(its[k].x); break; }
  }
  const cut = cands.length ? Math.min(...cands) - 4 : Infinity;
  for (const ln of tableLines) {
    ln.left = ln.items.filter(i => i.x < cut); ln.right = ln.items.filter(i => i.x >= cut);
    ln.leftText = joinItems(ln.left); ln.rightText = joinItems(ln.right);
  }
  /* The labels all start at the same place (the text of the title, the introduction or the section titles starts elsewhere). */
  const starts = new Map();
  for (const ln of tableLines) { const f = ln.left.find(i => i.s.trim()); if (f) starts.set(Math.round(f.x), (starts.get(Math.round(f.x)) || 0) + 1); }
  let labelX = null, best = 0;
  for (const [k, c] of starts) if (c > best) { best = c; labelX = k; }
  const isLabel = ln => { const f = ln.left.find(i => i.s.trim()); return !!f && labelX !== null && Math.abs(f.x - labelX) <= 2.5; };
  /* A new row starts when the label column jumps down by more than one line. */
  const rows = []; let prev = null;
  for (const ln of tableLines.filter(l => l.leftText && isLabel(l))) {
    const h = Math.max(...ln.left.map(i => i.h), 10);
    if (!prev || prev.p !== ln.p || prev.y - ln.y > 1.5 * h) rows.push({ p: ln.p, y: ln.y, label: ln.leftText, right: [] });
    else rows[rows.length - 1].label += " " + ln.leftText;
    prev = ln;
  }
  for (const ln of tableLines) {
    if (!ln.rightText) continue;
    for (let k = rows.length - 1; k >= 0; k--) {
      const r = rows[k];
      if (r.p < ln.p || (r.p === ln.p && r.y + 4 >= ln.y)) { r.right.push(ln); break; }
    }
  }
  const out = rows.map(r => ({ label: r.label, answer: answerText(r.right) }));
  let cur = null;
  for (const ln of tailLines) {
    const t = joinItems(ln.items), m = BLURB.exec(t);
    if (m) { cur = { label: m[1], lines: [] }; out.push(cur); if (t.slice(m[0].length)) cur.lines.push({ p: ln.p, y: ln.y, right: ln.items, rightText: t.slice(m[0].length) }); }
    else if (cur && t) cur.lines.push({ p: ln.p, y: ln.y, right: ln.items, rightText: t });
  }
  for (const r of out) if (r.lines) { r.answer = answerText(r.lines); delete r.lines; }
  const head = lines.slice(0, 6).map(l => joinItems(l.items)).join(" ");
  return { rows: out, head };
}
async function readPdf(buf) {
  const L = await lib();
  const doc = await L.getDocument({ data: new Uint8Array(buf) }).promise, items = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p), tc = await page.getTextContent();
    for (const it of tc.items) if (typeof it.str === "string" && it.str) items.push({ p, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]) || 10, s: it.str });
    page.cleanup();
  }
  doc.loadingTask.destroy();
  if (!items.some(i => i.s.trim())) throw new Error("notext");
  return pdfRows(items);
}

/* ---------- Collecting the answers ---------- */
/* "Title Keep it short! (8 words max)" -> "Title Keep it short!" : the name of the column, without the notes of the template. */
const shortLabel = l => l.replace(/https?:\/\/\S+/g, " ").split(/ \(/)[0].replace(/\s+/g, " ").trim();
function cleanAnswer(a) {
  const t = a.trim();
  return /^[-–—]$/.test(t) || TEMPLATE_HINTS.has(squash(t)) ? "" : t;
}
function collect(type, rows) {
  const cols = [], seen = new Set();
  for (const r of rows) {
    const n = squash(r.label);
    if (!n || SECTION_TITLES.has(n) || LEFT_OUT[type].some(t => t(n))) continue;
    const name = shortLabel(r.label), key = squash(name);
    if (!key || seen.has(key)) continue;
    seen.add(key); cols.push({ key, name, value: cleanAnswer(r.answer) });
  }
  return { cols };
}
async function addFile(file) {
  const entry = { id: nextId++, name: file.name, size: file.size, type: null, error: "", cols: [] };
  files.push(entry);
  try {
    const buf = await file.arrayBuffer();
    const res = /\.docx$/i.test(file.name) ? await readDocx(buf) : /\.pdf$/i.test(file.name) || file.type === "application/pdf" ? await readPdf(buf) : (() => { throw new Error("type"); })();
    entry.type = typeOf(file.name, res.head);
    if (!entry.type) entry.error = "Not recognised: the name of the file must contain “template - events” or “template - publications”.";
    else Object.assign(entry, collect(entry.type, res.rows));
  } catch (e) {
    entry.error = e && e.name === "PasswordException" ? "This PDF is protected with a password. Remove the protection first."
      : e && e.message === "notext" ? "No text found in this PDF (it may be a scan), so it cannot be read."
      : e && e.message === "type" ? "Only Word (.docx) and PDF files can be read."
      : "This file couldn't be read. It may be damaged" + (/\.docx$/i.test(file.name) ? ", or it is an old Word file (.doc): save it as .docx first." : ".");
  }
}

/* ---------- Showing and exporting ---------- */
const ofType = t => files.filter(f => f.type === t && !f.error);
function renderFiles() {
  $("fileList").replaceChildren(...files.map(f => {
    const li = document.createElement("li");
    const nm = Object.assign(document.createElement("span"), { className: "nm2", textContent: f.name });
    const meta = Object.assign(document.createElement("span"), { className: "meta" + (f.error ? " bad" : ""), textContent: f.error || (f.type ? TYPE_TITLE[f.type] : "Reading…") });
    const rm = Object.assign(document.createElement("button"), { type: "button", className: "rm", textContent: "Remove" });
    rm.setAttribute("aria-label", "Remove " + f.name);
    rm.addEventListener("click", () => { files = files.filter(x => x !== f); refresh(); });
    li.append(nm, meta, rm); return li;
  }));
}
function columnsOf(type) {
  const cols = [], seen = new Set();
  for (const f of ofType(type)) for (const c of f.cols) if (!seen.has(c.key)) { seen.add(c.key); cols.push({ key: c.key, name: c.name }); }
  return cols;
}
function tableFor(type) {
  const list = ofType(type), cols = columnsOf(type);
  const box = document.createElement("div");
  const h = Object.assign(document.createElement("h3"), { textContent: TYPE_TITLE[type] + " (" + list.length + (list.length === 1 ? " file)" : " files)") });
  const wrap = Object.assign(document.createElement("div"), { className: "tablewrap" }), tb = document.createElement("table"), tr = document.createElement("tr");
  for (const t of ["File", ...cols.map(c => c.name)]) tr.append(Object.assign(document.createElement("th"), { textContent: t }));
  tb.append(document.createElement("thead"), document.createElement("tbody")); tb.tHead.append(tr);
  for (const f of list) {
    const row = document.createElement("tr");
    row.append(Object.assign(document.createElement("td"), { textContent: f.name, className: "fn" }));
    for (const col of cols) {
      const c = f.cols.find(x => x.key === col.key), td = document.createElement("td");
      if (!c) { td.textContent = "not found"; td.className = "nf"; } else td.textContent = c.value;
      row.append(td);
    }
    tb.tBodies[0].append(row);
  }
  wrap.append(tb); box.append(h, wrap);
  const missing = list.filter(f => cols.some(col => !f.cols.some(x => x.key === col.key)));
  if (missing.length) box.append(Object.assign(document.createElement("p"), { className: "hint error", textContent: "“not found” means the file has no row with that title (the template may have been changed): " + missing.map(f => f.name).join(", ") + "." }));
  return box;
}
function refresh() {
  renderFiles();
  const ev = ofType("events").length, pu = ofType("publications").length;
  $("results").replaceChildren(...[ev ? tableFor("events") : null, pu ? tableFor("publications") : null].filter(Boolean));
  $("empty").hidden = ev + pu > 0;
  $("copyEvents").hidden = !ev; $("copyPubs").hidden = !pu; $("copyEvents").disabled = !ev; $("copyPubs").disabled = !pu; $("dl").disabled = !(ev + pu);
  $("step1").classList.toggle("done", files.length > 0); $("step2").classList.toggle("done", ev + pu > 0); $("step3").classList.toggle("ready", ev + pu > 0);
  $("copied").textContent = "";
}
const cell = s => /["\t\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
function tableData(type) {
  const cols = columnsOf(type);
  return [["File", ...cols.map(c => c.name)], ...ofType(type).map(f => [f.name, ...cols.map(col => (f.cols.find(x => x.key === col.key) || {}).value || "")])];
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) { const t = Object.assign(document.createElement("textarea"), { value: text }); document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); }
}
/* Tab-separated, with quotes around cells that hold several lines: Google Sheets and Excel paste it into cells. */
for (const [id, type] of [["copyEvents", "events"], ["copyPubs", "publications"]])
  $(id).addEventListener("click", async () => { await copyText(tableData(type).map(r => r.map(cell).join("\t")).join("\n")); $("copied").textContent = "Copied: paste it in Google Sheets or Excel."; });

const xml = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const colName = i => { let s = ""; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
function sheetXml(data) {
  const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const c = (ci, r, v, st) => v === "" ? "" : '<c r="' + colName(ci) + r + '" s="' + st + '" t="inlineStr"><is><t xml:space="preserve">' + xml(v) + "</t></is></c>";
  const rows = data.map((r, i) => '<row r="' + (i + 1) + '">' + r.map((v, ci) => c(ci, i + 1, v, i ? 0 : 1)).join("") + "</row>").join("");
  const cols = data[0].map((_, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (i ? 45 : 34) + '" customWidth="1"/>').join("");
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet ' + NS + '><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + cols + "</cols><sheetData>" + rows + "</sheetData></worksheet>";
}
function buildXlsx(sheets) {
  const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", O = { createFolders: false };
  const zip = new JSZip(), n = sheets.length;
  zip.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    sheets.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("") + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>', O);
  zip.file("_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + REL + '/officeDocument" Target="xl/workbook.xml"/></Relationships>', O);
  zip.file("xl/workbook.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook ' + NS + ' xmlns:r="' + REL + '"><sheets>' + sheets.map((s, i) => '<sheet name="' + s.name + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join("") + "</sheets></workbook>", O);
  zip.file("xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + REL + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join("") + '<Relationship Id="rId' + (n + 1) + '" Type="' + REL + '/styles" Target="styles.xml"/></Relationships>', O);
  zip.file("xl/styles.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet ' + NS + '><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>', O);
  sheets.forEach((s, i) => zip.file("xl/worksheets/sheet" + (i + 1) + ".xml", sheetXml(s.data), O));
  return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", compression: "DEFLATE" });
}
$("dl").addEventListener("click", async () => {
  const sheets = ["events", "publications"].filter(t => ofType(t).length).map(t => ({ name: TYPE_TITLE[t], data: tableData(t) }));
  try {
    const url = URL.createObjectURL(await buildXlsx(sheets)), a = Object.assign(document.createElement("a"), { href: url, download: "comms_templates.xlsx" });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    setStatus("Done: comms_templates.xlsx downloaded.", "ok");
  } catch (e) { setStatus("Something went wrong: " + e.message, "error"); }
});

/* ---------- Loading files ---------- */
let busy = Promise.resolve();
function load(list) {
  const picked = [...list];
  if (!picked.length) return;
  busy = busy.then(async () => {
    setStatus("Reading " + picked.length + (picked.length === 1 ? " file…" : " files…"));
    for (const f of picked) { await addFile(f); refresh(); }
    const bad = files.filter(f => f.error).length;
    setStatus(bad ? bad + (bad === 1 ? " file could not be used: see the list above." : " files could not be used: see the list above.") : "", bad ? "error" : "");
  });
}
$("file").addEventListener("change", () => { load($("file").files); $("file").value = ""; });
for (const ev of ["dragenter", "dragover"]) $("drop").addEventListener(ev, e => { e.preventDefault(); $("drop").classList.add("over"); });
for (const ev of ["dragleave", "drop"]) $("drop").addEventListener(ev, e => { e.preventDefault(); $("drop").classList.remove("over"); });
$("drop").addEventListener("drop", e => load(e.dataTransfer.files));
refresh();
if (typeof module !== "undefined") module.exports = { pdfRows, collect, typeOf };
