"use client";

import { useEffect, useState } from "react";
import { Check, Minus, Plus, ShoppingBag, Sparkles, X } from "lucide-react";
import { Product, SelectedAddon } from "@/types";
import { useStore } from "@/context/StoreContext";
import { categoryLabel, formatRM } from "@/lib/format";

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductModal({ product, onClose }: ProductModalProps) {
  const { products, settings, addToCart } = useStore();
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [selectedWrap, setSelectedWrap] = useState("");
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [balloonNote, setBalloonNote] = useState("");
  const [quantity, setQuantity] = useState(1);

  const availableAddons = products.filter(
    (p) => p.category === "addon" && p.inStock && p.id !== product?.id
  );

  useEffect(() => {
    if (!product) return;
    setActiveImage(0);
    setSelectedSizeIdx(0);
    setSelectedWrap(
      product.wrappingColors[0] || settings.wrappingColors[0]?.name || "Milk Cream"
    );
    setSelectedAddonIds([]);
    setBalloonNote("");
    setQuantity(1);
  }, [product, settings.wrappingColors]);

  if (!product) return null;

  const sizeObj = product.sizes?.[selectedSizeIdx];
  const baseUnitPrice = product.price + (sizeObj?.priceDelta ?? 0);

  const chosenAddons: SelectedAddon[] = availableAddons
    .filter((a) => selectedAddonIds.includes(a.id))
    .map((a) => ({ id: a.id, name: a.name, price: a.price }));

  const addonsTotal = chosenAddons.reduce((sum, a) => sum + a.price, 0);
  const lineTotal = (baseUnitPrice + addonsTotal) * quantity;

  const wrappingChoices =
    product.wrappingColors.length > 0
      ? settings.wrappingColors.filter((w) =>
          product.wrappingColors.includes(w.name)
        )
      : settings.wrappingColors;

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAdd = () => {
    if (!product.inStock) return;
    addToCart({
      cartItemId: `${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product.id,
      name: product.name,
      category: product.category,
      image: product.images[0] || "/images/fresh-rose-cloud.jpg",
      unitPrice: baseUnitPrice,
      quantity,
      sizeLabel: sizeObj?.label,
      wrappingColor: selectedWrap || undefined,
      addons: chosenAddons,
      balloonNote: balloonNote.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#231F1E]/50 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-[2rem] sm:rounded-[2rem] bg-[#FDFBF7] border border-[#EFE5DB] shadow-2xl grid grid-cols-1 md:grid-cols-12"
      >
        {/* Left: Image Gallery */}
        <div className="md:col-span-5 bg-[#F6EFE6] p-4 flex flex-col gap-3">
          <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-white shadow-sm">
            <img
              src={
                product.images[activeImage] ||
                product.images[0] ||
                "/images/fresh-rose-cloud.jpg"
              }
              alt={product.name}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="md:hidden absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-[#231F1E] flex items-center justify-center shadow"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {product.images.map((img, i) => (
                <button
                  key={img + i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`w-14 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    i === activeImage ? "border-[#2C443B]" : "border-transparent opacity-70"
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Customization Form */}
        <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FCEBF0] text-[#2C443B] text-[11px] font-semibold">
                  <Sparkles className="w-3 h-3 text-[#E89BAE]" />
                  {categoryLabel(product.category)}
                </span>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#2C443B] mt-1">
                  {product.name}
                </h2>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-lg font-bold text-[#2C443B]">
                    {formatRM(baseUnitPrice)}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-xs text-[#9E948F] line-through">
                      {formatRM(product.originalPrice)}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="hidden md:flex w-9 h-9 rounded-full bg-[#F6EFE6] hover:bg-[#FCEBF0] text-[#2C443B] items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[#635B57] leading-relaxed">
              {product.description}
            </p>

            {/* Size Picker */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#2C443B] block">
                  Pilih Saiz Jambangan
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {product.sizes.map((s, idx) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setSelectedSizeIdx(idx)}
                      className={`px-3 py-2.5 rounded-2xl border text-left text-xs transition cursor-pointer flex items-center justify-between ${
                        idx === selectedSizeIdx
                          ? "border-[#2C443B] bg-[#E3ECE6]/60 font-semibold text-[#2C443B]"
                          : "border-[#E6DCD1] bg-white hover:border-[#E89BAE]"
                      }`}
                    >
                      <span>{s.label}</span>
                      <span className="text-[11px] text-[#726965]">
                        {s.priceDelta > 0 ? `+RM${s.priceDelta}` : "Asas"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Wrapping Color Swatches */}
            {wrappingChoices.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#2C443B]">
                    Warna Wrapping / Reben
                  </label>
                  <span className="text-xs font-semibold text-[#B95B74]">
                    {selectedWrap}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {wrappingChoices.map((color) => {
                    const active = selectedWrap === color.name;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedWrap(color.name)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition cursor-pointer ${
                          active
                            ? "border-[#2C443B] bg-[#2C443B] text-white font-semibold shadow-sm"
                            : "border-[#E6DCD1] bg-white text-[#231F1E] hover:border-[#E89BAE]"
                        }`}
                      >
                        <span
                          style={{ backgroundColor: color.hex }}
                          className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                        />
                        <span>{color.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Add-On (Belon / Coklat) for non-addon products */}
            {product.category !== "addon" && availableAddons.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#2C443B] block">
                  Tambah Add-On / Belon (Pilihan)
                </label>
                <div className="space-y-2">
                  {availableAddons.map((addon) => {
                    const checked = selectedAddonIds.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => toggleAddon(addon.id)}
                        className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                          checked
                            ? "border-[#E89BAE] bg-[#FCEBF0]/60"
                            : "border-[#E6DCD1] bg-white hover:border-[#E89BAE]/60"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={addon.images[0]}
                            alt={addon.name}
                            className="w-10 h-10 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#2C443B] truncate">
                              {addon.name}
                            </p>
                            <p className="text-[11px] text-[#726965]">
                              +{formatRM(addon.price)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                            checked
                              ? "bg-[#2C443B] border-[#2C443B] text-white"
                              : "border-[#CFC4BA] bg-white"
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Optional Balloon / Ribbon Note */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#2C443B] block">
                Nota Khas Wrapping / Warna Belon (Pilihan)
              </label>
              <input
                type="text"
                value={balloonNote}
                onChange={(e) => setBalloonNote(e.target.value)}
                placeholder="Cth: Nak tulis 'Congrats Huda!' pada belon atau reben pink"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-xs"
              />
            </div>
          </div>

          {/* Bottom Quantity + Add to Basket */}
          <div className="pt-4 border-t border-[#EFE5DB] flex items-center gap-3">
            <div className="inline-flex items-center gap-2 px-2 py-1.5 rounded-full bg-[#F6EFE6] border border-[#E6DCD1]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-[#2C443B] cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-6 text-center text-sm font-bold text-[#2C443B]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-[#2C443B] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.inStock}
              onClick={handleAdd}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#2C443B] hover:bg-[#1F312A] disabled:bg-[#B8B0AA] text-[#FDFBF7] text-sm font-semibold shadow-lg transition cursor-pointer disabled:cursor-not-allowed"
            >
              <ShoppingBag className="w-4 h-4 text-[#F2C6D0]" />
              <span>
                {product.inStock
                  ? `Tambah ke Bakul · ${formatRM(lineTotal)}`
                  : "Maaf, Habis Stok"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
