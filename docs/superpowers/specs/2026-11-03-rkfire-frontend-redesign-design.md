# RKFIRE — إعادة تصميم الواجهة الأمامية (نسخة ستاتيك)

- **التاريخ:** 2026-11-03
- **الحالة:** معتمد في المحادثة — في انتظار مراجعة الملف
- **المسار:** `D:\laragon\www\rkfire-design`
- **الموقع القديم:** https://rkfire.net (WordPress + WPBakery)

---

## 1. الهدف

نموذج واجهة أمامية احترافي ببيانات ستاتيك لشركة **ركن أجزال — RKFIRE** (مضخات وأنظمة مكافحة الحريق، السعودية)، يُعرض على العميل للموافقة، ثم يتحوّل لاحقًا إلى مشروع **Laravel MVC بلوحة تحكم** في `D:\laragon\www\rkfire`.

### معايير النجاح
1. العميل يوافق على الشكل والمحتوى من النموذج.
2. التصميم لا يحمل سمات "مواقع الـ AI / القوالب الجاهزة" (انظر §3.4).
3. تحويل النموذج إلى Blade يكون نقلًا لا إعادة كتابة: كل partial ← `@include`، كل صفحة ← view، كل عنصر متكرر ← `@foreach`.
4. Lighthouse (موبايل) ≥ 90 في Performance وSEO وAccessibility للرئيسية وصفحة تفاصيل المنتج.
5. الموقع يعمل كاملًا بالعربي (RTL، الافتراضي) والإنجليزي (LTR).

### خارج النطاق
لوحة التحكم، إرسال الفورمز فعليًا، قاعدة البيانات، البحث داخل الموقع. كلها في مرحلة Laravel.

---

## 2. التقنيات

| البند | الاختيار |
|---|---|
| Markup | HTML5 |
| CSS | Bootstrap **5.3.3** (`bootstrap.rtl.min.css` للعربي، `bootstrap.min.css` للإنجليزي) + `assets/css/style.css` واحد للاتجاهين |
| JS | jQuery **3.7.1** + `bootstrap.bundle.min.js` + `assets/js/main.js` |
| مكتبات إضافية | Swiper **11.1.14** (شريط الماركات/المشاريع)، GLightbox **3.3.0** (معارض الصور)، Bootstrap Icons **1.11.3** |
| الخط | Almarai (400 / 700 / 800) — **مستضاف محليًا** (`assets/fonts/`, woff2) بـ `font-display: swap` — نفس الخط للغتين |
| البناء | `build.js` — سكريبت Node بلا أي dependencies (Node موجود على الجهاز) |

كل المكتبات والخطوط تُحفظ محليًا في `assets/vendor/` و`assets/fonts/` — لا CDN ولا Google Fonts (يتبع نمط `firas-almajd-design`، ويضمن أن نسخة الـ ZIP تعمل بدون إنترنت). الاستثناء الوحيد: iframe خريطة Google في صفحة التواصل.

---

## 3. الهوية البصرية — اتجاه C «مؤسسي نظيف»

### 3.1 الألوان (Tokens في `:root` داخل `style.css`)

| Token | القيمة | الاستخدام |
|---|---|---|
| `--rk-navy` | `#1a2230` | العناوين، الشريط العلوي، رأس الصفحات الداخلية، شريط الصيانة |
| `--rk-navy-deep` | `#10151e` | الفوتر |
| `--rk-red` | `#c8102e` | الأزرار الأساسية، الـ eyebrow، الحدود المميزة، الروابط النشطة — **لمسات فقط** |
| `--rk-red-dark` | `#a50d26` | hover للأحمر |
| `--rk-text` | `#1a2230` | النص الأساسي |
| `--rk-muted` | `#5b6573` | النصوص الثانوية |
| `--rk-line` | `#e6e8eb` | الحدود والفواصل |
| `--rk-surface` | `#f6f7f8` | خلفيات الأقسام البديلة وخلفية صور المنتجات |
| `--rk-white` | `#ffffff` | الخلفية الأساسية |

تُربط بمتغيرات Bootstrap: `--bs-primary` ← `--rk-red`، `--bs-body-color` ← `--rk-text`، `--bs-border-color` ← `--rk-line`، `--bs-body-font-family` ← Almarai.

### 3.2 الخطوط والمقاسات
- Almarai: 800 للعناوين الرئيسية، 700 للعناوين الفرعية والأزرار، 400 للنص.
- مقاسات العناوين بـ `clamp()`: H1 ‏`clamp(1.75rem, 1.2rem + 2vw, 2.5rem)`، H2 ‏`clamp(1.375rem, 1.1rem + 1vw, 1.875rem)`.
- النص الأساسي 1rem وline-height 1.8 (مناسب للعربي).

### 3.3 الشكل العام
- **زوايا شبه حادة:** `border-radius` من 0 إلى 2px — بلا كروت مدوّرة.
- **بلا ظلال ناعمة**: الفصل بالحدود الرفيعة (`--rk-line`) والخلفيات البديلة.
- **Container:** 1200px، مسافات الأقسام `clamp(3rem, 6vw, 5.5rem)`.
- **Eyebrow** أحمر صغير فوق كل عنوان قسم.
- صور المنتجات على خلفية `--rk-surface` بـ `object-fit: contain`.
- أيقونات: Bootstrap Icons فقط، بلا إيموجي.

### 3.4 ممنوعات (مضادة لشكل الـ AI / القوالب)
- لا جرادينت، لا glassmorphism، لا إيموجي.
- لا أرقام وهمية ("+500 مشروع"). أي رقم يُعرض يكون من بيانات الموقع القديم (GPM، PSI، عدد الفروع).
- لا صفوف من 3 كروت متطابقة بأيقونة وعنوان ونص.
- لا fade-up على كل عنصر أثناء الـ scroll. الحركة فقط في hover والتابات والقائمة.
- لا نصوص عامة تصلح لأي شركة — كل نص يذكر مضخات/أنظمة/معايير محددة.

---

## 4. هيكل المشروع

```
rkfire-design/
├── src/
│   ├── partials/
│   │   ├── ar/  head.html header.html page-header.html quote-cta.html footer.html scripts.html
│   │   └── en/  (نفس الملفات)
│   └── pages/
│       ├── ar/  *.html
│       └── en/  *.html
├── ar/                    ← ناتج البناء (لا يُعدّل يدويًا)
├── en/                    ← ناتج البناء
├── assets/
│   ├── css/style.css
│   ├── js/main.js
│   ├── fonts/             Almarai woff2 (400/700/800)
│   ├── images/
│   │   ├── brand/         logo, favicon
│   │   ├── home/          hero, about
│   │   ├── products/      rkfire-package/ ebitt-ul/ ul-fm/
│   │   ├── systems/
│   │   ├── services/      maintenance, engineering, electromechanical
│   │   ├── brands/        لوجوهات الماركات
│   │   ├── projects/
│   │   └── certificates/
│   └── vendor/            bootstrap/ jquery/ swiper/ glightbox/ bootstrap-icons/
├── build.js
├── index.html             ← تحويل إلى ar/index.html
├── styleguide.html        ← معاينة الـ tokens والمكونات
├── DESIGN.md              ← توثيق الهوية والمكونات
├── CONTENT-MODEL.md       ← حقول كل نوع محتوى (أساس migrations لاحقًا)
└── docs/superpowers/specs/
```

### 4.1 `build.js`
- يقرأ كل ملف في `src/pages/{ar,en}/` ويكتب الناتج في `{ar,en}/` بنفس الاسم.
- **Include:** `<!-- @include header -->` ← يُستبدل بمحتوى `src/partials/{lang}/header.html`. يدعم includes متداخلة (عمق أقصى 5 لمنع الحلقات).
- **Meta للصفحة:** أول سطر في الصفحة `<!-- @meta {"title":"…","description":"…","nav":"products"} -->` (JSON). القيم متاحة داخل الـ partials كـ `{{title}}` و`{{description}}` و`{{nav}}`.
- **متغيرات تلقائية:** `{{lang}}`، `{{dir}}` (`rtl`/`ltr`)، `{{page}}` (اسم الملف)، `{{altLangUrl}}` (`../en/{{page}}` أو `../ar/{{page}}`)، `{{bootstrapCss}}`.
- **الرابط النشط:** عناصر القائمة تحمل `data-nav="products"`، والـ build يضيف `active` + `aria-current="page"` للعنصر المطابق لـ `nav`.
- يطبع خطأ واضح ويخرج بكود ≠ 0 لو: partial مش موجود، JSON الـ meta غير صالح، أو صفحة موجودة بلغة واحدة فقط.
- التشغيل: `node build.js` (وخيار `--watch` بـ `fs.watch` لإعادة البناء عند الحفظ).

### 4.2 تعليقات التحويل لـ Laravel
كل عنصر متكرر يُكتب مرة واحدة بـ markup ثابت، ويُحاط بتعليقات توضّح مصدره المستقبلي:
```html
<!-- @foreach products (category: ul-fm) -->
  <article class="rk-product-card">…</article>
<!-- @endforeach -->
```

---

## 5. الصفحات

كل صفحة موجودة في `ar/` و`en/` بنفس اسم الملف.

| الملف | الصفحة | المحتوى |
|---|---|---|
| `index.html` | الرئيسية | انظر §5.1 |
| `about.html` | من نحن | نبذة، كلمة الإدارة، الرؤية/الرسالة/الاستراتيجية (3 أعمدة نص)، الفروع، شريط الماركات |
| `products-rkfire-package.html` | فئة: RKFIRE Package (Non-listed) | مقدمة الفئة + شبكة منتجات + فلتر |
| `products-ebitt-ul.html` | فئة: EBITT UL Listed | نفس قالب الفئة |
| `products-ul-fm.html` | فئة: UL/FM Approved | نفس قالب الفئة |
| `product-details.html` | تفاصيل منتج (نموذج واحد: RKFIRE E.D.J) | انظر §5.2 |
| `systems.html` | أنظمة مكافحة الحريق | قائمة جانبية ثابتة + scroll-spy لـ 5 أنظمة: الرشاشات، بكرات الخراطيم، الهيدرانت، الفوم، الغاز (Clean Agent) |
| `electromechanical.html` | الكهروميكانيكا | قسم الكهرباء (LV/MV، الطاقة والإنارة، الكابلات، التأريض، حوامل الكابلات) + قسم HVAC |
| `maintenance.html` | الصيانة والخدمات | شبكة خدمات الورشة الـ 8 + قسم عقود الصيانة الدورية |
| `engineering.html` | القسم الهندسي | الفريق وقدراته + خطوات العمل |
| `projects.html` | المشاريع | شبكة + فلتر (المدينة / نوع النظام). بيانات تجريبية بشارة "نموذج" |
| `project-details.html` | تفاصيل مشروع | معرض صور + بطاقة بيانات (العميل، المدينة، السنة، الأنظمة) + وصف |
| `certificates.html` | الشهادات والاعتمادات | شبكة صور تفتح في GLightbox |
| `quote.html` | طلب عرض سعر | فورم 3 خطوات، انظر §5.3 |
| `contact.html` | تواصل معنا | 3 كروت فروع + فورم رسالة + خريطة Google Maps (iframe) |
| `404.html` | الصفحة غير موجودة | رسالة + روابط للأقسام الرئيسية |

**الإجمالي:** 16 صفحة × لغتين = 32 ملف HTML ناتج.

### 5.1 الرئيسية (ترتيب معتمد)
1. **شريط علوي** (الفروع، الإيميل، الهاتف) + **قائمة** (من نحن، المنتجات ▾، الأنظمة، الخدمات ▾، المشاريع، الشهادات، تواصل) + زر اللغة + زر "اطلب عرض سعر".
2. **Hero:** نص يمين (eyebrow + H1 + فقرة + شارات UL Listed / FM Approved / NFPA 20 / الدفاع المدني) وصورة يسار بحد أحمر 6px.
3. **شريط الماركات:** لوجوهات grayscale داخل Swiper (autoplay بطيء، يتوقف عند hover).
4. **فئات المضخات:** 3 كروت غير متساوية — RKFIRE Package أعرض (1.3fr) — كل كارت بشرائح مواصفات.
5. **أنظمة الإطفاء:** تابات عمودية (5 أنظمة) + منطقة معاينة (نص + صورة + رابط تفاصيل).
6. **طريقة العمل:** خط زمني أفقي 4 خطوات (دراسة الموقع ← التصميم ← التوريد والتركيب ← التشغيل والصيانة).
7. **مشاريع مختارة:** 3 مشاريع (بيانات تجريبية).
8. **الصيانة والخدمات:** شريط كحلي، نص + قائمة خدمات بعمودين.
9. **طلب عرض سعر مختصر + الفروع.**
10. **الفوتر** + زر واتساب ثابت.

### 5.2 تفاصيل المنتج
- معرض صور (صورة رئيسية + مصغّرات، يفتح GLightbox).
- الاسم، الفئة، وصف، شرائح المواصفات الأساسية.
- **جدول مواصفات HTML** (`<table class="table">` داخل `.table-responsive`) — يعاد بناؤه من صور الجداول القديمة (`table-1…6.png`) — لا تُستخدم صور جداول.
- زر "تحميل الكتالوج (PDF)" (رابط placeholder في النسخة الستاتيك).
- زر "اطلب عرض سعر لهذا المنتج" ← `quote.html?product=<slug>`، والفورم يقرأ الـ query ويملأ حقل المنتج.
- منتجات مشابهة (3).

### 5.3 فورم طلب عرض السعر
- **الخطوة 1:** نوع الطلب (مضخة حريق / نظام إطفاء / صيانة) + المنتج أو النظام.
- **الخطوة 2:** التدفق المطلوب (GPM)، الضغط (PSI)، نوع التشغيل، نوع المنشأة، المدينة.
- **الخطوة 3:** الاسم، الشركة، الجوال (صيغة سعودية `05XXXXXXXX` أو `+9665XXXXXXXX`)، الإيميل، ملاحظات.
- مؤشر خطوات، أزرار التالي/السابق، تحقق jQuery لكل خطوة قبل الانتقال، رسائل خطأ تحت الحقل باللغة الحالية.
- عند الإرسال: رسالة نجاح داخل الصفحة. **لا يُرسل أي شيء** (`preventDefault`).

### 5.4 مكونات مشتركة (partials)
| Partial | الوصف |
|---|---|
| `head` | meta، title، description، canonical، hreflang، Open Graph، الخط، CSS |
| `header` | الشريط العلوي + القائمة + Offcanvas للموبايل |
| `page-header` | شريط كحلي: H1 + breadcrumb |
| `quote-cta` | شريط "اطلب عرض سعر" قبل الفوتر في الصفحات الداخلية |
| `footer` | الفوتر + زر واتساب الثابت |
| `scripts` | jQuery، Bootstrap، Swiper/GLightbox (عند الحاجة)، `main.js` |

---

## 6. التفاعلات (`main.js`)
كل وظيفة في دالة مستقلة تُستدعى فقط لو العنصر موجود في الصفحة:

| الوظيفة | الوصف |
|---|---|
| `initStickyHeader` | يضيف `.is-scrolled` بعد 80px (يصغّر الهيدر) |
| `initSystemTabs` | تابات الرئيسية — ARIA `tablist/tab/tabpanel` + أسهم الكيبورد |
| `initFilters` | فلترة الكروت بـ `data-*` (منتجات / مشاريع) مع رسالة "لا توجد نتائج" |
| `initScrollSpy` | صفحة الأنظمة (Bootstrap ScrollSpy) |
| `initQuoteWizard` | الفورم متعدد الخطوات + التحقق + قراءة `?product=` |
| `initContactForm` | تحقق + رسالة نجاح |
| `initBrandsSlider` / `initGalleries` | Swiper و GLightbox |

نصوص رسائل JS (أخطاء التحقق، "لا توجد نتائج") تُقرأ من `<html lang>` عبر قاموس صغير `{ar:{…}, en:{…}}`.

---

## 7. اللغتين
- `ar/`: `<html lang="ar" dir="rtl">` + `bootstrap.rtl.min.css`. `en/`: `<html lang="en" dir="ltr">` + `bootstrap.min.css`.
- `style.css` يستخدم logical properties فقط (`margin-inline-start`، `padding-inline`، `inset-inline-end`، `border-inline-start`…) — لا `left/right` إلا للأيقونات الاتجاهية، وتُعكس بـ `[dir="rtl"]`.
- زر اللغة ← `{{altLangUrl}}` (نفس الصفحة باللغة الأخرى).
- **النصوص:**
  - العربي يُعاد كتابته بالكامل (النص القديم منسوخ من PDF ومكسور: "االنظمه"، "املنخفض"…).
  - الإنجليزي يُصحَّح (Pump، Listed، Experience…).
  - اسم الشركة الموحّد: **ركن أجزال — RKFIRE** / **Rokn Agzal — RKFIRE**.
  - الإيميل: `info@rkfire.net` (بدل `info@rkfire.cet` الخاطئ)، `sales@rkfire.net` لفرع الدمام، `jed@rkfire.net` لجدة.
  - أرقام الفروع كما في الموقع القديم: الرياض وجدة `+966 53 600 1427`، الدمام `+966 50 652 9642`. واتساب: `+966 50 652 9642`.

---

## 8. الصور
- المصدر: الموقع القديم (`rkfire.net/wp-content/uploads/…`) — حوالي 115 صورة + اللوجو `rk-fire.png`.
- تُحمّل الصور الأصلية (بدون لاحقة المقاس `-WxH`) إلى مجلد مؤقت خارج المشروع، ثم تُحوّل إلى **WebP** بحد أقصى 1600px عرض بـ **ffmpeg** (متسطّب على الجهاز)، وتُنسخ بأسماء وصفية (مثل `products/ul-fm/end-suction-01.webp`) إلى `assets/images/`. اللوجو يبقى PNG + نسخة favicon.
- تُستبعد: `dummy.png`، `no_image.png`، صور الجداول (`table-*.png` — تُستخدم كمرجع فقط لكتابة جداول HTML).
- كل `<img>` له `width` و`height` و`alt` بلغة الصفحة، و`loading="lazy"` لكل ما تحت أول شاشة.
- صور Stock واضحة (مثل `fire-fighting-equipment-bahrain.jpg`) تُستخدم فقط كخلفيات ثانوية، لا في Hero أو المنتجات.
- ملاحظة للعميل: يُفضّل لوجو vector وصور حقيقية حديثة للمشاريع.

---

## 9. نموذج المحتوى (`CONTENT-MODEL.md`)
كل الحقول النصية بلغتين (`_ar` / `_en`). هذه الحقول هي أساس الـ migrations في Laravel.

| الكيان | الحقول |
|---|---|
| `ProductCategory` | slug، name، intro، image، sort |
| `Product` | slug، category، name، summary، description، drive_type (electric/diesel/jockey)، pump_type (end-suction/split-case/vertical-turbine)، flow_min/max (GPM)، head_min/max (PSI)، images[]، specs[] (label، value، unit)، catalog_pdf، is_featured |
| `System` | slug، name، standard (مثل NFPA 13)، summary، description، image، sort |
| `Service` | slug، name، description، image، group (maintenance/electrical/hvac/engineering) |
| `Project` | slug، title، client، city، year، systems[]، summary، images[]، is_featured |
| `Certificate` | title، issuer، image، sort |
| `Brand` | name، logo، url، sort |
| `Branch` | name، city، phone، email، map_url، is_head_office |
| `Setting` | company_name، whatsapp، default_email، social links، hero texts |

---

## 10. SEO والأداء والـ Accessibility
- **SEO:** title و`meta description` فريدين لكل صفحة ولغة؛ `h1` واحد؛ `canonical`؛ `hreflang` (ar، en، x-default ← ar)؛ Open Graph (title، description، image)؛ JSON-LD `LocalBusiness` بالفروع الثلاثة في الرئيسية وتواصل معنا.
- **الأداء:** WebP، lazy loading، `width/height`، خط محلي مع `preload` لوزن 400، لا reCAPTCHA، Swiper/GLightbox يُحمّلان فقط في الصفحات التي تحتاجهما، `preload` لصورة الـ Hero.
- **Accessibility:** تباين AA (الأحمر `#c8102e` على الأبيض ≈ 5.9:1 ✓)، `:focus-visible` واضح، تابات/قائمة/فورم بالكيبورد، `aria-live` لرسائل الفورم والفلتر، رابط "تخطي إلى المحتوى".

---

## 11. الاختبار والتحقق
1. `node build.js` ينجح بلا أخطاء ويُنتج 32 ملف.
2. كل صفحة × كل لغة على 375 / 768 / 1440: لا scroll أفقي، لا صور مكسورة، لا أخطاء console.
3. فحص الروابط: كل `href` داخلي يشير لملف موجود (سكريبت تحقق بسيط ضمن `build.js --check`).
4. يدويًا: زر اللغة، القائمة على الموبايل، التابات بالكيبورد، الفلاتر، الفورم متعدد الخطوات (حالات صحيحة وخاطئة)، `?product=`.
5. Lighthouse موبايل على `index.html` و`product-details.html` باللغتين: ≥ 90 Performance / SEO / Accessibility.

---

## 12. التسليم
- معاينة عبر Laragon: `http://rkfire-design.test/ar/`.
- ZIP لمجلدات `ar/` و`en/` و`assets/` و`index.html` يعمل من الجهاز بدون سيرفر (كل المسارات نسبية).
- `DESIGN.md` و`CONTENT-MODEL.md` كمرجع لمرحلة Laravel.
