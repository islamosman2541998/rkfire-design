#!/usr/bin/env node
// Downloads the old site's images listed in tools/images.json (cached in tmp/raw),
// converts them to WebP with ffmpeg and writes assets/images/** + tools/images-sizes.json.
// Usage: node tools/fetch-images.js
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const BASE = 'https://rkfire.net/wp-content/uploads/';
const RAW = path.join(ROOT, 'tmp', 'raw');
const OUT = path.join(ROOT, 'assets', 'images');
const MAX_WIDTH = 1600;

async function download(src) {
  const file = path.join(RAW, src.replace(/\//g, '__'));
  if (fs.existsSync(file)) return file;
  const res = await fetch(BASE + src);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${src}`);
  fs.mkdirSync(RAW, { recursive: true });
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

function size(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  return out.trim().split(',').map(Number);
}

function convert(input, output, maxWidth) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-vf', `scale='min(${maxWidth},iw)':-2`, '-c:v', 'libwebp', '-quality', '82', output]);
}

async function main() {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'images.json'), 'utf8'));
  const sizes = {};
  let failed = 0;
  for (const entry of manifest) {
    const output = path.join(OUT, entry.out);
    try {
      const input = await download(entry.src);
      fs.mkdirSync(path.dirname(output), { recursive: true });
      if (entry.copy) fs.copyFileSync(input, output);
      else convert(input, output, entry.maxWidth || MAX_WIDTH);
      sizes[entry.out] = size(output);
      console.log(`${sizes[entry.out].join('×').padEnd(10)} ${entry.out}`);
    } catch (err) {
      failed++;
      console.error(`✖ ${entry.out}: ${err.message}`);
    }
  }
  // Open Graph image (1200×630, cropped from the workshop hero photo).
  // assets/images/brand/ (logo, favicon) holds the official brand files and is maintained by hand, not imported.
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(RAW, 'fb__24.jpg'), '-vf', 'scale=1200:-2,crop=1200:630', '-q:v', '3', path.join(OUT, 'home', 'og.jpg')]);
  sizes['home/og.jpg'] = size(path.join(OUT, 'home', 'og.jpg'));
  fs.writeFileSync(path.join(__dirname, 'images-sizes.json'), JSON.stringify(sizes, null, 2) + '\n');
  console.log(`${Object.keys(sizes).length} images, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

main();
