import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

// Single-owner authenticated user table
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull().unique(),
    displayName: text('display_name'),
    passwordHash: text('password_hash'),
    role: text('role').notNull().default('owner'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('single_owner_role_idx').on(table.role),
  ]
);

export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('admin_sessions_user_idx').on(table.userId)]
);

export const authAttempts = pgTable(
  'auth_attempts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    attemptKey: text('attempt_key').notNull(),
    attemptedAt: timestamp('attempted_at').defaultNow().notNull(),
  },
  (table) => [
    index('auth_attempts_key_time_idx').on(table.attemptKey, table.attemptedAt),
  ]
);

export const categories = pgTable('categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  nameFr: text('name_fr').notNull(),
  nameAr: text('name_ar').notNull(),
  descriptionFr: text('description_fr'),
  descriptionAr: text('description_ar'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const products = pgTable(
  'products',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    nameFr: text('name_fr').notNull(),
    nameAr: text('name_ar').notNull(),
    descriptionFr: text('description_fr').notNull(),
    descriptionAr: text('description_ar').notNull(),
    basePriceDzd: integer('base_price_dzd').notNull(),
    compareAtPriceDzd: integer('compare_at_price_dzd'),
    fitType: text('fit_type').notNull().default('Oversize'),
    isPublished: boolean('is_published').notNull().default(true),
    isFeatured: boolean('is_featured').notNull().default(false),
    isNewArrival: boolean('is_new_arrival').notNull().default(false),
    isBestSeller: boolean('is_best_seller').notNull().default(false),
    isDemoData: boolean('is_demo_data').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('products_category_idx').on(table.categoryId),
    index('products_published_idx').on(table.isPublished),
  ]
);

export const productImages = pgTable(
  'product_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    altFr: text('alt_fr').notNull(),
    altAr: text('alt_ar').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    isPrimary: boolean('is_primary').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('product_images_product_idx').on(table.productId)]
);

export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    sku: text('sku').notNull().unique(),
    size: text('size').notNull(),
    colorFr: text('color_fr').notNull(),
    colorAr: text('color_ar').notNull(),
    colorHex: text('color_hex').notNull().default('#111111'),
    priceOverrideDzd: integer('price_override_dzd'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('variant_product_size_color_idx').on(
      table.productId,
      table.size,
      table.colorFr
    ),
    index('product_variants_product_idx').on(table.productId),
  ]
);

export const inventory = pgTable('inventory', {
  id: uuid('id').defaultRandom().primaryKey(),
  variantId: uuid('variant_id')
    .notNull()
    .unique()
    .references(() => productVariants.id, { onDelete: 'cascade' }),
  quantityOnHand: integer('quantity_on_hand').notNull().default(0),
  reservedQuantity: integer('reserved_quantity').notNull().default(0),
  lowStockThreshold: integer('low_stock_threshold').notNull().default(3),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const inventoryMovements = pgTable(
  'inventory_movements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    variantId: uuid('variant_id')
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    delta: integer('delta').notNull(),
    previousQuantity: integer('previous_quantity').notNull(),
    newQuantity: integer('new_quantity').notNull(),
    reason: text('reason').notNull(),
    referenceOrderId: uuid('reference_order_id'),
    note: text('note'),
    createdByUid: text('created_by_uid'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('inventory_movements_variant_idx').on(table.variantId)]
);

export const customers = pgTable(
  'customers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    phone: text('phone').notNull().unique(),
    wilayaCode: text('wilaya_code').notNull(),
    wilayaName: text('wilaya_name').notNull(),
    municipality: text('municipality').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('customers_phone_idx').on(table.phone)]
);

export const addresses = pgTable(
  'addresses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'cascade' }),
    wilayaCode: text('wilaya_code').notNull(),
    wilayaName: text('wilaya_name').notNull(),
    municipality: text('municipality').notNull(),
    fullAddress: text('full_address').notNull(),
    isDefault: boolean('is_default').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('addresses_customer_idx').on(table.customerId)]
);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderNumber: text('order_number').notNull().unique(),
    idempotencyKey: text('idempotency_key').unique(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'restrict' }),
    customerFirstName: text('customer_first_name').notNull(),
    customerLastName: text('customer_last_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    wilayaCode: text('wilaya_code').notNull(),
    wilayaName: text('wilaya_name').notNull(),
    municipality: text('municipality').notNull(),
    fullAddress: text('full_address').notNull(),
    notes: text('notes'),
    status: text('status').notNull().default('pending'),
    paymentMethod: text('payment_method').notNull().default('COD'),
    currency: text('currency').notNull().default('DZD'),
    subtotalDzd: integer('subtotal_dzd').notNull(),
    deliveryFeeDzd: integer('delivery_fee_dzd').notNull(),
    totalDzd: integer('total_dzd').notNull(),
    isDemoOrder: boolean('is_demo_order').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('orders_status_idx').on(table.status),
    index('orders_customer_idx').on(table.customerId),
    index('orders_created_idx').on(table.createdAt),
  ]
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').references(() => products.id, {
      onDelete: 'set null',
    }),
    variantId: uuid('variant_id').references(() => productVariants.id, {
      onDelete: 'set null',
    }),
    productNameFrSnapshot: text('product_name_fr_snapshot').notNull(),
    productNameArSnapshot: text('product_name_ar_snapshot').notNull(),
    variantSkuSnapshot: text('variant_sku_snapshot').notNull(),
    sizeSnapshot: text('size_snapshot').notNull(),
    colorFrSnapshot: text('color_fr_snapshot').notNull(),
    colorArSnapshot: text('color_ar_snapshot').notNull(),
    unitPriceDzd: integer('unit_price_dzd').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotalDzd: integer('line_total_dzd').notNull(),
  },
  (table) => [index('order_items_order_idx').on(table.orderId)]
);

export const orderStatusHistory = pgTable(
  'order_status_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    fromStatus: text('from_status'),
    toStatus: text('to_status').notNull(),
    note: text('note'),
    changedByUid: text('changed_by_uid'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('order_status_history_order_idx').on(table.orderId)]
);

export const storeSettings = pgTable('store_settings', {
  id: integer('id').primaryKey().default(1),
  storeName: text('store_name').notNull().default('DOUBLE ONE'),
  logoUrl: text('logo_url').notNull().default(''),
  instagramHandle: text('instagram_handle').notNull().default('@double_one.dz'),
  instagramUrl: text('instagram_url')
    .notNull()
    .default('https://instagram.com/double_one.dz'),
  locationFr: text('location_fr')
    .notNull()
    .default('Bab Ezzouar, Alger, Algérie'),
  locationAr: text('location_ar')
    .notNull()
    .default('باب الزوار، الجزائر العاصمة، الجزائر'),
  contactPhone: text('contact_phone')
    .notNull()
    .default('À configurer par le propriétaire (DÉMO)'),
  contactEmail: text('contact_email')
    .notNull()
    .default('contact@doubleone-demo.dz'),
  announcementFr: text('announcement_fr')
    .notNull()
    .default(
      'DONNÉES DÉMO — Livraison annoncée vers 69 wilayas · Paiement à la livraison (COD)'
    ),
  announcementAr: text('announcement_ar')
    .notNull()
    .default(
      'بيانات تجريبية — التوصيل المعلن نحو 69 ولاية · الدفع عند الاستلام'
    ),
  currency: text('currency').notNull().default('DZD'),
  defaultDeliveryFeeDzd: integer('default_delivery_fee_dzd')
    .notNull()
    .default(600),
  algiersDeliveryFeeDzd: integer('algiers_delivery_fee_dzd')
    .notNull()
    .default(400),
  freeDeliveryThresholdDzd: integer('free_delivery_threshold_dzd')
    .notNull()
    .default(15000),
  deliveryEnabled: boolean('delivery_enabled').notNull().default(true),
  storeOpen: boolean('store_open').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Drizzle Relations
export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  images: many(productImages),
  variants: many(productVariants),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const productVariantsRelations = relations(
  productVariants,
  ({ one, many }) => ({
    product: one(products, {
      fields: [productVariants.productId],
      references: [products.id],
    }),
    inventory: one(inventory, {
      fields: [productVariants.id],
      references: [inventory.variantId],
    }),
    movements: many(inventoryMovements),
  })
);

export const inventoryRelations = relations(inventory, ({ one }) => ({
  variant: one(productVariants, {
    fields: [inventory.variantId],
    references: [productVariants.id],
  }),
}));

export const inventoryMovementsRelations = relations(
  inventoryMovements,
  ({ one }) => ({
    variant: one(productVariants, {
      fields: [inventoryMovements.variantId],
      references: [productVariants.id],
    }),
  })
);

export const customersRelations = relations(customers, ({ many }) => ({
  addresses: many(addresses),
  orders: many(orders),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  customer: one(customers, {
    fields: [addresses.customerId],
    references: [customers.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
  statusHistory: many(orderStatusHistory),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
  variant: one(productVariants, {
    fields: [orderItems.variantId],
    references: [productVariants.id],
  }),
}));

export const orderStatusHistoryRelations = relations(
  orderStatusHistory,
  ({ one }) => ({
    order: one(orders, {
      fields: [orderStatusHistory.orderId],
      references: [orders.id],
    }),
  })
);
