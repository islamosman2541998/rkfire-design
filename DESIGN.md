# RKFIRE — Design System

Follows the client's **RKFIRE Brand Identity** (الهوية البصرية): white and off-white surfaces, charcoal for structure, Primary Red for action, and angled red–orange–yellow stripes with light contour lines as the graphic language.
Bilingual: Arabic (RTL, default) and English (LTR) share one stylesheet.

- **Source of truth:** `assets/css/style.css` → `:root` tokens
- **Live preview:** `styleguide.html` (has an RTL/LTR toggle)
- **Spec:** `docs/superpowers/specs/2026-11-03-rkfire-frontend-redesign-design.md` (written before the brand identity arrived; where it disagrees on colour, type or corners, this file wins)

## Logo

The logo is the official approved mark and is **used as is** — never redrawn, recoloured or cropped apart.

| File | Use |
|---|---|
| `assets/images/brand/logo.png` | Transparent lockup (red RK mark + black RKFIRE wordmark) for white backgrounds (header) |
| `assets/images/brand/logo-dark.png` | Transparent lockup with white wordmark, for the black footer and dark surfaces |
| `assets/images/brand/favicon.png`, `apple-touch-icon.png` | Red RK mark, for browser and home-screen icons |
| `assets/images/brand/og-image.jpg` | 1200×630 link-preview image (WhatsApp, Facebook, X): lockup centred on white |

## Colour

| Token | Value | Brand name | Use |
|---|---|---|---|
| `--rk-red` | `#c71414` | Primary Red | Buttons, eyebrow labels, links, active states |
| `--rk-orange` | `#f04b23` | Orange Red | Stripes and graphics only — too light for small text on white |
| `--rk-yellow` | `#f7b500` | Safety Yellow | Stripes, icons on charcoal, sample tag |
| `--rk-charcoal` | `#2e3136` | Charcoal | Headings, top bar, page header, dark band, footer, table heads |
| `--rk-surface` | `#f5f5f3` | Off-White | Alternate sections, product image backgrounds |
| `--rk-red-dark` | `#a30f0f` | — | Red hover |
| `--rk-charcoal-deep` | `#1f2124` | — | Footer bottom bar |
| `--rk-text` / `--rk-muted` | `#2e3136` / `#5f6368` | — | Body / secondary text |
| `--rk-line` | `#e4e4e0` | — | Borders, dividers |
| `--rk-on-dark` | `#c8cacd` | — | Text on charcoal |
| `--rk-success` | `#1f7a4d` | — | Form success message |

On charcoal, use white for text and yellow (not red) for small icons: red on charcoal is too low-contrast.

Bootstrap variables are mapped onto these (`--bs-primary`, `--bs-body-color`, `--bs-border-color`, `--bs-border-radius`, …).

## Type

Self-hosted variable fonts in `assets/fonts/` (no CDN):

| Font | File | Role |
|---|---|---|
| Montserrat | `montserrat-latin-wght.woff2` | English headings, buttons, eyebrow labels |
| Inter | `inter-latin-wght.woff2` | English body text |
| Cairo | `cairo-arabic-wght.woff2`, `cairo-latin-wght.woff2` | All Arabic text (body and headings) |

Heading stack is `Montserrat, Cairo`, so Latin words inside Arabic headings stay in Montserrat. On `lang="ar"` pages the body font is Cairo for everything.

| Role | Size | Weight |
|---|---|---|
| H1 | `clamp(1.75rem, 1.2rem + 2vw, 2.5rem)` | 800 |
| H2 | `clamp(1.375rem, 1.1rem + 1vw, 1.875rem)` | 700 |
| H3 | 1.125rem | 700 |
| Body | 1rem / line-height 1.75 | 400 |
| Eyebrow | .8125rem, white on red angled label | 700 |

## Visual language

From the brand sheet: "angled red–orange–yellow stripes and light contour lines to convey protection, performance and continuous operation."

- **Stripes** are flat bands with hard stops (`--rk-tri`, `--rk-tri-v`), never soft gradients. Order from the inside out: yellow, orange, then the red sweep at the edge.
- **Where they appear:** hero photo's diagonal edge, inner-page header corner and bottom bar, quote CTA top bar, footer bottom corner, step markers, `.rk-tri-rule` under the hero title, vertical edge of `.rk-media-frame` and `.rk-quote-block`.
- **Contour lines** (`assets/images/brand/contour-light.svg` / `contour-dark.svg`): faint background on the hero, page header, dark band and quote CTA.
- **Section labels** (`.rk-eyebrow`): red tag with one slanted end, as in the brand sheet headers ("Logo / الشعار").

## Layout rules

- Container 1200px; section spacing `clamp(3rem, 6vw, 5.5rem)`.
- Logical properties only (`margin-inline-start`, `inset-inline-end`, `border-inline-start` …). Directional icons and angled stripes are mirrored under `[dir="rtl"]`.
- Corners: `--rk-radius` 8px for cards, tables, frames; `--rk-radius-sm` 4px for buttons, inputs, chips. No drop shadows; separation comes from `--rk-line` borders and `--rk-surface` backgrounds.
- Product images sit on `--rk-surface` with `object-fit: contain`.
- Icons: Bootstrap Icons outline set only — simple, consistent line icons in red (yellow on charcoal).

## Motion

All motion uses one easing, `--rk-ease` (`cubic-bezier(.22, 1, .36, 1)`), short distances, and nothing loops. `prefers-reduced-motion: reduce` switches all of it off.

- **Home hero:** text lines rise one after another; the stripes and the image slide in from the outer edge; the image settles from a slight zoom.
- **Inner page header:** title and breadcrumb rise, the stripes slide in, the bottom bar draws across.
- **Scroll reveal** (`initReveal()` in `main.js`): headings, cards, list rows, frames and footer columns fade up (frames zoom, list rows slide) as they enter the viewport, with an 80ms stagger inside a group. Only blocks that start below the fold are hidden, and nothing is hidden without JavaScript.
- **Hover:** cards lift 4px and their photo zooms slightly; buttons lift 2px.
- **Mobile menu:** the panel slides in, its rows follow in sequence, and groups (Products, Services) open as an accordion with a rotating arrow. The group holding the current page starts open.
- **Between pages:** cross-document view transitions fade the page while the header stays put (supported browsers only; others navigate normally).

## Hero

- Desktop (≥992px): top bar + header + hero fill the first screen (`--rk-chrome-h` = 104px), never shorter than 560px.
- The image side is one image, `assets/images/home/hero-equipment.webp` (1322×1190, a three-panel equipment collage supplied by the client), inside `.rk-hero__frame`, with no captions over it. The source PNG is kept in `tmp/raw/hero-equipment-source.png`.

## Components (class catalogue)

| Class | What it is |
|---|---|
| `.rk-section`, `--surface`, `--dark` | Section wrapper with standard vertical spacing |
| `.rk-eyebrow`, `.rk-h2`, `.rk-section-head`, `.rk-tri-rule` | Section heading block |
| `.btn-rk`, `.btn-rk-outline`, `.rk-link-arrow` | Buttons and arrow link |
| `.rk-topbar`, `.rk-header` (`.is-scrolled`), `.rk-nav`, `.rk-lang` | Header system (69px, 54px once scrolled) |
| `.rk-offcanvas`, `.rk-mnav` (`__link`, `__toggle`, `__sub`), `.rk-offcanvas__foot` | Mobile menu with accordion groups |
| `.rk-page-header` | Charcoal title band + breadcrumb + brand stripes on inner pages |
| `.rk-hero` (`__text`, `__media`, `__frame`, `__actions`), `.rk-badges`, `.rk-badge-cert` | Home hero and certification badges |
| `.rk-reveal` (`--zoom`, `--side`, `.is-in`) | Scroll-reveal states, set by JavaScript only |
| `.rk-brands`, `.rk-brand-row` | Brand and approval logos (EBITT, MENA, SASO, UL, FM, NFPA, ISO) as a centred logo row in full colour |
| `.rk-cat-grid`, `.rk-product-card` (`__media`, `__body`, `__specs`, `--wide`), `.rk-spec-chip` | Product listing |
| `.rk-systems` (`__tabs`, `__tab`, `__panel`), `.rk-std` | Home systems tabs, NFPA standard tag |
| `.rk-steps` | 4-step process timeline |
| `.rk-project-card`, `.rk-sample-tag` | Project listing; yellow tag marks sample data |
| `.rk-maint`, `.rk-service` | Maintenance band (home) and service cards |
| `.rk-cols`, `.rk-col-block`, `.rk-media-frame`, `.rk-check-list`, `.rk-quote-block` | Text layouts for inner pages |
| `.rk-filters`, `.rk-filter-group`, `.rk-filter-btn`, `.rk-empty` | jQuery filters and no-results message |
| `.rk-spec-table`, `.rk-table-wrap` | HTML specification tables |
| `.rk-gallery`, `.rk-facts` | Product/project gallery and facts list |
| `.rk-cert` | Certificate tile |
| `.rk-sidenav`, `.rk-chipnav`, `.rk-system-section` | Systems page scroll-spy navigation |
| `.rk-form`, `.rk-field-error`, `.rk-form-success`, `.rk-form-box`, `.rk-wizard` (`__steps`, `__nav`) | Forms and quote wizard |
| `.rk-branch`, `.rk-branch-list`, `.rk-map` | Branch cards and map |
| `.rk-quote-cta`, `.rk-footer`, `.rk-wa`, `.rk-skip` | Page end, WhatsApp button, skip link |

## Forbidden (keeps the site from looking templated / AI-made)

- Soft gradients, glassmorphism, emoji. (The brand stripes are flat colour bands, not gradients.)
- Altering the logo: recolouring, redrawing, or placing the white-wordmark version on a light page.
- Orange as text colour on white.
- Invented statistics ("+500 projects"). Numbers come from real data only (GPM, PSI, branch count).
- Rows of three identical icon + title + text cards.
- Motion that loops, bounces, parallaxes or travels far. See **Motion** for what is allowed.
- Generic copy that could fit any company. Every text names concrete pumps, systems or standards.
