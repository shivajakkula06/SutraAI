import mysql from 'mysql2/promise';

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'text2sql_demo',
  waitForConnections: true,
  connectionLimit: 5,
  dateStrings: true,
  ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
});

let schemaCache = null;

export async function getSchema(force = false) {
  if (schemaCache && !force) return schemaCache;

  const dbName = process.env.DB_NAME || 'text2sql_demo';

  const [cols] = await pool.query(
    `SELECT TABLE_NAME AS tbl, COLUMN_NAME AS col, COLUMN_TYPE AS type, COLUMN_KEY AS ckey
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ?
     ORDER BY TABLE_NAME, ORDINAL_POSITION`,
    [dbName]
  );

  const [fks] = await pool.query(
    `SELECT TABLE_NAME AS tbl, COLUMN_NAME AS col,
            REFERENCED_TABLE_NAME AS refTbl, REFERENCED_COLUMN_NAME AS refCol
     FROM information_schema.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL`,
    [dbName]
  );

  const tables = {};
  for (const c of cols) {
    if (!tables[c.tbl]) tables[c.tbl] = [];
    tables[c.tbl].push({ name: c.col, type: c.type, key: c.ckey });
  }

  schemaCache = { tables, foreignKeys: fks };
  return schemaCache;
}

export function schemaToText(schema) {
  const lines = [];
  for (const [table, columns] of Object.entries(schema.tables)) {
    const colText = columns
      .map((c) => `${c.name} ${c.type}${c.key === 'PRI' ? ' PRIMARY KEY' : ''}`)
      .join(', ');
    lines.push(`${table}(${colText})`);
  }
  if (schema.foreignKeys.length) {
    lines.push('', 'Foreign keys:');
    for (const fk of schema.foreignKeys) {
      lines.push(`${fk.tbl}.${fk.col} -> ${fk.refTbl}.${fk.refCol}`);
    }
  }
  return lines.join('\n');
}

export async function runReadOnly(sql) {
  const conn = await pool.getConnection();
  try {
    await conn.query(process.env.DB_SSL === 'true' ? 'START TRANSACTION' : 'START TRANSACTION READ ONLY'); // 👈 marchina line
    const [rows, fields] = await conn.query({ sql, timeout: 10000 });
    await conn.query('ROLLBACK');
    const columns = (fields || []).map((f) => f.name);
    return { columns, rows: Array.isArray(rows) ? rows : [] };
  } catch (err) {
    try { await conn.query('ROLLBACK'); } catch {}
    throw err;
  } finally {
    conn.release();
  }
}
