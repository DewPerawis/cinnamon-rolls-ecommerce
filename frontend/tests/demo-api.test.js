const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const readSeed = require('./seed');

// demo-api.js is a browser script: it needs window and sessionStorage.
const storage = new Map();
globalThis.window = globalThis;
globalThis.sessionStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
};
require('../js/demo-api');

const { demoApi, resetDemoData } = window;
const ADMIN = { username: 'admin@cinnamonrolls.demo', password: 'demo1234' };

beforeEach(() => storage.clear());

const send = (method, url, body, token) =>
  demoApi(url, { method, headers: token ? { Authorization: `Bearer ${token}` } : {}, body: body && JSON.stringify(body) });
const get = async (url) => (await send('GET', url)).data;
const login = async () => (await send('POST', '/api/auth/login', ADMIN)).data.token;
const search = async (query) => (await get(`/api/search?${new URLSearchParams(query)}`)).map((product) => product.prod_id);

const DIMENSIONS = [
  // response key, category, lookup id and name columns, join table, search filter
  ['switches', 'Switch', 'switch_id', 'switch_type', 'ProductSwitch', 'switch'],
  ['cases', 'CaseTable', 'case_id', 'case_type', 'ProductCase', 'case'],
  ['keylangs', 'Keylang', 'key_lang_id', 'key_lang_name', 'ProductKeylang', 'keylang'],
  ['sizes', 'Size', 'size_id', 'size_type', 'ProductSize', 'size'],
  ['connections', 'Connection', 'connection_id', 'connection_type', 'ProductConnection', 'connection'],
  ['colors', 'Color', 'color_id', 'color_name', 'ProductColor', 'color'],
];

test('the sample data equals database/init.sql', async () => {
  const seed = readSeed();
  assert.equal(seed.Product.length, 10);
  assert.equal(seed.ProductPicture.length, 30);

  const options = await get('/api/detail/options');
  for (const [, table, id, name] of DIMENSIONS) {
    assert.deepEqual(
      options.filter((option) => option.category === table),
      seed[table].map((row) => ({ id: row[id], name: row[name], category: table }))
    );
  }

  const list = await get('/api/detail');
  assert.equal(list.length, 10);
  for (const product of seed.Product) {
    const expected = {
      ...product,
      pictures: seed.ProductPicture
        .filter((row) => row.prod_id === product.prod_id)
        .map((row) => ({ pic_id: row.pic_id, pic_url: row.pic_url, description: row.descrption })),
    };
    const joined = { ...expected };
    for (const [key, table, id, name, join] of DIMENSIONS) {
      const linked = new Set(seed[join].filter((row) => row.prod_id === product.prod_id).map((row) => row[id]));
      expected[key] = seed[table].filter((row) => linked.has(row[id])).map((row) => ({ id: row[id], name: row[name] }));
      joined[key] = expected[key].map((option) => option.name).join(',');
    }
    assert.deepEqual(await get(`/api/detail/${product.prod_id}`), expected);
    assert.deepEqual(list.find((item) => item.prod_id === product.prod_id), joined);
  }

  const [admin] = seed.Administrator;
  assert.equal((await send('POST', '/api/auth/login', { username: admin.adm_email, password: admin.adm_pass })).status, 200);
});

test('health, map key and markers', async () => {
  assert.deepEqual(await get('/api/health'), { status: 'ok' });
  assert.deepEqual(await get('/api/maps-key'), { apiKey: '' });
  assert.deepEqual(await get('/api/markers'), [{ lat: 13.7563, lng: 100.5018, title: 'Bangkok' }]);
  assert.equal((await send('GET', '/api/unknown')).status, 404);
});

test('search: text and price filters', async () => {
  assert.equal((await search({})).length, 10);
  assert.equal((await search({ name: '', type: '', lowestPrice: '' })).length, 10);
  assert.deepEqual(await search({ name: 'kEYchron' }), [3]);
  assert.deepEqual(await search({ type: 'TKL Mechanical' }), [8, 10]);
  assert.deepEqual(await search({ brand: 'Ducky' }), [4]);
  assert.deepEqual(await search({ lowestPrice: '8500' }), [1, 7, 8]);
  assert.deepEqual(await search({ highestPrice: '3500' }), [2, 9]);
  assert.deepEqual(await search({ lowestPrice: '3500', highestPrice: '3700' }), [2, 5]);
  assert.equal((await send('GET', '/api/search?lowestPrice=abc')).status, 400);
});

test('search: every option of the six dimensions matches the seed links', async () => {
  const seed = readSeed();
  for (const [, table, id, name, join, filter] of DIMENSIONS) {
    for (const option of seed[table]) {
      const expected = seed[join].filter((row) => row[id] === option[id]).map((row) => row.prod_id).sort((a, b) => a - b);
      assert.deepEqual(await search({ [filter]: option[name] }), expected, `${filter}=${option[name]}`);
    }
  }
  assert.deepEqual(await search({ switch: 'Red Linear', color: 'Black', keylang: 'Japanese' }), [1, 4]);
});

test('login rejects wrong and missing credentials', async () => {
  assert.equal((await send('POST', '/api/auth/login', { ...ADMIN, password: 'DEMO1234' })).status, 401);
  assert.equal((await send('POST', '/api/auth/login', { ...ADMIN, username: 'someone@example.com' })).status, 401);
  assert.equal((await send('POST', '/api/auth/login', {})).status, 400);
});

test('every write needs the demo token', async () => {
  for (const token of [undefined, 'null', 'wrong']) {
    for (const [method, url] of [['POST', '/api/detail'], ['PUT', '/api/detail/1'], ['DELETE', '/api/detail/1'], ['DELETE', '/api/detail/999']]) {
      assert.equal((await send(method, url, {}, token)).status, 401, `${method} ${url}`);
    }
  }
  assert.equal((await get('/api/detail')).length, 10);
});

test('create, edit, delete and reset', async () => {
  const token = await login();
  const created = await send('POST', '/api/detail', {
    prod_name: ' Test Board ', prod_brand: 'Acme', prod_type: '', prod_quantity: '5', prod_price: 1234, prod_detail: '',
    prod_switch: [3, 1], prod_color: [2], pictures: [{ pic_id: '', pic_url: '/img/banner.jpg' }, { pic_url: ' ' }],
  }, token);
  assert.deepEqual(created, { status: 201, data: { message: 'Product created successfully', prod_id: 11 } });

  const url = '/api/detail/11';
  const product = await get(url);
  assert.equal(product.prod_name, 'Test Board');
  assert.equal(product.prod_type, 'Mechanical');
  assert.equal(product.prod_quantity, 5);
  assert.deepEqual(product.switches, [{ id: 1, name: 'Red Linear' }, { id: 3, name: 'Brown Tactile' }]);
  assert.deepEqual(product.cases, []);
  assert.deepEqual(product.pictures, [{ pic_id: 31, pic_url: '/img/banner.jpg', description: null }]);
  assert.deepEqual(await search({ brand: 'acme' }), [11]);

  // Missing fields stay as they are, [] clears, and pictures not in the list are removed
  const update = { prod_price: 999, prod_switch: [], pictures: [{ pic_id: '31', pic_url: 'https://example.com/a.jpg' }, { pic_url: '/b.jpg' }] };
  assert.equal((await send('PUT', url, update, token)).status, 200);
  const updated = await get(url);
  assert.equal(updated.prod_price, 999);
  assert.equal(updated.prod_name, 'Test Board');
  assert.deepEqual(updated.switches, []);
  assert.deepEqual(updated.colors, [{ id: 2, name: 'White' }]);
  assert.deepEqual(updated.pictures.map((picture) => [picture.pic_id, picture.pic_url]), [[31, 'https://example.com/a.jpg'], [32, '/b.jpg']]);

  assert.equal((await send('DELETE', url, undefined, token)).status, 200);
  assert.equal((await send('GET', url)).status, 404);
  assert.equal((await send('DELETE', url, undefined, token)).status, 404);

  // A deleted id is not used again
  assert.equal((await send('POST', '/api/detail', { prod_name: 'Next', prod_quantity: 0, prod_price: 0 }, token)).data.prod_id, 12);

  await send('DELETE', '/api/detail/1', undefined, token);
  resetDemoData();
  assert.deepEqual(await search({}), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('invalid writes return 400 and change nothing', async () => {
  const token = await login();
  const valid = { prod_name: 'A', prod_quantity: 1, prod_price: 1 };
  for (const bad of [
    { prod_name: '' }, { prod_name: 5 }, { prod_name: 'x'.repeat(101) }, { prod_quantity: -1 }, { prod_price: 1.5 }, { prod_price: '' },
    { prod_switch: 'Red' }, { prod_switch: [0] }, { prod_switch: [11] }, { pictures: 'x' }, { pictures: [{ pic_url: 'javascript:alert(1)' }] },
  ]) {
    assert.equal((await send('POST', '/api/detail', { ...valid, ...bad }, token)).status, 400, JSON.stringify(bad));
    assert.equal((await send('PUT', '/api/detail/1', bad, token)).status, 400, JSON.stringify(bad));
  }
  assert.equal(storage.size, 0);
});

test('damaged stored data falls back to the sample data', async () => {
  await send('DELETE', '/api/detail/1', undefined, await login());
  const [key] = storage.keys();
  storage.set(key, '{broken');
  assert.equal((await get('/api/detail')).length, 10);
});

/** Runs app.js the way a page does and returns its helpers plus what they did. */
function loadApp({ demo, cartLinks = {}, stored = new Map() }) {
  const calls = { fetch: [], demo: [], redirects: [], banners: 0 };
  const listeners = {};
  const node = () => ({
    children: [],
    append(...children) { this.children.push(...children); },
    addEventListener() {},
    setAttribute(name, value) { this[name] = value; },
    querySelector(selector) { return this.children.find((child) => `.${child.className}` === selector) ?? null; },
  });
  const links = Object.entries(cartLinks).map(([href, count]) => Array.from({ length: count }, () => Object.assign(node(), { href }))).flat();
  const window = {
    addEventListener: (type, listener) => (listeners[type] = listener),
    API_BASE: 'http://api.test',
    location: { replace: (url) => calls.redirects.push(url) },
  };
  if (demo) window.DEMO_MODE = true;
  const reply = (list) => async (...args) => {
    list.push(args);
    return { status: 401, data: {}, json: async () => ({}) };
  };
  window.demoApi = reply(calls.demo);
  const context = vm.createContext({
    window,
    fetch: reply(calls.fetch),
    sessionStorage: { getItem: () => 'token', removeItem() {} },
    localStorage: {
      getItem: (key) => stored.get(key) ?? null,
      setItem: (key, value) => stored.set(key, value),
      removeItem: (key) => stored.delete(key),
    },
    document: {
      addEventListener() {},
      createElement: node,
      querySelectorAll: (selector) => links.filter((link) => selector.includes(`a[href="${link.href}"]`)),
      body: { prepend: () => calls.banners++ },
    },
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8'), context);
  const helpers = vm.runInContext('({ api, pageUrl, assetUrl, productImage, cart })', context);
  return { ...helpers, calls, links, listeners };
}

test('app.js uses clean URLs, fetch and no banner with Express', async () => {
  const { api, pageUrl, assetUrl, productImage, calls } = loadApp({ demo: false });
  assert.equal(pageUrl('detail', '?productId=1'), '/detail?productId=1');
  assert.equal(assetUrl('img/keyboard.jpg'), '/img/keyboard.jpg');
  assert.equal(productImage('/img/banner.jpg', '').src, '/img/banner.jpg');
  assert.equal(productImage('', '').src, '/img/keyboard.jpg');
  await assert.rejects(api('/api/detail/1', { method: 'DELETE', auth: true }), { status: 401 });
  assert.equal(calls.fetch[0][0], 'http://api.test/api/detail/1');
  assert.deepEqual([calls.demo.length, calls.banners, calls.redirects], [0, 0, ['/login']]);
});

test('app.js uses relative files, the demo API and a banner in demo mode', async () => {
  const { api, pageUrl, assetUrl, productImage, calls } = loadApp({ demo: true });
  assert.equal(pageUrl('detail', '?productId=1'), './detail.html?productId=1');
  assert.equal(assetUrl('img/keyboard.jpg'), './img/keyboard.jpg');
  assert.equal(productImage('/img/banner.jpg', '').src, './img/banner.jpg');
  assert.equal(productImage('https://example.com/a.jpg', '').src, 'https://example.com/a.jpg');
  await assert.rejects(api('/api/detail/1', { method: 'DELETE', auth: true }), { status: 401 });
  assert.equal(calls.demo[0][1].headers.Authorization, 'Bearer token');
  assert.deepEqual([calls.fetch.length, calls.banners, calls.redirects], [0, 1, ['./login.html']]);
});

test('the cart badge follows the number of items on every cart link', () => {
  for (const [demo, href] of [[false, '/cart'], [true, './cart.html']]) {
    const stored = new Map();
    const { cart, links, listeners } = loadApp({ demo, cartLinks: { [href]: 2, '/home': 1 }, stored });
    const [desktop, mobile, home] = links;
    const expectBadge = (text, hidden) => {
      for (const link of [desktop, mobile]) {
        assert.equal(link.children.length, 1); // updated in place, not added again
        assert.deepEqual([link.children[0].textContent, link.children[0].hidden], [text, hidden]);
      }
    };
    expectBadge('0', true);

    const item = { prod_id: 1, name: 'A', price: 10 };
    cart.add(item, 2);
    cart.add({ ...item, options: 'Red' });
    assert.equal(cart.count(), 3);
    expectBadge('3', false);
    assert.equal(desktop.children[0]['aria-label'], '3 items in cart');

    cart.setQuantity(1, 0);
    expectBadge('2', false);
    cart.setQuantity(0, 100);
    expectBadge('99+', false);
    cart.clear();
    expectBadge('0', true);

    // Another tab changed the cart
    stored.set(cart.KEY, JSON.stringify([{ ...item, quantity: 4 }, { ...item, quantity: 'x' }]));
    listeners.storage();
    expectBadge('4', false);
    assert.equal(home.children.length, 0);
  }
});
