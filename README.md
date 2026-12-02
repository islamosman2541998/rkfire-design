# RKFIRE — static front-end prototype

Bilingual (English LTR default, Arabic RTL) prototype of the Rokn Agzal — RKFIRE website, built to show the client and then port to Laravel MVC.

- Spec: `docs/superpowers/specs/2026-11-03-rkfire-frontend-redesign-design.md`
- Plan: `docs/superpowers/plans/2026-11-03-rkfire-frontend-redesign.md`
- Design system: `DESIGN.md` · live: `styleguide.html`
- Content model for Laravel: `CONTENT-MODEL.md`

## Working on it

Edit files in `src/` only. `ar/`, `en/` and the root `index.html` are generated.

```bash
npm run build    # src/ → ar/ + en/
npm run watch    # rebuild on every save in src/
npm run check    # build, then validate output (h1, meta, alt/width/height, links, file:// safety, no CDN)
npm test         # unit tests: build.js, tools/check.js, assets/js/rk-core.js
```

No npm dependencies; Node 18+ is enough. Images from the old site are imported with `node tools/fetch-images.js` (needs ffmpeg; list in `tools/images.json`, downloads cached in the git-ignored `tmp/raw/`). Brand files in `assets/images/brand/` and the hero image `assets/images/home/hero-equipment.webp` are maintained by hand.

Run `npm run build` and commit `ar/` and `en/` with every change in `src/`: the hosting serves the generated files as they are, there is no build step on the server.

## Structure

```
src/partials/{ar,en}/   head, header, page-header, quote-cta, footer, scripts, jsonld, brands-grid
src/pages/{ar,en}/      16 pages each
assets/css/style.css    tokens + components (logical properties, one file for RTL and LTR)
assets/js/rk-core.js    pure logic (validation, filters, i18n) — unit tested
assets/js/main.js       jQuery wiring (header, tabs, filters, forms, wizard, sliders)
assets/vendor/          Bootstrap 5.3.3, jQuery 3.7.1, Swiper 11.1.14, GLightbox 3.3.0, Bootstrap Icons 1.11.3
```

## Preview

- Laragon: `http://rkfire-design.test/en/` (or `http://localhost/rkfire-design/en/`)
- Without a server: open `en/index.html` directly. All paths are relative. Browsers block web fonts over `file://`, so the brand fonts only show when served over HTTP.

## Deploy

The repository is the website: clone it into the domain's web root (e.g. `public_html`). `/` redirects to `/en/`.

- `.htaccess` (Apache / LiteSpeed) returns 404 for `.git/`, `src/`, `tests/`, `tools/`, `docs/`, the Markdown files, `build.js`, `package.json` and `styleguide.html`, turns off directory listings, serves `/en/404.html` for missing pages, and sets compression and cache headers.
- On nginx or another server without `.htaccess`, block the same paths in the server config, or upload only `index.html`, `ar/`, `en/` and `assets/`.
- To update the live site: `git pull` in the web root.

### Domain and link previews

WhatsApp, Facebook and other link previews only read absolute URLs, so canonical, hreflang and Open Graph tags use the site address set in `build.js` (`SITE_URL`, currently `https://rk-fire.mius.it.com`). When the site moves to the client's domain, change that line (or run `SITE_URL=https://example.com npm run build`), rebuild and push. The root `index.html` is generated from `src/index.html` for the same reason.

The preview image is `assets/images/brand/og-image.jpg` (1200×630, official logo centred so it survives a square crop). WhatsApp caches previews per URL: after changing it, test with a fresh URL such as `…/ar/index.html?v=2`.

## Notes for the Laravel phase

- Each `<!-- @include x -->` becomes `@include('partials.x')`; each page becomes a view.
- Each `<!-- @foreach … -->` block is one item template. See `CONTENT-MODEL.md`.
- Forms only validate client-side and show a success message. Nothing is sent yet.
