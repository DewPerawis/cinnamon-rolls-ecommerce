// Runs against a real MySQL server loaded with database/init.sql:
//   TEST_WITH_MYSQL=1 npm test
// It creates its own product and deletes it again, so the seed data is left as it was.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const skip = process.env.TEST_WITH_MYSQL === '1' ? false : 'set TEST_WITH_MYSQL=1 to run';
const db = require('../database/db');
const app = require('../server');
const { startServer } = require('./helpers');

let api;
let token;

before(async () => {
  if (!skip) api = await startServer(app);
});
after(async () => {
  await api?.close();
  await db.close();
});

test('schema: 18 tables and 10 seeded products', { skip }, async () => {
  const [{ tables }] = await db.query('SELECT COUNT(*) AS tables FROM information_schema.tables WHERE table_schema = DATABASE()');
  assert.equal(tables, 18);
  assert.equal((await api.request('GET', '/api/health')).status, 200);
  const { status, body } = await api.request('GET', '/api/detail');
  assert.equal(status, 200);
  assert.equal(body.length, 10);
  assert.ok(body.every((product) => product.pictures.length === 3 && product.prod_type && product.switches));
});

test('product detail and options', { skip }, async () => {
  const { status, body } = await api.request('GET', '/api/detail/1');
  assert.equal(status, 200);
  assert.equal(body.prod_name, 'Kaitom Keyboard');
  assert.deepEqual(body.switches.map((s) => s.name), ['Red Linear', 'Blue Clicky', 'Brown Tactile']);
  assert.equal(body.pictures.length, 3);

  const options = (await api.request('GET', '/api/detail/options')).body;
  const count = (category) => options.filter((option) => option.category === category).length;
  for (const category of ['Switch', 'CaseTable', 'Size', 'Color', 'Keylang', 'Connection', 'Brand']) assert.equal(count(category), 10, category);
  assert.equal(count('Type'), 5);
  assert.equal(typeof options.find((option) => option.category === 'Switch').id, 'number');
});

test('search filters', { skip }, async () => {
  const ids = async (query) => (await api.request('GET', `/api/search?${new URLSearchParams(query)}`)).body.map((p) => p.prod_id);
  assert.equal((await ids({})).length, 10);
  assert.deepEqual(await ids({ switch: 'Red Linear', lowestPrice: 3000 }), [1, 3, 4, 7, 9]);
  assert.deepEqual(await ids({ switch: 'Red Linear', lowestPrice: 3000, highestPrice: 4500 }), [3, 9]);
  assert.deepEqual(await ids({ type: 'TKL Mechanical' }), [8, 10]);
  assert.deepEqual(await ids({ brand: 'Akko', keylang: 'Thai' }), [9]);
  assert.deepEqual(await ids({ name: 'keychron', color: 'White', size: '65%', case: 'Plastic', connection: 'Bluetooth' }), [3]);
  assert.deepEqual(await ids({ name: '%' }), []);
  const [first] = (await api.request('GET', '/api/search?name=Kaitom')).body;
  assert.deepEqual(Object.keys(first), ['prod_id', 'prod_name', 'prod_brand', 'prod_type', 'prod_price', 'image_url']);
  assert.match(first.image_url, /^https:/);
});

test('login, create, update and delete a product', { skip }, async () => {
  const wrong = await api.request('POST', '/api/auth/login', { body: { username: 'admin@cinnamonrolls.demo', password: 'nope' } });
  assert.equal(wrong.status, 401);
  const login = await api.request('POST', '/api/auth/login', { body: { username: 'admin@cinnamonrolls.demo', password: 'demo1234' } });
  assert.equal(login.status, 200);
  token = login.body.token;

  // Create with no attributes or pictures
  const product = { prod_name: 'CI คีย์บอร์ด', prod_brand: 'CI', prod_quantity: 1, prod_price: 100, prod_detail: '' };
  assert.equal((await api.request('POST', '/api/detail', { body: product })).status, 401);
  const created = await api.request('POST', '/api/detail', { body: product, token });
  assert.equal(created.status, 201);
  const path = `/api/detail/${created.body.prod_id}`;

  try {
    let { body } = await api.request('GET', path);
    assert.equal(body.prod_name, product.prod_name);
    assert.equal(body.prod_type, 'Mechanical');
    for (const key of ['switches', 'cases', 'keylangs', 'sizes', 'connections', 'colors', 'pictures']) assert.deepEqual(body[key], [], key);

    // Fill all six attribute groups and add two pictures
    const attributes = { prod_switch: [1, 2], prod_case: [3], prod_keylang: [7], prod_size: [4], prod_connection: [1], prod_color: [1, 2] };
    const pictures = [{ pic_id: 'new_1', pic_url: 'https://example.com/1.jpg' }, { pic_id: Date.now(), pic_url: 'https://example.com/2.jpg' }];
    assert.equal((await api.request('PUT', path, { body: { prod_type: 'TKL Mechanical', prod_price: 250, ...attributes, pictures }, token })).status, 200);
    ({ body } = await api.request('GET', path));
    assert.equal(body.prod_price, 250);
    assert.equal(body.prod_type, 'TKL Mechanical');
    assert.deepEqual(body.switches.map((s) => s.id), [1, 2]);
    assert.deepEqual(body.keylangs, [{ id: 7, name: 'Thai' }]);
    assert.equal(body.pictures.length, 2);

    // Keep one picture, try to take over product 1's picture, and clear the colours
    const keep = { ...body.pictures[1], pic_url: 'https://example.com/2b.jpg' };
    await api.request('PUT', path, { body: { prod_color: [], pictures: [keep, { pic_id: 1, pic_url: 'https://example.com/x.jpg' }] }, token });
    ({ body } = await api.request('GET', path));
    assert.deepEqual(body.pictures.map((p) => p.pic_url), ['https://example.com/2b.jpg', 'https://example.com/x.jpg']);
    assert.deepEqual(body.colors, []);
    assert.deepEqual(body.switches.map((s) => s.id), [1, 2]);
    assert.doesNotMatch((await api.request('GET', '/api/detail/1')).body.pictures[0].pic_url, /example\.com/);

    // An unknown attribute id fails and rolls the whole update back
    const failed = await api.request('PUT', path, { body: { prod_name: 'changed', prod_switch: [9999] }, token });
    assert.equal(failed.status, 400);
    ({ body } = await api.request('GET', path));
    assert.equal(body.prod_name, product.prod_name);
    assert.deepEqual(body.switches.map((s) => s.id), [1, 2]);
  } finally {
    assert.equal((await api.request('DELETE', path, { token })).status, 200);
  }
  assert.equal((await api.request('GET', path)).status, 404);
  assert.equal((await api.request('DELETE', path, { token })).status, 404);
  assert.equal((await api.request('GET', '/api/detail')).body.length, 10);
});
