"use client";

import { Heart, Plus, Sparkles } from "lucide-react";
import { Product, WrappingColor } from "@/types";
import { categoryLabel, formatRM } from "@/lib/format";

interface ProductCardProps {
  product: Product;
  wrappingPalette: WrappingColor[];
  onSelect: (product: Product) => void;
}

export function ProductCard({
  product,
  wrappingPalette,
  onSelect,
}: ProductCardProps) {
  const hasPromo =
    product.originalPrice && product.originalPrice > product.price;
  const discountPct = hasPromo
    ? Math.round(
        ((product.originalPrice! - product.price) / product.originalPrice!) *
          100
      )
    : 0;

  return (
    <article
      onClick={() => onSelect(product)}
      className="group cursor-pointer rounded-[1.75rem] bg-white border border-[#EFE5DB] hover:border-[#E89BAE]/70 overflow-hidden transition-all duration-300 hover:-translate-y-1 soft-shadow flex flex-col"
    >
      {/* 3:4 Portrait Image */}
      <div className="relative aspect-[3/4] overflow-hidden bg-[#F6EFE6]">
        <img
          src={product.images[0] || "/images/fresh-rose-cloud.jpg"}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {product.badge && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full dew-glass text-[11px] font-semibold text-[#2C443B]">
                <Sparkles className="w-3 h-3 text-[#E89BAE]" />
                {product.badge}
              </span>
            )}
            {hasPromo && (
              <span className="px-2.5 py-1 rounded-full bg-[#E89BAE] text-white text-[11px] font-bold">
                -{discountPct}%
              </span>
            )}
          </div>
          {!product.inStock && (
            <span className="px-2.5 py-1 rounded-full bg-[#231F1E]/80 text-white text-[11px] font-semibold">
              Habis Stok
            </span>
          )}
        </div>

        {/* Floating Quick Customize Pill */}
        <div className="absolute bottom-3 left-3 right-3 flex justify-end">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/95 group-hover:bg-[#2C443B] text-[#2C443B] group-hover:text-white text-xs font-semibold shadow-md transition">
            <Plus className="w-3.5 h-3.5" />
            <span>{product.inStock ? "Pilih & Kustom" : "Lihat"}</span>
          </span>
        </div>
      </div>

      {/* Info Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#9A8B84]">
              {categoryLabel(product.category)}
            </span>
            <Heart className="w-3.5 h-3.5 text-[#E89BAE] opacity-70 group-hover:fill-[#E89BAE] transition" />
          </div>
          <h3 className="font-editorial text-xl font-bold text-[#2C443B] leading-snug group-hover:text-[#B95B74] transition">
            {product.name}
          </h3>
          <p className="text-xs text-[#6E6560] line-clamp-2 mt-1 leading-relaxed">
            {product.description}
          </p>
        </div>

        <div className="pt-2 border-t border-[#F4ECE3] flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-bold text-[#2C443B]">
              {formatRM(product.price)}
            </span>
            {hasPromo && (
              <span className="text-xs text-[#9E948F] line-through">
                {formatRM(product.originalPrice!)}
              </span>
            )}
          </div>

          {/* Mini Wrapping Swatches */}
          {product.wrappingColors.length > 0 && (
            <div
              className="flex items-center -space-x-1"
              title={`Pilihan wrapping: ${product.wrappingColors.join(", ")}`}
            >
              {product.wrappingColors.slice(0, 4).map((name) => {
                const match = wrappingPalette.find((w) => w.name === name);
                return (
                  <span
                    key={name}
                    style={{ backgroundColor: match?.hex || "#F3EAE0" }}
                    className="w-4 h-4 rounded-full border border-white ring-1 ring-[#DFD3C8]"
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
