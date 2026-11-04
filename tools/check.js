#!/usr/bin/env node
// Validates build output in ar/ and en/: structure, SEO basics, images, links.
// Usage: node tools/check.js   (exit 1 when problems are found)
const fs = require('node:fs');
const path = require('node:path');

const LANGS = ['ar', 'en'];
const EXTERNAL = /^(https?:|\/\/|mailto:|tel:|#|data:|javascript:)/i;
const FORBIDDEN_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.'];

const attrValues = (html) => [...html.matchAll(/\s(?:href|src)="([^"]*)"/gi)].map((m) => m[1]);
const titleOf = (html) => (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || '';
const descriptionOf = (html) => (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1]?.trim() || '';

function checkHtml(html, file) {
  const errors = [];
  const add = (msg) => errors.push(`${file}: ${msg}`);

  const h1 = (html.match(/<h1[\s>]/gi) || []).length;
  if (h1 !== 1) add(`expected exactly one <h1>, found ${h1}`);
  if (!titleOf(html)) add('missing <title>');
  if (!descriptionOf(html)) add('missing meta description');
  const htmlTag = html.match(/<html[^>]*>/i)?.[0] || '';
  if (!/\slang="[^"]+"/.test(htmlTag)) add('<html> missing lang');
  if (!/\sdir="[^"]+"/.test(htmlTag)) add('<html> missing dir');

  for (const img of html.match(/<img\b[^>]*>/gi) || []) {
    for (const attr of ['alt', 'width', 'height']) {
      if (!new RegExp(`\\s${attr}="`).test(img)) add(`<img> missing ${attr}: ${img.slice(0, 80)}`);
    }
  }

  for (const url of attrValues(html)) {
    if (FORBIDDEN_HOSTS.some((h) => url.includes(h))) add(`external CDN/font url not allowed: ${url}`);
    if (EXTERNAL.test(url)) continue;
    if (url.startsWith('/')) add(`root-relative link breaks file://: ${url}`);
    else if (url.split(/[?#]/)[0].endsWith('/')) add(`folder-style link breaks file://: ${url}`);
  }

  if (html.includes('{{')) add('leftover template variable {{…}}');
  if (/<!--\s*@include/.test(html)) add('leftover <!-- @include -->');
  return errors;
}

function checkLinks(file, html, root) {
  const base = path.dirname(path.join(root, file));
  return attrValues(html)
    .filter((url) => url && !EXTERNAL.test(url) && !url.startsWith('/'))
    .map((url) => url.split(/[?#]/)[0])
    .filter((target) => target && !fs.existsSync(path.join(base, decodeURIComponent(target))))
    .map((target) => `${file}: broken link ${target}`);
}

function checkUnique(pages) {
  const errors = [];
  const seen = new Map();
  for (const p of pages) {
    for (const field of ['title', 'description']) {
      const key = `${p.lang}|${field}|${p[field]}`;
      if (seen.has(key)) errors.push(`${p.file}: duplicate ${field} (same as ${seen.get(key)})`);
      else seen.set(key, p.file);
    }
  }
  return errors;
}

function runCheck(root) {
  const errors = [];
  const pages = [];
  for (const lang of LANGS) {
    const dir = path.join(root, lang);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.html'))) {
      const file = `${lang}/${name}`;
      const html = fs.readFileSync(path.join(dir, name), 'utf8');
      errors.push(...checkHtml(html, file), ...checkLinks(file, html, root));
      pages.push({ file, lang, title: titleOf(html), description: descriptionOf(html) });
    }
  }
  errors.push(...checkUnique(pages));
  if (errors.length) errors.forEach((e) => console.error(`✖ ${e}`));
  else console.log(`✓ ${pages.length} files OK`);
  return errors.length;
}

module.exports = { checkHtml, checkLinks, checkUnique, runCheck };

if (require.main === module) process.exitCode = runCheck(path.join(__dirname, '..')) > 0 ? 1 : 0;
