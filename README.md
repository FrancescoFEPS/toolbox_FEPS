# toolbox_FEPS

Small online tools for the team. Everything runs in the browser: **nothing is uploaded anywhere**, there is no server and no build step.

See `CHANGELOG.md` for what changed and when (versions, newest first, old entries are kept as a history).

## The tools

On the home page the tools are grouped by type, with a title per group.

| Group | Tool | Folder | What it does |
|---|---|---|---|
| Events | Nameplates generator | `nameplates/` | Turns a list of names into a PowerPoint with one slide per name, ready to print as folded table nameplates. |
| Events | Registration list | `registration/` | Turns the registrations exported from the website (Excel) into the printable signature list (Word). |
| Events | Add to calendar | `calendar/` | Makes an .ics file and Google / Outlook "add to calendar" links for an event, plus ready-to-paste HTML for Sarbacane. |
| Newsletter and website | Sarbacane code cleaner | `sarbacane/` | Applies 4 fixed replacements to the raw HTML of a Sarbacane newsletter. |
| Newsletter and website | QR code maker | `qrcode/` | Turns a link into a QR code, with an optional logo in the middle, as PNG or SVG. |
| Newsletter and website | PDF text cleaner | `pdftext/` | Reads a PDF (or pasted text), glues back the broken lines and copies each paragraph for WordPress, with its links, bold and italics. |
| Newsletter and website | PDF links extractor | `pdflinks/` | Lists all the clickable links of a PDF, complete, even those cut over two lines on the page. |
| Images | Image resizer | `imageresizer/` | Crops, resizes, compresses or changes the format of an image for the website, the newsletter, social media or a Teams emoji. |
| Images | Blur and hide | `blur/` | Pixelates, blurs or blacks out parts of an image, and removes its hidden photo data. |
| Images | Video to GIF | `gifmaker/` | Turns a short part of a video into an animated GIF. |
| Images | Flickr link maker | `flickr/` | Makes the code of a 🔗 link to paste in a Flickr description. |
| Lists and documents | List cleaner | `cleaner/` | Cleans an Excel/CSV list (spaces, capitals, empty rows, duplicates, wrong emails, comparison with another list). |
| Lists and documents | PDF merge and split | `pdf/` | Merges PDFs, takes pages out of a PDF, or splits a PDF into several files. |
| Lists and documents | PDF to image | `pdfjpeg/` | Turns the pages of a PDF into JPG, PNG or WebP images (one image, or a zip with one image per page). |
| Lists and documents | Comms templates reader | `commstemplates/` | Reads the filled-in events and publications comms templates (Word or PDF) and shows the answers one section below the other, each with a Copy button that keeps links, bold and italics. |

Set aside for now: **Quote visuals** (`quotecard/`). It was removed from the repository and from the home page until a better style is found.

## Structure

```
index.html                 home page listing the tools by group (uses assets/style.css)
CHANGELOG.md               what changed, by version, newest first (old entries are kept)
assets/
  style.css                shared look (all pages)
  jszip.min.js             JSZip 3.10.1, one shared copy
  table.js                 shared reader for .xlsx / .csv files (needs JSZip)
  people.js                shared reader for people (name, last name, organisation) from a table (needs table.js)
  richtext.js              shared "formatted text" helper: reads a PDF with its bold, italic and links, cleans lines, copies HTML + text to the clipboard (needs pdf.min.mjs, loaded on demand); used by PDF text cleaner and Comms templates reader
  gif.js                   small animated GIF encoder (no library), used by Video to GIF
  pdf-lib.min.js           pdf-lib 1.17.1 (MIT), used by the PDF tool
  pdf.min.mjs              pdf.js 6.2.108, legacy build (Apache 2.0), used by PDF to image, PDF text cleaner and Comms templates reader; loaded on demand as a module
  pdf.worker.min.mjs       the worker of pdf.js (same version), loaded by pdf.min.mjs
  wasm/                    decoders of pdf.js (same version): openjpeg.wasm, qcms_bg.wasm, jbig2.wasm, the two *_nowasm_fallback.js and the LICENSE_* files; needed by PDF to image to draw JPEG 2000 images and ICC colours
  heic2any.min.js          converts iPhone photos (HEIC) to PNG, used by the Image resizer (loaded only when needed)
favicon/favicon.png
nameplates/    nameplates.html + nameplates.js      (+ Nameplates_FEPS.pptx)
registration/  registration.html + registration.js  (+ Registration_template.docx)
sarbacane/     sarbacane.html + sarbacane.js
imageresizer/  imageresizer.html + imageresizer.js
qrcode/        qrcode.html + qrcode.js  (+ logo_FEPS.png)
pdftext/       pdftext.html + pdftext.js
pdflinks/      pdflinks.html + pdflinks.js
calendar/      calendar.html + calendar.js
cleaner/       cleaner.html + cleaner.js
pdf/           pdf.html + pdf.js
pdfjpeg/       pdfjpeg.html + pdfjpeg.js
commstemplates/ commstemplates.html + commstemplates.js
blur/          blur.html + blur.js
gifmaker/      gifmaker.html + gifmaker.js
flickr/        flickr.html + flickr.js
```

Rules of the structure:

- One folder per tool: a light HTML page and one JS file. No library is pasted inside a page.
- Script order on a page: `../assets/jszip.min.js`, then `../assets/table.js` (only if the tool reads Excel/CSV), then `../assets/people.js` (only if the tool reads people: Nameplates and Registration), then the tool's own JS. Other shared files are added only where needed: `pdf-lib.min.js` (PDF), `gif.js` (Video to GIF), `richtext.js` (PDF text cleaner and Comms templates reader, just before the tool's own JS). `heic2any.min.js` is not in the page: the Image resizer loads it by itself when an iPhone photo is chosen.
- Shared look = `assets/style.css`. Only what is specific to one page goes in a small `<style>` in that page.
- No CDN and no external request: the tools work without internet once the page is loaded.
- `Nameplates_FEPS.pptx`, `Registration_template.docx` and `logo_FEPS.png` are loaded by the page with `fetch`, so they must stay in the same folder as their page.

## How each tool works

**Nameplates generator**
- The first slide of `Nameplates_FEPS.pptx` is the model: it is copied once per name and the other slides are removed. A user can choose their own .pptx instead (first slide used, same rules). The PowerPoint "sections" list of the template is removed, because the slides it lists no longer exist.
- The name replaces the text in every text box of the slide (upright and upside down), so no other text should be in a text box on that slide. Every picture on the slide is treated as a logo.
- Up to 10 extra logos (PNG or JPG) are added after the existing logos, in the order chosen, on both the upright and the upside-down copy. With more than 5 logos in total they go on two rows. "No logo at all" removes every logo, FEPS included.
- Size of the names (step 3): "Normal" keeps the font size of the template; "Larger" (x1.25) and "Much larger" (x1.5) multiply every `sz` value of the text boxes of the model slide. A long name gets the largest size that still fits on one line (90% of the slide width, measured with the font and bold of the template), but never less than the template's own size, so "Normal" changes nothing. Only sizes written in the slide are changed (a template that inherits its size from the master is not affected).
- Names: typed or pasted one per line, or loaded from an Excel/CSV file (the columns Name and Last name or Surname, or one column holding the full name; the names then fill the box and can still be edited). Leading bullets or numbers are removed, and anything after a comma, semicolon, tab or " - " (title, organisation) is ignored. Capitals are kept as typed. Invisible control characters are removed.
- "Fill in example names" fills the box with three examples. The preview on the right shows the first name, upright and upside down, and the list of slides to create.

**Sarbacane code cleaner**
- Four replacements, always the same and in the same order: `<body>` becomes a `<div>` with a transparent background; the main table background goes from #f6f1f1 to white; the closing `</body></html>` becomes `</div></html>`; a `.singlePostContent` style line (background #f6f1f1) is added at the top of the styles.
- The page shows which of the 4 were applied and which were not found. Text and images are never touched.

**Registration list**
- Input: the Excel (.xlsx) or CSV exported from the website. First row = column titles, first sheet.
- Columns: Name and Last name (or Surname), or one column with the full name. Optional: Organisation (it may also hold the job title) and Event (the event name pre-fills the form).
- Everybody in the file is listed. To leave someone out, use "Remove" next to their name in the list (the STATUS column is not used). People can also be added by hand (one per line, "Ania Skrzypek, FEPS", or cells copied from Excel). A person who appears twice is marked "listed more than once?", and the number is shown next to the count.
- Order: last name, then first name, A to Z, accents ignored. In a full-name column, small words such as "von", "van", "de la" stay with the last name.
- Output `Registration_List.docx`, built from `Registration_template.docx`: the people table (first and last name in bold; the Signature column is made wider, and the consent column, whose header is a long sentence but whose answer is only Y/N, is made narrow, so its header wraps on several lines; columns are found by their header text, "Signature" and "consent"), followed by 2 blank pages of 12 lines for guests who did not register online. The event name, date and location replace the placeholders `[EVENT NAME]`, `[DATE]` and `[LOCATION]` in the header. Extra logos (up to 5, 65% of the height of the FEPS logo) go next to the existing logo in the header. "No logo at all" is also offered. The total number of pages in the footer is an automatic field. "organizers" becomes "organisers" everywhere. If one of the placeholders or the page total is not found in the template, a warning is shown after the download.
- The template must keep: a first table whose first row is the header and second row is the blank row to copy, the three placeholders in header 2, and the hand-typed page total in footer 2.
- Invisible control characters in the cells are removed, so Word does not ask to repair the file.

**Image resizer**
- Input: JPG, PNG, WebP, GIF (first image only, not animated), BMP, AVIF (where the browser can read it), SVG (drawn at least 1600 px on its long side, so it stays sharp) and HEIC (iPhone photos, converted to PNG first by `assets/heic2any.min.js`, loaded only when needed; it needs the page to be opened from the website).
- Five modes: crop to an exact format (drag and zoom to choose what is kept), only change the size (whole image, never enlarged, width and/or height as maximums), exact format with a background added (colour or transparent), **keep the original size and change only the file type** (the width and height fields are hidden; the image is re-saved as JPG, PNG or WebP at its own size), and **Teams emoji**.
- Teams emoji: a square of 64, 128 (default) or 256 px. By default the whole image is kept on a transparent square (the "exact format, nothing cut off" logic); the box "Cut the image to fill the whole square" switches to the crop logic (drag and zoom). The file type is PNG by default (transparent); WebP is switched off for an emoji, because Teams accepts JPG, PNG and GIF only (Microsoft support page "Use custom emoji in Microsoft Teams"); a JPG gets a white background. The file is named `<image>_emoji_128x128.png`. The result is a still image (no animated GIF). Microsoft gives no size limit, only "small square images work best". Teams side: emoji menu, "Your org's emoji", + button; admins can limit uploads; not possible on Android. In the code, `rawMode()` is the choice made in step 2 and `mode()` the way the image is really treated ("pad" or "crop" for an emoji).
- Output as JPG, PNG or WebP, with a quality setting. The weight is shown before and after. When a transparent PNG is saved as JPG, the transparent parts become white. A warning appears when the image has to be enlarged.
- Ready-made formats are listed in `PRESETS` at the top of `imageresizer.js`: add or edit lines there. Sizes typed in the fields are limited to 8000 px on a side (this limit does not apply to the "keep the original size" mode). Very large images are allowed on purpose, because they are needed for Canva.

**QR code maker**
- The QR encoder is written in `qrcode.js` itself (no library): byte mode, versions 1 to 40, all four error-correction levels. With a logo the code uses level H (about 30% can be lost), without a logo level M.
- A link typed without `https://` gets it added. Links are limited to 800 characters.
- The FEPS logo (`logo_FEPS.png`, transparent PNG, loaded with `fetch` like the templates) is used by default. The user can switch to their own logo (PNG, JPG or WebP) or to no logo.
- The logo is placed in the bottom-right corner by default (or in the middle), at 10 to 25% of the code width, and two sliders ("Move up", "Sideways") fine-tune its position. By default the code squares are removed only where the visible part of the logo (plus one square around it) is, so the transparent parts of the logo are respected; "Plain square" clears a rectangle instead. A warning appears if the logo hides too much of the code.
- Colours and image size (about 500 to 4000 px) are adjustable, with a low-contrast warning.
- Output: PNG, or SVG (vector, for print, logo embedded).

**PDF text cleaner**
- Input: a PDF chosen or dropped in the page, or text pasted in the box (the two are exclusive: typing in the box forgets the PDF, choosing a PDF empties the box). Only line breaks and spaces change: the words are never touched.
- Result: one card per paragraph, each with its own "Copy" button, plus "Copy all the paragraphs". The copy is formatted: it puts HTML (`<p>`, `<strong>`, `<em>`, `<a href>`) and plain text in the clipboard (`RichText.copyRich`), so a paste in the WordPress visual editor keeps the links, bold and italics. If the browser has no rich clipboard, it falls back to selecting the HTML and `execCommand("copy")`.
- Reading a PDF (`assets/richtext.js`, pdf.js loaded on demand): the text pieces come in the reading order saved in the PDF. A new line starts when the height changes by more than 60% of the font size or when the text goes back to the left; a paragraph break is a gap between two lines larger than 1.4 times the median gap, a new page, or a jump to another column. **Bold and italic** come from the real name of the font (`page.commonObjs`, for example "Calibri-Bold", plus the bold/italic flags of pdf.js, after `getOperatorList()` has loaded the fonts). **Links** come from the link annotations of the page (`/URI` actions): a link rectangle that covers only a part of a piece of text cuts it, using the width of each letter measured on a canvas. Links other than http(s) and mailto are ignored.
- Option "Keep the links, the bold and the italics" (on by default, only matters for a PDF): untick it to get plain text.
- Pasted text has no formatting (a text box cannot keep it): it goes through the same cleaning but gives plain paragraphs.
- Lines are cleaned (spaces trimmed, double spaces removed). Inside a block, lines are glued with one space. A web address (a link whose text contains `/`, `:` or `@`) cut over two lines is glued without space and keeps its hyphen.
- A line that starts with a bullet (•, ▪, ◦, ●, ■, ►, ‣) or with a dash followed by a space always starts a new paragraph.
- Option "Repair words cut with a hyphen" (on by default): a line ending with a letter and a hyphen, followed by a line starting with a lowercase letter, is glued without the hyphen ("politi-" + "cal" gives "political"). A real hyphenated word cut at the hyphen loses it (explained on the page).
- Option "Start a new paragraph after a short line that ends a sentence" (on by default): inside a block, a line shorter than 70% of the longest line of the block and ending with . ! ? … : ” " » ) ] starts a new paragraph. It is for PDFs with no blank line between paragraphs.
- Always on: ligature characters (ﬀ ﬁ ﬂ ﬃ ﬄ ﬅ ﬆ) become normal letters, soft hyphens and form feeds are removed, non-breaking spaces become normal spaces.
- Not handled: page numbers, headers and footers read with the text (the page tells the user to delete them by hand), scanned PDFs (no text, refused with a message), password-protected PDFs (refused), PDFs whose reading order is wrong (two columns), a bold font that does not say so in its name.

**PDF links extractor**
- Uses `assets/pdf-lib.min.js` (script order: pdf-lib, then `pdflinks.js`; no JSZip). The user chooses one PDF; the page reads the link annotations of every page (`/Subtype /Link` with a `/URI` action). Such a link holds its full address in one piece, so a link printed over two lines on the page comes out complete.
- Internal links (to another page of the PDF) are ignored. Spaces and invisible characters inside an address are removed.
- Result: one row per link with the page number(s), a "Copy" button and an "Open" button (web addresses only, `rel="noopener noreferrer"`), and "Copy all the links" (one per line). "Show each link only once" (on by default) groups identical links with all their pages.
- Limit: links that are only written as text, not clickable, are not found: that would need a text reader such as pdf.js. The page then says so. The words carrying the link are not read, only the address and the page.
- Password-protected PDFs are refused with a clear message.

**Add to calendar**
- One event form: title, time zone of the event (Brussels by default), start date and time (or "All day"), optional end (empty = one hour, or one day if all day), place or online link, description and event page link.
- Times are converted from the chosen time zone to UTC with `Intl`, so summer and winter time are handled. The .ics file and the Google link use UTC times; every person then sees the event at the right time in their own calendar.
- Output: the .ics file (CRLF lines, text escaped, long lines folded), a Google Calendar link, an Outlook link for work or school accounts (outlook.office.com) and one for personal accounts (outlook.live.com), each with "Open" and "Copy the link".
- Sarbacane: the page builds a small HTML block with the links the user ticks (links open in a new tab with `rel="noopener"`). The .ics link only appears once the user pastes the address of the file after putting it online (for example in the website media library), because a newsletter cannot carry a file by itself.
- The links follow the public formats of Google and Microsoft; they should be tested with a real account when something changes on their side (in particular the Outlook links for an "All day" event, where the end date is the day after the last day).

**List cleaner**
- Reads the first sheet of an .xlsx, or a CSV (comma, semicolon or tab). The first row must hold the column titles.
- Options: remove extra spaces, remove empty rows or columns, fix capitals per column (only changes values that are all capitals or all small letters, so "McDonald" is left alone; also all lowercase / all capitals), remove rows with a wrong-looking email, remove duplicates (whole row or one chosen column, first one kept, capitals and spaces ignored), and compare with a second list (remove the people who are in it, or keep only them; the matching column must have the same title in both files).
- Excel dates read as numbers (45123) are turned back into dates in columns whose title contains the word "date", "time" or "timestamp" (so "Candidate" or "Update" are not touched).
- The list of changes is shown, with the removed rows in detail. The first 10 rows of the result are previewed.
- Output: .xlsx (written by the tool with JSZip, bold frozen header row) or .csv (UTF-8 with BOM, semicolon or comma). The original file is never changed.

**PDF merge and split**
- Uses `assets/pdf-lib.min.js`. Three actions: merge (order chosen with Up/Down), take pages out (ranges such as `1-3, 7, 10-`, in the order typed), split every N pages (zip of PDFs named `<file>_p1-2.pdf`).
- Password-protected PDFs are refused with a clear message. Pages are copied as they are (no compression); links, bookmarks and forms may be lost.

**PDF to image** (folder `pdfjpeg/`, formerly "PDF to JPG")
- Uses pdf.js (`assets/pdf.min.mjs` and `assets/pdf.worker.min.mjs`, legacy build for older browsers) to draw each page on a canvas, and JSZip for the zip file. pdf.js is a module, so `pdfjpeg.js` loads it with `import()` only when a PDF is chosen; the page must be opened from a server (like the templates), not by double-clicking the file.
- The user chooses one PDF, all pages or some pages (ranges such as `1-3, 7, 10-`), a sharpness (Screen 96, Standard 150, High 300 dpi) a type of image (JPG by default, PNG or WebP) and a quality (60 to 100%, 90 by default, hidden for PNG). The first page is shown as a preview.
- Output: one page gives `<file>_p1.<ext>`; several pages give `<file>_<ext>.zip` with `<file>_p01.<ext>`, `<file>_p02.<ext>`... (page numbers padded to the number of digits of the page total; `<ext>` is jpg, png or webp, taken from the file the browser really made: a browser that cannot save WebP gives PNG, and the page says so). Pages are always drawn on a white background, whatever the type.
- A page of more than 50 million pixels is reduced to fit in the browser, and the page tells the user. Password-protected PDFs are refused with a clear message.
- `assets/wasm/` (copied from the `wasm/` folder of pdfjs-dist, same version as pdf.js) is passed to `getDocument` as `wasmUrl`, with `useWorkerFetch: true`. Without it, JPEG 2000 (JPX) images, which many PDFs made with InDesign, Canva or Affinity use for photos and logos, are not drawn at all (blank space), and ICC colour profiles are ignored. If `assets/wasm/openjpeg.wasm` cannot be found, the page shows a warning under the file box (the pictures would otherwise be left blank without any message). Not handled: CMYK ICC profiles (would need `iccUrl` and the file `CGATS001Compat-v2-micro.icc`).
- Not shipped: the pdf.js standard fonts and CMaps. A PDF without its own fonts is drawn with similar fonts of the browser. If this becomes a problem, add the `standard_fonts` and `cmaps` folders of pdfjs-dist to `assets/` and pass `standardFontDataUrl` and `cMapUrl` to `getDocument`.

**Comms templates reader**
- Input: the filled-in "TEMPLATE - EVENTS - COMMS" and "TEMPLATE - PUBLICATIONS - COMMS" files, as Word (.docx) or PDF, several at once, mixed. The type comes from the file name (it must contain "template - events" or "template - publications": capitals, underscores and other characters do not matter, so `Copy_of_TEMPLATE_-_EVENTS_-_COMMS__1__docx.pdf` works); if the name does not say, the title inside the file ("EVENTS' TEMPLATE FOR COMMS") is used.
- What is collected: **every row of the template, except** the rows listed in `LEFT_OUT` at the top of `commstemplates.js` (a test on the label with only the letters a-z kept). Left out for events: hashtags and influencers, comms-related comments, partners' comms contact person. Left out for publications: the same three, plus added value (what makes this publication different), key findings, argument, methodology, case studies/countries. The free texts under the table ("BLURB NEWSLETTER:", "BLURB WEBSITE:", "SOCIAL MEDIA KEY MESSAGES:", "Any suggestions?") are collected too (`BLURB`). Section titles (`SECTION_TITLES`: "Basics", "Publication's added value - Impact") are not columns.
- The sections come from the labels of the rows, in the order of the template, without the notes in brackets and without web addresses ("Title Keep it short! (8 words max)" gives "Title Keep it short!"). A section is shared by the files of the same type; a file that has no such row shows "not found". Empty answers are fine ("(empty)"), and the notes of the template that nobody replaced (`TEMPLATE_HINTS`: "Shutterstock link of the picture", "Only if directly connected...", or a single dash) count as an empty answer.
- Result: one block per file (events first, then publications), and in each block one section per row, one below the other, each with a "Copy" button. The copy is formatted (`RichText.copyRich`, HTML + plain text): a paste in the WordPress visual editor keeps the links, bold and italics. A one-paragraph answer is copied without a surrounding `<p>`, so it can be pasted in a title or inside a sentence; a several-paragraph answer is copied as `<p>` paragraphs.
- Answers are kept as "runs" (text, bold, italic, link). Word: the first cell of each table row is the label, the other cells are the answer (paragraphs and line breaks become paragraphs); a row with one cell is a section title. Bold and italic come from the runs of the file (also the styles "Strong" and "Emphasis"); links come from `w:hyperlink` (addresses read in `word/_rels/document.xml.rels`), `HYPERLINK` fields and `fldSimple`. Text added with Track Changes is read, deleted text is ignored. Uses JSZip only.
- PDF: uses pdf.js through `assets/richtext.js` (loaded on demand like PDF to image). A PDF has no real table, so it is rebuilt from the position of each piece of text: the free texts start at the first "BLURB..." title; above it, on the lines that start in the label column, the first big gap (7 points or more) marks where the answer column starts; the labels are the lines that start at the most common left position; a new row starts when the label column jumps down by more than 1.5 lines; the lines of the answer column belong to the row above. Bold, italic and links are read as in PDF text cleaner. In an answer the lines are cleaned like in the PDF text cleaner: wrapped lines are glued back, a word cut with a hyphen is repaired (so "well-" + "known" gives "wellknown": this changed in 1.1.0, the hyphen used to be kept), ligatures are repaired, and a bullet, a numbered item or a blank line starts a new paragraph. Consecutive paragraphs without a blank line between them cannot be told from wrapped lines, so they are glued. A scanned PDF (no text) and a password-protected PDF are refused with a message.
- Output: "Copy the events table" / "Copy the publications table" give tab-separated plain text (cells with several lines are quoted) to paste in Google Sheets or Excel, and "Download as Excel" gives `comms_templates.xlsx` with a sheet per type (written by the tool with JSZip, wrapped text, frozen header row). These three are plain text: the formatting is only kept by the "Copy" button of each answer.
- Limits: if the templates change, check the left-out rows in `LEFT_OUT`. A PDF may be read less well than the Word file, especially if the label and answer columns are very close together, and a bold font that does not say so in its name is read as normal text.

**Blur and hide**
- Images only (JPG, PNG, WebP). The user drags rectangles on the image (mouse or finger); each is pixelated, blurred or covered with a black box. The result is a flat new image, so the hidden pixels cannot be recovered, and the original's metadata (EXIF, GPS) is not copied.
- Pixelate and blur are drawn by shrinking and enlarging the zone (no `ctx.filter`, so it also works in Safari). The size of the blocks depends on the rectangle, not on the image: its short side is cut into only a few blocks (fewer blocks at higher strength). Strength is one setting for all pixelate/blur zones.
- Rectangles can be removed one by one, undone, or all cleared. Output as PNG or JPG.
- Not done yet: PDFs (idea: render each page to an image with pdf.js, hide, rebuild).

**Video to GIF**
- Input: an MP4, MOV or WebM video that the browser can read (iPhone HEVC videos only work in Safari). The video is shown on the right with its player.
- Settings: start (in seconds, or "Start from where the video is now"), length (up to 15 s), width (100 to 800 px, never larger than the video), images per second (5, 8, 10, 15 or 20), loop or play once, and "Smoother colours" (ordered dithering, heavier file). The size and number of images are shown before creating.
- Limits, so the browser does not run out of memory: 300 images and 60 million pixels in total (width × height × images). Beyond that, the button is switched off and a message explains what to reduce.
- How it works: the page moves the video to each moment, copies the image to a canvas, then `assets/gif.js` builds the GIF: one 256-colour table (median cut) for the whole animation so colours do not flicker, LZW compression, loop extension. The GIF is shown, with its size, and downloaded as `<video>_<width>px.gif`. There is no sound.

**Flickr link maker**
- Two boxes: the link and the text of the link. The code is always `🔗 <a href="…" rel="noreferrer nofollow">text</a>`.
- A link typed without `https://` gets it added; the rest of the address is kept exactly as typed. The address and the text are escaped, so quotes or `&` cannot break the code. Extra spaces in the text are removed.
- A preview shows how the link will look; a button copies the code.

## Running it on your computer

Open the folder in a terminal and start a small local server, then open the address it shows:

```
python3 -m http.server 8000
# then open http://localhost:8000
```

Do not open the pages by double-clicking the files: the browser then blocks the loading of the PowerPoint and Word templates (and of the HEIC converter).

## Adding a tool

1. Create a folder `<tool>/` with `<tool>.html` and `<tool>.js`.
2. In the page, link `../assets/style.css`; add `../assets/jszip.min.js`, `../assets/table.js`, `../assets/people.js` (or another shared file) only if needed.
3. Follow the layout of the other tools: back link, title, one-sentence explanation, numbered steps, questions, footer saying the data stays in the browser.
4. In `index.html`, copy a whole `<a class="tool">` block into the right group (Events, Newsletter and website, Images, Lists and documents) and change the link, title and sentence. If no group fits, copy a whole `<section class="group">` to start a new one.
5. Add the tool to the table above in this README (and a section in "How each tool works"), and an entry to `CHANGELOG.md`.

## Keeping the documentation up to date

- Every change updates **`README.md`** (tables, structure, how the tool works) and **`CHANGELOG.md`**.
- `CHANGELOG.md` follows one logic: newest version first, `## [x.y.z] - date`, then `### Added`, `### Changed`, `### Fixed`, with the files in brackets. **Old entries are never deleted**: they are the history.

## Good to know

- The tools handle personal data (registrations, names): it stays in the browser tab and is gone when the page is closed. The Word and PowerPoint files created are saved on the user's computer, so they should be kept safely and deleted when no longer needed.
- JSZip 3.10.1 is MIT / GPLv3 dual licensed; its licence notice is at the top of `assets/jszip.min.js`.
- pdf.js (Mozilla) is Apache 2.0 licensed; its licence notice is at the top of `assets/pdf.min.mjs`.
