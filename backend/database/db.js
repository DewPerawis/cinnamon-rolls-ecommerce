const path = require('path');
const mysql = require('mysql2');

// backend/.env wins over the project-root .env. Real environment variables win over both.
require('dotenv').config({
  path: [path.join(__dirname, '..', '.env'), path.join(__dirname, '..', '..', '.env')],
  quiet: true,
});

// A pool connects lazily, so importing this file never needs a running MySQL server.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'cinnamonRolls_db',
  charset: 'utf8mb4',
  multipleStatements: true,
  waitForConnections: true,
  connectionLimit: 10,
});

/** Runs one query and resolves to its rows (or the result header for writes). */
async function query(sql, params = []) {
  const [rows] = await pool.promise().query(sql, params);
  return rows;
}

/**
 * Runs `work(query)` in a transaction on a single connection.
 * Commits when it resolves and rolls back when it throws.
 */
async function withTransaction(work) {
  const connection = await pool.promise().getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(async (sql, params = []) => (await connection.query(sql, params))[0]);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

const close = () => pool.promise().end();

module.exports = { pool, query, withTransaction, close };
