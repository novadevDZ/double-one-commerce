import type { NextFunction, Request, Response } from 'express';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { adminSessions, users } from '../db/schema.ts';
import { hashSessionToken } from '../lib/password.ts';

export const ADMIN_SESSION_COOKIE = 'double_one_admin_session';

export interface AuthOwner {
  uid: string;
  email: string;
  name: string;
}

export interface AuthRequest extends Request {
  user?: AuthOwner;
  ownerRecord?: typeof users.$inferSelect;
}

export function extractSessionToken(req: Request): {
  token: string | null;
  source: 'bearer' | 'cookie' | null;
} {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (/^[a-f0-9]{64}$/i.test(bearer)) {
      return { token: bearer, source: 'bearer' };
    }
    return { token: null, source: null };
  }

  const rawCookies = req.headers.cookie;
  if (!rawCookies) return { token: null, source: null };

  const parts = rawCookies.split(';');
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const name = part.slice(0, eqIdx).trim();
    if (name === ADMIN_SESSION_COOKIE) {
      let value = part.slice(eqIdx + 1).trim();
      try {
        value = decodeURIComponent(value);
      } catch {
        return { token: null, source: null };
      }
      if (/^[a-f0-9]{64}$/i.test(value)) {
        return { token: value, source: 'cookie' };
      }
      return { token: null, source: null };
    }
  }

  return { token: null, source: null };
}

function verifyCookieCsrf(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  if (req.headers['x-requested-with'] !== 'XMLHttpRequest') {
    return false;
  }

  const origin = req.headers.origin;
  if (origin) {
    const expectedHost = (
      req.get('x-forwarded-host') ||
      req.get('host') ||
      ''
    )
      .split(',')[0]
      .trim()
      .toLowerCase();
    if (!expectedHost) return false;
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost !== expectedHost) return false;
    } catch {
      return false;
    }
  }

  return true;
}

export async function verifyOwnerSessionToken(
  req: Request
): Promise<typeof users.$inferSelect | null> {
  const { token } = extractSessionToken(req);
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
    const { source } = extractSessionToken(req);
    if (source === 'cookie' && !verifyCookieCsrf(req)) {
      return res
        .status(403)
        .json({ error: 'Cross-site request check failed.' });
    }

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
