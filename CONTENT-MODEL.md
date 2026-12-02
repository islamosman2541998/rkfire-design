# RKFIRE — Content Model

The entities an admin will manage in the Laravel phase. Every text field exists in both languages (`_ar` / `_en`, or one JSON column per field).
In the static prototype each repeating block is wrapped in `<!-- @foreach … -->` / `<!-- @endforeach -->` markers. The markup between them is exactly one item's Blade template.

Source: spec §9 (`docs/superpowers/specs/2026-11-03-rkfire-frontend-redesign-design.md`).

## Entities

| Entity | Fields |
|---|---|
| `ProductCategory` | slug, name, intro, image, sort |
| `Product` | slug, category, name, summary, description, drive_type (electric / diesel / jockey), pump_type (end-suction / split-case / vertical-turbine), flow_min / flow_max (GPM), head_min / head_max (PSI), images[], specs[] (label, value, unit), catalog_pdf, is_featured |
| `System` | slug, name, standard (e.g. NFPA 13), summary, description, image, sort |
| `Service` | slug, name, description, image, group (maintenance / electrical / hvac / engineering) |
| `Project` | slug, title, client, city, year, systems[], summary, images[], is_featured |
| `Certificate` | title, issuer, image, sort |
| `Brand` | name, logo, url, sort |
| `Branch` | name, city, phone, email, map_url, is_head_office |
| `GalleryPhoto` | image, caption, sort (workshop photos; source: facebook.com/RKFIREPUMP) |
| `Setting` | company_name, whatsapp, default_email, social links, hero texts |

## Where each entity appears

| Marker in `src/` | Entity / query | Pages |
|---|---|---|
| `@foreach brands` | `Brand` ordered by sort | `index` (logo row), `about` (logo row, via `partials/*/brands-grid.html`) |
| `@foreach productCategories` | `ProductCategory` | `index` |
| `@foreach products (category: …)` | `Product` where category = rkfire-package / ebitt-ul / ul-fm | `products-rkfire-package`, `products-ebitt-ul`, `products-ul-fm` |
| `@foreach product.images` | `Product.images` | `product-details` |
| `@foreach product.specs` | `Product.specs` | `product-details` |
| `@foreach product.related` | `Product` same category, excluding current | `product-details` |
| `@foreach accessories` | `Product` in an "accessories" category (or a separate `Accessory` model) | `products-ul-fm` |
| `@foreach systems` | `System` | `index` (tabs), `systems` (sections) |
| `@foreach services (group: …)` | `Service` where group = maintenance / electrical / hvac | `index`, `maintenance`, `electromechanical` |
| `@foreach projects` / `(is_featured)` | `Project` / featured only | `projects`, `index` |
| `@foreach project.images` | `Project.images` | `project-details` |
| `@foreach workshopPhotos` | `GalleryPhoto` ordered by sort | `about` |
| `@foreach certificates` | `Certificate` | `certificates` |
| `@foreach branches` | `Branch` | `index`, `about`, `contact` |

## Filter attributes → columns

| Data attribute in markup | Column |
|---|---|
| `data-drive="electric diesel jockey"` | `Product.drive_type` (multi-value) |
| `data-pump="end-suction"` | `Product.pump_type` |
| `data-city="riyadh"` | `Project.city` |
| `data-systems="pump sprinkler"` | `Project.systems[]` |

## Product slugs in use

`rkfire-edj`, `rkfire-dj`, `rkfire-ej`, `ebitt-end-suction`, `ebitt-split-case`, `ulfm-end-suction`, `ulfm-split-case`, `ulfm-vertical-turbine` (also in `assets/js/rk-core.js` → `RK.PRODUCTS`, used to validate `quote.html?product=`). In Laravel, validate the query value against `products.slug` instead.

## Content still needed from the client

- Real projects (title, client, city, year, systems, photos). The current six are marked «نموذج» / "Sample"; the Facebook workshop photos show assembled packages but no project names.
- Whether to add a water booster sets product line: the Facebook photos show booster sets (vertical pump + pressure tank) that the site does not list yet.
- Civil Defense classification and commercial registration scans.
- Product catalogue PDFs. The button currently reads "coming soon".
- EBITT spec tables 2–6 (only table 1 is transcribed) and a vector logo.
- Branch street addresses and map pins. The map currently points to Riyadh city.
