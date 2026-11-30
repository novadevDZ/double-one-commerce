import 'dotenv/config';
import { pool } from '../src/db/index.ts';
import { seedDatabase } from '../src/db/seed-data.ts';

async function main() {
  console.log('Seeding DOUBLE ONE PostgreSQL database...');
  await seedDatabase();
  console.log('Seed completed cleanly.');
  await pool.end();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
