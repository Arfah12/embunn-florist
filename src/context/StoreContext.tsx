"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AdBanner, CartItem, Product, StoreSettings } from "@/types";
import {
  DEFAULT_BANNERS,
  DEFAULT_PRODUCTS,
  DEFAULT_SETTINGS,
} from "@/lib/seed-data";
import {
  fetchBanners,
  fetchProducts,
  fetchSettings,
} from "@/lib/store-service";

const CART_LS_KEY = "embunn_v1_cart";

interface StoreContextValue {
  products: Product[];
  banners: AdBanner[];
  settings: StoreSettings;
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  loading: boolean;
  refreshStore: () => Promise<void>;
  addToCart: (item: CartItem) => void;
  updateCartQty: (cartItemId: string, delta: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [banners, setBanners] = useState<AdBanner[]>(DEFAULT_BANNERS);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshStore = useCallback(async () => {
    setLoading(true);
    try {
      const [p, b, s] = await Promise.all([
        fetchProducts(),
        fetchBanners(),
        fetchSettings(),
      ]);
      setProducts(p);
      setBanners(b);
      setSettings(s);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStore();
    try {
      const saved = window.localStorage.getItem(CART_LS_KEY);
      if (saved) setCart(JSON.parse(saved) as CartItem[]);
    } catch {
      // ignore
    }
  }, [refreshStore]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_LS_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const addToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      const match = prev.find(
        (existing) =>
          existing.productId === item.productId &&
          existing.sizeLabel === item.sizeLabel &&
          existing.wrappingColor === item.wrappingColor &&
          existing.balloonNote === item.balloonNote &&
          JSON.stringify(existing.addons) === JSON.stringify(item.addons)
      );
      if (match) {
        return prev.map((x) =>
          x.cartItemId === match.cartItemId
            ? { ...x, quantity: x.quantity + item.quantity }
            : x
        );
      }
      return [...prev, item];
    });
    setCartOpen(true);
  }, []);

  const updateCartQty = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const addonsTotal = item.addons.reduce((a, b) => a + b.price, 0);
        return sum + (item.unitPrice + addonsTotal) * item.quantity;
      }, 0),
    [cart]
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        banners,
        settings,
        cart,
        cartOpen,
        setCartOpen,
        loading,
        refreshStore,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
