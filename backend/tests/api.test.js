// API tests with a mocked database layer. No MySQL needed.
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const db = require('../database/db');
const app = require('../server');
const { createToken, verifyToken } = require('../middleware/authMiddleware');
const { startServer } = require('./helpers');

const ADMIN_ROW = { adm_id: 1, adm_fname: 'Demo', adm_lname: 'Admin', adm_email: 'admin@cinnamonrolls.demo', adm_pass: 'demo1234' };
const NEW_PRODUCT = { prod_name: 'Test Board', prod_brand: 'Test', prod_type: 'TKL Mechanical', prod_quantity: 3, prod_price: 1500, prod_detail: 'x' };

let api;
let calls; // every { sql, params } sent to the fake database
let respond; // (sql, params) => rows, set by each test

before(async () => {
  const run = async (sql, params = []) => {
    calls.push({ sql, params });
    return respond(sql, params) ?? [];
  };
  db.query = run;
  db.withTransaction = (work) => work(run);
  api = await startServer(app);
});
after(() => api.close());
beforeEach(() => {
  calls = [];
  respond = () => [];
});

const token = () => createToken({ id: 1, name: 'Demo Admin', email: ADMIN_ROW.adm_email });
const sent = (pattern) => calls.filter((call) => pattern.test(call.sql));

test('GET /api/health returns ok without touching the database', async () => {
  const res = await api.request('GET', '/api/health');
  assert.deepEqual(res, { status: 200, body: { status: 'ok' } });
  assert.equal(calls.length, 0);
});

test('unknown routes and malformed JSON return JSON errors', async () => {
  assert.equal((await api.request('GET', '/api/nope')).status, 404);
  assert.equal((await api.request('POST', '/api/auth/login', { body: '{bad' })).status, 400);
});

test('login returns a verifiable token and never the password', async () => {
  respond = () => [ADMIN_ROW];
  const res = await api.request('POST', '/api/auth/login', { body: { username: ADMIN_ROW.adm_email, password: 'demo1234' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.deepEqual(res.body.admin, { id: 1, name: 'Demo Admin', email: ADMIN_ROW.adm_email });
  assert.equal(verifyToken(res.body.token).email, ADMIN_ROW.adm_email);
  assert.ok(!JSON.stringify(res.body).includes('demo1234'));
});

test('login rejects a wrong password, wrong case and unknown user with 401', async () => {
  respond = (sql, [email]) => (email === ADMIN_ROW.adm_email ? [ADMIN_ROW] : []);
  for (const [username, password] of [[ADMIN_ROW.adm_email, 'wrong'], [ADMIN_ROW.adm_email, 'DEMO1234'], ['nobody@example.com', 'demo1234']]) {
    const res = await api.request('POST', '/api/auth/login', { body: { username, password } });
    assert.deepEqual(res, { status: 401, body: { success: false, message: 'Invalid credentials' } });
  }
});

test('login rejects non-string credentials before querying', async () => {
  const res = await api.request('POST', '/api/auth/login', { body: { username: { adm_email: 1 }, password: 'x' } });
  assert.equal(res.status, 400);
  assert.equal(calls.length, 0);
});

test('write routes return 401 without a valid token', async () => {
  const [payload, signature] = token().split('.');
  const forged = Buffer.from(JSON.stringify({ id: 99, exp: 9999999999 })).toString('base64url');
  const bad = [undefined, 'garbage', `${forged}.${signature}`, `${payload}.x`, createToken({ id: 1 }, -1)];
  for (const [method, path] of [['POST', '/api/detail'], ['PUT', '/api/detail/1'], ['DELETE', '/api/detail/1']]) {
    for (const value of bad) {
      const res = await api.request(method, path, { body: NEW_PRODUCT, token: value });
      assert.equal(res.status, 401, `${method} with ${value}`);
    }
  }
  assert.equal(calls.length, 0);
});

test('GET /api/detail attaches pictures to their own product', async () => {
  respond = (sql) =>
    /FROM ProductPicture ORDER/.test(sql)
      ? [{ prod_id: 2, pic_id: 5, pic_url: 'https://example.com/a.jpg', description: null }]
      : [{ prod_id: 1, prod_name: 'A' }, { prod_id: 2, prod_name: 'B' }];
  const { status, body } = await api.request('GET', '/api/detail');
  assert.equal(status, 200);
  assert.deepEqual(body[0].pictures, []);
  assert.deepEqual(body[1].pictures, [{ pic_id: 5, pic_url: 'https://example.com/a.jpg', description: null }]);
});

test('GET /api/detail/:id returns the product with each attribute group', async () => {
  respond = (sql) => {
    if (/FROM Product p/.test(sql)) return [{ prod_id: 1, prod_name: 'A' }];
    if (/FROM ProductSwitch/.test(sql)) return [{ id: 1, name: 'Red Linear' }];
    return [];
  };
  const { status, body } = await api.request('GET', '/api/detail/1');
  assert.equal(status, 200);
  assert.deepEqual(body.switches, [{ id: 1, name: 'Red Linear' }]);
  for (const key of ['cases', 'keylangs', 'sizes', 'connections', 'colors', 'pictures']) assert.deepEqual(body[key], []);
});

test('GET /api/detail/:id returns 404 for unknown and invalid ids', async () => {
  for (const id of ['999', 'abc', '0', '1%20OR%201']) {
    assert.equal((await api.request('GET', `/api/detail/${id}`)).status, 404, id);
  }
});

test('GET /api/detail/options includes lookups, types and brands', async () => {
  respond = (sql) => {
    if (/UNION ALL/.test(sql)) return [{ id: 1, name: 'Red Linear', category: 'Switch' }];
    return [{ id: 'x', name: 'x', category: /'Type'/.test(sql) ? 'Type' : 'Brand' }];
  };
  const { status, body } = await api.request('GET', '/api/detail/options');
  assert.equal(status, 200);
  assert.deepEqual(body.map((option) => option.category), ['Switch', 'Type', 'Brand']);
});

test('GET /api/search binds every filter as a parameter', async () => {
  const filters = {
    name: "60%' OR 1=1", type: 'TKL Mechanical', brand: 'IKBC', switch: 'Red Linear', case: 'Steel',
    keylang: 'Thai', size: '75%', connection: 'Wired', color: 'Black', lowestPrice: '3000', highestPrice: '9000',
  };
  const { status } = await api.request('GET', `/api/search?${new URLSearchParams(filters)}`);
  assert.equal(status, 200);
  const [{ sql, params }] = calls;
  assert.deepEqual(params, ["%60\\%' OR 1=1%", 'TKL Mechanical', 'IKBC', 'Red Linear', 'Steel', 'Thai', '75%', 'Wired', 'Black', 3000, 9000]);
  assert.equal(sql.match(/\?/g).length, params.length);
  assert.ok(!sql.includes('OR 1=1'));
});

test('GET /api/search ignores empty filters and rejects a non-numeric price', async () => {
  await api.request('GET', '/api/search?name=&type=&lowestPrice=');
  assert.deepEqual(calls[0].params, []);
  assert.ok(!calls[0].sql.includes('WHERE pp.prod_id = p.prod_id AND'));
  assert.equal((await api.request('GET', '/api/search?lowestPrice=abc')).status, 400);
});

test('POST /api/detail stores the product, links and pictures', async () => {
  respond = (sql) => (/INSERT INTO Product SET/.test(sql) ? { insertId: 11 } : []);
  const body = { ...NEW_PRODUCT, prod_switch: ['1', '2', '2'], prod_keylang: [7], prod_color: [], pictures: [{ pic_id: 'new_1', pic_url: 'https://example.com/a.jpg' }] };
  const res = await api.request('POST', '/api/detail', { body, token: token() });
  assert.equal(res.status, 201);
  assert.equal(res.body.prod_id, 11);
  assert.deepEqual(sent(/INSERT INTO ProductSwitch/)[0].params, [[[1, 11], [2, 11]]]);
  assert.deepEqual(sent(/INSERT INTO ProductKeylang/)[0].params, [[[7, 11]]]);
  assert.equal(sent(/INSERT INTO ProductColor/).length, 0);
  assert.deepEqual(sent(/INSERT INTO ProductPicture/)[0].params, [[['https://example.com/a.jpg', 11]]]);
});

test('POST /api/detail validates its input', async () => {
  const invalid = [
    { prod_name: ' ' }, { prod_price: -1 }, { prod_price: '' }, { prod_quantity: 1.5 }, { prod_switch: 'x' },
    { prod_switch: ['x'] }, { pictures: {} }, { pictures: [{ pic_url: 'javascript:alert(1)' }] },
  ];
  for (const change of invalid) {
    const res = await api.request('POST', '/api/detail', { body: { ...NEW_PRODUCT, ...change }, token: token() });
    assert.equal(res.status, 400, JSON.stringify(change));
  }
  assert.equal(calls.length, 0);
});

test('PUT /api/detail/:id accepts numeric picture ids, updates, inserts and removes pictures', async () => {
  respond = (sql) => {
    if (/FOR UPDATE/.test(sql)) return [{ prod_id: 1 }];
    if (/SELECT pic_id/.test(sql)) return [{ pic_id: 1 }, { pic_id: 2 }];
    return [];
  };
  // 1 is kept, 2 was removed in the form, 1766400000000 is an unknown Date.now()-style id
  const pictures = [{ pic_id: 1, pic_url: 'https://example.com/1.jpg' }, { pic_id: 1766400000000, pic_url: 'https://example.com/n.jpg' }];
  const res = await api.request('PUT', '/api/detail/1', { body: { ...NEW_PRODUCT, pictures }, token: token() });
  assert.equal(res.status, 200);
  assert.deepEqual(sent(/UPDATE ProductPicture/)[0].params, ['https://example.com/1.jpg', '1', 1]);
  assert.deepEqual(sent(/DELETE FROM ProductPicture/)[0].params, [1, ['2']]);
  assert.deepEqual(sent(/INSERT INTO ProductPicture/)[0].params, [[['https://example.com/n.jpg', 1]]]);
});

test('PUT /api/detail/:id leaves missing fields alone, clears empty ones and maps legacy keylang ids', async () => {
  respond = (sql) => (/FOR UPDATE/.test(sql) ? [{ prod_id: 1 }] : []);
  await api.request('PUT', '/api/detail/1', { body: { prod_price: '10', prod_size: [], prod_type: ['3'] }, token: token() });
  assert.deepEqual(sent(/UPDATE Product SET/)[0].params, [{ prod_price: 10 }, 1]);
  assert.equal(sent(/DELETE FROM ProductSize/).length, 1);
  assert.equal(sent(/INSERT INTO ProductSize/).length, 0);
  assert.deepEqual(sent(/INSERT INTO ProductKeylang/)[0].params, [[[3, 1]]]);
  assert.equal(sent(/ProductSwitch|ProductPicture/).length, 0);
});

test('PUT and DELETE return 404 for an unknown product', async () => {
  respond = (sql) => (/^DELETE/.test(sql) ? { affectedRows: 0 } : []);
  assert.equal((await api.request('PUT', '/api/detail/999', { body: NEW_PRODUCT, token: token() })).status, 404);
  assert.equal((await api.request('DELETE', '/api/detail/999', { token: token() })).status, 404);
});

test('database failures return a generic 500', async (t) => {
  t.mock.method(console, 'error', () => {});
  respond = () => {
    throw new Error('secret table name');
  };
  const res = await api.request('GET', '/api/detail');
  assert.deepEqual(res, { status: 500, body: { message: 'Internal server error' } });
});
