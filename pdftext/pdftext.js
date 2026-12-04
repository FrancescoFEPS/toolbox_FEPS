"use strict";
const $ = id => document.getElementById(id);
const RT = RichText;

/* A line that starts like this is a list item: it always starts a new paragraph. */
const BULLET = /^(?:[•▪◦●■►‣]\s*|[-–—]\s+)/;
/* A line that ends like this can be the last line of a paragraph. */
const SENTENCE_END = /[.!?…:”"»)\]]$/;
const countLig = s => (s.match(/[\uFB00-\uFB06]/g) || []).length;

let pdf = null;   // { name, pages, blocks, lig } when a PDF was dropped; null when the pasted text is used
let paras = [];   // the result: one array of runs per paragraph

/* ---------- Reading: pasted text or a PDF -> blocks of lines ({ text, runs }) ---------- */
function textBlocks(raw, st) {
  const lines = raw.replace(/\r\n?/g, "\n").replace(/\f/g, "\n\n").split("\n").map(l => {
    st.ligatures += countLig(l);
    return RT.fixText(l).replace(/[\s\u00A0]+/g, " ").trim();
  });
  const blocks = []; let block = [];
  for (const l of lines) { if (l) block.push({ text: l, runs: [{ t: l }] }); else if (block.length) { blocks.push(block); block = []; } }
  if (block.length) blocks.push(block);
  return blocks;
}
/* The pieces of a PDF come in reading order. A new line starts when the height changes, or when the text goes back to the left. */
function pdfBlocks(pieces) {
  const rows = []; let cur = null, lig = 0;
  for (const pc of pieces) {
    if (!cur || cur.p !== pc.p || Math.abs(cur.y - pc.y) > Math.max(3, 0.6 * cur.h) || pc.x < cur.lastX - 2) { cur = { p: pc.p, y: pc.y, h: pc.h, lastX: pc.x, pieces: [] }; rows.push(cur); }
    cur.pieces.push(pc); cur.lastX = pc.x;
  }
  const fix = s => { lig += countLig(s); return RT.fixText(s); };
  const lines = rows.map(r => { const runs = RT.joinPieces(r.pieces, fix); return { p: r.p, y: r.y, runs, text: RT.plain(runs) }; }).filter(l => l.text.trim());
  /* A paragraph break is a bigger space between two lines than the usual one (or a new page, or a jump to another column). */
  const gaps = [];
  for (let k = 1; k < lines.length; k++) { const g = lines[k - 1].y - lines[k].y; if (lines[k].p === lines[k - 1].p && g > 0) gaps.push(g); }
  gaps.sort((a, b) => a - b);
  const limit = gaps.length ? gaps[Math.floor(gaps.length / 2)] * 1.4 : Infinity;
  const blocks = []; let block = [];
  lines.forEach((l, k) => {
    const g = k ? lines[k - 1].y - l.y : 0;
    if (k && (l.p !== lines[k - 1].p || g <= 0 || g > limit)) { blocks.push(block); block = []; }
    block.push(l);
  });
  if (block.length) blocks.push(block);
  return { blocks, lig };
}

/* ---------- Cleaning: blocks of lines -> paragraphs ---------- */
function assemble(blocks, opt, st) {
  const out = [];
  for (const b of blocks) {
    const max = Math.max(...b.map(l => l.text.length));
    let cur = null;
    b.forEach((l, i) => {
      if (cur && (BULLET.test(l.text) || (opt.short && SENTENCE_END.test(b[i - 1].text) && b[i - 1].text.length < 0.7 * max))) { out.push(cur); cur = null; }
      const runs = opt.style ? l.runs : [{ t: l.text }];
      if (!cur) { cur = runs.map(r => ({ ...r })); return; }
      const g = RT.glue(cur, runs, opt.hyphen);
      cur = g.runs; if (g.repaired) st.hyphens++;
      st.glued++;
    });
    if (cur) out.push(cur);
  }
  return out;
}

/* ---------- Interface ---------- */
function setStatus(t, k) { $("status").textContent = t; $("status").className = k || ""; }
function flash(btn, ok) { const t = btn.dataset.label || btn.textContent; btn.dataset.label = t; btn.textContent = ok ? "Copied" : "Copy failed"; setTimeout(() => { btn.textContent = t; }, 1500); }
const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

function renderResult() {
  $("result").replaceChildren(...paras.map((p, i) => {
    const li = document.createElement("li"), box = Object.assign(document.createElement("div"), { className: "ptext" });
    box.append(RT.toNodes(p));
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: "Copy" });
    b.setAttribute("aria-label", "Copy paragraph " + (i + 1));
    b.addEventListener("click", async () => flash(b, await RT.copyRich(RT.toHtml([p], true), RT.toText([p]))));
    li.append(box, b); return li;
  }));
}
function run() {
  const st = { ligatures: 0, hyphens: 0, glued: 0 };
  let blocks;
  if (pdf) { blocks = pdf.blocks; st.ligatures = pdf.lig; } else blocks = textBlocks($("inputText").value, st);
  const has = blocks.length > 0;
  $("step1").classList.toggle("done", has);
  $("copy").disabled = !has; $("copied").textContent = "";
  if (!has) { paras = []; $("result").replaceChildren(); $("report").replaceChildren(); $("count").textContent = ""; $("step3").classList.remove("ready"); if (!pdf) setStatus(""); return; }
  paras = assemble(blocks, { hyphen: $("oHyphen").checked, short: $("oShort").checked, style: $("oStyle").checked }, st);
  renderResult();
  $("count").textContent = plural(paras.length, "paragraph", "paragraphs");
  const items = [];
  if (pdf) items.push("Read from " + pdf.name + ": " + plural(pdf.pages, "page", "pages") + ".");
  items.push(plural(st.glued, "line was joined to the one before it.", "lines were joined to the one before them."));
  items.push(plural(paras.length, "paragraph in the result.", "paragraphs in the result."));
  if (pdf && $("oStyle").checked) {
    const all = paras.flat(), links = all.filter(r => r.href).length, bold = all.filter(r => r.b).length, ital = all.filter(r => r.i).length;
    items.push(plural(links, "link", "links") + ", " + plural(bold, "bold passage", "bold passages") + " and " + plural(ital, "italic passage", "italic passages") + " kept.");
  }
  if (st.hyphens) items.push(plural(st.hyphens, "word split with a hyphen was repaired.", "words split with a hyphen were repaired."));
  if (st.ligatures) items.push(plural(st.ligatures, "joined letter (such as ﬁ) was turned back into normal letters.", "joined letters (such as ﬁ) were turned back into normal letters."));
  $("report").replaceChildren(...items.map(t => Object.assign(document.createElement("li"), { textContent: t })));
  setStatus("Done: the text is cleaned. Read it once before you copy it.", "ok");
  $("step2").classList.add("done"); $("step3").classList.add("ready");
}

/* ---------- Loading a PDF ---------- */
function resetDrop() { $("drop").classList.remove("loaded"); $("fileMain").textContent = "Choose a PDF"; $("fileSub").textContent = "or drop it here"; }
async function loadPdf(f) {
  if (!f) return;
  setStatus("Reading the PDF…");
  try {
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") throw new Error("type");
    const { pieces, pages } = await RT.readPieces(await f.arrayBuffer());
    pdf = Object.assign({ name: f.name, pages }, pdfBlocks(pieces));
    $("inputText").value = "";
    $("fileMain").textContent = f.name; $("fileSub").textContent = "Click to change."; $("drop").classList.add("loaded");
    run();
  } catch (e) {
    setStatus(e && e.name === "PasswordException" ? "This PDF is protected with a password. Remove the protection first, then try again."
      : e && e.message === "notext" ? "No text found in this PDF (it may be a scan), so it cannot be read."
      : e && e.message === "type" ? "That file is not a PDF. Please choose a .pdf file."
      : "That file couldn't be read. It may be damaged, or your browser may be too old.", "error");
  }
}
$("file").addEventListener("change", () => { loadPdf($("file").files[0]); $("file").value = ""; });
for (const ev of ["dragenter", "dragover"]) $("drop").addEventListener(ev, e => { e.preventDefault(); $("drop").classList.add("over"); });
for (const ev of ["dragleave", "drop"]) $("drop").addEventListener(ev, e => { e.preventDefault(); $("drop").classList.remove("over"); });
$("drop").addEventListener("drop", e => loadPdf(e.dataTransfer.files[0]));

$("inputText").addEventListener("input", () => { pdf = null; resetDrop(); run(); });
for (const id of ["oHyphen", "oShort", "oStyle"]) $(id).addEventListener("change", run);
$("example").addEventListener("click", () => {
  pdf = null; resetDrop();
  $("inputText").value = "FEPS, in cooperation with Friedrich-Ebert-Stiftung Warsaw and the Amicus Europae Foundation, relaunched its Ones to Watch (O2W) programme with a meeting in Warsaw\nduring 19-21 November 2026. Bringing together promising young progressive politicians\nand representatives from across Central and Eastern Europe, the initiative provided a\nspace for political exchange and for the build-\ning of lasting networks.\n\nThe next meeting will take place in the spring.";
  run(); $("inputText").focus();
});
$("copy").addEventListener("click", async () => {
  const ok = await RT.copyRich(RT.toHtml(paras, true), RT.toText(paras, "\n\n"));
  $("copied").textContent = ok ? "Copied." : "Copy failed: select the text and copy it by hand.";
});
run();
