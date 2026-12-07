import mysql from 'mysql2/promise';
import { ensureDatabaseProvisioned } from './db-init';

// MySQL connection pool for lab_db
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'iotacuser',
  password: process.env.DB_PASSWORD || 'Iot@2026#$',
  database: process.env.DB_NAME || 'lab_db',
  port: Number(process.env.DB_PORT) || 3306,
  timezone: '+05:30',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

// Ensure every pooled MySQL session evaluates NOW(), CURDATE(), and DATETIME in IST (+05:30)
pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+05:30'");
});

export async function query<T = any>(sql: string, params: any[] = []): Promise<T> {
  try {
    const [rows] = await pool.execute(sql, params);
    return rows as T;
  } catch (err: any) {
    if (err && (err.code === 'ER_BAD_DB_ERROR' || err.errno === 1049)) {
      console.warn(`[DB] Database not found. Triggering automated provisioning...`);
      const provisioned = await ensureDatabaseProvisioned();
      if (provisioned) {
        const [rows] = await pool.execute(sql, params);
        return rows as T;
      }
    }
    throw err;
  }
}

export default pool;
