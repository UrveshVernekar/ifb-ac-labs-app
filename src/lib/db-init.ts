import mysql from "mysql2/promise";
import fs from "fs";
import path from "path";

let isProvisioning = false;
let isProvisioned = false;

function splitStatements(sql: string): string[] {
  const statements: string[] = [];
  let currentDelimiter = ";";
  let buffer = "";
  const lines = sql.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("DELIMITER ")) {
      currentDelimiter = trimmed.substring(10).trim();
      continue;
    }
    buffer += line + "\n";
    if (buffer.trimEnd().endsWith(currentDelimiter)) {
      let stmt = buffer.trimEnd();
      stmt = stmt.substring(0, stmt.length - currentDelimiter.length).trim();
      // Keep valid statements (ignoring empty or pure single-line comment blocks)
      const withoutComments = stmt.replace(/--.*$/gm, "").trim();
      if (withoutComments.length > 0) {
        statements.push(stmt);
      }
      buffer = "";
    }
  }
  return statements;
}

export async function ensureDatabaseProvisioned(): Promise<boolean> {
  if (isProvisioned) return true;
  if (isProvisioning) return false;

  // Skip during Next.js production build phase
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return true;
  }

  isProvisioning = true;

  const host = process.env.DB_HOST || "localhost";
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || "iotacuser";
  const password = process.env.DB_PASSWORD || "Iot@2026#$";
  const database = process.env.DB_NAME || "lab_db";

  console.log(`[DB Auto-Provision] Checking database '${database}' on ${host}:${port}...`);

  let conn: mysql.Connection | null = null;
  try {
    conn = await mysql.createConnection({
      host,
      port,
      user,
      password,
      connectTimeout: 5000,
    });

    // 1. Ensure database exists
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await conn.query(`USE \`${database}\`;`);

    // 2. Check if tables are already populated
    const [tableRows] = await conn.query<any[]>(
      "SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = ?;",
      [database]
    );
    const tableCount = tableRows[0]?.cnt || 0;

    if (tableCount >= 40) {
      console.log(
        `[DB Auto-Provision] ✓ Database '${database}' is fully populated (${tableCount} tables & views) on ${host}.`
      );
      isProvisioned = true;
      return true;
    }

    console.log(
      `[DB Auto-Provision] ⚡ Database '${database}' has only ${tableCount} tables on ${host}. Initializing full schema...`
    );

    // Locate initial schema dump
    const candidatePaths = [
      path.resolve(process.cwd(), "docker/initdb/01-init.sql"),
      path.resolve(process.cwd(), "01-init.sql"),
      path.resolve(__dirname, "../../docker/initdb/01-init.sql"),
      path.resolve(__dirname, "../docker/initdb/01-init.sql"),
    ];

    const sqlPath = candidatePaths.find((p) => fs.existsSync(p));

    if (!sqlPath) {
      console.warn(
        `[DB Auto-Provision] Warning: 01-init.sql not found in candidate paths. Skipping auto-fill.`
      );
      isProvisioned = true;
      return true;
    }

    console.log(`[DB Auto-Provision] Importing complete initial schema from: ${sqlPath}`);
    const sqlContent = fs.readFileSync(sqlPath, "utf8");
    const statements = splitStatements(sqlContent);

    // CRITICAL: Disable foreign key and unique checks so tables can be created in any order
    await conn.query("SET FOREIGN_KEY_CHECKS = 0;");
    await conn.query("SET UNIQUE_CHECKS = 0;");
    await conn.query("SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';");

    console.log(`[DB Auto-Provision] Executing ${statements.length} schema and seed statements...`);
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i].trim();
      if (!stmt) continue;
      try {
        await conn.query(stmt);
      } catch (err: any) {
        errorCount++;
        if (
          !err.message.includes("Unknown table") &&
          !err.message.includes("already exists")
        ) {
          console.warn(`[DB Auto-Provision] Notice on statement ${i + 1}: ${err.message}`);
        }
      }
    }

    // Re-enable foreign key constraints
    await conn.query("SET FOREIGN_KEY_CHECKS = 1;");
    await conn.query("SET UNIQUE_CHECKS = 1;");

    const [finalRows] = await conn.query<any[]>(
      "SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = ?;",
      [database]
    );
    const finalCount = finalRows[0]?.cnt || 0;

    console.log(
      `[DB Auto-Provision] ✓ Successfully provisioned database '${database}' (${finalCount} tables & views, ${errorCount} warnings) on ${host}!`
    );
    isProvisioned = true;
    return true;
  } catch (error: any) {
    console.error(`[DB Auto-Provision] Error during database check/provision:`, error.message);
    return false;
  } finally {
    isProvisioning = false;
    if (conn) {
      try {
        await conn.end();
      } catch {}
    }
  }
}
