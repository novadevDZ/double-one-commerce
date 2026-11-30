import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import { and, asc, desc, eq, gt, inArray, lt, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, hasDatabaseConfig } from './src/db/index.ts';
import {
  addresses,
  adminSessions,
  authAttempts,
  categories,
  customers,
  inventory,
  inventoryMovements,
  orderItems,
  orders,
  orderStatusHistory,
  productImages,
  products,
  productVariants,
  storeSettings,
  users,
} from './src/db/schema.ts';
import { ensureSeededOnce } from './src/db/seed-data.ts';
import { findWilayaByCode } from './src/lib/algeria.ts';
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  safeEqualStrings,
  verifyPassword,
} from './src/lib/password.ts';
import {
  ORDER_STATUSES,
  categoryCreateSchema,
  checkoutSchema,
  inventoryAdjustSchema,
  orderStatusUpdateSchema,
  productCreateSchema,
  productUpdateSchema,
  storeSettingsUpdateSchema,
  variantCreateSchema,
} from './src/lib/validations.ts';
import {
  ADMIN_SESSION_COOKIE,
  extractSessionToken,
  requireOwnerAuth,
  verifyOwnerSessionToken,
  type AuthRequest,
} from './src/middleware/auth.ts';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(express.json({ limit: '4mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple sliding-window rate limiter for public order submission
const orderRateLimits = new Map<string, number[]>();
function checkOrderRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 5 * 60 * 1000;
  const maxRequests = 12;
  const timestamps = (orderRateLimits.get(ip) || []).filter(
    (t) => now - t < windowMs
  );
  if (timestamps.length >= maxRequests) {
    orderRateLimits.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  orderRateLimits.set(ip, timestamps);
  return true;
}

const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');

function safeImageUrl(url: string): boolean {
  if (url.startsWith('/src/assets/') || url.startsWith('/uploads/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) {
    return url.length <= 2_800_000;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `DO-${year}-${suffix}`;
}

async function fetchFullProducts(onlyPublished: boolean) {
  const prodRows = onlyPublished
    ? await db
        .select()
        .from(products)
        .where(eq(products.isPublished, true))
        .orderBy(desc(products.isFeatured), desc(products.createdAt))
    : await db.select().from(products).orderBy(desc(products.createdAt));

  if (prodRows.length === 0) return [];

  const productIds = prodRows.map((p) => p.id);
  const [catRows, imgRows, varRows] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder)),
    db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.sortOrder)),
    db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.productId, productIds))
      .orderBy(asc(productVariants.size)),
  ]);

  const variantIds = varRows.map((v) => v.id);
  const invRows =
    variantIds.length > 0
      ? await db
          .select()
          .from(inventory)
          .where(inArray(inventory.variantId, variantIds))
      : [];

  const catMap = new Map(catRows.map((c) => [c.id, c]));
  const invMap = new Map(invRows.map((i) => [i.variantId, i]));

  return prodRows.map((p) => {
    const images = imgRows.filter((img) => img.productId === p.id);
    const variants = varRows
      .filter((v) => v.productId === p.id)
      .map((v) => {
        const inv = invMap.get(v.id);
        const quantityOnHand = inv?.quantityOnHand ?? 0;
        const reservedQuantity = inv?.reservedQuantity ?? 0;
        const availableQuantity = Math.max(0, quantityOnHand - reservedQuantity);
        return {
          ...v,
          quantityOnHand,
          reservedQuantity,
          availableQuantity,
          lowStockThreshold: inv?.lowStockThreshold ?? 3,
        };
      });
    const totalAvailable = variants.reduce(
      (sum, v) => sum + (v.isActive ? v.availableQuantity : 0),
      0
    );
    return {
      ...p,
      category: catMap.get(p.categoryId) ?? null,
      images,
      variants,
      totalAvailable,
    };
  });
}

// ============================================================================
// PUBLIC STOREFRONT ENDPOINTS
// ============================================================================

app.get('/api/health', async (_req: Request, res: Response) => {
  const databaseConfigured = hasDatabaseConfig();
  if (!databaseConfigured) {
    return res.status(503).json({
      ok: false,
      databaseConfigured: false,
      error: 'DATABASE_URL is not configured in environment variables.',
    });
  }
  try {
    await ensureSeededOnce();
    return res.json({ ok: true, databaseConfigured: true });
  } catch {
    return res.status(503).json({
      ok: false,
      databaseConfigured: true,
      error: 'Database connection or initialization failed.',
    });
  }
});

app.get('/api/storefront/bootstrap', async (_req: Request, res: Response) => {
  if (!hasDatabaseConfig()) {
    return res.status(503).json({
      error: 'Database is not configured. Set DATABASE_URL in environment variables.',
    });
  }
  try {
    await ensureSeededOnce();
    const [settingsRows, catRows, fullProducts] = await Promise.all([
      db.select().from(storeSettings).where(eq(storeSettings.id, 1)),
      db
        .select()
        .from(categories)
        .where(eq(categories.isActive, true))
        .orderBy(asc(categories.sortOrder)),
      fetchFullProducts(true),
    ]);

    res.json({
      settings: settingsRows[0] ?? null,
      categories: catRows,
      products: fullProducts,
    });
  } catch (error) {
    console.error('Storefront bootstrap failed:', error);
    res.status(500).json({ error: 'Unable to load storefront data.' });
  }
});

app.get('/api/products/:slug', async (req: Request, res: Response) => {
  try {
    await ensureSeededOnce();
    const slug = String(req.params.slug || '').trim();
    if (!slug) return res.status(400).json({ error: 'Invalid product slug' });

    const allPublished = await fetchFullProducts(true);
    const product = allPublished.find((p) => p.slug === slug);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const related = allPublished
      .filter((p) => p.id !== product.id)
      .sort((a, b) =>
        a.categoryId === product.categoryId
          ? -1
          : b.categoryId === product.categoryId
            ? 1
            : 0
      )
      .slice(0, 3);

    res.json({ product, related });
  } catch (error) {
    console.error('Product detail fetch failed:', error);
    res.status(500).json({ error: 'Unable to load product details.' });
  }
});

app.post('/api/orders', async (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (!checkOrderRateLimit(clientIp)) {
    return res
      .status(429)
      .json({ error: 'Too many order submissions. Please wait a few minutes.' });
  }

  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: parsed.error.flatten(),
    });
  }

  const input = parsed.data;
  const wilaya = findWilayaByCode(input.wilayaCode);
  if (!wilaya) {
    return res.status(400).json({ error: 'Invalid Algerian wilaya code.' });
  }

  try {
    await ensureSeededOnce();

    // Check idempotency key first to avoid duplicate submissions
    if (input.idempotencyKey) {
      const existingByKey = await db
        .select()
        .from(orders)
        .where(eq(orders.idempotencyKey, input.idempotencyKey));
      if (existingByKey.length > 0) {
        const ord = existingByKey[0];
        const items = await db
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, ord.id));
        return res.status(200).json({
          order: {
            orderNumber: ord.orderNumber,
            status: ord.status,
            paymentMethod: ord.paymentMethod,
            currency: ord.currency,
            subtotalDzd: ord.subtotalDzd,
            deliveryFeeDzd: ord.deliveryFeeDzd,
            totalDzd: ord.totalDzd,
            wilayaCode: ord.wilayaCode,
            wilayaName: ord.wilayaName,
            municipality: ord.municipality,
            createdAt: ord.createdAt,
            items,
          },
        });
      }
    }

    const createdOrder = await db.transaction(async (tx) => {
      const [settings] = await tx
        .select()
        .from(storeSettings)
        .where(eq(storeSettings.id, 1));

      if (settings && !settings.storeOpen) {
        throw new Error('STORE_CLOSED');
      }

      // Deduplicate variant IDs if sent twice in cart payload
      const qtyByVariant = new Map<string, number>();
      for (const item of input.items) {
        qtyByVariant.set(
          item.variantId,
          (qtyByVariant.get(item.variantId) || 0) + item.quantity
        );
      }

      const variantIds = Array.from(qtyByVariant.keys());
      const variantRows = await tx
        .select({
          variant: productVariants,
          product: products,
          inv: inventory,
        })
        .from(productVariants)
        .innerJoin(products, eq(productVariants.productId, products.id))
        .innerJoin(inventory, eq(inventory.variantId, productVariants.id))
        .where(inArray(productVariants.id, variantIds));

      if (variantRows.length !== variantIds.length) {
        throw new Error('VARIANT_NOT_FOUND');
      }

      let subtotalDzd = 0;
      const preparedItems: Array<{
        productId: string;
        variantId: string;
        productNameFrSnapshot: string;
        productNameArSnapshot: string;
        variantSkuSnapshot: string;
        sizeSnapshot: string;
        colorFrSnapshot: string;
        colorArSnapshot: string;
        unitPriceDzd: number;
        quantity: number;
        lineTotalDzd: number;
        previousQty: number;
        reservedBefore: number;
        quantityOnHand: number;
      }> = [];

      for (const row of variantRows) {
        const qty = qtyByVariant.get(row.variant.id) || 0;
        if (!row.product.isPublished || !row.variant.isActive) {
          throw new Error('VARIANT_UNAVAILABLE');
        }
        const available = row.inv.quantityOnHand - row.inv.reservedQuantity;
        if (available < qty) {
          throw new Error(`INSUFFICIENT_STOCK:${row.variant.sku}`);
        }
        const unitPriceDzd =
          row.variant.priceOverrideDzd ?? row.product.basePriceDzd;
        const lineTotalDzd = unitPriceDzd * qty;
        subtotalDzd += lineTotalDzd;

        preparedItems.push({
          productId: row.product.id,
          variantId: row.variant.id,
          productNameFrSnapshot: row.product.nameFr,
          productNameArSnapshot: row.product.nameAr,
          variantSkuSnapshot: row.variant.sku,
          sizeSnapshot: row.variant.size,
          colorFrSnapshot: row.variant.colorFr,
          colorArSnapshot: row.variant.colorAr,
          unitPriceDzd,
          quantity: qty,
          lineTotalDzd,
          previousQty: available,
          reservedBefore: row.inv.reservedQuantity,
          quantityOnHand: row.inv.quantityOnHand,
        });
      }

      // Calculate authoritative delivery fee on server
      let deliveryFeeDzd = 0;
      if (settings?.deliveryEnabled ?? true) {
        const freeThreshold = settings?.freeDeliveryThresholdDzd ?? 15000;
        if (freeThreshold > 0 && subtotalDzd >= freeThreshold) {
          deliveryFeeDzd = 0;
        } else {
          deliveryFeeDzd =
            wilaya.code === '16'
              ? (settings?.algiersDeliveryFeeDzd ?? 400)
              : (settings?.defaultDeliveryFeeDzd ?? 600);
        }
      }

      const totalDzd = subtotalDzd + deliveryFeeDzd;

      // Upsert customer by normalized Algerian phone
      const [customer] = await tx
        .insert(customers)
        .values({
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone,
          wilayaCode: wilaya.code,
          wilayaName: wilaya.nameFr,
          municipality: input.municipality,
        })
        .onConflictDoUpdate({
          target: customers.phone,
          set: {
            firstName: input.firstName,
            lastName: input.lastName,
            wilayaCode: wilaya.code,
            wilayaName: wilaya.nameFr,
            municipality: input.municipality,
            updatedAt: new Date(),
          },
        })
        .returning();

      await tx.insert(addresses).values({
        customerId: customer.id,
        wilayaCode: wilaya.code,
        wilayaName: wilaya.nameFr,
        municipality: input.municipality,
        fullAddress: input.fullAddress,
        isDefault: true,
      });

      const orderNumber = generateOrderNumber();
      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber,
          idempotencyKey: input.idempotencyKey || null,
          customerId: customer.id,
          customerFirstName: input.firstName,
          customerLastName: input.lastName,
          customerPhone: input.phone,
          wilayaCode: wilaya.code,
          wilayaName: wilaya.nameFr,
          municipality: input.municipality,
          fullAddress: input.fullAddress,
          notes: input.notes || null,
          status: 'pending',
          paymentMethod: 'COD',
          currency: settings?.currency ?? 'DZD',
          subtotalDzd,
          deliveryFeeDzd,
          totalDzd,
          isDemoOrder: false,
        })
        .returning();

      const insertedItems = [];
      for (const item of preparedItems) {
        // Reserve inventory atomically with optimistic available check
        const updatedInv = await tx
          .update(inventory)
          .set({
            reservedQuantity: sql`${inventory.reservedQuantity} + ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(inventory.variantId, item.variantId),
              sql`${inventory.quantityOnHand} - ${inventory.reservedQuantity} >= ${item.quantity}`
            )
          )
          .returning();

        if (updatedInv.length === 0) {
          throw new Error(`INSUFFICIENT_STOCK:${item.variantSkuSnapshot}`);
        }

        const [orderItem] = await tx
          .insert(orderItems)
          .values({
            orderId: order.id,
            productId: item.productId,
            variantId: item.variantId,
            productNameFrSnapshot: item.productNameFrSnapshot,
            productNameArSnapshot: item.productNameArSnapshot,
            variantSkuSnapshot: item.variantSkuSnapshot,
            sizeSnapshot: item.sizeSnapshot,
            colorFrSnapshot: item.colorFrSnapshot,
            colorArSnapshot: item.colorArSnapshot,
            unitPriceDzd: item.unitPriceDzd,
            quantity: item.quantity,
            lineTotalDzd: item.lineTotalDzd,
          })
          .returning();

        insertedItems.push(orderItem);

        await tx.insert(inventoryMovements).values({
          variantId: item.variantId,
          delta: -item.quantity,
          previousQuantity: item.previousQty,
          newQuantity: item.previousQty - item.quantity,
          reason: 'order_placed',
          referenceOrderId: order.id,
          note: `Order ${orderNumber} placed (reserved)`,
        });
      }

      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        fromStatus: null,
        toStatus: 'pending',
        note: 'Order submitted via public COD checkout',
      });

      return {
        orderNumber: order.orderNumber,
        status: order.status,
        paymentMethod: order.paymentMethod,
        currency: order.currency,
        subtotalDzd: order.subtotalDzd,
        deliveryFeeDzd: order.deliveryFeeDzd,
        totalDzd: order.totalDzd,
        wilayaCode: order.wilayaCode,
        wilayaName: order.wilayaName,
        municipality: order.municipality,
        createdAt: order.createdAt,
        items: insertedItems,
      };
    });

    res.status(201).json({ order: createdOrder });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'ORDER_FAILED';
    if (message === 'STORE_CLOSED') {
      return res
        .status(403)
        .json({ error: 'The store is currently paused by the owner.' });
    }
    if (message === 'VARIANT_NOT_FOUND' || message === 'VARIANT_UNAVAILABLE') {
      return res
        .status(400)
        .json({ error: 'One or more selected items are unavailable.' });
    }
    if (message.startsWith('INSUFFICIENT_STOCK')) {
      return res
        .status(409)
        .json({ error: 'Insufficient stock for one or more selected items.' });
    }
    console.error('Order creation transaction failed:', error);
    res.status(500).json({ error: 'Unable to submit order. Please try again.' });
  }
});

// ============================================================================
// ADMIN AUTHENTICATION (SINGLE OWNER EMAIL + PASSWORD, NO GOOGLE AUTH)
// ============================================================================

// Prevent caching or indexing of any /api/admin endpoint
app.use('/api/admin', (_req, res, next) => {
  res.setHeader(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, private'
  );
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});

const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 8;

async function isAuthRateLimited(ip: string, email?: string): Promise<boolean> {
  const now = Date.now();
  const cutoff = new Date(now - AUTH_WINDOW_MS);
  const cleanupCutoff = new Date(now - 60 * 60 * 1000);

  await db
    .delete(authAttempts)
    .where(lt(authAttempts.attemptedAt, cleanupCutoff));

  const keys = [`ip:${ip}`];
  if (email) {
    keys.push(`email:${email.trim().toLowerCase()}`);
  }

  const recentRows = await db
    .select({ attemptKey: authAttempts.attemptKey })
    .from(authAttempts)
    .where(
      and(
        inArray(authAttempts.attemptKey, keys),
        gt(authAttempts.attemptedAt, cutoff)
      )
    );

  const ipCount = recentRows.filter((r) => r.attemptKey === `ip:${ip}`).length;
  const emailCount = email
    ? recentRows.filter(
        (r) => r.attemptKey === `email:${email.trim().toLowerCase()}`
      ).length
    : 0;

  return ipCount >= AUTH_MAX_ATTEMPTS || emailCount >= AUTH_MAX_ATTEMPTS;
}

async function recordAuthFailure(ip: string, email?: string): Promise<void> {
  const entries = [{ attemptKey: `ip:${ip}` }];
  if (email) {
    entries.push({ attemptKey: `email:${email.trim().toLowerCase()}` });
  }
  await db.insert(authAttempts).values(entries);
}

async function clearAuthFailures(ip: string, email?: string): Promise<void> {
  if (email) {
    await db
      .delete(authAttempts)
      .where(
        or(
          eq(authAttempts.attemptKey, `ip:${ip}`),
          eq(authAttempts.attemptKey, `email:${email.trim().toLowerCase()}`)
        )
      );
  } else {
    await db
      .delete(authAttempts)
      .where(eq(authAttempts.attemptKey, `ip:${ip}`));
  }
}

function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return proto === 'https';
}

function setAdminSessionCookie(req: Request, res: Response, token: string): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/api/admin',
    'HttpOnly',
    'Max-Age=86400',
  ];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearAdminSessionCookie(req: Request, res: Response): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${ADMIN_SESSION_COOKIE}=`,
    'Path=/api/admin',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

const uuidParamSchema = z.string().uuid();

const claimCredentialsSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
});

const loginCredentialsSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

async function createOwnerSession(userId: number): Promise<string> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await db
    .delete(adminSessions)
    .where(lt(adminSessions.expiresAt, new Date()));

  await db.insert(adminSessions).values({
    userId,
    tokenHash,
    expiresAt,
  });

  return token;
}

app.get('/api/admin/auth-status', async (req: Request, res: Response) => {
  if (!hasDatabaseConfig()) {
    return res.status(503).json({
      error: 'Database is not configured. Set DATABASE_URL in environment variables.',
    });
  }
  try {
    await ensureSeededOnce();
    const existingOwners = await db
      .select()
      .from(users)
      .where(eq(users.role, 'owner'));
    const owner = existingOwners[0] ?? null;
    const ownerEmailEnv = process.env.OWNER_EMAIL?.trim().toLowerCase() || null;
    const envPasswordConfigured = Boolean(process.env.OWNER_PASSWORD?.trim());

    const needsSetup =
      !envPasswordConfigured && (!owner || !owner.passwordHash);

    let sessionOwner = null;
    try {
      sessionOwner = await verifyOwnerSessionToken(req);
    } catch {
      sessionOwner = null;
    }

    if (!sessionOwner) {
      return res.json({
        authenticated: false,
        hasOwner: Boolean(owner),
        isOwner: false,
        needsSetup,
        envEmailLocked: Boolean(ownerEmailEnv),
      });
    }

    return res.json({
      authenticated: true,
      email: sessionOwner.email,
      displayName: sessionOwner.displayName || sessionOwner.email,
      hasOwner: true,
      isOwner: true,
      needsSetup: false,
      envEmailLocked: Boolean(ownerEmailEnv),
    });
  } catch (error) {
    console.error('Auth status check failed:', error);
    res.status(500).json({ error: 'Unable to check authentication status' });
  }
});

app.post('/api/admin/claim-owner', async (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  const rawEmail =
    typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

  try {
    await ensureSeededOnce();
    if (await isAuthRateLimited(clientIp, rawEmail || undefined)) {
      return res
        .status(429)
        .json({ error: 'Too many attempts. Please wait 15 minutes.' });
    }

    const parsed = claimCredentialsSchema.safeParse(req.body);
    if (!parsed.success) {
      await recordAuthFailure(clientIp, rawEmail || undefined);
      return res.status(400).json({
        error:
          'Valid owner email and password (minimum 8 characters) are required.',
      });
    }

    const callerEmail = parsed.data.email.trim().toLowerCase();
    const ownerEmailEnv = process.env.OWNER_EMAIL?.trim().toLowerCase();
    if (ownerEmailEnv && callerEmail !== ownerEmailEnv) {
      await recordAuthFailure(clientIp, callerEmail);
      return res.status(403).json({
        error:
          'Only the configured owner email is permitted to claim this workspace.',
      });
    }

    if (process.env.OWNER_PASSWORD?.trim()) {
      return res.status(409).json({
        error:
          'Owner credentials are already configured via environment variables.',
      });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const result = await db.transaction(async (tx) => {
      const existing = await tx
        .select()
        .from(users)
        .where(eq(users.role, 'owner'));

      if (existing.length > 0) {
        const current = existing[0];
        if (current.passwordHash) {
          return { conflict: true as const, owner: current };
        }
        if (current.email.toLowerCase() !== callerEmail) {
          return { conflict: true as const, owner: current };
        }
        const [updated] = await tx
          .update(users)
          .set({ passwordHash, updatedAt: new Date() })
          .where(eq(users.id, current.id))
          .returning();
        return { conflict: false as const, owner: updated };
      }

      const [inserted] = await tx
        .insert(users)
        .values({
          uid: `owner-${crypto.randomUUID()}`,
          email: callerEmail,
          displayName: 'DOUBLE ONE Owner',
          passwordHash,
          role: 'owner',
        })
        .returning();

      return { conflict: false as const, owner: inserted };
    });

    if (result.conflict) {
      await recordAuthFailure(clientIp, callerEmail);
      return res.status(409).json({
        error:
          'An owner account is already registered. Public registration is disabled.',
      });
    }

    await clearAuthFailures(clientIp, callerEmail);
    const token = await createOwnerSession(result.owner.id);
    setAdminSessionCookie(req, res, token);
    return res.status(201).json({
      claimed: true,
      token,
      email: result.owner.email,
    });
  } catch (error) {
    console.error('Owner claim failed:', error);
    res.status(500).json({ error: 'Unable to claim owner workspace.' });
  }
});

app.post('/api/admin/login', async (req: Request, res: Response) => {
  if (!hasDatabaseConfig()) {
    return res.status(503).json({
      error: 'Database is not configured. Set DATABASE_URL in environment variables.',
    });
  }
  const clientIp = req.ip || 'unknown';
  const rawEmail =
    typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

  try {
    await ensureSeededOnce();
    if (await isAuthRateLimited(clientIp, rawEmail || undefined)) {
      return res
        .status(429)
        .json({ error: 'Too many login attempts. Please wait 15 minutes.' });
    }

    const parsed = loginCredentialsSchema.safeParse(req.body);
    if (!parsed.success) {
      await recordAuthFailure(clientIp, rawEmail || undefined);
      return res
        .status(400)
        .json({ error: 'Valid owner email and password are required.' });
    }

    const callerEmail = parsed.data.email.trim().toLowerCase();
    const ownerEmailEnv = process.env.OWNER_EMAIL?.trim().toLowerCase();
    const envPassword = process.env.OWNER_PASSWORD?.trim();

    if (ownerEmailEnv && callerEmail !== ownerEmailEnv) {
      if (envPassword) {
        safeEqualStrings(parsed.data.password, envPassword);
      }
      await recordAuthFailure(clientIp, callerEmail);
      return res.status(401).json({ error: 'Invalid owner credentials.' });
    }

    const existingOwners = await db
      .select()
      .from(users)
      .where(eq(users.role, 'owner'));
    let owner = existingOwners[0] ?? null;

    if (envPassword) {
      if (!safeEqualStrings(parsed.data.password, envPassword)) {
        await recordAuthFailure(clientIp, callerEmail);
        return res.status(401).json({ error: 'Invalid owner credentials.' });
      }

      if (!owner) {
        const syncedHash = await hashPassword(envPassword);
        const [inserted] = await db
          .insert(users)
          .values({
            uid: `owner-${crypto.randomUUID()}`,
            email: callerEmail,
            displayName: 'DOUBLE ONE Owner',
            passwordHash: syncedHash,
            role: 'owner',
          })
          .returning();
        owner = inserted;
      } else {
        const emailChanged = owner.email.toLowerCase() !== callerEmail;
        if (emailChanged && !ownerEmailEnv) {
          await recordAuthFailure(clientIp, callerEmail);
          return res.status(401).json({ error: 'Invalid owner credentials.' });
        }

        const hashValid = owner.passwordHash
          ? await verifyPassword(envPassword, owner.passwordHash)
          : false;

        if (emailChanged || !hashValid) {
          if (emailChanged) {
            await db
              .delete(adminSessions)
              .where(eq(adminSessions.userId, owner.id));
          }
          const syncedHash = hashValid
            ? owner.passwordHash
            : await hashPassword(envPassword);
          const [updated] = await db
            .update(users)
            .set({
              email: callerEmail,
              passwordHash: syncedHash,
              updatedAt: new Date(),
            })
            .where(eq(users.id, owner.id))
            .returning();
          owner = updated;
        }
      }
    } else {
      if (!owner || !owner.passwordHash) {
        return res.status(403).json({
          error:
            'Owner account is not initialized yet. Complete first-run setup.',
        });
      }
      if (owner.email.toLowerCase() !== callerEmail) {
        await verifyPassword(parsed.data.password, owner.passwordHash);
        await recordAuthFailure(clientIp, callerEmail);
        return res.status(401).json({ error: 'Invalid owner credentials.' });
      }
      const valid = await verifyPassword(parsed.data.password, owner.passwordHash);
      if (!valid) {
        await recordAuthFailure(clientIp, callerEmail);
        return res.status(401).json({ error: 'Invalid owner credentials.' });
      }
    }

    await clearAuthFailures(clientIp, callerEmail);
    const token = await createOwnerSession(owner.id);
    setAdminSessionCookie(req, res, token);
    return res.json({
      token,
      email: owner.email,
      displayName: owner.displayName || owner.email,
    });
  } catch (error) {
    console.error('Owner login failed:', error);
    res.status(500).json({ error: 'Unable to sign in.' });
  }
});

app.post('/api/admin/logout', async (req: Request, res: Response) => {
  try {
    const { token } = extractSessionToken(req);
    if (token) {
      const tokenHash = hashSessionToken(token);
      await db
        .delete(adminSessions)
        .where(eq(adminSessions.tokenHash, tokenHash));
    }
    clearAdminSessionCookie(req, res);
    res.json({ ok: true });
  } catch (error) {
    console.error('Logout error:', error);
    clearAdminSessionCookie(req, res);
    res.status(500).json({ error: 'Logout failed.' });
  }
});

// ============================================================================
// PROTECTED PRIVATE OWNER MANAGEMENT ENDPOINTS
// ============================================================================

app.get(
  '/api/admin/dashboard',
  requireOwnerAuth,
  async (_req: AuthRequest, res: Response) => {
    try {
      const [allOrders, allProducts, allVariants, allItems] = await Promise.all([
        db.select().from(orders).orderBy(desc(orders.createdAt)),
        db.select().from(products),
        db
          .select({
            variant: productVariants,
            inv: inventory,
            productNameFr: products.nameFr,
            productNameAr: products.nameAr,
          })
          .from(productVariants)
          .innerJoin(products, eq(productVariants.productId, products.id))
          .innerJoin(inventory, eq(inventory.variantId, productVariants.id)),
        db.select().from(orderItems),
      ]);

      const computeOrderMetrics = (subset: typeof allOrders) => {
        const nonCancelled = subset.filter(
          (o) => o.status !== 'cancelled' && o.status !== 'returned'
        );
        return {
          totalOrders: subset.length,
          pendingOrders: subset.filter((o) => o.status === 'pending').length,
          confirmedOrders: subset.filter((o) => o.status === 'confirmed').length,
          deliveredOrders: subset.filter((o) => o.status === 'delivered').length,
          totalRevenueDzd: nonCancelled.reduce((s, o) => s + o.totalDzd, 0),
          deliveredRevenueDzd: subset
            .filter((o) => o.status === 'delivered')
            .reduce((s, o) => s + o.totalDzd, 0),
        };
      };

      const liveOrders = allOrders.filter((o) => !o.isDemoOrder);
      const demoOrders = allOrders.filter((o) => o.isDemoOrder);

      const lowStockVariants = allVariants
        .map((row) => {
          const available = Math.max(
            0,
            row.inv.quantityOnHand - row.inv.reservedQuantity
          );
          return {
            variantId: row.variant.id,
            sku: row.variant.sku,
            size: row.variant.size,
            colorFr: row.variant.colorFr,
            colorAr: row.variant.colorAr,
            productNameFr: row.productNameFr,
            productNameAr: row.productNameAr,
            quantityOnHand: row.inv.quantityOnHand,
            reservedQuantity: row.inv.reservedQuantity,
            availableQuantity: available,
            lowStockThreshold: row.inv.lowStockThreshold,
          };
        })
        .filter((v) => v.availableQuantity <= v.lowStockThreshold)
        .sort((a, b) => a.availableQuantity - b.availableQuantity);

      // Top selling products from actual order_items
      const orderMap = new Map(allOrders.map((o) => [o.id, o]));
      const salesByProduct = new Map<
        string,
        {
          nameFr: string;
          nameAr: string;
          unitsSold: number;
          revenueDzd: number;
          demoUnits: number;
        }
      >();

      for (const item of allItems) {
        const ord = orderMap.get(item.orderId);
        if (!ord || ord.status === 'cancelled' || ord.status === 'returned') {
          continue;
        }
        const key = item.productId || item.productNameFrSnapshot;
        const curr = salesByProduct.get(key) || {
          nameFr: item.productNameFrSnapshot,
          nameAr: item.productNameArSnapshot,
          unitsSold: 0,
          revenueDzd: 0,
          demoUnits: 0,
        };
        curr.unitsSold += item.quantity;
        curr.revenueDzd += item.lineTotalDzd;
        if (ord.isDemoOrder) curr.demoUnits += item.quantity;
        salesByProduct.set(key, curr);
      }

      const topSellingProducts = Array.from(salesByProduct.values())
        .sort((a, b) => b.unitsSold - a.unitsSold)
        .slice(0, 6);

      res.json({
        liveMetrics: computeOrderMetrics(liveOrders),
        demoMetrics: computeOrderMetrics(demoOrders),
        combinedMetrics: computeOrderMetrics(allOrders),
        productsCount: allProducts.length,
        publishedProductsCount: allProducts.filter((p) => p.isPublished).length,
        lowStockCount: lowStockVariants.length,
        lowStockVariants,
        recentOrders: allOrders.slice(0, 8),
        topSellingProducts,
      });
    } catch (error) {
      console.error('Admin dashboard failed:', error);
      res.status(500).json({ error: 'Unable to load dashboard analytics.' });
    }
  }
);

app.get(
  '/api/admin/categories',
  requireOwnerAuth,
  async (_req: AuthRequest, res: Response) => {
    try {
      const rows = await db
        .select()
        .from(categories)
        .orderBy(asc(categories.sortOrder));
      res.json({ categories: rows });
    } catch (error) {
      console.error('Categories fetch failed:', error);
      res.status(500).json({ error: 'Unable to fetch categories.' });
    }
  }
);

app.post(
  '/api/admin/categories',
  requireOwnerAuth,
  async (req: AuthRequest, res: Response) => {
    const parsed = categoryCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: 'Invalid category payload', details: parsed.error.flatten() });
    }
    try {
      const [created] = await db
        .insert(categories)
        .values(parsed.data)
        .returning();
      res.status(201).json({ category: created });
    } catch (error) {
      console.error('Category create failed:', error);
      res.status(400).json({ error: 'Could not create category (slug may already exist).' });
    }
  }
);

app.get(
  '/api/admin/products',
  requireOwnerAuth,
  async (_req: AuthRequest, res: Response) => {
    try {
      const fullProducts = await fetchFullProducts(false);
      res.json({ products: fullProducts });
    } catch (error) {
      console.error('Admin products fetch failed:', error);
      res.status(500).json({ error: 'Unable to fetch products.' });
    }
  }
);

app.post(
  '/api/admin/products',
  requireOwnerAuth,
  async (req: AuthRequest, res: Response) => {
    const parsed = productCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: 'Invalid product data', details: parsed.error.flatten() });
    }

    const data = parsed.data;
    if (data.imageUrl && !safeImageUrl(data.imageUrl)) {
      return res.status(400).json({ error: 'Invalid image URL protocol.' });
    }

    try {
      const createdProduct = await db.transaction(async (tx) => {
        const [prod] = await tx
          .insert(products)
          .values({
            slug: data.slug,
            categoryId: data.categoryId,
            nameFr: data.nameFr,
            nameAr: data.nameAr,
            descriptionFr: data.descriptionFr,
            descriptionAr: data.descriptionAr,
            basePriceDzd: data.basePriceDzd,
            compareAtPriceDzd: data.compareAtPriceDzd ?? null,
            fitType: data.fitType,
            isPublished: data.isPublished,
            isFeatured: data.isFeatured,
            isNewArrival: data.isNewArrival,
            isBestSeller: data.isBestSeller,
            isDemoData: data.isDemoData,
          })
          .returning();

        if (data.imageUrl) {
          await tx.insert(productImages).values({
            productId: prod.id,
            url: data.imageUrl,
            altFr: data.nameFr,
            altAr: data.nameAr,
            sortOrder: 0,
            isPrimary: true,
          });
        }

        if (data.initialVariant) {
          const [variant] = await tx
            .insert(productVariants)
            .values({
              productId: prod.id,
              sku: data.initialVariant.sku,
              size: data.initialVariant.size,
              colorFr: data.initialVariant.colorFr,
              colorAr: data.initialVariant.colorAr,
              colorHex: data.initialVariant.colorHex,
              isActive: true,
            })
            .returning();

          await tx.insert(inventory).values({
            variantId: variant.id,
            quantityOnHand: data.initialVariant.quantityOnHand,
            reservedQuantity: 0,
            lowStockThreshold: data.initialVariant.lowStockThreshold,
          });

          await tx.insert(inventoryMovements).values({
            variantId: variant.id,
            delta: data.initialVariant.quantityOnHand,
            previousQuantity: 0,
            newQuantity: data.initialVariant.quantityOnHand,
            reason: 'restock',
            note: 'Initial variant stock on product creation',
            createdByUid: req.user?.uid,
          });
        }

        return prod;
      });

      res.status(201).json({ product: createdProduct });
    } catch (error) {
      console.error('Create product failed:', error);
      res.status(400).json({ error: 'Unable to create product (check unique slug/SKU).' });
    }
  }
);

app.patch(
  '/api/admin/products/:id',
  requireOwnerAuth,
  async (req: AuthRequest, res: Response) => {
    const idCheck = uuidParamSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }
    const id = idCheck.data;
    const parsed = productUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: 'Invalid update payload', details: parsed.error.flatten() });
    }

    const data = parsed.data;
    if (data.imageUrl && !safeImageUrl(data.imageUrl)) {
      return res.status(400).json({ error: 'Invalid image URL protocol.' });
    }

    try {
      const updated = await db.transaction(async (tx) => {
        const { imageUrl, ...productFields } = data;
        const [prod] = await tx
          .update(products)
          .set({
            ...productFields,
            updatedAt: new Date(),
          })
          .where(eq(products.id, id))
          .returning();

        if (!prod) return null;

        if (imageUrl) {
          const existingImgs = await tx
            .select()
            .from(productImages)
            .where(eq(productImages.productId, id));
          if (existingImgs.length > 0) {
            await tx
              .update(productImages)
              .set({ url: imageUrl })
              .where(eq(productImages.id, existingImgs[0].id));
          } else {
            await tx.insert(productImages).values({
              productId: id,
              url: imageUrl,
              altFr: prod.nameFr,
              altAr: prod.nameAr,
              sortOrder: 0,
              isPrimary: true,
            });
          }
        }
        return prod;
      });

      if (!updated) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json({ product: updated });
    } catch (error) {
      console.error('Update product failed:', error);
      res.status(500).json({ error: 'Unable to update product.' });
    }
  }
);

app.delete(
  '/api/admin/products/:id',
  requireOwnerAuth,
  async (req: AuthRequest, res: Response) => {
    const idCheck = uuidParamSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }
    const id = idCheck.data;
    try {
      const deleted = await db
        .delete(products)
        .where(eq(products.id, id))
        .returning();
      if (deleted.length === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete product failed:', error);
      res.status(500).json({ error: 'Unable to delete product.' });
    }
  }
);

app.post(
  '/api/admin/variants',
  requireOwnerAuth,
  async (req: AuthRequest, res: Response) => {
    const parsed = variantCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: 'Invalid variant data', details: parsed.error.flatten() });
    }
    const data = parsed.data;
    try {
      const created = await db.transaction(async (tx) => {
        const [variant] = await tx
          .insert(productVariants)
          .values({
            productId: data.productId,
            sku: data.sku,
            size: data.size,
            colorFr: data.colorFr,
            colorAr: data.colorAr,
            colorHex: data.colorHex,
            priceOverrideDzd: data.priceOverrideDzd ?? null,
            isActive: true,
          })
          .returning();

        await tx.insert(inventory).values({
          variantId: variant.id,
          quantityOnHand: data.quantityOnHand,
          reservedQuantity: 0,
          lowStockThreshold: data.lowStockThreshold,
        });

        await tx.insert(inventoryMovements).values({
          variantId: variant.id,
          delta: data.quantityOnHand,
          previousQuantity: 0,
          newQuantity: data.quantityOnHand,
          reason: 'restock',
          note: 'Variant created',
          createdByUid: req.user?.uid,
        });

        return variant;
      });
      res.status(201).json({ variant: created });
    } catch (error) {
      console.error('Variant create failed:', error);
      res.status(400).json({ error: 'Could not create variant (duplicate SKU or size/color).' });
    }
  }
);

app.delete(
  '/api/admin/variants/:id',
  requireOwnerAuth,
  async (req: AuthRequest, res: Response) => {
    const idCheck = uuidParamSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ error: 'Invalid variant ID.' });
    }
    const id = idCheck.data;
    try {
      const deleted = await db
        .delete(productVariants)
        .where(eq(productVariants.id, id))
        .returning();
      if (deleted.length === 0) {
        return res.status(404).json({ error: 'Variant not found' });
      }
      res.json({ deleted: true });
    } catch (error) {
      console.error('Variant delete failed:', error);
      res.status(500).json({ error: 'Unable to delete variant.' });
    }
  }
);

app.post(
  '/api/admin/inventory/adjust',
  requireOwnerAuth,
  async (req: AuthRequest, res: Response) => {
    const parsed = inventoryAdjustSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: 'Invalid inventory adjustment', details: parsed.error.flatten() });
    }
    const { variantId, delta, reason, note, lowStockThreshold } = parsed.data;
    try {
      const result = await db.transaction(async (tx) => {
        const [inv] = await tx
          .select()
          .from(inventory)
          .where(eq(inventory.variantId, variantId));
        if (!inv) throw new Error('NOT_FOUND');

        const newOnHand = inv.quantityOnHand + delta;
        if (newOnHand < inv.reservedQuantity) {
          throw new Error('BELOW_RESERVED');
        }

        const [updated] = await tx
          .update(inventory)
          .set({
            quantityOnHand: newOnHand,
            lowStockThreshold: lowStockThreshold ?? inv.lowStockThreshold,
            updatedAt: new Date(),
          })
          .where(eq(inventory.variantId, variantId))
          .returning();

        await tx.insert(inventoryMovements).values({
          variantId,
          delta,
          previousQuantity: inv.quantityOnHand,
          newQuantity: newOnHand,
          reason,
          note: note || 'Owner manual adjustment',
          createdByUid: req.user?.uid,
        });

        return updated;
      });
      res.json({ inventory: result });
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg === 'NOT_FOUND') {
        return res.status(404).json({ error: 'Inventory record not found.' });
      }
      if (msg === 'BELOW_RESERVED') {
        return res.status(409).json({
          error: 'Quantity on hand cannot be reduced below reserved order quantities.',
        });
      }
      console.error('Inventory adjust failed:', error);
      res.status(500).json({ error: 'Unable to adjust inventory.' });
    }
  }
);

app.get(
  '/api/admin/inventory/movements',
  requireOwnerAuth,
  async (_req: AuthRequest, res: Response) => {
    try {
      const rows = await db
        .select({
          movement: inventoryMovements,
          sku: productVariants.sku,
          size: productVariants.size,
          colorFr: productVariants.colorFr,
          productNameFr: products.nameFr,
          productNameAr: products.nameAr,
        })
        .from(inventoryMovements)
        .innerJoin(
          productVariants,
          eq(inventoryMovements.variantId, productVariants.id)
        )
        .innerJoin(products, eq(productVariants.productId, products.id))
        .orderBy(desc(inventoryMovements.createdAt))
        .limit(80);

      res.json({ movements: rows });
    } catch (error) {
      console.error('Movements fetch failed:', error);
      res.status(500).json({ error: 'Unable to fetch inventory movements.' });
    }
  }
);

app.get(
  '/api/admin/orders',
  requireOwnerAuth,
  async (req: AuthRequest, res: Response) => {
    try {
      const rawStatus = String(req.query.status || '').trim();
      let statusFilter = '';
      if (rawStatus) {
        const statusCheck = z.enum(ORDER_STATUSES).safeParse(rawStatus);
        if (!statusCheck.success) {
          return res.status(400).json({ error: 'Invalid order status filter.' });
        }
        statusFilter = statusCheck.data;
      }
      const orderRows = statusFilter
        ? await db
            .select()
            .from(orders)
            .where(eq(orders.status, statusFilter))
            .orderBy(desc(orders.createdAt))
        : await db.select().from(orders).orderBy(desc(orders.createdAt));

      if (orderRows.length === 0) return res.json({ orders: [] });

      const orderIds = orderRows.map((o) => o.id);
      const [items, history] = await Promise.all([
        db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds)),
        db
          .select()
          .from(orderStatusHistory)
          .where(inArray(orderStatusHistory.orderId, orderIds))
          .orderBy(desc(orderStatusHistory.createdAt)),
      ]);

      const enriched = orderRows.map((o) => ({
        ...o,
        items: items.filter((i) => i.orderId === o.id),
        history: history.filter((h) => h.orderId === o.id),
      }));

      res.json({ orders: enriched });
    } catch (error) {
      console.error('Admin orders fetch failed:', error);
      res.status(500).json({ error: 'Unable to fetch orders.' });
    }
  }
);

app.patch(
  '/api/admin/orders/:id/status',
  requireOwnerAuth,
  async (req: AuthRequest, res: Response) => {
    const idCheck = uuidParamSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ error: 'Invalid order ID.' });
    }
    const id = idCheck.data;
    const parsed = orderStatusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: 'Invalid status update', details: parsed.error.flatten() });
    }
    const { status: nextStatus, note } = parsed.data;

    try {
      const updatedOrder = await db.transaction(async (tx) => {
        const [order] = await tx.select().from(orders).where(eq(orders.id, id));
        if (!order) throw new Error('ORDER_NOT_FOUND');
        if (order.status === nextStatus) return order;

        const prevStatus = order.status;
        const items = await tx
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, order.id));

        const activeReserveStatuses = ['pending', 'confirmed', 'preparing', 'shipped'];
        const wasReserved = activeReserveStatuses.includes(prevStatus);
        const becomesReserved = activeReserveStatuses.includes(nextStatus);

        // Handle transactional inventory state transitions for non-demo orders
        if (!order.isDemoOrder) {
          for (const item of items) {
            if (!item.variantId) continue;
            const [inv] = await tx
              .select()
              .from(inventory)
              .where(eq(inventory.variantId, item.variantId));
            if (!inv) continue;

            if (wasReserved && nextStatus === 'delivered') {
              // Finalize sale: deduct both on-hand and reserved
              const deductReserved = Math.min(inv.reservedQuantity, item.quantity);
              const newOnHand = Math.max(0, inv.quantityOnHand - item.quantity);
              await tx
                .update(inventory)
                .set({
                  quantityOnHand: newOnHand,
                  reservedQuantity: inv.reservedQuantity - deductReserved,
                  updatedAt: new Date(),
                })
                .where(eq(inventory.variantId, item.variantId));

              await tx.insert(inventoryMovements).values({
                variantId: item.variantId,
                delta: -item.quantity,
                previousQuantity: inv.quantityOnHand,
                newQuantity: newOnHand,
                reason: 'order_delivered',
                referenceOrderId: order.id,
                note: `Order ${order.orderNumber} delivered`,
                createdByUid: req.user?.uid,
              });
            } else if (
              wasReserved &&
              (nextStatus === 'cancelled' || nextStatus === 'returned')
            ) {
              // Release reservation back to available stock
              const releaseQty = Math.min(inv.reservedQuantity, item.quantity);
              await tx
                .update(inventory)
                .set({
                  reservedQuantity: inv.reservedQuantity - releaseQty,
                  updatedAt: new Date(),
                })
                .where(eq(inventory.variantId, item.variantId));

              await tx.insert(inventoryMovements).values({
                variantId: item.variantId,
                delta: releaseQty,
                previousQuantity: inv.quantityOnHand - inv.reservedQuantity,
                newQuantity:
                  inv.quantityOnHand - (inv.reservedQuantity - releaseQty),
                reason:
                  nextStatus === 'cancelled'
                    ? 'order_cancelled'
                    : 'order_returned',
                referenceOrderId: order.id,
                note: `Order ${order.orderNumber} ${nextStatus} — stock released`,
                createdByUid: req.user?.uid,
              });
            } else if (prevStatus === 'delivered' && nextStatus === 'returned') {
              // Return after delivery: restore quantityOnHand
              const newOnHand = inv.quantityOnHand + item.quantity;
              await tx
                .update(inventory)
                .set({
                  quantityOnHand: newOnHand,
                  updatedAt: new Date(),
                })
                .where(eq(inventory.variantId, item.variantId));

              await tx.insert(inventoryMovements).values({
                variantId: item.variantId,
                delta: item.quantity,
                previousQuantity: inv.quantityOnHand,
                newQuantity: newOnHand,
                reason: 'order_returned',
                referenceOrderId: order.id,
                note: `Delivered order ${order.orderNumber} returned`,
                createdByUid: req.user?.uid,
              });
            } else if (!wasReserved && becomesReserved) {
              // Re-opening a cancelled/returned order: check and reserve
              const available = inv.quantityOnHand - inv.reservedQuantity;
              if (available < item.quantity) {
                throw new Error('INSUFFICIENT_STOCK');
              }
              await tx
                .update(inventory)
                .set({
                  reservedQuantity: inv.reservedQuantity + item.quantity,
                  updatedAt: new Date(),
                })
                .where(eq(inventory.variantId, item.variantId));
            }
          }
        }

        const [updated] = await tx
          .update(orders)
          .set({
            status: nextStatus,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, id))
          .returning();

        await tx.insert(orderStatusHistory).values({
          orderId: id,
          fromStatus: prevStatus,
          toStatus: nextStatus,
          note: note || `Status updated to ${nextStatus}`,
          changedByUid: req.user?.uid,
        });

        return updated;
      });

      res.json({ order: updatedOrder });
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg === 'ORDER_NOT_FOUND') {
        return res.status(404).json({ error: 'Order not found.' });
      }
      if (msg === 'INSUFFICIENT_STOCK') {
        return res
          .status(409)
          .json({ error: 'Insufficient stock to reactivate this order.' });
      }
      console.error('Order status update failed:', error);
      res.status(500).json({ error: 'Unable to update order status.' });
    }
  }
);

app.get(
  '/api/admin/customers',
  requireOwnerAuth,
  async (_req: AuthRequest, res: Response) => {
    try {
      const custRows = await db
        .select()
        .from(customers)
        .orderBy(desc(customers.createdAt));
      const orderRows = await db.select().from(orders);

      const enriched = custRows.map((c) => {
        const custOrders = orderRows.filter((o) => o.customerId === c.id);
        const validOrders = custOrders.filter(
          (o) => o.status !== 'cancelled' && o.status !== 'returned'
        );
        const sortedDates = custOrders
          .map((o) => o.createdAt)
          .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
        return {
          ...c,
          orderCount: custOrders.length,
          totalPurchasesDzd: validOrders.reduce((s, o) => s + o.totalDzd, 0),
          lastOrderDate: sortedDates[0] ?? null,
          hasOnlyDemoOrders:
            custOrders.length > 0 && custOrders.every((o) => o.isDemoOrder),
        };
      });

      res.json({ customers: enriched });
    } catch (error) {
      console.error('Admin customers fetch failed:', error);
      res.status(500).json({ error: 'Unable to fetch customers.' });
    }
  }
);

app.get(
  '/api/admin/settings',
  requireOwnerAuth,
  async (_req: AuthRequest, res: Response) => {
    try {
      const [settings] = await db
        .select()
        .from(storeSettings)
        .where(eq(storeSettings.id, 1));
      res.json({ settings });
    } catch (error) {
      console.error('Admin settings fetch failed:', error);
      res.status(500).json({ error: 'Unable to fetch settings.' });
    }
  }
);

app.put(
  '/api/admin/settings',
  requireOwnerAuth,
  async (req: AuthRequest, res: Response) => {
    const parsed = storeSettingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: 'Invalid store settings', details: parsed.error.flatten() });
    }
    const data = parsed.data;
    if (data.logoUrl && !safeImageUrl(data.logoUrl)) {
      return res.status(400).json({ error: 'Invalid logo URL.' });
    }

    try {
      const [updated] = await db
        .update(storeSettings)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(storeSettings.id, 1))
        .returning();

      res.json({ settings: updated });
    } catch (error) {
      console.error('Update store settings failed:', error);
      res.status(500).json({ error: 'Unable to update store settings.' });
    }
  }
);

app.post(
  '/api/admin/upload-image',
  requireOwnerAuth,
  async (req: AuthRequest, res: Response) => {
    try {
      const { dataUrl } = req.body as { dataUrl?: string };
      if (!dataUrl || typeof dataUrl !== 'string') {
        return res.status(400).json({ error: 'Missing image payload.' });
      }

      const match = dataUrl.match(
        /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/
      );
      if (!match) {
        return res
          .status(400)
          .json({ error: 'Only PNG, JPEG, or WEBP base64 images are permitted.' });
      }

      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 2 * 1024 * 1024) {
        return res.status(400).json({ error: 'Image size must be under 2 MB.' });
      }

      // Magic-byte validation
      const isPng =
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47;
      const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      const isWebp =
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';

      if (!isPng && !isJpg && !isWebp) {
        return res.status(400).json({ error: 'Corrupted or invalid image bytes.' });
      }

      if (process.env.VERCEL === '1') {
        return res.status(201).json({ url: dataUrl });
      }

      fs.mkdirSync(uploadsDir, { recursive: true });
      const filename = `product-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      const resolvedPath = path.resolve(uploadsDir, filename);
      if (!resolvedPath.startsWith(uploadsDir + path.sep)) {
        return res.status(400).json({ error: 'Invalid upload path.' });
      }

      fs.writeFileSync(resolvedPath, buffer);
      res.status(201).json({ url: `/uploads/${filename}` });
    } catch (error) {
      console.error('Image upload failed:', error);
      res.status(500).json({ error: 'Failed to process image upload.' });
    }
  }
);

// Serve uploaded images safely
app.use('/uploads', express.static(uploadsDir));

function getPublicBaseUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (
    configured &&
    (configured.startsWith('https://') || configured.startsWith('http://'))
  ) {
    return configured;
  }
  const host = (
    req.get('x-forwarded-host') ||
    req.get('host') ||
    'localhost:3000'
  )
    .split(',')[0]
    .trim();
  const proto =
    String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim() || 'https';
  return `${proto}://${host}`;
}

app.get('/robots.txt', (req: Request, res: Response) => {
  const baseUrl = getPublicBaseUrl(req);
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/',
      'Disallow: /checkout',
      'Disallow: /order-confirmed',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n')
  );
});

app.get('/sitemap.xml', async (req: Request, res: Response) => {
  const baseUrl = getPublicBaseUrl(req);
  const escapeXml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  try {
    let productRows: Array<{ slug: string; updatedAt: Date }> = [];
    if (hasDatabaseConfig()) {
      await ensureSeededOnce();
      productRows = await db
        .select({ slug: products.slug, updatedAt: products.updatedAt })
        .from(products)
        .where(eq(products.isPublished, true));
    }

    const staticUrls = [
      { loc: `${baseUrl}/`, changefreq: 'daily', priority: '1.0' },
      { loc: `${baseUrl}/shop`, changefreq: 'daily', priority: '0.9' },
    ];

    const productUrls = productRows.map((p) => ({
      loc: `${baseUrl}/product/${encodeURIComponent(p.slug)}`,
      lastmod: new Date(p.updatedAt).toISOString().split('T')[0],
      changefreq: 'weekly',
      priority: '0.8',
    }));

    const entries = [...staticUrls, ...productUrls]
      .map(
        (u) =>
          `  <url>\n    <loc>${escapeXml(u.loc)}</loc>${
            'lastmod' in u && u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''
          }\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join('\n');

    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>`
      );
  } catch (error) {
    console.error('Sitemap generation failed:', error);
    res.status(500).type('text/plain').send('Unable to generate sitemap');
  }
});

// Return JSON 404 for unknown API paths instead of falling through to SPA HTML
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`DOUBLE ONE server running on http://0.0.0.0:${port}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Server startup error:', err);
    process.exit(1);
  });
}

export { app };
export default app;
