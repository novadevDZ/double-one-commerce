import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { count, eq } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, hasDatabaseConfig, pool } from './index.ts';
import { hashPassword } from '../lib/password.ts';
import {
  addresses,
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
} from './schema.ts';

export async function seedDatabase(options?: { forceDemoOrders?: boolean }) {
  // 1. Ensure singleton store_settings row exists
  const existingSettings = await db
    .select()
    .from(storeSettings)
    .where(eq(storeSettings.id, 1));

  if (existingSettings.length === 0) {
    await db
      .insert(storeSettings)
      .values({
        id: 1,
        storeName: 'DOUBLE ONE',
        logoUrl: '',
        instagramHandle: '@double_one.dz',
        instagramUrl: 'https://instagram.com/double_one.dz',
        locationFr: 'Bab Ezzouar, Alger, Algérie',
        locationAr: 'باب الزوار، الجزائر العاصمة، الجزائر',
        contactPhone: 'À configurer par le propriétaire (DÉMO)',
        contactEmail: 'contact@doubleone-demo.dz',
        announcementFr:
          'DONNÉES DÉMO — Livraison annoncée vers 69 wilayas · Paiement à la livraison (COD)',
        announcementAr:
          'بيانات تجريبية — التوصيل المعلن نحو 69 ولاية · الدفع عند الاستلام',
        currency: 'DZD',
        defaultDeliveryFeeDzd: 600,
        algiersDeliveryFeeDzd: 400,
        freeDeliveryThresholdDzd: 15000,
        deliveryEnabled: true,
        storeOpen: true,
      })
      .onConflictDoNothing();
  }

  // 2. Seed all 8 DOUBLE ONE Instagram categories idempotently
  const categoryDefinitions = [
    {
      slug: 'hoodies',
      nameFr: 'Hoodies',
      nameAr: 'هوديز',
      descriptionFr: 'Coupes oversize et molleton épais signature DOUBLE ONE.',
      descriptionAr: 'قصّات أوفرسايز وقطن سميك بتوقيع DOUBLE ONE.',
      sortOrder: 1,
    },
    {
      slug: 'pulls',
      nameFr: 'Pulls',
      nameAr: 'كنزات',
      descriptionFr: 'Sweats crewneck lourds à épaules tombantes.',
      descriptionAr: 'سويت شيرت ثقيل بأكتاف منسدلة.',
      sortOrder: 2,
    },
    {
      slug: 'baggy',
      nameFr: 'Baggy',
      nameAr: 'باغي',
      descriptionFr: 'Denim large et coupes amples urbaines.',
      descriptionAr: 'جينز واسع وقصّات ستريت وير عصرية.',
      sortOrder: 3,
    },
    {
      slug: 'zip-up',
      nameFr: 'Zip Up',
      nameAr: 'زيب أب',
      descriptionFr: 'Vestes zippées double curseur coupe boxy.',
      descriptionAr: 'جاكيت بسحّاب مزدوج وقصّة بوكسي.',
      sortOrder: 4,
    },
    {
      slug: 'jogger',
      nameFr: 'Jogger',
      nameAr: 'جوغر',
      descriptionFr: 'Pantalons molleton structurés pour le quotidien.',
      descriptionAr: 'سراويل قطنية مريحة للاستعمال اليومي.',
      sortOrder: 5,
    },
    {
      slug: 'boyfriend',
      nameFr: 'Boyfriend',
      nameAr: 'بوي فريند',
      descriptionFr: 'Silhouettes décontractées et proportions équilibrées.',
      descriptionAr: 'تصاميم مريحة بتفاصيل متناسقة.',
      sortOrder: 6,
    },
    {
      slug: 'outfits',
      nameFr: 'Outfits',
      nameAr: 'أطقم',
      descriptionFr: 'Ensembles coordonnés prêts à porter.',
      descriptionAr: 'أطقم متكاملة جاهزة للإطلالة.',
      sortOrder: 7,
    },
    {
      slug: 'extra-baggy',
      nameFr: 'Extra Baggy',
      nameAr: 'إكسترا باغي',
      descriptionFr: 'Volumes extra-larges inspirés de la culture skate.',
      descriptionAr: 'قصّات فائقة الاتساع مستوحاة من ثقافة الستريت.',
      sortOrder: 8,
    },
  ];

  for (const cat of categoryDefinitions) {
    await db
      .insert(categories)
      .values(cat)
      .onConflictDoNothing({ target: categories.slug });
  }

  const allCategories = await db.select().from(categories);
  const categoryMap = new Map(allCategories.map((c) => [c.slug, c.id]));

  // 3. Seed 6 polished demo products idempotently
  const demoProducts = [
    {
      slug: 'oversized-graphic-hoodie',
      categorySlug: 'hoodies',
      nameFr: 'Oversized Graphic Hoodie',
      nameAr: 'هودي أوفرسايز غرافيك',
      descriptionFr:
        '[DONNÉES DÉMO] Hoodie coupe oversize en coton molletonné épais, épaules tombantes et sérigraphie monochrome discrète. Prix et stock indicatifs de démonstration à confirmer par le propriétaire.',
      descriptionAr:
        '[بيانات تجريبية] هودي بقصّة أوفرسايز من القطن السميك مع أكتاف منسدلة وطباعة أحادية اللون. السعر والمخزون بيانات عرض تجريبية يحددها المالك.',
      basePriceDzd: 6400,
      compareAtPriceDzd: 7200,
      fitType: 'Oversize',
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      imageUrl: '/src/assets/images/product_oversized_hoodie_1796044282290.jpg',
      variants: [
        { sku: 'DO-OGH-BLK-M', size: 'M', colorFr: 'Noir Délavé', colorAr: 'أسود باهت', colorHex: '#1A1A1A', qty: 8 },
        { sku: 'DO-OGH-BLK-L', size: 'L', colorFr: 'Noir Délavé', colorAr: 'أسود باهت', colorHex: '#1A1A1A', qty: 5 },
        { sku: 'DO-OGH-BLK-XL', size: 'XL', colorFr: 'Noir Délavé', colorAr: 'أسود باهت', colorHex: '#1A1A1A', qty: 2 },
        { sku: 'DO-OGH-GRY-L', size: 'L', colorFr: 'Anthracite', colorAr: 'رمادي داكن', colorHex: '#3F3F46', qty: 4 },
      ],
    },
    {
      slug: 'classic-streetwear-hoodie',
      categorySlug: 'hoodies',
      nameFr: 'Classic Streetwear Hoodie',
      nameAr: 'هودي ستريت وير كلاسيك',
      descriptionFr:
        '[DONNÉES DÉMO] Essentiel streetwear structuré avec capuche doublée et poche kangourou renforcée. Valeurs de démonstration uniquement.',
      descriptionAr:
        '[بيانات تجريبية] هودي ستريت وير أساسي بقبعة مبطنة وجيب أمامي مقوّى. قيم تجريبية للعرض فقط.',
      basePriceDzd: 5800,
      compareAtPriceDzd: null,
      fitType: 'Boxy Oversize',
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: true,
      imageUrl: '/src/assets/images/product_classic_hoodie_1796044283420.jpg',
      variants: [
        { sku: 'DO-CSH-CHR-M', size: 'M', colorFr: 'Gris Chiné', colorAr: 'رمادي فحمي', colorHex: '#4B4B4B', qty: 7 },
        { sku: 'DO-CSH-CHR-L', size: 'L', colorFr: 'Gris Chiné', colorAr: 'رمادي فحمي', colorHex: '#4B4B4B', qty: 6 },
        { sku: 'DO-CSH-BLK-XL', size: 'XL', colorFr: 'Noir', colorAr: 'أسود', colorHex: '#111111', qty: 0 },
      ],
    },
    {
      slug: 'premium-zip-up',
      categorySlug: 'zip-up',
      nameFr: 'Premium Zip Up',
      nameAr: 'سويت شيرت زيب أب بريميوم',
      descriptionFr:
        '[DONNÉES DÉMO] Veste zippée coupe boxy avec fermeture métallique double sens et finition lavée vintage. Exemple de fiche produit pour démonstration.',
      descriptionAr:
        '[بيانات تجريبية] جاكيت بسحّاب معدني مزدوج وقصّة بوكسي بلمسة مغسولة عصرية. نموذج عرض تجريبي.',
      basePriceDzd: 6900,
      compareAtPriceDzd: null,
      fitType: 'Boxy',
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: false,
      imageUrl: '/src/assets/images/product_zip_up_hoodie_1796044283161.jpg',
      variants: [
        { sku: 'DO-PZU-ASH-M', size: 'M', colorFr: 'Gris Cendre', colorAr: 'رمادي رمادي', colorHex: '#6E6E6E', qty: 5 },
        { sku: 'DO-PZU-ASH-L', size: 'L', colorFr: 'Gris Cendre', colorAr: 'رمادي رمادي', colorHex: '#6E6E6E', qty: 4 },
        { sku: 'DO-PZU-ASH-XL', size: 'XL', colorFr: 'Gris Cendre', colorAr: 'رمادي رمادي', colorHex: '#6E6E6E', qty: 2 },
      ],
    },
    {
      slug: 'oversized-pull',
      categorySlug: 'pulls',
      nameFr: 'Oversized Pull',
      nameAr: 'كنزة أوفرسايز',
      descriptionFr:
        '[DONNÉES DÉMO] Pull crewneck lourd sans capuche, col côtelé épais et tombé net. Données commerciales fictives pour démonstration.',
      descriptionAr:
        '[بيانات تجريبية] كنزة قطنية ثقيلة بياقة دائرية سميكة وقصّة واسعة. بيانات عرض تجريبية.',
      basePriceDzd: 4900,
      compareAtPriceDzd: 5500,
      fitType: 'Oversize',
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: true,
      imageUrl: '/src/assets/images/product_oversized_pull_1796044283696.jpg',
      variants: [
        { sku: 'DO-OVP-BLK-S', size: 'S', colorFr: 'Noir Obsidienne', colorAr: 'أسود داكن', colorHex: '#141414', qty: 6 },
        { sku: 'DO-OVP-BLK-M', size: 'M', colorFr: 'Noir Obsidienne', colorAr: 'أسود داكن', colorHex: '#141414', qty: 9 },
        { sku: 'DO-OVP-BLK-L', size: 'L', colorFr: 'Noir Obsidienne', colorAr: 'أسود داكن', colorHex: '#141414', qty: 3 },
      ],
    },
    {
      slug: 'baggy-jeans',
      categorySlug: 'baggy',
      nameFr: 'Baggy Jeans',
      nameAr: 'جينز باغي واسع',
      descriptionFr:
        '[DONNÉES DÉMO] Jean denim coupe extra baggy taille structurée, délavage charbon. Tarif et disponibilités à titre de démonstration.',
      descriptionAr:
        '[بيانات تجريبية] سروال دينيم بقصّة باغي واسعة ولون فحمي مغسول. الأسعار والكميات تجريبية.',
      basePriceDzd: 6200,
      compareAtPriceDzd: null,
      fitType: 'Extra Baggy',
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      imageUrl: '/src/assets/images/product_baggy_denim_jogger_1796044283718.jpg',
      variants: [
        { sku: 'DO-BGJ-CHR-30', size: '30', colorFr: 'Charbon Délavé', colorAr: 'فحمي مغسول', colorHex: '#2C2C2E', qty: 4 },
        { sku: 'DO-BGJ-CHR-32', size: '32', colorFr: 'Charbon Délavé', colorAr: 'فحمي مغسول', colorHex: '#2C2C2E', qty: 7 },
        { sku: 'DO-BGJ-CHR-34', size: '34', colorFr: 'Charbon Délavé', colorAr: 'فحمي مغسول', colorHex: '#2C2C2E', qty: 5 },
      ],
    },
    {
      slug: 'streetwear-jogger',
      categorySlug: 'jogger',
      nameFr: 'Streetwear Jogger',
      nameAr: 'سروال جوغر ستريت وير',
      descriptionFr:
        '[DONNÉES DÉMO] Ensemble et jogger coupe ample en molleton lourd, cordon intérieur et poches profondes. Fiche de démonstration.',
      descriptionAr:
        '[بيانات تجريبية] سروال جوغر بقصّة مريحة من القطن السميك مع جيوب عميقة. بطاقة منتج تجريبية.',
      basePriceDzd: 4700,
      compareAtPriceDzd: null,
      fitType: 'Relaxed Baggy',
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: true,
      imageUrl: '/src/assets/images/hero_streetwear_campaign_1796044281872.jpg',
      variants: [
        { sku: 'DO-SWJ-BLK-M', size: 'M', colorFr: 'Noir', colorAr: 'أسود', colorHex: '#111111', qty: 6 },
        { sku: 'DO-SWJ-BLK-L', size: 'L', colorFr: 'Noir', colorAr: 'أسود', colorHex: '#111111', qty: 4 },
        { sku: 'DO-SWJ-BLK-XL', size: 'XL', colorFr: 'Noir', colorAr: 'أسود', colorHex: '#111111', qty: 1 },
      ],
    },
  ];

  for (const item of demoProducts) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) continue;

    const existing = await db
      .select()
      .from(products)
      .where(eq(products.slug, item.slug));

    let productId: string;
    if (existing.length === 0) {
      const [inserted] = await db
        .insert(products)
        .values({
          slug: item.slug,
          categoryId,
          nameFr: item.nameFr,
          nameAr: item.nameAr,
          descriptionFr: item.descriptionFr,
          descriptionAr: item.descriptionAr,
          basePriceDzd: item.basePriceDzd,
          compareAtPriceDzd: item.compareAtPriceDzd,
          fitType: item.fitType,
          isPublished: true,
          isFeatured: item.isFeatured,
          isNewArrival: item.isNewArrival,
          isBestSeller: item.isBestSeller,
          isDemoData: true,
        })
        .returning();
      productId = inserted.id;

      await db.insert(productImages).values({
        productId,
        url: item.imageUrl,
        altFr: item.nameFr,
        altAr: item.nameAr,
        sortOrder: 0,
        isPrimary: true,
      });

      for (const v of item.variants) {
        const [variant] = await db
          .insert(productVariants)
          .values({
            productId,
            sku: v.sku,
            size: v.size,
            colorFr: v.colorFr,
            colorAr: v.colorAr,
            colorHex: v.colorHex,
            isActive: true,
          })
          .onConflictDoNothing({ target: productVariants.sku })
          .returning();

        if (variant) {
          await db
            .insert(inventory)
            .values({
              variantId: variant.id,
              quantityOnHand: v.qty,
              reservedQuantity: 0,
              lowStockThreshold: 3,
            })
            .onConflictDoNothing({ target: inventory.variantId });

          await db.insert(inventoryMovements).values({
            variantId: variant.id,
            delta: v.qty,
            previousQuantity: 0,
            newQuantity: v.qty,
            reason: 'seed',
            note: 'Initial DEMO inventory seed',
          });
        }
      }
    }
  }

  // 4. Seed 2 clearly marked DEMO orders if orders table is empty
  const [{ value: orderCount }] = await db
    .select({ value: count() })
    .from(orders);

  if (orderCount === 0 || options?.forceDemoOrders) {
    const existingDemo = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, 'DO-DEMO-0001'));

    if (existingDemo.length === 0) {
      const sampleVariants = await db.select().from(productVariants).limit(3);
      if (sampleVariants.length >= 2) {
        const [cust1] = await db
          .insert(customers)
          .values({
            firstName: 'Yacine (DÉMO)',
            lastName: 'Benali',
            phone: '0550000101',
            wilayaCode: '16',
            wilayaName: 'Alger',
            municipality: 'Bab Ezzouar',
          })
          .onConflictDoNothing({ target: customers.phone })
          .returning();

        const customerRecord =
          cust1 ??
          (
            await db
              .select()
              .from(customers)
              .where(eq(customers.phone, '0550000101'))
          )[0];

        if (customerRecord) {
          await db.insert(addresses).values({
            customerId: customerRecord.id,
            wilayaCode: '16',
            wilayaName: 'Alger',
            municipality: 'Bab Ezzouar',
            fullAddress: 'Cité 5 Juillet, Bâtiment B (Adresse Démo)',
            isDefault: true,
          });

          const [demoOrder1] = await db
            .insert(orders)
            .values({
              orderNumber: 'DO-DEMO-0001',
              customerId: customerRecord.id,
              customerFirstName: 'Yacine (DÉMO)',
              customerLastName: 'Benali',
              customerPhone: '0550000101',
              wilayaCode: '16',
              wilayaName: 'Alger',
              municipality: 'Bab Ezzouar',
              fullAddress: 'Cité 5 Juillet, Bâtiment B (Adresse Démo)',
              notes: 'Commande de démonstration pré-remplie',
              status: 'delivered',
              paymentMethod: 'COD',
              currency: 'DZD',
              subtotalDzd: 6400,
              deliveryFeeDzd: 400,
              totalDzd: 6800,
              isDemoOrder: true,
            })
            .returning();

          await db.insert(orderItems).values({
            orderId: demoOrder1.id,
            productId: sampleVariants[0].productId,
            variantId: sampleVariants[0].id,
            productNameFrSnapshot: 'Oversized Graphic Hoodie',
            productNameArSnapshot: 'هودي أوفرسايز غرافيك',
            variantSkuSnapshot: sampleVariants[0].sku,
            sizeSnapshot: sampleVariants[0].size,
            colorFrSnapshot: sampleVariants[0].colorFr,
            colorArSnapshot: sampleVariants[0].colorAr,
            unitPriceDzd: 6400,
            quantity: 1,
            lineTotalDzd: 6400,
          });

          await db.insert(orderStatusHistory).values([
            {
              orderId: demoOrder1.id,
              fromStatus: null,
              toStatus: 'pending',
              note: 'DEMO order initialized',
            },
            {
              orderId: demoOrder1.id,
              fromStatus: 'pending',
              toStatus: 'delivered',
              note: 'DEMO order marked delivered',
            },
          ]);
        }

        const [cust2] = await db
          .insert(customers)
          .values({
            firstName: 'Amira (DÉMO)',
            lastName: 'Khelifi',
            phone: '0661000202',
            wilayaCode: '31',
            wilayaName: 'Oran',
            municipality: 'Bir El Djir',
          })
          .onConflictDoNothing({ target: customers.phone })
          .returning();

        const customer2 =
          cust2 ??
          (
            await db
              .select()
              .from(customers)
              .where(eq(customers.phone, '0661000202'))
          )[0];

        if (customer2) {
          const [demoOrder2] = await db
            .insert(orders)
            .values({
              orderNumber: 'DO-DEMO-0002',
              customerId: customer2.id,
              customerFirstName: 'Amira (DÉMO)',
              customerLastName: 'Khelifi',
              customerPhone: '0661000202',
              wilayaCode: '31',
              wilayaName: 'Oran',
              municipality: 'Bir El Djir',
              fullAddress: 'Boulevard Millénium (Adresse Démo)',
              notes: 'Appeler avant livraison (DÉMO)',
              status: 'pending',
              paymentMethod: 'COD',
              currency: 'DZD',
              subtotalDzd: 6900,
              deliveryFeeDzd: 600,
              totalDzd: 7500,
              isDemoOrder: true,
            })
            .returning();

          await db.insert(orderItems).values({
            orderId: demoOrder2.id,
            productId: sampleVariants[1].productId,
            variantId: sampleVariants[1].id,
            productNameFrSnapshot: 'Premium Zip Up',
            productNameArSnapshot: 'سويت شيرت زيب أب بريميوم',
            variantSkuSnapshot: sampleVariants[1].sku,
            sizeSnapshot: sampleVariants[1].size,
            colorFrSnapshot: sampleVariants[1].colorFr,
            colorArSnapshot: sampleVariants[1].colorAr,
            unitPriceDzd: 6900,
            quantity: 1,
            lineTotalDzd: 6900,
          });

          await db.insert(orderStatusHistory).values({
            orderId: demoOrder2.id,
            fromStatus: null,
            toStatus: 'pending',
            note: 'DEMO pending order initialized',
          });
        }
      }
    }
  }
}

let seedPromise: Promise<void> | null = null;
export async function ensureSeededOnce(): Promise<void> {
  if (!hasDatabaseConfig()) {
    throw new Error(
      'Database is not configured. Add Neon DATABASE_URL in Settings -> Secrets.'
    );
  }
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const reg = await pool.query<{ tbl: string | null }>(
          "SELECT to_regclass('public.categories') AS tbl"
        );
        if (!reg.rows[0]?.tbl) {
          const cwdDrizzle = path.resolve(process.cwd(), 'drizzle');
          const relDrizzle = path.resolve(
            path.dirname(fileURLToPath(import.meta.url)),
            '../../drizzle'
          );
          const migrationsFolder = fs.existsSync(cwdDrizzle)
            ? cwdDrizzle
            : relDrizzle;
          await migrate(db, { migrationsFolder });
        }
        await pool.query(`
          CREATE TABLE IF NOT EXISTS "auth_attempts" (
            "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
            "attempt_key" text NOT NULL,
            "attempted_at" timestamp DEFAULT now() NOT NULL
          );
          CREATE INDEX IF NOT EXISTS "auth_attempts_key_time_idx"
            ON "auth_attempts" USING btree ("attempt_key", "attempted_at");
        `);
        const [{ value }] = await db.select({ value: count() }).from(categories);
        if (value === 0) {
          await seedDatabase();
        }
        const envEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
        const envPassword = process.env.OWNER_PASSWORD?.trim();
        if (envEmail && envPassword) {
          const existingOwners = await db
            .select()
            .from(users)
            .where(eq(users.role, 'owner'));
          if (existingOwners.length === 0) {
            const passwordHash = await hashPassword(envPassword);
            await db.insert(users).values({
              uid: `owner-${crypto.randomUUID()}`,
              email: envEmail,
              displayName: 'DOUBLE ONE Owner',
              passwordHash,
              role: 'owner',
            });
          } else if (!existingOwners[0].passwordHash) {
            const passwordHash = await hashPassword(envPassword);
            await db
              .update(users)
              .set({ passwordHash, updatedAt: new Date() })
              .where(eq(users.id, existingOwners[0].id));
          }
        }
      } catch (err) {
        seedPromise = null;
        throw err;
      }
    })();
  }
  return seedPromise;
}
