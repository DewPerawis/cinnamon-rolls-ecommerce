// In-browser stand-in for the Express + MySQL API, used only by the static GitHub Pages build
// (see scripts/build-pages.js). It answers the same requests with the same JSON as backend/.
// Product changes live in sessionStorage, so they last for one browser tab.
(() => {
  // Sample data, equal to database/init.sql (tests/demo-api.test.js compares them).
  // An option's id is its position in `names`, starting at 1.
  const DIMENSIONS = [
    {
      key: 'switches', field: 'prod_switch', filter: 'switch', category: 'Switch',
      names: ['Red Linear', 'Blue Clicky', 'Brown Tactile', 'Black Linear', 'Silver Speed', 'Green Clicky', 'Silent Red', 'Silent Black', 'Holy Panda Tactile', 'Optical Red'],
    },
    {
      key: 'cases', field: 'prod_case', filter: 'case', category: 'CaseTable',
      names: ['Plastic', 'Aluminum', 'Steel', 'Polycarbonate', 'ABS Plastic', 'Brass', 'Carbon Fiber', 'Wooden', 'Acrylic', 'Magnesium Alloy'],
    },
    {
      key: 'keylangs', field: 'prod_keylang', filter: 'keylang', category: 'Keylang',
      names: ['US English', 'UK English', 'German', 'French', 'Japanese', 'Korean', 'Thai', 'Spanish', 'Italian', 'Russian'],
    },
    {
      key: 'sizes', field: 'prod_size', filter: 'size', category: 'Size',
      names: ['Full Size (100%)', 'Tenkeyless (TKL, 80%)', '75%', '65%', '60%', '40%', 'Numpad Only', 'Ergo Layout', 'Split Keyboard', 'Macropad'],
    },
    {
      key: 'connections', field: 'prod_connection', filter: 'connection', category: 'Connection',
      names: ['Wired', 'Wireless', 'Bluetooth', '2.4GHz Wireless', 'USB-C', 'Micro-USB', 'Detachable Cable', 'Type-C Wireless Combo', 'Dual Mode', 'Wired + Wireless'],
    },
    {
      key: 'colors', field: 'prod_color', filter: 'color', category: 'Color',
      names: ['Black', 'White', 'Grey', 'Silver', 'Blue', 'Pink', 'Red', 'Purple', 'Green', 'Gold'],
    },
  ];

  const SEED_PRODUCTS = [
    {
      prod_id: 1, prod_name: 'Kaitom Keyboard', prod_brand: 'Mechanical Keyboards', prod_type: 'Custom Mechanical',
      prod_quantity: 34, prod_price: 10500, prod_detail: 'High performance custom mechanical keyboard.',
      switches: [1, 2, 3], cases: [2, 3, 6], keylangs: [1, 2, 5], sizes: [3], connections: [1], colors: [1, 2, 4, 6],
      pictures: [
        { pic_id: 1, pic_url: 'https://i.pcmag.com/imagery/articles/044a4pYZNk91QwMe8l3DSM1-5..v1708624706.jpg', description: 'Kaitom Mechanical Keyboard Image' },
        { pic_id: 2, pic_url: 'https://media.cybernews.com/images/750w/2020/12/feature-coolest-mechanical-keyboards.jpg', description: 'Kaitom Mechanical Keyboard Image' },
        { pic_id: 3, pic_url: 'https://assets.hardwarezone.com/img/2022/06/board-paul-esch-laurent-8ssNFn4VPLg-unsplash.jpg', description: 'Kaitom Mechanical Keyboard Image' },
      ],
    },
    {
      prod_id: 2, prod_name: 'Red Dragon K530', prod_brand: 'Red Dragon', prod_type: 'Wireless Mechanical',
      prod_quantity: 50, prod_price: 3500, prod_detail: 'RGB compact mechanical keyboard.',
      switches: [2, 4, 9], cases: [2, 6, 7], keylangs: [1, 2, 7], sizes: [5], connections: [2], colors: [5, 6, 9],
      pictures: [
        { pic_id: 4, pic_url: 'https://www.redragonzone.com/cdn/shop/products/K530_RGB_2_450x450.png?v=1579515230', description: 'Red Dragon Keyboard Image' },
        { pic_id: 5, pic_url: 'https://gamingplanet.store/wp-content/uploads/2022/07/WeChat-Screenshot_20220729141331.png', description: 'Red Dragon Keyboard Image' },
        { pic_id: 6, pic_url: 'https://tpucdn.com/review/redragon-k530-draconic-keyboard/images/title.jpg', description: 'Red Dragon Keyboard Image' },
      ],
    },
    {
      prod_id: 3, prod_name: 'Keychron K6', prod_brand: 'Keychron', prod_type: 'Wireless Mechanical',
      prod_quantity: 45, prod_price: 4200, prod_detail: 'Wireless mechanical keyboard for Mac and Windows.',
      switches: [1, 3, 6], cases: [1, 7, 9], keylangs: [1, 2, 6], sizes: [4], connections: [3], colors: [2, 7, 9],
      pictures: [
        { pic_id: 7, pic_url: 'https://i.rtings.com/assets/products/tQ2RTucR/keychron-k6/design-medium.jpg?format=auto', description: 'Keychron K6 Image' },
        { pic_id: 8, pic_url: 'https://ae01.alicdn.com/kf/Sb1d991da7dde4f089496a79002344fb5L.png', description: 'Keychron K6 Image' },
        { pic_id: 9, pic_url: 'https://m.media-amazon.com/images/I/71fU7LzTSrL._AC_UF894,1000_QL80_.jpg', description: 'Keychron K6 Image' },
      ],
    },
    {
      prod_id: 4, prod_name: 'Ducky One 2 Mini', prod_brand: 'Ducky', prod_type: 'Compact Mechanical',
      prod_quantity: 20, prod_price: 4900, prod_detail: 'Famous 60% mechanical keyboard.',
      switches: [1, 4, 7], cases: [3, 5, 9], keylangs: [1, 5, 8], sizes: [5], connections: [2], colors: [1, 8, 9],
      pictures: [
        { pic_id: 10, pic_url: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT20WrrWlu8w57bYRMylzXwUu5fDR4bTzEZeQ&s', description: 'Ducky Mini Image' },
        { pic_id: 11, pic_url: 'https://images.mmorpg.com/images/contentImages/192020/13.jpg', description: 'Ducky Mini Image' },
        { pic_id: 12, pic_url: 'https://m.media-amazon.com/images/I/71+A9npPAgL._AC_UF894,1000_QL80_.jpg', description: 'Ducky Mini Image' },
      ],
    },
    {
      prod_id: 5, prod_name: 'Anne Pro 2', prod_brand: 'Anne', prod_type: 'Wireless Mechanical',
      prod_quantity: 25, prod_price: 3700, prod_detail: 'Popular Bluetooth mechanical keyboard.',
      switches: [4, 5, 10], cases: [3, 5, 10], keylangs: [1, 4, 8, 9], sizes: [5], connections: [3], colors: [6, 8, 10],
      pictures: [
        { pic_id: 13, pic_url: 'https://i5.walmartimages.com/asr/465fa0e1-0c1f-4398-a1a8-7b5f4733721b.25a5591640f56880cd59d902935573ab.jpeg', description: 'Anne Pro 2 Image' },
        { pic_id: 14, pic_url: 'https://m.media-amazon.com/images/I/61SjS2rzDzL._AC_SL1500_.jpg', description: 'Anne Pro 2 Image' },
        { pic_id: 15, pic_url: 'https://m.media-amazon.com/images/I/61SjS2rzDzL.jpg', description: 'Anne Pro 2 Image' },
      ],
    },
    {
      prod_id: 6, prod_name: 'Leopold FC660C', prod_brand: 'Leopold', prod_type: 'Electrocapacitive',
      prod_quantity: 10, prod_price: 7900, prod_detail: 'Topre electrocapacitive keyboard.',
      switches: [3, 7, 9], cases: [2, 3, 4], keylangs: [1, 2, 6], sizes: [2], connections: [1], colors: [7, 9, 10],
      pictures: [
        { pic_id: 16, pic_url: 'https://i.imgur.com/fc2s6e6.jpg', description: 'Leopold Keyboard Image' },
        { pic_id: 17, pic_url: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQtsf8_Qw8c_Cd3obVDConyty8pLsIkAwRGqw&s', description: 'Leopold Keyboard Image' },
        { pic_id: 18, pic_url: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRWcw0wCUdQNBQqU6fQnmI1UYCBYZ1biicWag&s', description: 'Leopold Keyboard Image' },
      ],
    },
    {
      prod_id: 7, prod_name: 'Glorious GMMK Pro', prod_brand: 'Glorious', prod_type: 'Custom Mechanical',
      prod_quantity: 18, prod_price: 9900, prod_detail: 'Hot-swappable 75% keyboard.',
      switches: [1, 9, 10], cases: [3, 8, 9], keylangs: [1, 2, 4], sizes: [3], connections: [4], colors: [1, 4, 5],
      pictures: [
        { pic_id: 19, pic_url: 'https://www.gloriousgaming.com/cdn/shop/articles/ecee2ff3348d60eb50e1be200a786643.jpg?v=1676047089', description: 'Glorious GMMK Pro Image' },
        { pic_id: 20, pic_url: 'https://image.makewebeasy.net/makeweb/m_1920x0/f33oHmgTS/glorious/71G2tidWYxL__AC_SL1500_.jpg?v=202405291424', description: 'Glorious GMMK Pro Image' },
        { pic_id: 21, pic_url: 'https://www.gloriousgaming.com/cdn/shop/files/GLO-GMMK-P75-RGB-W_Web_Lifestyle2.webp?v=1720570780&width=800', description: 'Glorious GMMK Pro Image' },
      ],
    },
    {
      prod_id: 8, prod_name: 'Varmilo VA87M', prod_brand: 'Varmilo', prod_type: 'TKL Mechanical',
      prod_quantity: 22, prod_price: 8500, prod_detail: 'High-quality prebuilt mechanical keyboard.',
      switches: [3, 7, 10], cases: [2, 3, 9], keylangs: [1, 2, 3], sizes: [2], connections: [5], colors: [2, 3, 9],
      pictures: [
        { pic_id: 22, pic_url: 'https://www.mechanicalkeyboards.co.id/assets/uploads/products/thumbs/1125x1125/MKID_Varmilo_VA87M_Vintage_Days_CMYK_White_LED_1.jpg', description: 'Varmilo VA87M Image' },
        { pic_id: 23, pic_url: 'https://i.rtings.com/assets/products/bJrHmS7E/varmilo-va87m/design-medium.jpg?format=auto', description: 'Varmilo VA87M Image' },
        { pic_id: 24, pic_url: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTKTa0iffx-9tNAa6NW_zTveET-P6i3j5yRlg&s', description: 'Varmilo VA87M Image' },
      ],
    },
    {
      prod_id: 9, prod_name: 'Akko 3068B', prod_brand: 'Akko', prod_type: 'Wireless Mechanical',
      prod_quantity: 30, prod_price: 3200, prod_detail: 'Compact wireless mechanical keyboard.',
      switches: [1, 4, 5], cases: [1, 2, 3], keylangs: [1, 2, 7], sizes: [4], connections: [2], colors: [3, 6, 9],
      pictures: [
        { pic_id: 25, pic_url: 'https://img.overclockers.co.uk/images/KB-003-AO/5534ffeab9f779b4b1d0b13491f08d34.jpg', description: 'Akko 3068B Image' },
        { pic_id: 26, pic_url: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSB0dbP25vejnjJ9aUDtlHH1tTUTMi0jC4dlA&s', description: 'Akko 3068B Image' },
        { pic_id: 27, pic_url: 'https://en.akkogear.com/wp-content/uploads/2022/05/Black-Cyan-3068B-Plus-XQ.jpg', description: 'Akko 3068B Image' },
      ],
    },
    {
      prod_id: 10, prod_name: 'IKBC CD87', prod_brand: 'IKBC', prod_type: 'TKL Mechanical',
      prod_quantity: 15, prod_price: 4100, prod_detail: 'Solid TKL mechanical keyboard.',
      switches: [4, 5, 8], cases: [3, 5, 8], keylangs: [1, 2], sizes: [2], connections: [1], colors: [4, 7, 8],
      pictures: [
        { pic_id: 28, pic_url: 'https://iqunix.store/cdn/shop/products/iqunix-og80-dark-side-wireless-mechanical-keyboard-657267_720x.jpg?v=1686823791', description: 'IKBC CD87 Image' },
        { pic_id: 29, pic_url: 'https://images-cdn.ubuy.co.id/633c0dc352b04e690428900d-ikbc-cd87-v2-ergonomic-mechanical.jpg', description: 'IKBC CD87 Image' },
        { pic_id: 30, pic_url: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRm6EXPJRZrjuZZ0kWUgphI8rDmVAgehDpejg&s', description: 'IKBC CD87 Image' },
      ],
    },
  ];

  // Public demo account, documented in README.md. It protects nothing: all of this runs in the visitor's browser.
  const ADMIN = { id: 1, name: 'Demo Admin', email: 'admin@cinnamonrolls.demo' };
  const ADMIN_PASSWORD = 'demo1234';
  const DEMO_TOKEN = 'static-demo-token';

  const STORAGE_KEY = 'cinnamonRollsDemoStore';
  const MAX_INT = 2147483647;
  const PRODUCT_COLUMNS = ['prod_id', 'prod_name', 'prod_brand', 'prod_type', 'prod_quantity', 'prod_price', 'prod_detail'];

  const fail = (status, message, extra) => Object.assign(new Error(message), { status, data: { ...extra, message } });
  const same = (a, b) => String(a ?? '').toLowerCase() === String(b).toLowerCase(); // like the MySQL collation
  const pick = (object, keys) => Object.fromEntries(keys.map((key) => [key, object[key]]));

  // ---- Stored data -------------------------------------------------------------------------

  const seedStore = () => ({ products: SEED_PRODUCTS, nextProductId: 11, nextPictureId: 31 });

  /** Returns a private copy, so a request that fails halfway changes nothing. */
  function load() {
    try {
      const store = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
      if (Array.isArray(store.products)) return store;
    } catch {}
    return structuredClone(seedStore());
  }

  const save = (store) => sessionStorage.setItem(STORAGE_KEY, JSON.stringify(store));

  function resetDemoData() {
    sessionStorage.removeItem(STORAGE_KEY);
  }

  // ---- Requests ----------------------------------------------------------------------------

  function login({ username, password }) {
    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      throw fail(400, 'Username and password are required', { success: false });
    }
    if (!same(ADMIN.email, username) || password !== ADMIN_PASSWORD) throw fail(401, 'Invalid credentials', { success: false });
    return { success: true, token: DEMO_TOKEN, admin: ADMIN };
  }

  function listProducts() {
    return load().products.map((product) => ({
      ...pick(product, PRODUCT_COLUMNS),
      ...Object.fromEntries(DIMENSIONS.map(({ key, names }) => [key, product[key].map((id) => names[id - 1]).join(',') || null])),
      pictures: product.pictures,
    }));
  }

  function findProduct(store, id) {
    const product = /^\d+$/.test(id) && store.products.find((candidate) => candidate.prod_id === Number(id));
    if (!product) throw fail(404, 'Product not found');
    return product;
  }

  function getProduct(id) {
    const product = findProduct(load(), id);
    return {
      ...pick(product, PRODUCT_COLUMNS),
      ...Object.fromEntries(DIMENSIONS.map(({ key, names }) => [key, product[key].map((optionId) => ({ id: optionId, name: names[optionId - 1] }))])),
      pictures: product.pictures,
    };
  }

  function listOptions() {
    const { products } = load();
    const distinct = (column, category) =>
      [...new Set(products.map((product) => product[column]).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, 'en'))
        .map((name) => ({ id: name, name, category }));
    return [
      ...DIMENSIONS.flatMap(({ names, category }) => names.map((name, index) => ({ id: index + 1, name, category }))),
      ...distinct('prod_type', 'Type'),
      ...distinct('prod_brand', 'Brand'),
    ];
  }

  function searchProducts(params) {
    const text = (name) => (params.get(name) ?? '').trim();
    const price = (name) => {
      if (!text(name)) return null;
      if (!Number.isFinite(Number(text(name)))) throw fail(400, `${name} must be a number`);
      return Number(text(name));
    };
    const lowest = price('lowestPrice');
    const highest = price('highestPrice');

    return load().products
      .filter((product) =>
        product.prod_name.toLowerCase().includes(text('name').toLowerCase()) &&
        (!text('type') || same(product.prod_type, text('type'))) &&
        (!text('brand') || same(product.prod_brand, text('brand'))) &&
        DIMENSIONS.every(({ key, filter, names }) => !text(filter) || product[key].some((id) => same(names[id - 1], text(filter)))) &&
        (lowest === null || product.prod_price >= lowest) &&
        (highest === null || product.prod_price <= highest))
      .map((product) => ({
        ...pick(product, ['prod_id', 'prod_name', 'prod_brand', 'prod_type', 'prod_price']),
        image_url: product.pictures[0]?.pic_url ?? null,
      }));
  }

  /** Same rules as parseProductBody in the backend: a missing field is left alone, [] clears a group. */
  function parseProduct(body, creating) {
    const changes = {};
    for (const [field, max] of [['prod_name', 100], ['prod_brand', 100], ['prod_type', 50], ['prod_detail', 10000]]) {
      if (body[field] === undefined) continue;
      if (typeof body[field] !== 'string') throw fail(400, `${field} must be text`);
      changes[field] = body[field].trim();
      if (changes[field].length > max) throw fail(400, `${field} must be at most ${max} characters`);
    }
    if ((creating || changes.prod_name !== undefined) && !changes.prod_name) throw fail(400, 'prod_name is required');
    if (changes.prod_type === '') changes.prod_type = 'Mechanical';

    for (const field of ['prod_quantity', 'prod_price']) {
      const raw = body[field];
      if (raw === undefined) {
        if (creating) throw fail(400, `${field} is required`);
        continue;
      }
      const value = typeof raw === 'string' && raw.trim() ? Number(raw) : raw;
      if (!Number.isInteger(value) || value < 0 || value > MAX_INT) {
        throw fail(400, `${field} must be a whole number of 0 or more`);
      }
      changes[field] = value;
    }

    for (const { key, field } of DIMENSIONS) {
      if (body[field] === undefined) continue;
      if (!Array.isArray(body[field])) throw fail(400, `${field} must be an array of ids`);
      changes[key] = [...new Set(body[field].map(Number))].sort((a, b) => a - b);
      if (changes[key].some((id) => !Number.isInteger(id) || id < 1)) throw fail(400, `${field} contains an invalid id`);
    }

    let pictures;
    if (body.pictures !== undefined) {
      if (!Array.isArray(body.pictures)) throw fail(400, 'pictures must be an array');
      pictures = body.pictures
        .map((picture) => ({ id: String(picture?.pic_id ?? ''), url: String(picture?.pic_url ?? '').trim() }))
        .filter((picture) => picture.url);
      if (pictures.some((picture) => !/^(https?:\/\/|\/)/i.test(picture.url))) {
        throw fail(400, 'Picture URLs must start with http://, https:// or /');
      }
    }
    return { changes, pictures };
  }

  /** The database rejects unknown option ids through its foreign keys. */
  function checkOptions(changes) {
    if (DIMENSIONS.some(({ key, names }) => changes[key]?.some((id) => id > names.length))) {
      throw fail(400, 'A selected option does not exist');
    }
  }

  /** Updates pictures the product already has, adds the others and drops the ones left out. */
  function applyPictures(store, product, pictures) {
    if (!pictures) return;
    const remaining = new Map(product.pictures.map((picture) => [String(picture.pic_id), picture]));
    const kept = [];
    const added = [];
    for (const { id, url } of pictures) {
      const known = remaining.get(id);
      remaining.delete(id);
      if (known) kept.push({ ...known, pic_url: url });
      else added.push({ pic_id: store.nextPictureId++, pic_url: url, description: null });
    }
    product.pictures = [...kept.sort((a, b) => a.pic_id - b.pic_id), ...added];
  }

  function createProduct(body) {
    const { changes, pictures } = parseProduct(body, true);
    checkOptions(changes);
    const store = load();
    const product = {
      prod_id: store.nextProductId++,
      prod_brand: null,
      prod_type: 'Mechanical',
      prod_detail: null,
      ...Object.fromEntries(DIMENSIONS.map(({ key }) => [key, []])),
      ...changes,
      pictures: [],
    };
    applyPictures(store, product, pictures);
    store.products.push(product);
    save(store);
    return { message: 'Product created successfully', prod_id: product.prod_id };
  }

  function updateProduct(id, body) {
    const { changes, pictures } = parseProduct(body, false);
    const store = load();
    const product = findProduct(store, id);
    checkOptions(changes);
    Object.assign(product, changes);
    applyPictures(store, product, pictures);
    save(store);
    return { message: 'Product updated successfully', prod_id: product.prod_id };
  }

  function deleteProduct(id) {
    const store = load();
    const product = findProduct(store, id);
    store.products = store.products.filter((other) => other !== product);
    save(store);
    return { message: 'Product and related data deleted successfully' };
  }

  // ---- Router ------------------------------------------------------------------------------

  function route(method, url, body, headers) {
    const [, id] = url.pathname.match(/^\/api\/detail\/([^/]+)$/) || [];
    const requireAdmin = () => {
      if (headers.Authorization !== `Bearer ${DEMO_TOKEN}`) throw fail(401, 'Admin login required', { success: false });
    };

    switch (`${method} ${id ? '/api/detail/:id' : url.pathname}`) {
      case 'GET /api/health': return { status: 'ok' };
      case 'GET /api/maps-key': return { apiKey: '' };
      case 'GET /api/markers': return [{ lat: 13.7563, lng: 100.5018, title: 'Bangkok' }];
      case 'POST /api/auth/login': return login(body);
      case 'GET /api/search': return searchProducts(url.searchParams);
      case 'GET /api/detail': return listProducts();
      case 'GET /api/detail/:id': return id === 'options' ? listOptions() : getProduct(id);
      case 'POST /api/detail': requireAdmin(); return createProduct(body);
      case 'PUT /api/detail/:id': requireAdmin(); return updateProduct(id, body);
      case 'DELETE /api/detail/:id': requireAdmin(); return deleteProduct(id);
      default: throw fail(404, 'Not found');
    }
  }

  /** Takes the same arguments as fetch and resolves to { status, data }. */
  async function demoApi(path, { method = 'GET', headers = {}, body } = {}) {
    try {
      const data = route(method, new URL(path, 'http://demo.invalid'), body ? JSON.parse(body) : {}, headers);
      return { status: method === 'POST' && path === '/api/detail' ? 201 : 200, data };
    } catch (error) {
      if (error.status) return { status: error.status, data: error.data };
      console.error(error);
      return { status: 500, data: { message: 'Internal server error' } };
    }
  }

  window.demoApi = demoApi;
  window.resetDemoData = resetDemoData;
})();
