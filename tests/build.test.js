const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  parseMeta, resolveIncludes, renderVars, markActiveNav, pageVars, buildAll,
} = require('../build.js');

const FIXTURE_SRC = path.join(__dirname, 'fixtures', 'src');
const PARTIALS = path.join(FIXTURE_SRC, 'partials');

function tmpProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rk-build-'));
  fs.cpSync(FIXTURE_SRC, path.join(root, 'src'), { recursive: true });
  return root;
}

test('parseMeta returns meta and body', () => {
  const { meta, body } = parseMeta('<!-- @meta {"title":"T","description":"D","nav":"home"} -->\n<main></main>', 'x.html');
  assert.deepEqual(meta, { title: 'T', description: 'D', nav: 'home' });
  assert.equal(body, '<main></main>');
});

test('parseMeta throws on missing or invalid meta', () => {
  assert.throws(() => parseMeta('<main></main>', 'a.html'), { message: 'Missing @meta in a.html' });
  assert.throws(() => parseMeta('<!-- @meta {bad} -->\n<main></main>', 'b.html'), { message: 'Invalid @meta JSON in b.html' });
});

test('resolveIncludes inlines nested partials', () => {
  const out = resolveIncludes('<!-- @include head -->', 'ar', PARTIALS);
  assert.match(out, /<title>\{\{title\}\}<\/title>/);
  assert.match(out, /data-nav="home"/);
  assert.doesNotMatch(out, /@include/);
});

test('resolveIncludes throws on missing partial', () => {
  assert.throws(() => resolveIncludes('<!-- @include nope -->', 'ar', PARTIALS), { message: 'Missing partial: nope (ar)' });
});

test('resolveIncludes stops self-including partial', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rk-loop-'));
  fs.mkdirSync(path.join(dir, 'ar'));
  fs.writeFileSync(path.join(dir, 'ar', 'loop.html'), '<!-- @include loop -->');
  assert.throws(() => resolveIncludes('<!-- @include loop -->', 'ar', dir), { message: 'Include depth exceeded' });
});

test('renderVars replaces known and throws on unknown', () => {
  assert.equal(renderVars('<p>{{a}} {{ b }}</p>', { a: '1', b: '2' }), '<p>1 2</p>');
  assert.throws(() => renderVars('{{missing}}', {}), { message: 'Unknown variable {{missing}}' });
});

test('markActiveNav adds active and aria-current', () => {
  const html = '<a class="nav-link" data-nav="about">A</a><li data-nav="about">B</li><a class="nav-link" data-nav="contact">C</a>';
  const out = markActiveNav(html, 'about');
  assert.ok(out.includes('<a class="nav-link active" data-nav="about" aria-current="page">'));
  assert.ok(out.includes('<li data-nav="about" class="active" aria-current="page">'));
  assert.ok(out.includes('<a class="nav-link" data-nav="contact">'));
  assert.equal(markActiveNav(html, ''), html);
});

test('pageVars computes direction and alternate url', () => {
  const ar = pageVars('ar', 'about.html', {});
  assert.equal(ar.dir, 'rtl');
  assert.equal(ar.altLang, 'en');
  assert.equal(ar.altLangUrl, '../en/about.html');
  assert.ok(ar.bootstrapCss.endsWith('bootstrap.rtl.min.css'));
  assert.equal(ar.extraCss, '');
  const en = pageVars('en', 'about.html', { extraCss: '<link>' });
  assert.equal(en.dir, 'ltr');
  assert.equal(en.altLangUrl, '../ar/about.html');
  assert.ok(en.bootstrapCss.endsWith('/bootstrap.min.css'));
  assert.equal(en.extraCss, '<link>');
});

test('pageVars gives an absolute site url without a trailing slash (link previews need absolute URLs)', () => {
  const { siteUrl } = pageVars('ar', 'about.html', {});
  assert.match(siteUrl, /^https?:\/\/[^/]+(\/.*[^/])?$/);
});

test('buildAll fails when a page exists in only one language', () => {
  const root = tmpProject();
  fs.writeFileSync(path.join(root, 'src', 'pages', 'ar', 'only-ar.html'), '<!-- @meta {"title":"x","description":"y","nav":""} -->\n<h1>x</h1>');
  assert.throws(() => buildAll({ root }), { message: 'Page "only-ar.html" missing in en' });
  assert.equal(fs.existsSync(path.join(root, 'ar')), false);
});

test('buildAll removes stale output pages that no longer have a source', () => {
  const root = tmpProject();
  for (const lang of ['ar', 'en']) {
    fs.mkdirSync(path.join(root, lang), { recursive: true });
    fs.writeFileSync(path.join(root, lang, 'old-page.html'), '<h1>stale</h1>');
    fs.writeFileSync(path.join(root, lang, 'keep.txt'), 'not html');
  }
  buildAll({ root });
  for (const lang of ['ar', 'en']) {
    assert.equal(fs.existsSync(path.join(root, lang, 'old-page.html')), false, `${lang}/old-page.html`);
    assert.equal(fs.existsSync(path.join(root, lang, 'keep.txt')), true);
    assert.equal(fs.existsSync(path.join(root, lang, 'index.html')), true);
  }
});

test('buildAll writes both languages', () => {
  const root = tmpProject();
  const { written } = buildAll({ root });
  assert.equal(written.length, 2);
  const ar = fs.readFileSync(path.join(root, 'ar', 'index.html'), 'utf8');
  assert.match(ar, /dir="rtl"/);
  assert.match(ar, /<a class="nav-link active" data-nav="home"[^>]* aria-current="page">/);
  assert.doesNotMatch(ar, /<!-- @include|\{\{/);
  assert.match(fs.readFileSync(path.join(root, 'en', 'index.html'), 'utf8'), /dir="ltr"/);
});
