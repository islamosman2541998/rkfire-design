const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { checkHtml, checkLinks, checkUnique } = require('../tools/check.js');

const page = (body, head = '<title>T</title><meta name="description" content="D">') =>
  `<!doctype html><html lang="ar" dir="rtl"><head>${head}</head><body>${body}</body></html>`;

test('checkHtml passes a valid page', () => {
  const html = page('<h1>X</h1><img src="../a.webp" alt="a" width="10" height="10"><a href="about.html">A</a><a href="https://wa.me/1">W</a><a href="tel:+1">T</a><a href="#main">S</a>');
  assert.deepEqual(checkHtml(html, 'ar/index.html'), []);
});

test('checkHtml flags root-relative and folder-style links', () => {
  const errors = checkHtml(page('<h1>X</h1><link href="/assets/x.css"><a href="products/">P</a>'), 'ar/x.html');
  assert.equal(errors.length, 2);
  assert.ok(errors.every((e) => e.startsWith('ar/x.html: ')));
});

test('checkHtml flags missing alt/width/height and multiple h1', () => {
  const errors = checkHtml(page('<h1>A</h1><h1>B</h1><img src="a.webp">'), 'f.html');
  assert.ok(errors.some((e) => /h1/.test(e)));
  assert.ok(errors.some((e) => /alt/.test(e)));
  assert.ok(errors.some((e) => /width/.test(e)));
  assert.ok(errors.some((e) => /height/.test(e)));
});

test('checkHtml flags missing title, description and html lang/dir', () => {
  const errors = checkHtml('<html><head></head><body><h1>X</h1></body></html>', 'f.html');
  for (const word of ['title', 'description', 'lang', 'dir']) {
    assert.ok(errors.some((e) => e.includes(word)), word);
  }
});

test('checkHtml flags leftover template syntax and CDN urls', () => {
  const errors = checkHtml(page('<h1>{{title}}</h1><!-- @include header --><link href="https://fonts.googleapis.com/css2?x"><script src="https://cdn.jsdelivr.net/npm/x.js"></script>'), 'f.html');
  assert.ok(errors.some((e) => e.includes('{{')));
  assert.ok(errors.some((e) => e.includes('@include')));
  assert.ok(errors.some((e) => e.includes('fonts.googleapis.com')));
  assert.ok(errors.some((e) => e.includes('cdn.')));
});

test('checkLinks flags missing target and ignores query/hash', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rk-links-'));
  fs.mkdirSync(path.join(root, 'ar'));
  fs.writeFileSync(path.join(root, 'ar', 'quote.html'), '');
  const html = '<a href="quote.html?product=x#top">Q</a><a href="missing.html">M</a><a href="https://x.com">E</a><a href="mailto:a@b.c">E</a>';
  const errors = checkLinks('ar/index.html', html, root);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /missing\.html/);
});

test('checkUnique flags duplicate titles per language only', () => {
  const errors = checkUnique([
    { file: 'ar/a.html', lang: 'ar', title: 'Same', description: 'd1' },
    { file: 'en/a.html', lang: 'en', title: 'Same', description: 'd2' },
    { file: 'ar/b.html', lang: 'ar', title: 'Same', description: 'd3' },
  ]);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /ar\/b\.html/);
});
