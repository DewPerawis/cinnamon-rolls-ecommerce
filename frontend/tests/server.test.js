const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = require('../server');

let server;
let base;
before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => {
  server.close();
  server.closeAllConnections();
});

const get = (url) => fetch(base + url, { redirect: 'manual' });
const htmlDir = path.join(__dirname, '..', 'html');
const pages = fs.readdirSync(htmlDir).map((file) => file.replace('.html', ''));

test('GET / redirects to /home', async () => {
  const res = await get('/');
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/home');
});

test('every page is served as HTML', async () => {
  for (const page of ['home', 'search', 'detail', 'cart', 'login', 'admin', 'edit', 'team', 'contact']) {
    const res = await get(`/${page}`);
    assert.equal(res.status, 200, page);
    assert.match(res.headers.get('content-type'), /text\/html/);
  }
});

test('.html URLs redirect and keep the query string', async () => {
  const res = await get('/detail.html?productId=1');
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/detail?productId=1');
});

test('unknown pages, server files and path traversal return 404', async () => {
  for (const url of ['/nope', '/server.js', '/package.json', '/node_modules/express/package.json', '/..%2fserver', '/%2e%2e%2fserver.js']) {
    assert.equal((await get(url)).status, 404, url);
  }
});

test('local links, scripts, styles and images in every page exist with the exact same case', () => {
  // Compared against directory listings because Windows and macOS ignore case but Linux does not.
  const files = new Set();
  for (const dir of ['css', 'js', 'img', 'img/navbar', 'img/team']) {
    for (const name of fs.readdirSync(path.join(__dirname, '..', dir))) files.add(`/${dir}/${name}`);
  }
  for (const page of pages) {
    const html = fs.readFileSync(path.join(htmlDir, `${page}.html`), 'utf8');
    assert.doesNotMatch(html, /localhost|mailto:/, page);
    for (const [, url] of html.matchAll(/(?:src|href)="((?:\.\.)?\/?[^"$:#]+)"/g)) {
      const clean = url.replace(/^\.\./, '').split('?')[0];
      if (/^\/(css|js|img)\//.test(clean)) assert.ok(files.has(clean), `${page}: ${url}`);
      else assert.ok(pages.includes(clean.slice(1)) && clean.startsWith('/'), `${page}: ${url}`);
    }
  }
});
