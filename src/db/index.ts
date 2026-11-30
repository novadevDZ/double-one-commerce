import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function getValidDatabaseUrl(): string | undefined {
  let url = process.env.DATABASE_URL?.trim();
  if (!url) return undefined;
  if (
    (url.startsWith('"') && url.endsWith('"')) ||
    (url.startsWith("'") && url.endsWith("'"))
  ) {
    url = url.slice(1, -1).trim();
  }
  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    return url;
  }
  return undefined;
}

export function hasDatabaseConfig(): boolean {
  return Boolean(
    getValidDatabaseUrl() ||
      (process.env.SQL_HOST?.trim() && process.env.SQL_DB_NAME?.trim())
  );
}

export const createPool = () => {
  if (!global._postgresPool) {
    const databaseUrl = getValidDatabaseUrl();
    const maxConnections = process.env.VERCEL === '1' ? 3 : 10;

    if (databaseUrl) {
      const isLocalhost =
        databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');
      global._postgresPool = new Pool({
        connectionString: databaseUrl,
        ssl: isLocalhost ? false : { rejectUnauthorized: false },
        max: maxConnections,
        connectionTimeoutMillis: 15000,
      });
    } else {
      global._postgresPool = new Pool({
        host: process.env.SQL_HOST,
        user: process.env.SQL_USER,
        password: process.env.SQL_PASSWORD,
        database: process.env.SQL_DB_NAME,
        max: maxConnections,
        connectionTimeoutMillis: 15000,
      });
    }

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL client:', err);
    });
  }
  return global._postgresPool;
};

export const pool = createPool();
export const db = drizzle(pool, { schema });
