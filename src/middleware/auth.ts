import type { NextFunction, Request, Response } from 'express';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { adminSessions, users } from '../db/schema.ts';
import { hashSessionToken } from '../lib/password.ts';

export interface AuthOwner {
  uid: string;
  email: string;
  name: string;
}

export interface AuthRequest extends Request {
  user?: AuthOwner;
  ownerRecord?: typeof users.$inferSelect;
}

export async function verifyOwnerSessionToken(
  req: Request
): Promise<typeof users.$inferSelect | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const tokenHash = hashSessionToken(token);
  const rows = await db
    .select({
      owner: users,
      session: adminSessions,
    })
    .from(adminSessions)
    .innerJoin(users, eq(adminSessions.userId, users.id))
    .where(
      and(
        eq(adminSessions.tokenHash, tokenHash),
        eq(users.role, 'owner'),
        gt(adminSessions.expiresAt, new Date())
      )
    )
    .limit(1);

  if (rows.length === 0) return null;

  const owner = rows[0].owner;
  const configuredOwnerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (
    configuredOwnerEmail &&
    owner.email.trim().toLowerCase() !== configuredOwnerEmail
  ) {
    return null;
  }

  return owner;
}

export async function requireOwnerAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const owner = await verifyOwnerSessionToken(req);
    if (!owner) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    req.user = {
      uid: owner.uid,
      email: owner.email,
      name: owner.displayName || 'DOUBLE ONE Owner',
    };
    req.ownerRecord = owner;
    return next();
  } catch (error) {
    console.error('Owner session verification failed:', error);
    return res
      .status(401)
      .json({ error: 'Invalid or expired authentication session' });
  }
}
