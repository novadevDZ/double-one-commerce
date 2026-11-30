export type Language = 'fr' | 'ar';

export interface Category {
  id: string;
  slug: string;
  nameFr: string;
  nameAr: string;
  descriptionFr: string | null;
  descriptionAr: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  altFr: string;
  altAr: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  size: string;
  colorFr: string;
  colorAr: string;
  colorHex: string;
  priceOverrideDzd: number | null;
  isActive: boolean;
  quantityOnHand: number;
  reservedQuantity: number;
  availableQuantity: number;
  lowStockThreshold: number;
}

export interface Product {
  id: string;
  slug: string;
  categoryId: string;
  nameFr: string;
  nameAr: string;
  descriptionFr: string;
  descriptionAr: string;
  basePriceDzd: number;
  compareAtPriceDzd: number | null;
  fitType: string;
  isPublished: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isDemoData: boolean;
  createdAt: string;
  category: Category | null;
  images: ProductImage[];
  variants: ProductVariant[];
  totalAvailable: number;
}

export interface StoreSettings {
  id: number;
  storeName: string;
  logoUrl: string;
  instagramHandle: string;
  instagramUrl: string;
  locationFr: string;
  locationAr: string;
  contactPhone: string;
  contactEmail: string;
  announcementFr: string;
  announcementAr: string;
  currency: string;
  defaultDeliveryFeeDzd: number;
  algiersDeliveryFeeDzd: number;
  freeDeliveryThresholdDzd: number;
  deliveryEnabled: boolean;
  storeOpen: boolean;
}

export interface CartItem {
  variantId: string;
  productId: string;
  productSlug: string;
  nameFr: string;
  nameAr: string;
  imageUrl: string;
  sku: string;
  size: string;
  colorFr: string;
  colorAr: string;
  colorHex: string;
  unitPriceDzd: number;
  quantity: number;
  maxAvailable: number;
}

export interface OrderReceipt {
  orderNumber: string;
  status: string;
  paymentMethod: string;
  currency: string;
  subtotalDzd: number;
  deliveryFeeDzd: number;
  totalDzd: number;
  wilayaCode: string;
  wilayaName: string;
  municipality: string;
  createdAt: string;
  items: Array<{
    id: string;
    productNameFrSnapshot: string;
    productNameArSnapshot: string;
    variantSkuSnapshot: string;
    sizeSnapshot: string;
    colorFrSnapshot: string;
    colorArSnapshot: string;
    unitPriceDzd: number;
    quantity: number;
    lineTotalDzd: number;
  }>;
}

export interface OrderMetricsSummary {
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  deliveredOrders: number;
  totalRevenueDzd: number;
  deliveredRevenueDzd: number;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  customerFirstName: string;
  customerLastName: string;
  customerPhone: string;
  wilayaCode: string;
  wilayaName: string;
  municipality: string;
  fullAddress: string;
  notes: string | null;
  status: string;
  paymentMethod: string;
  currency: string;
  subtotalDzd: number;
  deliveryFeeDzd: number;
  totalDzd: number;
  isDemoOrder: boolean;
  createdAt: string;
  items: OrderReceipt['items'];
  history: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    createdAt: string;
  }>;
}

export interface AdminCustomer {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  wilayaCode: string;
  wilayaName: string;
  municipality: string;
  createdAt: string;
  orderCount: number;
  totalPurchasesDzd: number;
  lastOrderDate: string | null;
  hasOnlyDemoOrders: boolean;
}

export interface InventoryMovementRow {
  movement: {
    id: string;
    variantId: string;
    delta: number;
    previousQuantity: number;
    newQuantity: number;
    reason: string;
    note: string | null;
    createdAt: string;
  };
  sku: string;
  size: string;
  colorFr: string;
  productNameFr: string;
  productNameAr: string;
}
