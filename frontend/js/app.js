// Helpers shared by the pages. Load config.js first.

const formatBaht = (amount) => `฿${Number(amount).toLocaleString('en-US')}`;

/**
 * Creates an element. `props` are DOM properties; children may be elements or text.
 * Text is never parsed as HTML, so product data cannot inject markup.
 */
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// The static demo (see scripts/build-pages.js) has no server and lives in a subfolder, so its
// links are relative files. The Express frontend uses clean URLs from the site root.
const isDemo = window.DEMO_MODE === true;

/** Address of a page: pageUrl('detail', '?productId=1') */
const pageUrl = (name, query = '') => (isDemo ? `./${name}.html${query}` : `/${name}${query}`);

/** Address of a bundled file: assetUrl('img/keyboard.jpg') */
const assetUrl = (rel) => (isDemo ? `./${rel}` : `/${rel}`);

/** Product image that falls back to a bundled picture when the URL is missing or broken. */
function productImage(url, name, props = {}) {
  const fallback = assetUrl('img/keyboard.jpg');
  const img = el('img', { alt: name, ...props });
  img.onerror = () => {
    img.onerror = null;
    img.src = fallback;
  };
  // Pictures may be stored as a path from the site root, such as /img/banner.jpg
  img.src = /^\/(?!\/)/.test(url) ? assetUrl(url.slice(1)) : url || fallback;
  return img;
}

/** Sends one request to the backend, or to the in-browser API in demo mode. */
async function send(path, options) {
  if (isDemo) return window.demoApi(path, options);
  const res = await fetch(`${window.API_BASE}${path}`, options);
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

/** Calls the API and returns its JSON. Throws an Error with `status` when the request fails. */
async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) headers.Authorization = `Bearer ${session.token()}`;

  let res;
  try {
    res = await send(path, { method, headers, body: body && JSON.stringify(body) });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }
  const { status, data } = res;
  if (auth && status === 401) {
    session.logout();
    throw Object.assign(new Error('Your session has expired. Please log in again.'), { status: 401 });
  }
  if (status < 200 || status > 299) throw Object.assign(new Error(data.message || `Request failed (${status})`), { status });
  return data;
}

/** Admin login state for this browser tab. The API checks the token on every write. */
const session = {
  token: () => sessionStorage.getItem('adminToken'),
  login: (token) => sessionStorage.setItem('adminToken', token),
  logout() {
    sessionStorage.removeItem('adminToken');
    window.location.replace(pageUrl('login'));
  },
  /** Sends visitors without a token to the login page. Returns whether the page may continue. */
  require() {
    if (this.token()) return true;
    window.location.replace(pageUrl('login'));
    return false;
  },
};

/** Prototype shopping cart kept in localStorage. Nothing is sent to the server. */
const cart = {
  KEY: 'cinnamonRollsCart',
  items() {
    try {
      const items = JSON.parse(localStorage.getItem(this.KEY));
      return Array.isArray(items) ? items : [];
    } catch {
      return [];
    }
  },
  save(items) {
    localStorage.setItem(this.KEY, JSON.stringify(items));
    updateCartBadges();
  },
  /** Adds an item. The same product with the same options becomes one line. */
  add({ prod_id, name, price, image, options = '' }, quantity = 1) {
    const items = this.items();
    const line = items.find((item) => item.prod_id === prod_id && item.options === options);
    if (line) line.quantity += quantity;
    else items.push({ prod_id, name, price, image, options, quantity });
    this.save(items);
  },
  /** Sets the quantity of one line. Zero or less removes it. */
  setQuantity(index, quantity) {
    const items = this.items();
    if (quantity > 0) items[index].quantity = quantity;
    else items.splice(index, 1);
    this.save(items);
  },
  clear() {
    localStorage.removeItem(this.KEY);
    updateCartBadges();
  },
  /** Number of items, counting quantities. */
  count() {
    return this.items().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  },
  total() {
    return this.items().reduce((sum, item) => sum + item.price * item.quantity, 0);
  },
};

/** Shows the number of items on every cart link in the navbar and the mobile menu. */
function updateCartBadges() {
  const count = cart.count();
  for (const link of document.querySelectorAll('a[href="/cart"], a[href="./cart.html"]')) {
    let badge = link.querySelector('.cart-badge');
    if (!badge) {
      badge = el('span', { className: 'cart-badge' });
      link.append(badge);
    }
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.setAttribute('aria-label', `${count} ${count === 1 ? 'item' : 'items'} in cart`);
    badge.hidden = count === 0;
  }
}

/** Briefly shows "Added" on an add-to-cart button. */
function flashAdded(button) {
  const label = button.dataset.label || (button.dataset.label = button.textContent);
  button.textContent = 'Added ✓';
  clearTimeout(button.flashTimer);
  button.flashTimer = setTimeout(() => (button.textContent = label), 1200);
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('[data-logout]')) return;
  event.preventDefault();
  session.logout();
});

/** Tells visitors of the static build that there is no real server behind it. */
function showDemoBanner() {
  const reset = el('button', { type: 'button', className: 'btn btn-sm btn-outline-light py-0' }, 'Reset Demo Data');
  reset.addEventListener('click', () => {
    window.resetDemoData();
    window.location.reload();
  });
  document.body.prepend(el('div', { className: 'demo-banner', role: 'note' },
    el('strong', {}, 'Static Demo Mode (GitHub Pages). '),
    'Sample data runs in your browser and product changes last only for this tab. For the real Express + MySQL 8 app, run ',
    el('code', {}, 'docker compose up --build'),
    '. ',
    reset));
}

window.addEventListener('storage', updateCartBadges); // changes made in other tabs
updateCartBadges();

if (isDemo) showDemoBanner();
