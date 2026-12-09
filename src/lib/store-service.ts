import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import {
  DEFAULT_BANNERS,
  DEFAULT_ORDERS,
  DEFAULT_PRODUCTS,
  DEFAULT_SETTINGS,
} from "@/lib/seed-data";
import {
  AdBanner,
  Order,
  OrderStatus,
  Product,
  StoreSettings,
} from "@/types";

const LS_KEYS = {
  products: "embunn_v1_products",
  banners: "embunn_v1_banners",
  orders: "embunn_v1_orders",
  settings: "embunn_v1_settings",
};

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota overflow silently in demo mode
  }
}

/* ==================== PRODUCTS ==================== */
export async function fetchProducts(): Promise<Product[]> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(
        query(collection(db, "products"), orderBy("createdAt", "desc"))
      );
      if (!snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, "id">) }));
      }
      // Seed defaults on first empty Firestore boot
      for (const p of DEFAULT_PRODUCTS) {
        await setDoc(doc(db, "products", p.id), stripUndefined(p));
      }
      return DEFAULT_PRODUCTS;
    } catch (err) {
      console.warn("Firestore products fallback:", err);
    }
  }
  return readLocal<Product[]>(LS_KEYS.products, DEFAULT_PRODUCTS);
}

export async function saveProduct(product: Product): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, "products", product.id), stripUndefined(product), { merge: true });
    return;
  }
  const current = readLocal<Product[]>(LS_KEYS.products, DEFAULT_PRODUCTS);
  const exists = current.some((p) => p.id === product.id);
  const next = exists
    ? current.map((p) => (p.id === product.id ? product : p))
    : [product, ...current];
  writeLocal(LS_KEYS.products, next);
}

export async function removeProduct(id: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, "products", id));
    return;
  }
  const current = readLocal<Product[]>(LS_KEYS.products, DEFAULT_PRODUCTS);
  writeLocal(
    LS_KEYS.products,
    current.filter((p) => p.id !== id)
  );
}

/* ==================== BANNERS / ADS ==================== */
export async function fetchBanners(): Promise<AdBanner[]> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(
        query(collection(db, "banners"), orderBy("priority", "asc"))
      );
      if (!snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdBanner, "id">) }));
      }
      for (const b of DEFAULT_BANNERS) {
        await setDoc(doc(db, "banners", b.id), b);
      }
      return DEFAULT_BANNERS;
    } catch (err) {
      console.warn("Firestore banners fallback:", err);
    }
  }
  return readLocal<AdBanner[]>(LS_KEYS.banners, DEFAULT_BANNERS);
}

export async function saveBanner(banner: AdBanner): Promise<void> {
  const clean = stripUndefined(banner);
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, "banners", clean.id), clean, { merge: true });
    return;
  }
  const current = readLocal<AdBanner[]>(LS_KEYS.banners, DEFAULT_BANNERS);
  const exists = current.some((b) => b.id === clean.id);
  const next = exists
    ? current.map((b) => (b.id === clean.id ? clean : b))
    : [...current, clean];
  next.sort((a, b) => a.priority - b.priority);
  writeLocal(LS_KEYS.banners, next);
}

export async function removeBanner(id: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, "banners", id));
    return;
  }
  const current = readLocal<AdBanner[]>(LS_KEYS.banners, DEFAULT_BANNERS);
  writeLocal(
    LS_KEYS.banners,
    current.filter((b) => b.id !== id)
  );
}

/* ==================== SETTINGS ==================== */
export async function fetchSettings(): Promise<StoreSettings> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, "settings", "store"));
      if (snap.exists()) {
        return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<StoreSettings>) };
      }
      await setDoc(doc(db, "settings", "store"), DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    } catch (err) {
      console.warn("Firestore settings fallback:", err);
    }
  }
  return readLocal<StoreSettings>(LS_KEYS.settings, DEFAULT_SETTINGS);
}

export async function saveSettings(settings: StoreSettings): Promise<void> {
  const clean = stripUndefined(settings);
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, "settings", "store"), clean, { merge: true });
    return;
  }
  writeLocal(LS_KEYS.settings, clean);
}

/* ==================== ORDERS ==================== */
export async function fetchOrders(): Promise<Order[]> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(
        query(collection(db, "orders"), orderBy("createdAt", "desc"))
      );
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, "id">) }));
    } catch (err) {
      console.warn("Firestore orders fallback:", err);
    }
  }
  return readLocal<Order[]>(LS_KEYS.orders, DEFAULT_ORDERS);
}

export async function fetchOrderById(idOrOrderNo: string): Promise<Order | null> {
  const normalized = idOrOrderNo.trim().toLowerCase();
  if (isFirebaseConfigured && db) {
    try {
      const direct = await getDoc(doc(db, "orders", idOrOrderNo));
      if (direct.exists()) {
        return { id: direct.id, ...(direct.data() as Omit<Order, "id">) };
      }
      const all = await fetchOrders();
      return (
        all.find(
          (o) =>
            o.id.toLowerCase() === normalized ||
            o.orderNo.toLowerCase() === normalized ||
            o.orderNo.toLowerCase().replace("#", "") === normalized.replace("#", "")
        ) ?? null
      );
    } catch (err) {
      console.warn("Firestore order lookup fallback:", err);
    }
  }
  const orders = readLocal<Order[]>(LS_KEYS.orders, DEFAULT_ORDERS);
  return (
    orders.find(
      (o) =>
        o.id.toLowerCase() === normalized ||
        o.orderNo.toLowerCase() === normalized ||
        o.orderNo.toLowerCase().replace("#", "") === normalized.replace("#", "")
    ) ?? null
  );
}

export async function createOrder(order: Order): Promise<Order> {
  const clean = stripUndefined(order);
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, "orders", clean.id), clean);
    return clean;
  }
  const current = readLocal<Order[]>(LS_KEYS.orders, DEFAULT_ORDERS);
  writeLocal(LS_KEYS.orders, [clean, ...current]);
  return clean;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
  adminNotes?: string
): Promise<void> {
  if (isFirebaseConfigured && db) {
    const payload: Record<string, unknown> = { status };
    if (adminNotes !== undefined) payload.adminNotes = adminNotes;
    await updateDoc(doc(db, "orders", id), payload);
    return;
  }
  const current = readLocal<Order[]>(LS_KEYS.orders, DEFAULT_ORDERS);
  const next = current.map((o) =>
    o.id === id
      ? { ...o, status, ...(adminNotes !== undefined ? { adminNotes } : {}) }
      : o
  );
  writeLocal(LS_KEYS.orders, next);
}

export async function deleteOrder(id: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, "orders", id));
    return;
  }
  const current = readLocal<Order[]>(LS_KEYS.orders, DEFAULT_ORDERS);
  writeLocal(
    LS_KEYS.orders,
    current.filter((o) => o.id !== id)
  );
}
