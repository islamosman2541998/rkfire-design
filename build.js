#!/usr/bin/env node
// Static site builder: src/pages/{ar,en} + src/partials/{ar,en} -> ar/, en/
// Usage: node build.js [--watch] [--check]
const fs = require('node:fs');
const path = require('node:path');

const LANGS = ['ar', 'en'];
const MAX_INCLUDE_DEPTH = 5;
const REQUIRED_META = ['title', 'description', 'nav'];
// Public address of the site. Canonical, hreflang and Open Graph URLs must be absolute
// (WhatsApp and other link previews ignore relative ones). Change it when the domain changes, then rebuild.
const SITE_URL = (process.env.SITE_URL || 'https://rk-fire.mius.it.com').replace(/\/+$/, '');

function parseMeta(html, file) {
  const match = html.match(/^\s*<!--\s*@meta\s+([\s\S]*?)\s*-->\r?\n?/);
  if (!match) throw new Error(`Missing @meta in ${file}`);
  let meta;
  try {
    meta = JSON.parse(match[1]);
  } catch {
    throw new Error(`Invalid @meta JSON in ${file}`);
  }
  for (const key of REQUIRED_META) {
    if (!(key in meta)) throw new Error(`Missing meta key "${key}" in ${file}`);
  }
  return { meta, body: html.slice(match[0].length) };
}

function resolveIncludes(html, lang, partialsDir, depth = 0) {
  if (depth > MAX_INCLUDE_DEPTH) throw new Error('Include depth exceeded');
  return html.replace(/<!--\s*@include\s+([\w-]+)\s*-->/g, (_, name) => {
    const file = path.join(partialsDir, lang, `${name}.html`);
    if (!fs.existsSync(file)) throw new Error(`Missing partial: ${name} (${lang})`);
    return resolveIncludes(fs.readFileSync(file, 'utf8'), lang, partialsDir, depth + 1);
  });
}

function renderVars(html, vars) {
  return html.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => {
    if (!(key in vars)) throw new Error(`Unknown variable {{${key}}}`);
    return String(vars[key]);
  });
}

function markActiveNav(html, nav) {
  if (!nav) return html;
  const tagRe = new RegExp(`<[a-z][^>]*\\sdata-nav="${nav}"[^>]*>`, 'gi');
  return html.replace(tagRe, (tag) => {
    let out = /\sclass="/.test(tag)
      ? tag.replace(/\sclass="([^"]*)"/, (_, cls) => ` class="${cls} active"`)
      : tag.replace(/\s*\/?>$/, (end) => ` class="active"${end}`);
    out = out.replace(/\s*\/?>$/, (end) => ` aria-current="page"${end}`);
    return out;
  });
}

function pageVars(lang, page, meta) {
  const altLang = lang === 'ar' ? 'en' : 'ar';
  return {
    extraCss: '',
    extraJs: '',
    breadcrumb: '',
    jsonld: '',
    ...meta,
    lang,
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    page,
    siteUrl: SITE_URL,
    altLang,
    altLangUrl: `../${altLang}/${page}`,
    bootstrapCss: `../assets/vendor/bootstrap/bootstrap${lang === 'ar' ? '.rtl' : ''}.min.css`,
  };
}

function buildPage(file, lang, srcDir) {
  const html = fs.readFileSync(path.join(srcDir, 'pages', lang, file), 'utf8');
  const { meta, body } = parseMeta(html, `${lang}/${file}`);
  const full = resolveIncludes(body, lang, path.join(srcDir, 'partials'));
  return markActiveNav(renderVars(full, pageVars(lang, file, meta)), meta.nav);
}

function listPages(srcDir, lang) {
  const dir = path.join(srcDir, 'pages', lang);
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.html')).sort() : [];
}

function buildAll({ root }) {
  const srcDir = path.join(root, 'src');
  const pages = Object.fromEntries(LANGS.map((lang) => [lang, listPages(srcDir, lang)]));
  for (const lang of LANGS) {
    for (const other of LANGS.filter((l) => l !== lang)) {
      const missing = pages[lang].find((f) => !pages[other].includes(f));
      if (missing) throw new Error(`Page "${missing}" missing in ${other}`);
    }
  }
  // Render everything first so a broken page never leaves half-written output.
  const outputs = LANGS.flatMap((lang) => pages[lang].map((file) => ({
    out: path.join(root, lang, file),
    html: buildPage(file, lang, srcDir),
  })));
  for (const { out, html } of outputs) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
  }
  // Root index.html (redirect to /ar/ with its own link-preview tags) only needs the site address.
  const rootSrc = path.join(srcDir, 'index.html');
  if (fs.existsSync(rootSrc)) {
    fs.writeFileSync(path.join(root, 'index.html'), renderVars(fs.readFileSync(rootSrc, 'utf8'), { siteUrl: SITE_URL }));
  }
  // Drop output pages whose source was removed or renamed, so they never reach the check.
  for (const lang of LANGS) {
    const outDir = path.join(root, lang);
    for (const file of fs.readdirSync(outDir).filter((f) => f.endsWith('.html'))) {
      if (!pages[lang].includes(file)) fs.unlinkSync(path.join(outDir, file));
    }
  }
  return { written: outputs.map((o) => path.relative(root, o.out)) };
}

function runCli(args) {
  const root = __dirname;
  const build = () => {
    const { written } = buildAll({ root });
    console.log(`built ${written.length} files`);
  };
  try {
    build();
    if (args.includes('--check')) {
      const { runCheck } = require('./tools/check.js');
      if (runCheck(root) > 0) process.exitCode = 1;
    }
  } catch (err) {
    console.error(`✖ ${err.message}`);
    process.exitCode = 1;
  }
  if (args.includes('--watch')) {
    let timer;
    fs.watch(path.join(root, 'src'), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try { build(); } catch (err) { console.error(`✖ ${err.message}`); }
      }, 150);
    });
    console.log('watching src/ …');
  }
}

module.exports = { parseMeta, resolveIncludes, renderVars, markActiveNav, pageVars, buildAll };

if (require.main === module) runCli(process.argv.slice(2));
