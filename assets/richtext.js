"use strict";
/* Shared by "PDF text cleaner" and "Comms templates reader".
   1. Reads the text of a PDF together with its bold, italic and links (needs assets/pdf.min.mjs, loaded on demand).
   2. Handles text as "runs": { t: text, b: bold, i: italic, href: link or null }. A paragraph is an array of runs.
   3. Copies formatted text (HTML + plain text) to the clipboard, ready to paste in the WordPress visual editor. */
(function () {
  const BASE = typeof document !== "undefined" && document.currentScript ? document.currentScript.src : "";
  const LIG = { "\uFB00": "ff", "\uFB01": "fi", "\uFB02": "fl", "\uFB03": "ffi", "\uFB04": "ffl", "\uFB05": "st", "\uFB06": "st" };
  const SAFE = /^(?:https?:|mailto:)/i;
  const fixText = s => String(s).replace(/\u00AD/g, "").replace(/[\uFB00-\uFB06]/g, c => LIG[c]);
  const plain = runs => runs.map(r => r.t).join("");
  const same = (a, b) => !!a.b === !!b.b && !!a.i === !!b.i && (a.href || null) === (b.href || null);

  function merge(runs) {
    const out = [];
    for (const r of runs) {
      if (!r.t) continue;
      const l = out[out.length - 1];
      if (l && same(l, r)) l.t += r.t; else out.push(r);
    }
    return out;
  }
  /* One clean line: single spaces, no space at the start or the end, no space at the edge of a link, a bold or an italic passage, equal neighbours merged. */
  function tidy(input) {
    let runs = input.map(r => ({ t: String(r.t).replace(/[\s\u00A0]+/g, " "), b: !!r.b, i: !!r.i, href: r.href && SAFE.test(r.href) ? r.href : null }));
    let sp = true;
    for (const r of runs) { if (sp && r.t.startsWith(" ")) r.t = r.t.slice(1); if (r.t) sp = r.t.endsWith(" "); }
    runs = merge(runs);
    const fin = [];
    for (const r of runs) {
      if (!r.href && !r.b && !r.i) { fin.push(r); continue; }
      const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(r.t);
      if (m[1]) fin.push({ t: m[1], b: false, i: false, href: null });
      if (m[2]) fin.push({ t: m[2], b: r.b, i: r.i, href: r.href });
      if (m[3]) fin.push({ t: m[3], b: false, i: false, href: null });
    }
    runs = merge(fin);
    if (runs.length) {
      runs[0].t = runs[0].t.replace(/^ /, "");
      const l = runs[runs.length - 1]; l.t = l.t.replace(/ $/, "");
    }
    return merge(runs);
  }
  /* Text with line breaks ("\n") -> paragraphs (arrays of runs); empty ones are dropped. */
  function paragraphs(runs) {
    const lines = [[]];
    for (const r of runs) {
      r.t.split("\n").forEach((t, k) => { if (k) lines.push([]); if (t) lines[lines.length - 1].push({ t, b: r.b, i: r.i, href: r.href }); });
    }
    return lines.map(tidy).filter(l => plain(l).trim());
  }
  /* Removes the first n characters. */
  function cut(runs, n) {
    const out = [];
    for (const r of runs) {
      if (n >= r.t.length) { n -= r.t.length; continue; }
      out.push({ t: n ? r.t.slice(n) : r.t, b: r.b, i: r.i, href: r.href }); n = 0;
    }
    return tidy(out);
  }
  /* Glues the next line to the end of a paragraph. Words cut with a hyphen are repaired; a web address cut over two lines stays whole. */
  function glue(cur, next, hyphen) {
    const a = cur.map(r => ({ ...r })), n = next.map(r => ({ ...r }));
    if (!a.length) return { runs: n, repaired: false };
    if (!n.length) return { runs: a, repaired: false };
    const last = a[a.length - 1], first = n[0];
    const link = last.href && last.href === first.href;
    let sep = " ", repaired = false;
    if (link && /[\/:@]/.test(last.t)) sep = "";
    else if (hyphen && /\p{L}-$/u.test(plain(a)) && /^\p{Ll}/u.test(first.t)) { last.t = last.t.slice(0, -1); sep = ""; repaired = true; }
    if (sep) {
      if (same(last, { b: first.b, i: first.i, href: last.href }) || link) last.t += sep;
      else a.push({ t: sep, b: false, i: false, href: null });
    }
    return { runs: tidy(a.concat(n)), repaired };
  }
  /* Pieces of one visual line -> runs. A space is added where there is a gap. */
  function joinPieces(its, fix) {
    const f = fix || fixText, runs = [];
    let prev = null, lastText = "";
    for (const it of its) {
      const s = f(it.s);
      if (prev && it.x - (prev.x + prev.w) > Math.max(1, it.h * 0.12) && !/\s$/.test(lastText) && !/^\s/.test(s))
        runs.push({ t: " ", b: prev.b, i: prev.i, href: prev.href && prev.href === it.href ? it.href : null });
      runs.push({ t: s, b: it.b, i: it.i, href: it.href || null });
      if (s) lastText = s;
      prev = it;
    }
    return tidy(runs);
  }

  /* ---------- Output: HTML, plain text, page nodes, clipboard ---------- */
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function runHtml(r) {
    let h = esc(r.t);
    if (r.i) h = "<em>" + h + "</em>";
    if (r.b) h = "<strong>" + h + "</strong>";
    if (r.href) h = '<a href="' + esc(r.href).replace(/"/g, "&quot;") + '">' + h + "</a>";
    return h;
  }
  /* One paragraph with wrap = false gives only the inside (no <p>), so it can be pasted in a title or in the middle of a sentence. */
  function toHtml(paras, wrap) {
    const inner = paras.map(p => p.map(runHtml).join(""));
    return inner.length === 1 && !wrap ? inner[0] : inner.map(h => "<p>" + h + "</p>").join("");
  }
  const toText = (paras, sep) => paras.map(plain).join(sep || "\n");
  function toNodes(runs) {
    const f = document.createDocumentFragment();
    for (const r of runs) {
      let n = document.createTextNode(r.t);
      if (r.i) { const e = document.createElement("em"); e.append(n); n = e; }
      if (r.b) { const e = document.createElement("strong"); e.append(n); n = e; }
      if (r.href) { const a = document.createElement("a"); a.href = r.href; a.title = r.href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.append(n); n = a; }
      f.append(n);
    }
    return f;
  }
  async function copyRich(html, text) {
    try {
      if (!(navigator.clipboard && window.ClipboardItem)) throw new Error("no rich clipboard");
      await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) })]);
      return true;
    } catch (e) {
      const d = document.createElement("div");
      d.innerHTML = html;   // built above from escaped text and checked links only
      d.style.cssText = "position:fixed;left:-9999px;top:0";
      document.body.appendChild(d);
      const range = document.createRange(), sel = getSelection();
      range.selectNodeContents(d); sel.removeAllRanges(); sel.addRange(range);
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (e2) {}
      sel.removeAllRanges(); d.remove();
      return ok;
    }
  }

  /* ---------- Reading a PDF: pieces of text with position, bold, italic and link ---------- */
  let pdfjs = null;
  async function lib() {
    if (!pdfjs) {
      pdfjs = await import(new URL("pdf.min.mjs", BASE).href);
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdf.worker.min.mjs", BASE).href;
    }
    return pdfjs;
  }
  /* Bold and italic come from the real name of the font in the PDF (for example "Calibri-Bold"). */
  function fontStyle(page, name) {
    let f = null;
    try { f = page.commonObjs.get(name); } catch (e) {}
    const n = f && f.name ? String(f.name) : "";
    return { b: !!(f && (f.bold || f.black)) || /bold|black|heavy/i.test(n), i: !!(f && f.italic) || /italic|oblique/i.test(n) };
  }
  let mctx = null;
  async function readPieces(buf) {
    const L = await lib();
    const doc = await L.getDocument({ data: new Uint8Array(buf) }).promise, out = [];
    if (!mctx) mctx = document.createElement("canvas").getContext("2d");
    try {
      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p), tc = await page.getTextContent();
        try { await page.getOperatorList(); } catch (e) {}   // loads the fonts, so that their real names are known
        const fonts = {};
        for (const it of tc.items) if (it.fontName && !fonts[it.fontName]) fonts[it.fontName] = fontStyle(page, it.fontName);
        let links = [];
        try {
          links = (await page.getAnnotations()).filter(a => a.subtype === "Link" && (a.url || a.unsafeUrl) && a.rect && SAFE.test(a.url || a.unsafeUrl))
            .map(a => ({ url: a.url || a.unsafeUrl, x1: Math.min(a.rect[0], a.rect[2]), y1: Math.min(a.rect[1], a.rect[3]), x2: Math.max(a.rect[0], a.rect[2]), y2: Math.max(a.rect[1], a.rect[3]) }));
        } catch (e) {}
        for (const it of tc.items) {
          if (typeof it.str !== "string" || !it.str) continue;
          const st = fonts[it.fontName] || {}, x = it.transform[4], y = it.transform[5], w = it.width || 0, h = it.height || Math.abs(it.transform[3]) || 10;
          const base = { p, y, h, b: !!st.b, i: !!st.i }, cy = y + h * 0.3;
          const hit = w ? links.filter(l => cy >= l.y1 - 1 && cy <= l.y2 + 1 && x < l.x2 && x + w > l.x1) : [];
          if (!hit.length) { out.push({ ...base, x, w, s: it.str, href: null }); continue; }
          /* A link can cover only a part of a piece of text: cut it, using the width of each letter. */
          const s = it.str, n = s.length, pos = [];
          mctx.font = (st.i ? "italic " : "") + (st.b ? "bold " : "") + "100px sans-serif";
          for (let k = 0; k <= n; k++) pos.push(mctx.measureText(s.slice(0, k)).width);
          if (!pos[n]) for (let k = 0; k <= n; k++) pos[k] = k;
          const fr = k => pos[k] / pos[n];
          const urlAt = k => { const mx = x + w * (fr(k) + fr(k + 1)) / 2, l = hit.find(l => mx >= l.x1 - 0.8 && mx <= l.x2 + 0.8); return l ? l.url : null; };
          let start = 0, cur = urlAt(0);
          for (let k = 1; k <= n; k++) {
            const u = k < n ? urlAt(k) : undefined;
            if (k === n || u !== cur) {
              out.push({ ...base, x: x + w * fr(start), w: w * (fr(k) - fr(start)), s: s.slice(start, k), href: cur });
              start = k; cur = u;
            }
          }
        }
        page.cleanup();
      }
    } finally { doc.loadingTask.destroy(); }
    if (!out.some(i => i.s.trim())) throw new Error("notext");
    return { pieces: out, pages: doc.numPages };
  }

  const api = { fixText, plain, tidy, paragraphs, cut, glue, joinPieces, toHtml, toText, toNodes, copyRich, readPieces };
  if (typeof window !== "undefined") window.RichText = api;
  if (typeof module !== "undefined") module.exports = api;
})();
