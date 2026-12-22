const db = require('../database/db');
const { createToken, safeEqual } = require('../middleware/authMiddleware');

exports.login = async (req, res) => {
  const { username, password } = req.body || {};
  // Only strings: mysql2 expands objects into SQL fragments.
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password are required' });
  }

  const rows = await db.query(
    'SELECT adm_id, adm_fname, adm_lname, adm_email, adm_pass FROM Administrator WHERE adm_email = ?',
    [username]
  );
  // Compared here rather than in SQL, where the default collation ignores case.
  const row = rows.find((candidate) => safeEqual(candidate.adm_pass, password));
  if (!row) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  const admin = { id: row.adm_id, name: `${row.adm_fname} ${row.adm_lname}`, email: row.adm_email };
  res.json({ success: true, token: createToken(admin), admin });
};
