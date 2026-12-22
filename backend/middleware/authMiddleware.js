const crypto = require('crypto');

const TOKEN_TTL_SECONDS = 8 * 60 * 60;

// Without a configured secret, use a random one: tokens then stop working when the server restarts.
const secret = process.env.ADMIN_TOKEN_SECRET || crypto.randomBytes(32).toString('hex');

const sign = (payload) => crypto.createHmac('sha256', secret).update(payload).digest('base64url');

/** Constant-time string comparison that also hides differences in length. */
function safeEqual(a, b) {
  const digest = (value) => crypto.createHash('sha256').update(String(value)).digest();
  return crypto.timingSafeEqual(digest(a), digest(b));
}

function createToken(admin, ttlSeconds = TOKEN_TTL_SECONDS) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = Buffer.from(JSON.stringify({ ...admin, exp })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

/** Returns the token's payload, or null if it is malformed, tampered with or expired. */
function verifyToken(token) {
  const [payload, signature, extra] = String(token || '').split('.');
  if (!payload || !signature || extra !== undefined || !safeEqual(signature, sign(payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.exp > Date.now() / 1000 ? data : null;
  } catch {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const [scheme, token] = (req.get('Authorization') || '').split(' ');
  const admin = /^bearer$/i.test(scheme) ? verifyToken(token) : null;
  if (!admin) {
    return res.status(401).json({ success: false, message: 'Admin login required' });
  }
  req.admin = admin;
  next();
}

module.exports = { createToken, verifyToken, requireAdmin, safeEqual };
