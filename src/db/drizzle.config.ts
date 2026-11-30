import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL?.trim();
const sqlHost = process.env.SQL_HOST?.trim();
const sqlDbName = process.env.SQL_DB_NAME?.trim();
const adminUser = process.env.SQL_ADMIN_USER?.trim();
const adminPassword = process.env.SQL_ADMIN_PASSWORD?.trim();

if (!databaseUrl && (!sqlHost || !sqlDbName || !adminUser || !adminPassword)) {
  throw new Error(
    'Set DATABASE_URL (Neon PostgreSQL) in environment variables.'
  );
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: databaseUrl
    ? { url: databaseUrl }
    : {
        host: sqlHost!,
        user: adminUser!,
        password: adminPassword!,
        database: sqlDbName!,
        ssl: false,
      },
  verbose: true,
});
