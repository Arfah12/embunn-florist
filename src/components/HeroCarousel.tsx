"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles, Truck } from "lucide-react";
import { AdBanner } from "@/types";
import { ThreeDewCanvas } from "@/components/ThreeDewCanvas";

interface HeroCarouselProps {
  banners: AdBanner[];
  onQuickCategory: (cat: "all" | "fresh-flower" | "convo" | "addon") => void;
}

export function HeroCarousel({ banners, onQuickCategory }: HeroCarouselProps) {
  const activeBanners = banners
    .filter((b) => b.active)
    .sort((a, b) => a.priority - b.priority);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % activeBanners.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [activeBanners.length]);

  const current = activeBanners[index] ?? activeBanners[0];
  if (!current) return null;

  const handleCta = () => {
    if (current.ctaLink.includes("convo")) onQuickCategory("convo");
    else if (current.ctaLink.includes("fresh-flower")) onQuickCategory("fresh-flower");
    else if (current.ctaLink.includes("addon")) onQuickCategory("addon");
    const el = document.getElementById("katalog");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#FDF8F4] via-[#FBF1F3]/50 to-[#FDFBF7] border-b border-[#EFE5DB]">
      {/* Subtle 2027 Three.js Morning Dew & Petals Canvas */}
      <ThreeDewCanvas />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Copy */}
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full dew-glass text-xs font-semibold text-[#2C443B] shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-[#E89BAE]" />
              <span>{current.eyebrow}</span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-bold text-[#2C443B] leading-[1.08] tracking-tight">
              {current.title}
            </h1>

            <p className="text-sm sm:text-base text-[#5E5652] leading-relaxed max-w-xl">
              {current.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleCta}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#2C443B] hover:bg-[#21342D] text-[#FDFBF7] text-sm font-semibold shadow-lg shadow-[#2C443B]/15 transition cursor-pointer"
              >
                <span>{current.ctaLabel}</span>
                <ArrowRight className="w-4 h-4 text-[#F2C6D0]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onQuickCategory("convo");
                  document
                    .getElementById("katalog")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full dew-glass hover:bg-[#FCEBF0] text-[#2C443B] text-sm font-semibold transition cursor-pointer"
              >
                <span>Koleksi Convo</span>
              </button>
            </div>

            {/* Cute Trust Pills */}
            <div className="flex flex-wrap gap-2.5 pt-2 text-xs text-[#5E5652]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 border border-[#EDE2D8]">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Tempah Terus Tanpa Login
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 border border-[#EDE2D8]">
                <Truck className="w-3.5 h-3.5 text-[#E89BAE]" />
                Delivery &amp; Walk-In Pickup
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 border border-[#EDE2D8]">
                Pilih Warna Wrap &amp; Belon
              </span>
            </div>
          </div>

          {/* Right Framed Boutique Visual */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-[2rem] overflow-hidden soft-shadow border-4 border-white/90 aspect-[16/11] bg-[#F6EFE6]">
              <img
                src={current.imageUrl}
                alt={current.title}
                className="w-full h-full object-cover transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#231F1E]/25 via-transparent to-transparent" />

              {/* Cute Floating Morning Dew Badge */}
              <div className="animate-float-slow absolute bottom-4 left-4 right-4 sm:right-auto dew-glass rounded-2xl px-4 py-3 flex items-center gap-3 shadow-lg">
                <div className="w-10 h-10 rounded-xl bg-[#FCEBF0] flex items-center justify-center text-[#2C443B] font-editorial font-bold text-lg shrink-0">
                  EF
                </div>
                <div className="text-xs leading-snug">
                  <p className="font-bold text-[#2C443B]">
                    Digubah Segar Setiap Pagi
                  </p>
                  <p className="text-[#6E6560]">
                    QR Transfer atau Bayar Walk-In di Kedai
                  </p>
                </div>
              </div>
            </div>

            {/* Carousel Controls if > 1 banner */}
            {activeBanners.length > 1 && (
              <div className="flex items-center justify-between mt-3 px-1">
                <div className="flex items-center gap-1.5">
                  {activeBanners.map((b, i) => (
                    <button
                      key={b.id}
                      type="button"
                      aria-label={`Banner ${i + 1}`}
                      onClick={() => setIndex(i)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        i === index
                          ? "w-7 bg-[#2C443B]"
                          : "w-2 bg-[#D9C9BE] hover:bg-[#E89BAE]"
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Sebelumnya"
                    onClick={() =>
                      setIndex(
                        (prev) =>
                          (prev - 1 + activeBanners.length) % activeBanners.length
                      )
                    }
                    className="w-8 h-8 rounded-full bg-white/90 border border-[#EAE0D5] flex items-center justify-center text-[#2C443B] hover:bg-[#FCEBF0] transition cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Seterusnya"
                    onClick={() =>
                      setIndex((prev) => (prev + 1) % activeBanners.length)
                    }
                    className="w-8 h-8 rounded-full bg-white/90 border border-[#EAE0D5] flex items-center justify-center text-[#2C443B] hover:bg-[#FCEBF0] transition cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
