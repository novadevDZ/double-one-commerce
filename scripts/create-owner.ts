import 'dotenv/config';
import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, pool } from '../src/db/index.ts';
import { users } from '../src/db/schema.ts';
import { hashPassword } from '../src/lib/password.ts';

async function main() {
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.OWNER_PASSWORD?.trim();

  if (!email || !password || password.length < 8) {
    console.error(
      'Set OWNER_EMAIL and OWNER_PASSWORD (min 8 chars) environment variables to provision the single owner via CLI, or complete first-run setup on /admin.'
    );
    process.exit(1);
  }

  const existingOwner = await db
    .select()
    .from(users)
    .where(eq(users.role, 'owner'));

  if (existingOwner.length > 0) {
    console.log(`Owner already provisioned: ${existingOwner[0].email}`);
    await pool.end();
    return;
  }

  const passwordHash = await hashPassword(password);
  await db.insert(users).values({
    uid: `owner-${crypto.randomUUID()}`,
    email,
    displayName: 'DOUBLE ONE Owner',
    passwordHash,
    role: 'owner',
  });

  console.log(`Single owner provisioned: ${email}`);
  await pool.end();
}

main().catch((err) => {
  console.error('Failed to provision owner:', err);
  process.exit(1);
});
