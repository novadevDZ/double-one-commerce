import { z } from 'zod';

export const ALGERIAN_PHONE_REGEX = /^(?:\+?213|0)(5|6|7)[0-9]{8}$/;

export function normalizeAlgerianPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('+213')) {
    return '0' + cleaned.slice(4);
  }
  if (cleaned.startsWith('213')) {
    return '0' + cleaned.slice(3);
  }
  return cleaned;
}

export const checkoutSchema = z.object({
  firstName: z.string().trim().min(2).max(60),
  lastName: z.string().trim().min(2).max(60),
  phone: z
    .string()
    .trim()
    .transform((v) => normalizeAlgerianPhone(v))
    .refine((v) => ALGERIAN_PHONE_REGEX.test(v), {
      message: 'INVALID_ALGERIAN_PHONE',
    }),
  wilayaCode: z.string().trim().min(2).max(3),
  municipality: z.string().trim().min(2).max(100),
  fullAddress: z.string().trim().min(5).max(300),
  notes: z.string().trim().max(500).optional().default(''),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1)
    .max(30),
});

export const productCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  categoryId: z.string().uuid(),
  nameFr: z.string().trim().min(2).max(160),
  nameAr: z.string().trim().min(2).max(160),
  descriptionFr: z.string().trim().min(5).max(3000),
  descriptionAr: z.string().trim().min(5).max(3000),
  basePriceDzd: z.number().int().min(100).max(500000),
  compareAtPriceDzd: z.number().int().min(100).max(500000).nullable().optional(),
  fitType: z.string().trim().min(2).max(60).default('Oversize'),
  isPublished: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isDemoData: z.boolean().default(false),
  imageUrl: z.string().trim().min(1).max(2800000).optional(),
  initialVariant: z
    .object({
      sku: z.string().trim().min(2).max(64),
      size: z.string().trim().min(1).max(20),
      colorFr: z.string().trim().min(1).max(50),
      colorAr: z.string().trim().min(1).max(50),
      colorHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/),
      quantityOnHand: z.number().int().min(0).max(10000),
      lowStockThreshold: z.number().int().min(0).max(500).default(3),
    })
    .optional(),
});

export const productUpdateSchema = z.object({
  categoryId: z.string().uuid().optional(),
  nameFr: z.string().trim().min(2).max(160).optional(),
  nameAr: z.string().trim().min(2).max(160).optional(),
  descriptionFr: z.string().trim().min(5).max(3000).optional(),
  descriptionAr: z.string().trim().min(5).max(3000).optional(),
  basePriceDzd: z.number().int().min(100).max(500000).optional(),
  compareAtPriceDzd: z.number().int().min(100).max(500000).nullable().optional(),
  fitType: z.string().trim().min(2).max(60).optional(),
  isPublished: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isDemoData: z.boolean().optional(),
  imageUrl: z.string().trim().min(1).max(2800000).optional(),
});

export const variantCreateSchema = z.object({
  productId: z.string().uuid(),
  sku: z.string().trim().min(2).max(64),
  size: z.string().trim().min(1).max(20),
  colorFr: z.string().trim().min(1).max(50),
  colorAr: z.string().trim().min(1).max(50),
  colorHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/),
  priceOverrideDzd: z.number().int().min(100).max(500000).nullable().optional(),
  quantityOnHand: z.number().int().min(0).max(10000).default(0),
  lowStockThreshold: z.number().int().min(0).max(500).default(3),
});

export const inventoryAdjustSchema = z.object({
  variantId: z.string().uuid(),
  delta: z.number().int().min(-10000).max(10000),
  reason: z.enum(['manual_adjustment', 'restock']),
  note: z.string().trim().max(300).optional().default(''),
  lowStockThreshold: z.number().int().min(0).max(500).optional(),
});

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'preparing',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orderStatusUpdateSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(300).optional().default(''),
});

export const categoryCreateSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  nameFr: z.string().trim().min(2).max(100),
  nameAr: z.string().trim().min(2).max(100),
  descriptionFr: z.string().trim().max(500).optional().default(''),
  descriptionAr: z.string().trim().max(500).optional().default(''),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const storeSettingsUpdateSchema = z.object({
  storeName: z.string().trim().min(2).max(80),
  logoUrl: z.string().trim().max(2800000).default(''),
  instagramHandle: z.string().trim().min(2).max(80),
  instagramUrl: z.string().trim().url().max(300),
  locationFr: z.string().trim().min(2).max(200),
  locationAr: z.string().trim().min(2).max(200),
  contactPhone: z.string().trim().min(2).max(80),
  contactEmail: z.string().trim().email().max(120),
  announcementFr: z.string().trim().min(2).max(300),
  announcementAr: z.string().trim().min(2).max(300),
  currency: z.string().trim().min(3).max(10).default('DZD'),
  defaultDeliveryFeeDzd: z.number().int().min(0).max(20000),
  algiersDeliveryFeeDzd: z.number().int().min(0).max(20000),
  freeDeliveryThresholdDzd: z.number().int().min(0).max(500000),
  deliveryEnabled: z.boolean(),
  storeOpen: z.boolean(),
});
