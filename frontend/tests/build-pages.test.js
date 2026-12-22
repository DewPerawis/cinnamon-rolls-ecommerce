const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { buildPages } = require('../scripts/build-pages');

let output;
let files; // paths relative to the output folder, in their exact case
before(() => {
  output = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-'));
  buildPages(output);
  files = new Set(fs.readdirSync(output, { recursive: true }).map((file) => file.replaceAll('\\', '/')));
});
after(() => fs.rmSync(output, { recursive: true, force: true }));

const read = (file) => fs.readFileSync(path.join(output, file), 'utf8');
const pages = () => [...files].filter((file) => file.endsWith('.html'));

test('builds every page plus index.html and .nojekyll', () => {
  const sources = fs.readdirSync(path.join(__dirname, '..', 'html'));
  assert.deepEqual(pages().sort(), [...sources, 'index.html'].sort());
  assert.ok(files.has('.nojekyll'));
  assert.match(read('index.html'), /url=\.\/home\.html/);
});

test('every link in the built pages is relative and points to an existing file', () => {
  for (const page of pages()) {
    for (const [, url] of read(page).matchAll(/\b(?:src|href)="([^"]*)"/g)) {
      if (/^(https:\/\/|#)/.test(url)) continue;
      assert.match(url, /^\.\/[^/]/, `${page}: ${url}`);
      assert.ok(files.has(url.slice(2).split('?')[0]), `${page}: ${url}`);
    }
  }
  assert.match(read('admin.html'), /href="\.\/edit\.html\?mode=create"/);
});

test('scripts and styles have no address that starts at the site root', () => {
  // On GitHub Pages the site lives in a subfolder, so "/home" or "/css/..." would leave it.
  for (const page of pages()) {
    const html = read(page);
    assert.doesNotMatch(html, /\.\.\/(css|img|js)\//, page);
    assert.doesNotMatch(html, /["'`]\/(?!api\/)[a-z]/i, page);
  }
  for (const file of [...files].filter((name) => name.endsWith('.css'))) {
    for (const [, url] of read(file).matchAll(/(?:@import\s*|url\(\s*)["']?([^"')\s;]+)/g)) {
      if (!/^(https:|data:)/.test(url)) assert.ok(files.has(path.posix.join('css', url)), `${file}: ${url}`);
    }
  }
});

test('demo mode is switched on before app.js in the build, and nowhere in the source', () => {
  for (const page of pages()) {
    const scripts = [...read(page).matchAll(/<script(?: src="\.\/js\/([\w-]+\.js)")?>(window\.DEMO_MODE = true;)?/g)]
      .map(([, src, flag]) => src || flag)
      .filter(Boolean);
    const usesApp = scripts.includes('app.js');
    assert.deepEqual(scripts, usesApp ? ['config.js', 'window.DEMO_MODE = true;', 'demo-api.js', 'app.js'] : [], page);
    const source = path.join(__dirname, '..', 'html', page);
    if (fs.existsSync(source)) assert.doesNotMatch(fs.readFileSync(source, 'utf8'), /DEMO_MODE|demo-api/, page);
  }
});

test('pages show no email address or student ID', () => {
  for (const page of pages()) assert.doesNotMatch(read(page), /@[\w-]+(\.[\w-]+)*\.(edu|ac\.th)|Student ID|\bNum:/i, page);
});
