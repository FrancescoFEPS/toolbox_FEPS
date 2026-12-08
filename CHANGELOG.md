# Changelog

## [1.1.4] - 2026-12-08

### Changed
- **Registration list** (`registration/registration.js`): the column widths of the Word template are no longer changed. The Signature and consent columns are now set directly in `Registration_template.docx` and `Registration_template_FEPS.docx` (shorter consent text), so the code that widened the Signature column and narrowed the consent column (added in 1.1.3, and the 160% signature widening before it) is removed.
- **README**: Registration list section updated.

## [1.1.3] - 2026-12-07

### Fixed
- **Registration list** (`registration/registration.js`): the wrong column was made wider. The Word templates now have a last column with the consent sentence ("I consent that images and video sequences… (Y/N)"), where only Y or N is written, and the code widened it thinking it was the signature column. Now the **Signature** column (found by its header) gets the extra width (1984 to 4302), and the consent column is narrow (3827 to 1509, about 11% of the table), so its long header wraps on more lines. The other columns keep their width. If a template has no consent column, the signature column still grows to 160% (at most 45%) as before.
- **README**: Registration list section updated.

## [1.1.2] - 2026-12-05

### Added
- **Image resizer – Teams emoji** (`imageresizer/imageresizer.html`, `imageresizer/imageresizer.js`): new choice "Teams emoji" in step 2. It makes a small square image (64, 128 or 256 px) for a Teams custom emoji: the whole image on a transparent square, or cut to fill the square. PNG by default; WebP is switched off for an emoji (Teams accepts JPG, PNG and GIF). The file is named `<image>_emoji_<size>.png`. New FAQ entries (how to add the emoji in Teams, animated emoji).
- **PDF to image** (`pdfjpeg/pdfjpeg.html`, `pdfjpeg/pdfjpeg.js`): new "Type of image" choice: JPG (as before), PNG or WebP. The quality slider is hidden for PNG. File and zip names follow the real type (`report_p01.png`, `report_png.zip`).

### Changed
- **PDF to image** (`pdfjpeg/pdfjpeg.html`, `index.html`): the tool is renamed from "PDF to JPG" to "PDF to image" (title, texts, FAQ and home card). The folder and the file names (`pdfjpeg/`) are unchanged.
- **Home page** (`index.html`): the Image resizer card mentions Teams emoji.
- **README**: tools table, Image resizer and PDF to image sections updated.

## [1.1.1] - 2026-12-04

### Added
- **`assets/richtext.js`**: new shared helper for "formatted text". It reads a PDF with its bold, italic and links (pdf.js, loaded on demand), cleans and glues lines (words cut with a hyphen repaired, a web address cut over two lines kept whole), and copies HTML + plain text to the clipboard so that a paste in the WordPress visual editor keeps links, bold and italics. Used by PDF text cleaner and Comms templates reader.
- **PDF text cleaner** (`pdftext/pdftext.html`, `pdftext/pdftext.js`): a PDF can now be chosen or dropped instead of pasting text. The result is shown as one card per paragraph, each with its own "Copy" button, plus "Copy all the paragraphs". New option "Keep the links, the bold and the italics" (on by default). New questions in the FAQ (formatting, scanned PDF, two columns, protected PDF).
- **Comms templates reader** (`commstemplates/commstemplates.html`, `commstemplates/commstemplates.js`): bold, italic and links are now read (Word: runs, `w:hyperlink`, `HYPERLINK` fields; PDF: font names and link annotations), and the "BLURB" texts keep their formatting. Each answer has a "Copy" button that puts formatted text in the clipboard.

### Changed
- **Comms templates reader** (`commstemplates/commstemplates.html`, `commstemplates/commstemplates.js`): the wide table is replaced by one block per file, with one section per row of the template, one below the other. "not found" and "(empty)" are shown in the sections. The text of a PDF is cleaned like in the PDF text cleaner: **a word cut with a hyphen at the end of a line is now repaired** (before, the hyphen was kept, so "politi-" + "cal" gave "politi-cal"; now it gives "political", and a real "well-" + "known" gives "wellknown"). Ligatures are repaired too. "Copy the events table", "Copy the publications table" and "Download as Excel" are kept, as plain text.
- **PDF text cleaner** (`pdftext/pdftext.js`): the result is no longer a text box but a list of paragraphs (formatted when read from a PDF). Pasted text still works and gives plain paragraphs.
- **README**: structure (`assets/richtext.js`), script order, tools table and the sections of both tools updated.

## [1.0.10] - 2026-12-03

### Fixed
- **PDF to JPG** (`pdfjpeg/pdfjpeg.js`, `assets/wasm/`): images stored as JPEG 2000 (JPX) were not drawn (a PDF with a big central illustration and logos came out with blank space). pdf.js needs its decoders for them: they are now shipped in `assets/wasm/` (`openjpeg.wasm`, `qcms_bg.wasm`, `jbig2.wasm` and the two `*_nowasm_fallback.js` files, same version 6.2.108) and passed to `getDocument` with `wasmUrl` and `useWorkerFetch: true` (the second one is needed for ICC colour profiles). If the folder is not on the website, the page now shows a warning instead of silently leaving the pictures blank. The licences of the decoders are in the same folder (`LICENSE_*`).

## [1.0.9] - 2026-11-28

### Added
- **Comms templates reader** (`commstemplates/commstemplates.html`, `commstemplates/commstemplates.js`): new tool in the group "Lists and documents". Reads the filled-in events and publications comms templates (Word or PDF, several files at once) and collects every row of the template, plus the "BLURB" and "SOCIAL MEDIA KEY MESSAGES" texts under the table, except a few rows that are not needed: for events the hashtags and influencers, the comments for comms and the partners' comms contact; for publications also the added value, the key findings, the argument, the methodology and the case studies. The type comes from the file name ("template - events" / "template - publications"). Empty cells are accepted, and notes of the template that nobody replaced are treated as empty. One table per type, "Copy" for Google Sheets or Excel, and "Download as Excel" (one sheet per type). Uses `assets/jszip.min.js` and `assets/pdf.min.mjs` (already in the repository).
- **Home page** (`index.html`): new "Comms templates reader" card, in the Lists and documents group.

## [1.0.8] - 2026-11-26

### Fixed
- **Registration list** (`registration/registration.js`):
  - Loaded both `Registration_template_FEPS.docx` (default, with FEPS logo) and `Registration_template.docx` (blank header when `"No logo at all (not even FEPS)"` is checked), switching automatically between the two templates.
  - Fixed the `"Cannot read properties of null (reading 'async')"` error when building the Word document by safely resolving header, footer, and relationship XML parts inside the active `.docx` template.
  - Improved Excel/CSV file loading and manual text box parsing with clear English status messages.

## [1.0.7] - 2026-11-23

### Added
- **Nameplates – size of the names** (`nameplates/nameplates.html`, `nameplates/nameplates.js`): new choice in step 3: Normal (as in the design), Larger (25% bigger) or Much larger (50% bigger). A long name is made smaller automatically so that it stays on one line, but never below the normal size. The preview follows the choice. "Normal" gives the same file as before.

## [1.0.6] - 2026-11-23

### Added
- **PDF to JPG** (`pdfjpeg/pdfjpeg.html`, `pdfjpeg/pdfjpeg.js`): new tool in the group "Lists and documents". Turns the pages of a PDF into JPG images: all pages or chosen pages, three sharpness levels, adjustable JPG quality, preview of the first page. One page gives a JPG, several pages give a zip file.
- **pdf.js** (`assets/pdf.min.mjs`, `assets/pdf.worker.min.mjs`): pdf.js 6.2.108 (legacy build), one shared copy, loaded on demand by the tool.
- **Home page** (`index.html`): new "PDF to JPG" card, in the Lists and documents group.

## [1.0.5] - 2026-11-23

### Added
- **PDF links extractor** (`pdflinks/pdflinks.html`, `pdflinks/pdflinks.js`): new tool in the group "Newsletter and website". The user chooses a PDF and gets all its clickable links, complete even when they are cut over two lines on the page, with their page numbers, "Copy" and "Open" buttons, "Copy all the links", and an option to show each link only once. Uses `assets/pdf-lib.min.js`. Links written only as text (not clickable) are not found.
- **Home page** (`index.html`): new "PDF links extractor" card, in the Newsletter and website group.

## [1.0.4] - 2026-11-23

### Added
- **PDF text cleaner** (`pdftext/pdftext.html`, `pdftext/pdftext.js`): new tool in the group "Newsletter and website". Glues back the lines of a text copied from a PDF, keeps the real paragraphs, repairs words cut with a hyphen, turns joined letters (ﬁ, ﬂ) back into normal letters, and has a "Copy" button for WordPress.
- **Home page** (`index.html`): new "PDF text cleaner" card, in the Newsletter and website group.

## [1.0.3] - 2026-11-22

### Fixed
Fixes found while reading the code. No change to the look of any tool.

- **Excel reading** (`assets/table.js`): an empty row that Excel saves as `<row r="3"/>` no longer swallows the row after it, and skipped rows stay empty. This affects the List cleaner, the Nameplates and the Registration list.
- **Names** (`assets/people.js`): small words that belong to a surname stay with it, so "Ursula von der Leyen" gives the last name "von der Leyen" (von, van, de, de la, del, di, da, du, ter...). The first name is never swallowed.
- **Blur and hide** (`blur/blur.js`): the size of the blocks now depends on the rectangle that was drawn, not on the image. A small name on a big screenshot is now as unreadable as a big face.
- **Registration list** (`registration/registration.js`):
  - invisible control characters from Excel cells are removed before they are written in the Word file (Word would otherwise ask to repair it);
  - a person who appears twice is marked "listed more than once?" in the list, and the number is shown next to the count;
  - if a placeholder is missing in the Word template (event name, date, location, header logo, page total), a warning is shown instead of failing silently.
- **List cleaner** (`cleaner/cleaner.js`): a column is read as dates only if its title contains the word "date", "time" or "timestamp". "Candidate", "Update" or "Timeline" are no longer touched.
- **Nameplates** (`nameplates/nameplates.js`): invisible control characters are removed from names, and the PowerPoint "sections" list of a custom template is removed (the slides it listed no longer exist, so PowerPoint would ask to repair the file).
- **Add to calendar** (`calendar/calendar.js`): the links in the Sarbacane code now have `rel="noopener"`.
- **Image resizer** (`imageresizer/imageresizer.html`): the FAQ about adding formats no longer asks colleagues to edit a JavaScript file.
- **README**: `assets/people.js` added to the structure; the Registration section no longer mentions the STATUS filter (removed on purpose: people are removed by hand with "Remove"); notes updated for the changes above.

Not changed on purpose: the Sarbacane cleaner, and the size limit of the Image resizer (large images are needed for Canva).

Not done yet (ideas): `?v=` on scripts against browser cache, one shared `common.js` for the code repeated between tools, automatic tests with Playwright.

## [1.0.2] - 2026-11-21

### Added
- **`assets/gif.js`**: shared animated GIF encoder (no library): one 256-colour table (median cut) for the whole animation, optional ordered dithering, LZW, loop extension.
- **Video to GIF** (`gifmaker/gifmaker.html`, `gifmaker/gifmaker.js`): turns a part of a video into an animated GIF. Choose the start (or take it from the player), the length (up to 15 s), the width (up to 800 px) and the images per second; loop or play once; "smoother colours" option. Limited to 300 images and 60 million pixels in total.
- **Home page** (`index.html`): new "Video to GIF" card, in the Images group.

### Changed
- **Image resizer** (`imageresizer/imageresizer.html`, `imageresizer/imageresizer.js`): the input now also accepts GIF (first image only, not animated), BMP, AVIF (where the browser can read it) and SVG (drawn at least 1600 px on its long side). The result is still JPG, PNG or WebP. Messages and questions updated.

## [1.0.1] - 2026-11-20

### Added
- **Flickr link maker** (`flickr/flickr.html`, `flickr/flickr.js`): paste a link and its title, and get the code `🔗 <a href="…" rel="noreferrer nofollow">…</a>` to paste in a Flickr description. Includes a copy button and a preview of the link.
  - A link typed without `https://` gets it added; the rest of the address is kept exactly as typed.
  - The address and the title are escaped, so quotes or `&` cannot break the code.
- **Home page** (`index.html`): new "Flickr link maker" card, in the Images group.

## [1.0.0] - 2026-11-20

### Added
- **`assets/people.js`**: Shared helper to parse names and organisations from Excel or CSV files across Nameplates and Registration.
- **Nameplates – No-logo option**: Added the `"No logo at all (not even FEPS)"` checkbox in `nameplates/nameplates.html` and `nameplates/nameplates.js` to strip all images from the first slide.
- **Nameplates – Two-row logo layout**: Automatically wraps logos onto two rows when the total count (including FEPS) exceeds 5, and raised the added logo limit from 5 to 10.
- **Nameplates – Combined name column support**: Enabled Excel imports with first and last names in a single column.
- **Registration – Remove button**: Added a `Remove` button next to each participant in the list (`registration/registration.js`, `registration/registration.html`).
- **Registration – Manual paste input**: Added a text area supporting one entry per line (`First Name Last Name, Organisation`) as well as pasted Excel cells (`Name`, `Last name`, `Organisation`).

### Changed
- **Registration – Status filtering removed**: Removed status-based filtering so all imported participants are retained.
- **Registration – Name & organisation parsing**:
  - Maps `Name` or `First name` to first name, pairing with `Last name` or `Surname` when available.
  - Splits combined full-name columns by treating uppercase words as the last name (e.g., `Andreas SCHIEDER`), or falling back to the final word.
  - Supports organisation columns such as `Organisation / Job title` and `Company`, leaving the field blank when absent.
- **Registration – Word export (`Registration_template.docx`)**:
  - Formatted first and last names in bold.
  - Scaled the signature column width to **160%** of its original width, capped at **45%** of the total table width (assuming it is the last column).
  - Scaled added logos to **65%** of the FEPS logo height.
  - Replaced `"organizers"` with `"organisers"` across the document body, header, and footer.
