export type ProductCategory = "fresh-flower" | "convo" | "addon";

export interface ProductSize {
  label: string;
  priceDelta: number;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  description: string;
  images: string[];
  badge?: string;
  wrappingColors: string[]; // names matching store wrappingColors
  sizes?: ProductSize[];
  inStock: boolean;
  featured?: boolean;
  createdAt: string;
}

export interface AdBanner {
  id: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  ctaLabel: string;
  ctaLink: string;
  imageUrl: string;
  active: boolean;
  priority: number;
}

export interface WrappingColor {
  name: string;
  hex: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  fee: number;
  isPickup?: boolean;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  address: string;
  whatsappNumber: string; // e.g. 60123456789
  instagramHandle: string;
  announcementEnabled: boolean;
  announcementText: string;
  qrImageUrl: string;
  bankName: string;
  bankAccountNo: string;
  bankAccountHolder: string;
  wrappingColors: WrappingColor[];
  deliveryZones: DeliveryZone[];
}

export interface SelectedAddon {
  id: string;
  name: string;
  price: number;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  name: string;
  category: ProductCategory;
  image: string;
  unitPrice: number;
  quantity: number;
  sizeLabel?: string;
  wrappingColor?: string;
  addons: SelectedAddon[];
  balloonNote?: string;
}

export type FulfillmentType = "delivery" | "walk-in";
export type PaymentMethod = "qr-online" | "walk-in";
export type OrderStatus =
  | "pending-verification"
  | "paid"
  | "preparing"
  | "out-for-delivery"
  | "completed"
  | "cancelled";

export interface Order {
  id: string;
  orderNo: string; // e.g. EMB-2026-0042
  createdAt: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  fulfillmentType: FulfillmentType;
  deliveryZoneName: string;
  deliveryDate: string;
  deliverySlot: string;
  senderName: string;
  senderPhone: string;
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string;
  deliveryNotes?: string;
  overallWrappingNote?: string;
  balloonSummary?: string;
  cardMessage?: string;
  paymentMethod: PaymentMethod;
  paymentProofUrl?: string;
  onePaymentConfirmed: boolean;
  status: OrderStatus;
  adminNotes?: string;
}
