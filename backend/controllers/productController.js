const db = require('../database/db');
const relations = require('../database/relations');

const PRODUCT_COLUMNS = 'p.prod_id, p.prod_name, p.prod_brand, p.prod_type, p.prod_quantity, p.prod_price, p.prod_detail';

const badRequest = (message) => Object.assign(new Error(message), { status: 400 });
const notFound = () => Object.assign(new Error('Product not found'), { status: 404 });

function parseId(value) {
  const id = Number(value);
  if (!/^\d+$/.test(value) || id < 1 || id > 2147483647) throw notFound();
  return id;
}

/**
 * Validates a create/update body. Returns { columns, links, pictures } holding only what was sent:
 * on update, a missing field keeps its current value and an empty array clears the group.
 */
function parseProductBody(body, { creating }) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw badRequest('A JSON object is required');
  // Older clients sent the key-language checkboxes in `prod_type`.
  if (Array.isArray(body.prod_type)) {
    const { prod_type: keylangs, ...rest } = body;
    body = { prod_keylang: keylangs, ...rest };
  }

  const columns = {};
  for (const [field, max] of [['prod_name', 100], ['prod_brand', 100], ['prod_type', 50], ['prod_detail', 10000]]) {
    if (body[field] === undefined) continue;
    if (typeof body[field] !== 'string') throw badRequest(`${field} must be text`);
    columns[field] = body[field].trim();
    if (columns[field].length > max) throw badRequest(`${field} must be at most ${max} characters`);
  }
  if ((creating || columns.prod_name !== undefined) && !columns.prod_name) throw badRequest('prod_name is required');
  if (columns.prod_type === '') columns.prod_type = 'Mechanical';

  for (const field of ['prod_quantity', 'prod_price']) {
    if (body[field] === undefined) {
      if (creating) throw badRequest(`${field} is required`);
      continue;
    }
    const raw = body[field];
    const value = typeof raw === 'string' && raw.trim() ? Number(raw) : raw;
    if (!Number.isInteger(value) || value < 0 || value > 2147483647) {
      throw badRequest(`${field} must be a whole number of 0 or more`);
    }
    columns[field] = value;
  }

  const links = [];
  for (const relation of relations) {
    const ids = body[relation.field];
    if (ids === undefined) continue;
    if (!Array.isArray(ids)) throw badRequest(`${relation.field} must be an array of ids`);
    const unique = [...new Set(ids.map(Number))];
    if (unique.some((id) => !Number.isInteger(id) || id < 1)) throw badRequest(`${relation.field} contains an invalid id`);
    links.push({ relation, ids: unique });
  }

  let pictures;
  if (body.pictures !== undefined) {
    if (!Array.isArray(body.pictures)) throw badRequest('pictures must be an array');
    pictures = body.pictures
      .map((picture) => ({
        // Ids can be numbers, numeric strings or temporary values such as "new_1".
        id: String(picture?.pic_id ?? ''),
        url: String(picture?.pic_url ?? '').trim(),
      }))
      .filter((picture) => picture.url);
    if (pictures.some((picture) => !/^(https?:\/\/|\/)/i.test(picture.url))) {
      throw badRequest('Picture URLs must start with http://, https:// or /');
    }
  }
  return { columns, links, pictures };
}

async function saveLinks(query, productId, links) {
  for (const { relation, ids } of links) {
    await query(`DELETE FROM ${relation.join} WHERE prod_id = ?`, [productId]);
    if (ids.length) {
      await query(`INSERT INTO ${relation.join} (${relation.id}, prod_id) VALUES ?`, [ids.map((id) => [id, productId])]);
    }
  }
}

/** Makes the stored pictures match the list: updates known ids, inserts the rest, deletes what is missing. */
async function savePictures(query, productId, pictures) {
  if (pictures === undefined) return;
  // Only ids that already belong to this product count, so a request cannot touch another product's pictures.
  const rows = await query('SELECT pic_id FROM ProductPicture WHERE prod_id = ?', [productId]);
  const remaining = new Set(rows.map((row) => String(row.pic_id)));
  const added = [];
  for (const { id, url } of pictures) {
    if (remaining.delete(id)) {
      await query('UPDATE ProductPicture SET pic_url = ? WHERE pic_id = ? AND prod_id = ?', [url, id, productId]);
    } else {
      added.push([url, productId]);
    }
  }
  if (remaining.size) {
    await query('DELETE FROM ProductPicture WHERE prod_id = ? AND pic_id IN (?)', [productId, [...remaining]]);
  }
  if (added.length) {
    await query('INSERT INTO ProductPicture (pic_url, prod_id) VALUES ?', [added]);
  }
}

exports.getAllProducts = async (req, res) => {
  const attributes = relations.map(
    (r) => `(SELECT GROUP_CONCAT(t.${r.name} ORDER BY t.${r.id}) FROM ${r.join} j JOIN ${r.table} t ON t.${r.id} = j.${r.id} WHERE j.prod_id = p.prod_id) AS ${r.key}`
  );
  // Pictures are read separately: GROUP_CONCAT cuts its result at 1024 bytes, which long URLs exceed.
  const [products, pictures] = await Promise.all([
    db.query(`SELECT ${PRODUCT_COLUMNS}, ${attributes.join(', ')} FROM Product p ORDER BY p.prod_id`),
    db.query('SELECT prod_id, pic_id, pic_url, descrption AS description FROM ProductPicture ORDER BY pic_id'),
  ]);

  const byProduct = new Map(products.map((product) => [product.prod_id, []]));
  for (const { prod_id: productId, ...picture } of pictures) byProduct.get(productId)?.push(picture);
  res.json(products.map((product) => ({ ...product, pictures: byProduct.get(product.prod_id) })));
};

exports.getProductById = async (req, res) => {
  const productId = parseId(req.params.id);
  const [product] = await db.query(`SELECT ${PRODUCT_COLUMNS} FROM Product p WHERE p.prod_id = ?`, [productId]);
  if (!product) throw notFound();

  await Promise.all([
    ...relations.map(async (r) => {
      product[r.key] = await db.query(
        `SELECT t.${r.id} AS id, t.${r.name} AS name FROM ${r.join} j JOIN ${r.table} t ON t.${r.id} = j.${r.id} WHERE j.prod_id = ? ORDER BY t.${r.id}`,
        [productId]
      );
    }),
    (async () => {
      product.pictures = await db.query(
        'SELECT pic_id, pic_url, descrption AS description FROM ProductPicture WHERE prod_id = ? ORDER BY pic_id',
        [productId]
      );
    })(),
  ]);
  res.json(product);
};

/** Every selectable value: the six lookup tables plus the types and brands currently in the catalogue. */
exports.getAllOptions = async (req, res) => {
  const lookups = relations.map((r) => `SELECT ${r.id} AS id, ${r.name} AS name, '${r.category}' AS category FROM ${r.table}`);
  const distinct = (column, category) =>
    db.query(`SELECT DISTINCT ${column} AS id, ${column} AS name, '${category}' AS category FROM Product WHERE ${column} <> '' ORDER BY ${column}`);
  // Types and brands are queried apart so that the UNION keeps the lookup ids numeric.
  const groups = await Promise.all([
    db.query(lookups.join(' UNION ALL ')),
    distinct('prod_type', 'Type'),
    distinct('prod_brand', 'Brand'),
  ]);
  res.json(groups.flat());
};

exports.createProduct = async (req, res) => {
  const { columns, links, pictures } = parseProductBody(req.body, { creating: true });
  const productId = await db.withTransaction(async (query) => {
    const result = await query('INSERT INTO Product SET ?', [columns]);
    await saveLinks(query, result.insertId, links);
    await savePictures(query, result.insertId, pictures);
    return result.insertId;
  });
  res.status(201).json({ message: 'Product created successfully', prod_id: productId });
};

exports.updateProductById = async (req, res) => {
  const productId = parseId(req.params.id);
  const { columns, links, pictures } = parseProductBody(req.body, { creating: false });
  await db.withTransaction(async (query) => {
    // Lock the row so that two simultaneous edits cannot interleave.
    const [product] = await query('SELECT prod_id FROM Product WHERE prod_id = ? FOR UPDATE', [productId]);
    if (!product) throw notFound();
    if (Object.keys(columns).length) await query('UPDATE Product SET ? WHERE prod_id = ?', [columns, productId]);
    await saveLinks(query, productId, links);
    await savePictures(query, productId, pictures);
  });
  res.json({ message: 'Product updated successfully', prod_id: productId });
};

exports.deleteProductById = async (req, res) => {
  const productId = parseId(req.params.id);
  await db.withTransaction(async (query) => {
    for (const table of ['ProductPicture', ...relations.map((r) => r.join)]) {
      await query(`DELETE FROM ${table} WHERE prod_id = ?`, [productId]);
    }
    const result = await query('DELETE FROM Product WHERE prod_id = ?', [productId]);
    if (!result.affectedRows) throw notFound();
  });
  res.json({ message: 'Product and related data deleted successfully' });
};
