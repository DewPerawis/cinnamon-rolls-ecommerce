const db = require('../database/db');
const relations = require('../database/relations');

/** First value of a query parameter as a trimmed string ('' when absent). */
const text = (value) => String((Array.isArray(value) ? value[0] : value) ?? '').trim();

/** Turns /api/search query parameters into SQL plus bound values. */
function buildSearchQuery(query) {
  const where = [];
  const params = [];
  const add = (condition, value) => {
    where.push(condition);
    params.push(value);
  };

  // Escape LIKE wildcards so that "60%" matches a literal percent sign.
  if (text(query.name)) add('p.prod_name LIKE ?', `%${text(query.name).replace(/[\\%_]/g, '\\$&')}%`);
  if (text(query.type)) add('p.prod_type = ?', text(query.type));
  if (text(query.brand)) add('p.prod_brand = ?', text(query.brand));

  for (const r of relations) {
    const value = text(query[r.filter]);
    if (value) {
      add(
        `EXISTS (SELECT 1 FROM ${r.join} j JOIN ${r.table} t ON t.${r.id} = j.${r.id} WHERE j.prod_id = p.prod_id AND t.${r.name} = ?)`,
        value
      );
    }
  }

  for (const [name, operator] of [['lowestPrice', '>='], ['highestPrice', '<=']]) {
    const value = text(query[name]);
    if (!value) continue;
    if (!Number.isFinite(Number(value))) {
      throw Object.assign(new Error(`${name} must be a number`), { status: 400 });
    }
    add(`p.prod_price ${operator} ?`, Number(value));
  }

  const sql = `
    SELECT p.prod_id, p.prod_name, p.prod_brand, p.prod_type, p.prod_price,
      (SELECT pp.pic_url FROM ProductPicture pp WHERE pp.prod_id = p.prod_id ORDER BY pp.pic_id LIMIT 1) AS image_url
    FROM Product p
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY p.prod_id`;
  return { sql, params };
}

exports.buildSearchQuery = buildSearchQuery;

exports.searchProducts = async (req, res) => {
  const { sql, params } = buildSearchQuery(req.query);
  res.json(await db.query(sql, params));
};
