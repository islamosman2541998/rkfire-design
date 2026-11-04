# RKFIRE Static Front-end Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a bilingual (AR/EN) static prototype of the RKFIRE website (16 pages × 2 languages) in direction C «مؤسسي نظيف», structured so it converts 1:1 to Laravel Blade later.

**Architecture:** Sources live in `src/partials/{ar,en}` and `src/pages/{ar,en}`; a dependency-free `build.js` resolves `<!-- @include -->`, page `@meta`, `{{vars}}` and active nav, writing plain HTML to `ar/` and `en/`. One `style.css` (CSS tokens + logical properties) serves both directions on top of Bootstrap RTL/LTR. Pure logic (validation, filters, i18n) lives in `rk-core.js` and is unit-tested with `node --test`; jQuery wiring lives in `main.js` and is verified in the browser.

**Tech Stack:** HTML5, Bootstrap 5.3.3, jQuery 3.7.1, Swiper 11.1.14, GLightbox 3.3.0, Bootstrap Icons 1.11.3, Almarai (self-hosted woff2), Node (built-in `node:test`, `fs`, `path` only), ffmpeg for image conversion.

**Spec:** `docs/superpowers/specs/2026-11-03-rkfire-frontend-redesign-design.md` — read it before any task; section numbers below (§) refer to it.

## Global Constraints

- Project root: `D:\laragon\www\rkfire-design`. Never edit `ar/` or `en/` by hand — they are build output.
- No npm dependencies. `package.json` has scripts only. Node built-ins only.
- All vendor libs and fonts are local under `assets/vendor/` and `assets/fonts/`. No CDN, no Google Fonts links in output HTML. Only external resource allowed in output: Google Maps iframe on `contact.html`.
- Every page exists in both `src/pages/ar/` and `src/pages/en/` with the same filename.
- Arabic: `<html lang="ar" dir="rtl">` + `bootstrap.rtl.min.css`. English: `<html lang="en" dir="ltr">` + `bootstrap.min.css`.
- `style.css` uses logical properties only (`margin-inline-*`, `padding-inline-*`, `inset-inline-*`, `border-inline-*`, `text-align: start/end`). Physical `left/right` only for directional icons, mirrored under `[dir="rtl"]`.
- Tokens exactly as spec §3.1 (`--rk-navy #1a2230`, `--rk-navy-deep #10151e`, `--rk-red #c8102e`, `--rk-red-dark #a50d26`, `--rk-text #1a2230`, `--rk-muted #5b6573`, `--rk-line #e6e8eb`, `--rk-surface #f6f7f8`, `--rk-white #ffffff`). `border-radius` 0–2px. No box-shadows.
- Forbidden (spec §3.4): gradients, glassmorphism, emoji, invented statistics, rows of 3 identical icon cards, scroll fade-up animations, generic copy.
- Company name: **ركن أجزال — RKFIRE** / **Rokn Agzal — RKFIRE**. Emails: `info@rkfire.net`, `sales@rkfire.net` (Dammam), `jed@rkfire.net` (Jeddah). Phones: Riyadh & Jeddah `+966 53 600 1427`, Dammam `+966 50 652 9642`. WhatsApp `+966 50 652 9642` → `https://wa.me/966506529642`.
- All internal links and asset paths are relative (`../assets/...`, `about.html`). No href starting with `/`, no href ending with `/` (ZIP must work over `file://`).
- Every `<img>` has `alt` (page language), `width`, `height`; `loading="lazy"` for everything below the first screen.
- Repeating items carry Laravel markers: `<!-- @foreach <entity> (<filter>) -->` … `<!-- @endforeach -->` around exactly one-or-more items with identical markup.
- Forms never submit (`preventDefault`); success message shown in page.
- Git: Task 1 runs `git init`; each task ends with a commit. (Approving this plan approves these local commits; nothing is pushed.)

## Review Focus

1. **Arabic-Indic digits in phone fields** — Saudi users often type `٠٥٠٦٥٢٩٦٤٢` or `05 0652 9642`; both must validate as a valid mobile. → Task 4 test `isSaudiMobile accepts Arabic-Indic digits and spaces`.
2. **Hostile or unknown `?product=` value** — `quote.html?product=<img onerror=…>` or a non-existent slug must leave the product field empty and never inject HTML. → Task 4 test `resolveProductParam rejects unknown and malicious slugs`.
3. **ZIP opened from disk (`file://`)** — any root-relative (`/assets`) or folder-style (`products/`) link silently breaks. → Task 2 test `checkHtml flags root-relative and folder-style links`.
4. **Language switch on every page** — clicking EN/ع on any page must land on the same page in the other language, never a 404. → Task 1 test `buildAll fails when a page exists in only one language`.
5. **Filters that match nothing** — combining city + system with no match must show the localized "no results" message, not an empty grid. → Task 4 test `matchesFilters` cases + Task 10 browser step.

---

### Task 1: Scaffold + `build.js`

**Files:**
- Create: `package.json`, `.gitignore`, `build.js`, `tests/build.test.js`, `tests/fixtures/src/partials/{ar,en}/{head,nav}.html`, `tests/fixtures/src/pages/{ar,en}/index.html`, `index.html`

**Interfaces:**
- Produces (exported from `build.js` via `module.exports`, CLI runs only when `require.main === module`):
  - `parseMeta(html: string, file: string) -> { meta: object, body: string }` — first line must be `<!-- @meta {...} -->`; throws `Error("Missing @meta in <file>")` or `Error("Invalid @meta JSON in <file>")`. Required meta keys: `title`, `description`, `nav` (nav may be `""`).
  - `resolveIncludes(html: string, lang: 'ar'|'en', partialsDir: string, depth = 0) -> string` — replaces `<!-- @include name -->` with `partialsDir/<lang>/<name>.html`, recursive; throws `Error("Missing partial: <name> (<lang>)")`, and `Error("Include depth exceeded")` past depth 5.
  - `renderVars(html: string, vars: object) -> string` — replaces `{{key}}`; throws `Error("Unknown variable {{key}}")` for keys not in `vars`.
  - `markActiveNav(html: string, nav: string) -> string` — on every opening tag with `data-nav="<nav>"`, appends `active` to its `class` (creating the attribute if absent) and adds `aria-current="page"`. No-op when `nav === ""`.
  - `pageVars(lang, page, meta) -> object` — `{extraCss:'', extraJs:'', breadcrumb:'', jsonld:'', ...meta, lang, dir: lang==='ar'?'rtl':'ltr', page, altLang: other lang code, altLangUrl: '../<other>/<page>', bootstrapCss: '../assets/vendor/bootstrap/bootstrap' + (ar ? '.rtl' : '') + '.min.css'}`.
  - `buildAll({ root: string }) -> { written: string[] }` — builds every `src/pages/{ar,en}/*.html` into `<root>/{ar,en}/`; throws `Error('Page "<file>" missing in <lang>')` on language parity mismatch, before writing anything.
  - CLI: `node build.js` (build), `node build.js --watch` (rebuild on change in `src/` via `fs.watch` recursive, debounce 150ms), `node build.js --check` (build then run `tools/check.js`, Task 2).

- [ ] **Step 1:** `git init` in project root. `.gitignore`: `.superpowers/`, `node_modules/`, `*.zip`, `tmp/`.
- [ ] **Step 2:** `package.json` — `{"name":"rkfire-design","private":true,"scripts":{"build":"node build.js","watch":"node build.js --watch","check":"node build.js --check","test":"node --test tests/"}}`.
- [ ] **Step 3: Write failing tests** in `tests/build.test.js` using `node:test` + `node:assert/strict`, building fixtures into `os.tmpdir()`:
  - `parseMeta returns meta and body` → `{title:'T',description:'D',nav:'home'}`, body without the meta line.
  - `parseMeta throws on missing or invalid meta` → messages exactly as above.
  - `resolveIncludes inlines nested partials` (fixture `head` includes `nav`).
  - `resolveIncludes throws on missing partial` → `"Missing partial: nope (ar)"`.
  - `resolveIncludes stops self-including partial` → `"Include depth exceeded"`.
  - `renderVars replaces known and throws on unknown`.
  - `markActiveNav adds active and aria-current` — `<a class="nav-link" data-nav="about">` → `<a class="nav-link active" data-nav="about" aria-current="page">`; tag without class gets `class="active"`; other `data-nav` untouched.
  - `pageVars computes direction and alternate url` — `pageVars('ar','about.html',{})` → `dir:'rtl'`, `altLangUrl:'../en/about.html'`, bootstrapCss ends `bootstrap.rtl.min.css`, `extraCss:''`; `en` mirrors; a meta `extraCss` overrides the default.
  - `buildAll fails when a page exists in only one language` → `'Page "only-ar.html" missing in en'`, and no output dir created.
  - `buildAll writes both languages` → `ar/index.html` contains `dir="rtl"`, no `<!-- @include`, no `{{`.
- [ ] **Step 4:** Run `npm test` → FAIL (`Cannot find module '../build.js'`).
- [ ] **Step 5:** Implement `build.js` per Interfaces. Order in `buildPage`: parseMeta → resolveIncludes → renderVars → markActiveNav.
- [ ] **Step 6:** Run `npm test` → all PASS.
- [ ] **Step 7:** Root `index.html`: `<meta http-equiv="refresh" content="0; url=ar/index.html">` + `<link rel="canonical" href="ar/index.html">` + visible fallback link.
- [ ] **Step 8:** Commit `feat: scaffold project and build script`.

---

### Task 2: `tools/check.js` (output validator)

**Files:**
- Create: `tools/check.js`, `tests/check.test.js`

**Interfaces:**
- Consumes: output folders from Task 1; `build.js --check` calls `runCheck(root)`.
- Produces (exported):
  - `checkHtml(html: string, file: string) -> string[]` — one message per problem, format `"<file>: <problem>"`. Rules: exactly one `<h1>`; non-empty `<title>`; non-empty `meta[name=description]`; `<html>` has `lang` and `dir`; every `<img>` has `alt`, `width`, `height`; no internal `href`/`src` starting with `/` or ending with `/` (external = starts with `http`, `mailto:`, `tel:`, `#`, `https://wa.me`); no `{{` and no `<!-- @include` left; no `fonts.googleapis.com` / `cdn.` URLs.
  - `checkLinks(file: string, html: string, root: string) -> string[]` — each internal `href`/`src` (query/hash stripped) resolves to an existing file.
  - `checkUnique(pages: {file, lang, title, description}[]) -> string[]` — duplicate title or description within one language.
  - `runCheck(root: string) -> number` — prints all problems, returns count; CLI `node tools/check.js` exits 1 if count > 0, prints `✓ N files OK` otherwise.

- [ ] **Step 1: Write failing tests** in `tests/check.test.js`:
  - `checkHtml passes a valid page` → `[]`.
  - `checkHtml flags root-relative and folder-style links` — `href="/assets/x.css"` and `href="products/"` each produce one message.
  - `checkHtml flags missing alt/width/height and multiple h1`.
  - `checkHtml flags leftover template syntax and CDN urls`.
  - `checkLinks flags missing target and ignores query/hash` — `quote.html?product=x#top` resolves to `quote.html`.
  - `checkUnique flags duplicate titles per language only` — same title in ar and en is fine.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement with regex/string parsing (no DOM library).
- [ ] **Step 4:** `npm test` → PASS. Wire `--check` in `build.js`.
- [ ] **Step 5:** Commit `feat: add output checker`.

---

### Task 3: Vendors, fonts, tokens, base CSS, styleguide

**Files:**
- Create: `assets/vendor/bootstrap/{bootstrap.min.css,bootstrap.rtl.min.css,bootstrap.bundle.min.js}`, `assets/vendor/jquery/jquery.min.js`, `assets/vendor/swiper/{swiper-bundle.min.css,swiper-bundle.min.js}`, `assets/vendor/glightbox/{glightbox.min.css,glightbox.min.js}`, `assets/vendor/bootstrap-icons/{bootstrap-icons.min.css,fonts/*}`, `assets/fonts/almarai-{400,700,800}.woff2`, `assets/css/style.css`, `styleguide.html`, `DESIGN.md`

**Interfaces:**
- Produces CSS classes used by all later tasks (names fixed):
  - Layout: `.rk-section`, `.rk-section--surface`, `.rk-section--navy`, `.rk-eyebrow`, `.rk-h2`
  - Buttons: `.btn-rk` (red solid), `.btn-rk-outline`, `.rk-link-arrow` (red text link with direction-aware arrow)
  - Header: `.rk-topbar`, `.rk-header`, `.rk-header.is-scrolled`, `.rk-nav`, `.rk-lang`
  - `.rk-page-header` (navy band + `.breadcrumb`)
  - Cards: `.rk-product-card` (`__media`, `__body`, `__specs`), `.rk-project-card`, `.rk-spec-chip`, `.rk-badge-cert`
  - Home: `.rk-hero` (`__text`, `__media` with 6px `border-inline-start` red), `.rk-brands`, `.rk-systems` (`__tabs`, `__panel`), `.rk-steps`, `.rk-maint`
  - Forms: `.rk-form`, `.rk-field-error`, `.rk-wizard`, `.rk-wizard__steps`, `.rk-form-success`
  - Misc: `.rk-spec-table`, `.rk-quote-cta`, `.rk-footer`, `.rk-wa` (fixed WhatsApp, `inset-inline-start: 1rem; inset-block-end: 1rem`), `.rk-skip`, `.rk-empty` (no-results)

- [ ] **Step 1:** Download exact versions from `https://cdn.jsdelivr.net/npm/<pkg>@<ver>/dist/...` (bootstrap@5.3.3, jquery@3.7.1, swiper@11.1.14, glightbox@3.3.0, bootstrap-icons@1.11.3) into the paths above. Almarai woff2 (Arabic + Latin subsets, weights 400/700/800) from Google Fonts' CSS API, saved locally.
- [ ] **Step 2:** `style.css`: `@font-face` ×3 (`font-display: swap`); `:root` tokens (Global Constraints) + Bootstrap mapping (`--bs-primary`, `--bs-primary-rgb: 200,16,46`, `--bs-body-color`, `--bs-border-color`, `--bs-body-font-family`, `--bs-border-radius: 2px` and its sm/lg variants to `0`/`2px`); type scale from spec §3.2 (`clamp` values verbatim, body line-height 1.8); `.container` max 1200px; section spacing `clamp(3rem, 6vw, 5.5rem)`; `:focus-visible` 2px `--rk-red` outline offset 2px; all classes from Interfaces.
- [ ] **Step 3:** `styleguide.html` (standalone, `dir="rtl"`, links `assets/...` directly): swatches, type scale, buttons, chips, badges, one product card, form field + error, spec table.
- [ ] **Step 4:** Verify: open `http://rkfire-design.test/styleguide.html` (or `http://localhost/rkfire-design/styleguide.html`) in the browser pane at 375 and 1440 → fonts render Almarai, no console errors, no horizontal scroll. Toggle `dir="ltr"` via devtools → layout mirrors.
- [ ] **Step 5:** `DESIGN.md`: tokens table, type scale, class catalogue (Interfaces list with one line each), forbidden list from §3.4.
- [ ] **Step 6:** Commit `feat: add vendors, fonts, design tokens and styleguide`.

---

### Task 4: `rk-core.js` (pure logic) + `main.js` (jQuery wiring)

**Files:**
- Create: `assets/js/rk-core.js`, `assets/js/main.js`, `tests/rk-core.test.js`

**Interfaces:**
- Produces `rk-core.js` (UMD-lite: `(function(root){ … if (typeof module==='object') module.exports=RK; else root.RK=RK; })(this)`):
  - `normalizeDigits(s: string) -> string` — `٠-٩` and `۰-۹` → `0-9`.
  - `isSaudiMobile(s: string) -> boolean` — after normalizeDigits and removing spaces/dashes/parentheses: `/^(05\d{8}|\+9665\d{8}|009665\d{8}|9665\d{8})$/`.
  - `isEmail(s: string) -> boolean` — `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/`.
  - `validateFields(fields: {name, value, rules: ('required'|'phone'|'email')[]}[]) -> { valid: boolean, errors: { [name]: 'required'|'invalidPhone'|'invalidEmail' } }` — first failing rule per field; `phone`/`email` rules skip empty non-required values.
  - `matchesFilters(item: {[key]: string}, active: {[key]: string}) -> boolean` — `'all'` matches anything; item values may be space-separated lists (`systems="sprinkler foam"`).
  - `resolveProductParam(search: string, allowed: string[]) -> string|null` — reads `product` from a `location.search` string; returns it only if in `allowed`.
  - `t(lang: 'ar'|'en', key: string) -> string` — keys: `required`, `invalidPhone`, `invalidEmail`, `noResults`, `sent`, `next`, `back`, `step`. Unknown key returns the key.
  - `PRODUCTS: string[]` — `['rkfire-edj','rkfire-dj','rkfire-ej','ebitt-end-suction','ebitt-split-case','ulfm-end-suction','ulfm-split-case','ulfm-vertical-turbine']` (slugs used by Task 8 links).
- Produces `main.js` (`jQuery(function($){ … })`, each init runs only if its root element exists): `initStickyHeader` (`.rk-header` gets `.is-scrolled` after 80px), `initSystemTabs` (`[data-rk-tabs]`, ARIA tablist, Arrow keys + Home/End, orientation vertical), `initFilters` (`[data-rk-filter-group]` buttons with `data-filter-key`/`data-filter-value`, items `[data-rk-item]`, toggles `.d-none`, shows `.rk-empty` + updates `aria-live`), `initQuoteWizard` (`#rk-quote`, 3 `fieldset[data-step]`, validates current step via `RK.validateFields`, prefills `#q-product` from `RK.resolveProductParam(location.search, RK.PRODUCTS)`), `initSimpleForms` (every `form[data-rk-form="simple"]` — home short quote and `#rk-contact`; rules read from each field's `data-rules="required phone"`), `initBrandsSlider` (`.rk-brands .swiper`, autoplay 2500ms, pauseOnMouseEnter, `dir` from `<html>`), `initGalleries` (`GLightbox({selector:'.glightbox'})`). Language for messages = `document.documentElement.lang`.

- [ ] **Step 1: Write failing tests** `tests/rk-core.test.js`:
  - `normalizeDigits converts Arabic-Indic and Persian digits` — `'٠٥٠'`→`'050'`, `'۱۲'`→`'12'`.
  - `isSaudiMobile accepts Arabic-Indic digits and spaces` — true for `'0506529642'`, `'٠٥٠٦٥٢٩٦٤٢'`, `'+966 50 652 9642'`, `'00966506529642'`; false for `'0112345678'`, `'05065'`, `'abc'`.
  - `isEmail` — true `info@rkfire.net`; false `info@rkfire`, `a b@c.com`.
  - `validateFields returns first error per field` — empty required → `required`; `'123'` with `['required','phone']` → `invalidPhone`; optional empty email → valid.
  - `matchesFilters handles all, lists and no match` — `{city:'riyadh',systems:'sprinkler foam'}` vs `{city:'all',systems:'foam'}` → true; vs `{city:'jeddah',systems:'all'}` → false.
  - `resolveProductParam rejects unknown and malicious slugs` — `'?product=rkfire-edj'` with allowed `['rkfire-edj']` → `'rkfire-edj'`; `'?product=%3Cimg%20onerror%3Dx%3E'` → `null`; `''` → `null`.
  - `t returns localized text and falls back to key`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement `rk-core.js`; Arabic strings: `required` «هذا الحقل مطلوب», `invalidPhone` «رقم الجوال غير صحيح (مثال: 05XXXXXXXX)», `invalidEmail` «البريد الإلكتروني غير صحيح», `noResults` «لا توجد نتائج مطابقة», `sent` «تم استلام طلبك، وسنتواصل معك قريبًا». English equivalents.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Implement `main.js` per Interfaces (browser-verified in Tasks 6–11).
- [ ] **Step 6:** Commit `feat: add core logic and jQuery interactions`.

---

### Task 5: Images

**Files:**
- Create: `tools/images.json` (manifest `[{ "src": "<old url>", "out": "products/ul-fm/end-suction-01.webp", "maxWidth": 1600 }]`), `tools/fetch-images.js`, `assets/images/**`

**Interfaces:**
- Produces: final image paths under `assets/images/{brand,home,products/{rkfire-package,ebitt-ul,ul-fm},systems,services,brands,projects,certificates}/` that Tasks 6–11 reference. `tools/images.json` is the single list of names.
- `fetch-images.js`: downloads each `src` to `tmp/images/` (outside the build output, gitignored), converts with `ffmpeg -y -i in -vf "scale='min(<maxWidth>,iw)':-2" -quality 82 out.webp`, prints `width×height` per file (needed for `<img width height>`), and writes `tools/images-sizes.json` `{ "<out>": [w,h] }`.

- [ ] **Step 1:** Build the manifest from the inventory in spec §8 (old URLs: `https://rkfire.net/wp-content/uploads/...`, original files without `-WxH`). Exclude `dummy.png`, `no_image.png`, `table-*.png`. Logo `2019/11/rk-fire.png` → `brand/logo.png` (copied, not converted) + `brand/favicon.png` (64px).
- [ ] **Step 2:** Run `node tools/fetch-images.js`. Expected: every manifest entry printed with dimensions, no failures; `tools/images-sizes.json` written.
- [ ] **Step 3:** Verify: `ls assets/images -R | wc -l` matches manifest count (+2 brand files); spot-check 5 images open in the browser.
- [ ] **Step 4:** Commit `feat: import and optimise images from old site`.

---

### Task 6: Partials + Home page (AR + EN)

**Files:**
- Create: `src/partials/{ar,en}/{head,header,page-header,quote-cta,footer,scripts}.html`, `src/pages/{ar,en}/index.html`

**Interfaces:**
- Consumes: build vars (Task 1), classes (Task 3), `main.js` inits (Task 4), images (Task 5).
- Produces partial contracts used by every later page:
  - `head` uses `{{lang}} {{dir}} {{title}} {{description}} {{page}} {{altLang}} {{altLangUrl}} {{bootstrapCss}} {{extraCss}} {{jsonld}}`; emits charset, viewport, title `{{title}} | ركن أجزال — RKFIRE` (EN: `| Rokn Agzal — RKFIRE`), description, `canonical` = `{{page}}`, `hreflang` ar/en/x-default (x-default → ar), OG title/description/image `../assets/images/home/og.webp`, favicon, `preload` for `almarai-400.woff2`, Bootstrap CSS, Bootstrap Icons CSS, `style.css`. Page-specific extra CSS (Swiper/GLightbox) via `{{extraCss}}`, and `{{jsonld}}` — both default to `""` (Task 1 `pageVars`), so pages set them only when needed.
  - `header`: skip link `.rk-skip` → `#main`; `.rk-topbar` (cities, email `mailto:`, phone `tel:+966506529642`); `.rk-header` with logo → `index.html`, nav items with `data-nav` values: `about`, `products` (dropdown: 3 category pages), `systems`, `services` (dropdown: `maintenance`, `electromechanical`, `engineering`), `projects`, `certificates`, `contact`; `.rk-lang` → `{{altLangUrl}}` labelled `EN` / `ع`; `.btn-rk` → `quote.html`; Bootstrap Offcanvas for < lg.
  - `page-header` uses `{{title}}` and `{{breadcrumb}}` (meta key holding the middle crumb HTML, may be `""`).
  - `scripts`: jquery → bootstrap bundle → `{{extraJs}}` → `rk-core.js` → `main.js`.
- Home meta: `{"title":"مضخات وأنظمة مكافحة الحريق","description":"…","nav":"","extraCss":"<swiper css link>","extraJs":"<swiper js>","breadcrumb":""}`.

- [ ] **Step 1:** Write partials (both languages).
- [ ] **Step 2:** Home sections in this exact order (spec §5.1): topbar+nav, hero, brands Swiper, 3 product categories (first card 1.3fr), systems tabs (5 tabs, `data-rk-tabs`), 4 steps, 3 featured projects (each card has a small «نموذج» / «Sample» tag), navy maintenance band (8 services, 2 columns), short quote form (`form[data-rk-form="simple"]`, fields: name `required`, mobile `required phone`, pump type select, GPM, city select) + 3 branches, footer + `.rk-wa`. Hero copy (AR, fixed): eyebrow «أنظمة مكافحة الحريق», H1 «شريكك في حماية المنشآت من الحريق داخل المملكة», paragraph «مضخات حريق معتمدة، وأنظمة رش وفوم وغاز، وصيانة دورية حسب متطلبات الدفاع المدني.», badges `UL Listed`, `FM Approved`, `NFPA 20`, «الدفاع المدني». EN: eyebrow "Fire Protection Systems", H1 "Your partner in protecting facilities from fire across the Kingdom", matching paragraph. Wrap repeating blocks in `@foreach` markers (brands, product categories, systems, steps not needed, projects, services, branches).
- [ ] **Step 3:** Add JSON-LD `LocalBusiness` (3 branches, phones/emails from Global Constraints) via meta var `jsonld` on home; Task 11 reuses the same block on `contact.html`.
- [ ] **Step 4:** `npm run check` → `✓ 2 files OK`.
- [ ] **Step 5:** Browser verify `ar/index.html` and `en/index.html` at 375 / 768 / 1440: no horizontal scroll (`document.documentElement.scrollWidth === innerWidth`), no broken images, no console errors; header shrinks on scroll; tabs switch by click and Arrow keys; brands slide; language link lands on the same page; offcanvas opens on 375.
- [ ] **Step 6:** Commit `feat: add shared partials and home page`.

---

### Task 7: About, Engineering, Electromechanical, Maintenance

**Files:**
- Create: `src/pages/{ar,en}/{about,engineering,electromechanical,maintenance}.html`

**Interfaces:**
- Consumes: partials (Task 6). `nav` values: `about`; the other three use `services`.

- [ ] **Step 1:** Content source: old pages `https://rkfire.net/about/`, `/engineering-section/`, `/electromechanical/`, `/maintenance-services/` (read via browser `get_page_text`). **Rewrite** Arabic correctly (old text is broken PDF copy) and fix English. Layouts per spec §5 table (vision/mission/strategy as 3 text columns, not icon cards; maintenance 8 services grid + periodic contracts block; electromechanical two sections Electrical [LV/MV, Power & Lighting, Cable & Wire, Earthing, Cable Tray] + HVAC).
- [ ] **Step 2:** Each page: `page-header`, content, `quote-cta`, footer. Unique title/description per page and language.
- [ ] **Step 3:** `npm run check` → OK. Browser verify all 8 files at 375/1440 (same checks as Task 6 Step 5, minus tabs/slider).
- [ ] **Step 4:** Commit `feat: add about and services pages`.

---

### Task 8: Products — 3 categories + product details

**Files:**
- Create: `src/pages/{ar,en}/{products-rkfire-package,products-ebitt-ul,products-ul-fm,product-details}.html`

**Interfaces:**
- Consumes: `initFilters` (Task 4) with `data-filter-key="drive"` (`electric|diesel|jockey`) and `data-filter-key="pump"` (`end-suction|split-case|vertical-turbine`); `initGalleries`.
- Consumes: product slugs from `RK.PRODUCTS` (Task 4) — every product card and quote link uses exactly these slugs.

- [ ] **Step 1:** Category pages: intro + filter bar + product grid (`.rk-product-card` with `data-rk-item data-drive="…" data-pump="…"`, spec chips GPM/PSI) + `.rk-empty`. Data from old pages (`/non-listed-fire-pump/`, `/ebitt-ul-listed-fire-pumb/`, `/ul-fm-approved-fire-pump/`): flow 50–3000 GPM, head 87–234 PSI (EBITT) / 87–323 PSI (UL/FM), RKFIRE models E.D.J / D.J / E.J with listed capacities.
- [ ] **Step 2:** `product-details.html` = RKFIRE E.D.J sample (spec §5.2): gallery (`.glightbox`), summary, chips, **HTML spec table** transcribed by reading the old images `2020/04/table-1-1.png … table-6.png` (open them to read values; do not embed them), PDF button (`href="#"` with `aria-disabled="true"` and title «سيتوفر قريبًا»), quote button → `quote.html?product=rkfire-edj`, 3 related products.
- [ ] **Step 3:** `npm run check` → OK. Browser verify: each filter value and combinations; a combination with no match shows `.rk-empty` text; spec table scrolls horizontally inside `.table-responsive` at 375 without page scroll; gallery opens.
- [ ] **Step 4:** Commit `feat: add product category and details pages`.

---

### Task 9: Systems page

**Files:**
- Create: `src/pages/{ar,en}/systems.html`

- [ ] **Step 1:** Sticky side list (lg+) / horizontal chip bar (< lg) linking `#sprinkler`, `#hose-reel`, `#hydrant`, `#foam`, `#clean-agent`; Bootstrap ScrollSpy on `body` (`data-bs-spy="scroll" data-bs-target="#rk-systems-nav"`). Each section: H2, standard (NFPA 13 / NFPA 14 / NFPA 24 / NFPA 11 / NFPA 2001), rewritten description from `/fire-fighting-systems/`, 2–3 images. `nav: "systems"`.
- [ ] **Step 2:** `npm run check` → OK. Browser verify ScrollSpy highlights while scrolling, anchor links land below the sticky header (`scroll-margin-top`).
- [ ] **Step 3:** Commit `feat: add fire fighting systems page`.

---

### Task 10: Projects, project details, certificates

**Files:**
- Create: `src/pages/{ar,en}/{projects,project-details,certificates}.html`

- [ ] **Step 1:** `projects.html`: 6 sample projects (each tagged «نموذج»/«Sample»), filters `data-filter-key="city"` (`riyadh|dammam|jeddah`) and `data-filter-key="systems"` (space-separated list values), `.rk-empty`.
- [ ] **Step 2:** `project-details.html`: gallery + facts card (client, city, year, systems) + description; sample data clearly marked.
- [ ] **Step 3:** `certificates.html`: grid of cert images (UL, FM, NFPA, EBITT logos from Task 5 + placeholders labelled «شهادة الدفاع المدني — بانتظار نسخة العميل») opening in GLightbox.
- [ ] **Step 4:** `npm run check` → OK. Browser verify: filter `jeddah` + `foam` combination shows correct items; a no-match combination shows the localized empty message; lightbox opens and closes with Esc.
- [ ] **Step 5:** Commit `feat: add projects and certificates pages`.

---

### Task 11: Quote, Contact, 404

**Files:**
- Create: `src/pages/{ar,en}/{quote,contact,404}.html`

- [ ] **Step 1:** `quote.html`: `#rk-quote` with 3 `fieldset[data-step]` exactly as spec §5.3; field ids: `q-type`, `q-product`, `q-gpm`, `q-psi`, `q-drive`, `q-facility`, `q-city`, `q-name`, `q-company`, `q-phone`, `q-email`, `q-notes`. Required: `q-type`, `q-product` (step 1); `q-city` (step 2); `q-name`, `q-phone` (step 3). `q-phone` rules `['required','phone']`, `q-email` `['email']`. Errors in `.rk-field-error` linked by `aria-describedby`; success in `.rk-form-success` with `role="status"`.
- [ ] **Step 2:** `contact.html`: 3 branch cards (Global Constraints values, `tel:`/`mailto:` links), `#rk-contact` form with `data-rk-form="simple"` (name `required`, email `required email`, phone `phone`, department select, message `required`), Google Maps iframe (Riyadh, `loading="lazy"`, `title` attribute), and the same `jsonld` meta as home.
- [ ] **Step 3:** `404.html`: message + links to home, products, contact. `nav: ""`.
- [ ] **Step 4:** `npm run check` → OK. Browser verify: Next blocked with errors when step empty; `٠٥٠٦٥٢٩٦٤٢` accepted; `quote.html?product=rkfire-edj` prefills; `quote.html?product=<script>` leaves field empty; Back keeps values; success message in both languages.
- [ ] **Step 5:** Commit `feat: add quote, contact and 404 pages`.

---

### Task 12: Content model, final verification, delivery

**Files:**
- Create: `CONTENT-MODEL.md`, `README.md`

- [ ] **Step 1:** `CONTENT-MODEL.md`: the 9 entities and fields from spec §9 verbatim, plus for each entity the static pages and `@foreach` markers where it appears (grep `@foreach` in `src/`).
- [ ] **Step 2:** `README.md`: how to build (`npm run build`, `npm run watch`, `npm run check`, `npm test`), preview URL, ZIP command.
- [ ] **Step 3:** `npm test` → all PASS; `npm run check` → `✓ 32 files OK`.
- [ ] **Step 4:** Browser pass over all 32 files at 375 / 768 / 1440: no horizontal scroll, no broken images, no console errors; language switch from every page lands on its counterpart.
- [ ] **Step 5:** Lighthouse (mobile) on `ar/index.html`, `en/index.html`, `ar/product-details.html`, `en/product-details.html` → Performance, SEO, Accessibility each ≥ 90. Fix and re-run until met; record scores in `README.md`.
- [ ] **Step 6:** `file://` check: open `ar/index.html` directly from disk, click through nav, language switch and quote prefill → all work.
- [ ] **Step 7:** Create `rkfire-design-preview.zip` containing `index.html`, `ar/`, `en/`, `assets/` (excluded from git by `.gitignore`).
- [ ] **Step 8:** Commit `docs: add content model and readme`.
