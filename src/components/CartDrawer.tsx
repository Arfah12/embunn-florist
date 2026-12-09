"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatRM } from "@/lib/format";

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    cartSubtotal,
  } = useStore();

  if (!cartOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-[#231F1E]/45 backdrop-blur-xs"
      onClick={() => setCartOpen(false)}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#FDFBF7] h-full shadow-2xl flex flex-col border-l border-[#EFE5DB]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EFE5DB] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#FCEBF0] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-[#2C443B]" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl font-bold text-[#2C443B] leading-none">
                Bakul Anda
              </h2>
              <p className="text-xs text-[#726965] mt-0.5">
                Terus ke checkout tanpa perlu login
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="w-9 h-9 rounded-full bg-[#F6EFE6] hover:bg-[#FCEBF0] flex items-center justify-center text-[#2C443B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cart List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
              <div className="w-16 h-16 rounded-full bg-[#FCEBF0] flex items-center justify-center">
                <ShoppingBag className="w-7 h-7 text-[#E89BAE]" />
              </div>
              <p className="font-editorial text-2xl font-bold text-[#2C443B]">
                Bakul masih kosong
              </p>
              <p className="text-xs text-[#726965] max-w-xs">
                Pilih bunga segar, jambangan convo, atau belon comel dari katalog kami.
              </p>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="px-5 py-2.5 rounded-full bg-[#2C443B] text-white text-xs font-semibold cursor-pointer"
              >
                Lihat Katalog
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const addonSum = item.addons.reduce((s, a) => s + a.price, 0);
              const itemTotal = (item.unitPrice + addonSum) * item.quantity;
              return (
                <div
                  key={item.cartItemId}
                  className="p-3.5 rounded-2xl bg-white border border-[#EFE5DB] flex gap-3 shadow-xs"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-20 h-24 rounded-xl object-cover bg-[#F6EFE6] shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-sm text-[#2C443B] leading-snug">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.cartItemId)}
                          aria-label="Buang"
                          className="text-[#9E948F] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {item.sizeLabel && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F6EFE6] text-[#5E5652]">
                            {item.sizeLabel}
                          </span>
                        )}
                        {item.wrappingColor && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#FCEBF0] text-[#2C443B] font-medium">
                            Wrap: {item.wrappingColor}
                          </span>
                        )}
                      </div>
                      {item.addons.length > 0 && (
                        <p className="text-[11px] text-[#726965] mt-1">
                          + {item.addons.map((a) => a.name).join(", ")}
                        </p>
                      )}
                      {item.balloonNote && (
                        <p className="text-[11px] italic text-[#9A6B78] mt-0.5">
                          Nota: {item.balloonNote}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-full bg-[#F6EFE6]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.cartItemId, -1)}
                          className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-[#2C443B] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold w-5 text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.cartItemId, 1)}
                          className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-[#2C443B] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-[#2C443B]">
                        {formatRM(itemTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Checkout CTA */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-[#EFE5DB] bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#726965]">Jumlah Kecil (Sebelum Delivery)</span>
              <span className="text-lg font-bold text-[#2C443B]">
                {formatRM(cartSubtotal)}
              </span>
            </div>
            <Link
              href="/checkout"
              onClick={() => setCartOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-[#2C443B] hover:bg-[#1E3029] text-[#FDFBF7] text-sm font-semibold shadow-lg transition"
            >
              <span>Isi Borang &amp; Bayar (QR / Walk-In)</span>
              <ArrowRight className="w-4 h-4 text-[#F2C6D0]" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
