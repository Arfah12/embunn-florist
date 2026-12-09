"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Check,
  Flower2,
  Gift,
  HeartHandshake,
  Instagram,
  MapPin,
  MessageCircle,
  Search,
  Share2,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { Navbar } from "@/components/Navbar";
import { HeroCarousel } from "@/components/HeroCarousel";
import { ProductCard } from "@/components/ProductCard";
import { ProductModal } from "@/components/ProductModal";
import { Product, ProductCategory } from "@/types";

type CategoryFilter = "all" | ProductCategory;

function StorefrontContent() {
  const { products, banners, settings } = useStore();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [category, setCategory] = useState<CategoryFilter>("all");
  const [search, setSearch] = useState("");
  const [budget, setBudget] = useState<"all" | "under100" | "100to150" | "over150">("all");
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [copiedCatLink, setCopiedCatLink] = useState(false);

  useEffect(() => {
    const paramCat = searchParams.get("cat");
    if (
      paramCat === "fresh-flower" ||
      paramCat === "convo" ||
      paramCat === "addon"
    ) {
      setCategory(paramCat);
    }
  }, [searchParams]);

  const handleSelectCategory = (next: CategoryFilter) => {
    setCategory(next);
    const url = next === "all" ? "/" : `/?cat=${next}`;
    router.replace(url, { scroll: false });
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.badge?.toLowerCase().includes(q) ?? false);
        if (!hit) return false;
      }
      if (budget === "under100" && p.price >= 100) return false;
      if (budget === "100to150" && (p.price < 100 || p.price > 150)) return false;
      if (budget === "over150" && p.price <= 150) return false;
      return true;
    });
  }, [products, category, search, budget]);

  const copyCategoryLink = async () => {
    const base = window.location.origin;
    const target = category === "all" ? base : `${base}/?cat=${category}`;
    try {
      await navigator.clipboard.writeText(target);
      setCopiedCatLink(true);
      setTimeout(() => setCopiedCatLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const categoryTabs: { id: CategoryFilter; label: string; count: number }[] = [
    { id: "all", label: "Semua Koleksi", count: products.length },
    {
      id: "fresh-flower",
      label: "Fresh Flower",
      count: products.filter((p) => p.category === "fresh-flower").length,
    },
    {
      id: "convo",
      label: "Koleksi Convo",
      count: products.filter((p) => p.category === "convo").length,
    },
    {
      id: "addon",
      label: "Add-On & Belon",
      count: products.filter((p) => p.category === "addon").length,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7]">
      <Navbar onSelectCategory={handleSelectCategory} />

      <main className="flex-1">
        {/* Hero Carousel + Three.js Morning Dew */}
        <HeroCarousel
          banners={banners}
          onQuickCategory={handleSelectCategory}
        />

        {/* Catalog Section */}
        <section
          id="katalog"
          className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8"
        >
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#B95B74]">
                <Sparkles className="w-3.5 h-3.5" />
                Katalog EmbunnFlorist
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#2C443B] mt-1">
                Pilih Jambangan &amp; Gubahan Kegemaran
              </h2>
              <p className="text-xs sm:text-sm text-[#6E6560] mt-1">
                Klik mana-mana produk untuk pilih saiz, warna wrapping &amp; belon — terus tempah tanpa perlu daftar akaun.
              </p>
            </div>

            <button
              type="button"
              onClick={copyCategoryLink}
              className="self-start md:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#E6DCD1] hover:border-[#E89BAE] text-xs font-semibold text-[#2C443B] transition cursor-pointer"
            >
              {copiedCatLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Pautan Katalog Disalin!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-[#E89BAE]" />
                  <span>Salin Link Kategori Ini</span>
                </>
              )}
            </button>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 rounded-[1.5rem] bg-white border border-[#EFE5DB] shadow-xs">
            {/* Category Pills */}
            <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
              {categoryTabs.map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectCategory(tab.id)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? "bg-[#2C443B] text-[#FDFBF7] shadow-sm"
                        : "bg-[#F6EFE6] text-[#524A47] hover:bg-[#FCEBF0]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-white text-[#726965]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search & Budget */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-4 h-4 text-[#9E948F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari rose, tulip, convo..."
                  className="w-full pl-9 pr-3 py-2 rounded-full bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-xs"
                />
              </div>

              <select
                value={budget}
                onChange={(e) =>
                  setBudget(
                    e.target.value as "all" | "under100" | "100to150" | "over150"
                  )
                }
                className="px-3.5 py-2 rounded-full bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-xs font-medium text-[#2C443B]"
              >
                <option value="all">Semua Bajet</option>
                <option value="under100">Bawah RM 100</option>
                <option value="100to150">RM 100 – RM 150</option>
                <option value="over150">RM 150 ke atas</option>
              </select>
            </div>
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-[2rem] bg-white border border-[#EFE5DB] py-16 px-6 text-center space-y-3">
              <Flower2 className="w-10 h-10 text-[#E89BAE] mx-auto" />
              <p className="font-editorial text-2xl font-bold text-[#2C443B]">
                Tiada jambangan sepadan ditemui
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setBudget("all");
                  handleSelectCategory("all");
                }}
                className="px-5 py-2 rounded-full bg-[#2C443B] text-white text-xs font-semibold cursor-pointer"
              >
                Papar Semua Koleksi
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  wrappingPalette={settings.wrappingColors}
                  onSelect={(p) => setActiveProduct(p)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Cute Bento Brand Promise Strip */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-[1.75rem] bg-[#FCEBF0]/70 border border-[#F2C6D0]/50 space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-[#2C443B] shadow-xs">
                <Gift className="w-5 h-5 text-[#E89BAE]" />
              </div>
              <h3 className="font-editorial text-xl font-bold text-[#2C443B]">
                Kustom Warna Wrapping
              </h3>
              <p className="text-xs text-[#635B57] leading-relaxed">
                Pilih kertas matte Korea, warna reben &amp; padankan dengan belon bobo pastel atau coklat.
              </p>
            </div>

            <div className="p-5 rounded-[1.75rem] bg-[#E3ECE6]/70 border border-[#B9CBBF]/50 space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-[#2C443B] shadow-xs">
                <Truck className="w-5 h-5 text-[#2C443B]" />
              </div>
              <h3 className="font-editorial text-xl font-bold text-[#2C443B]">
                Delivery &amp; Walk-In
              </h3>
              <p className="text-xs text-[#635B57] leading-relaxed">
                Hantar terus ke lokasi penerima (termasuk dewan konvo) atau ambil sendiri secara Walk-In di kedai.
              </p>
            </div>

            <div className="p-5 rounded-[1.75rem] bg-[#F6EFE6] border border-[#E6DCD1] space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-[#2C443B] shadow-xs">
                <Store className="w-5 h-5 text-[#C8A97E]" />
              </div>
              <h3 className="font-editorial text-xl font-bold text-[#2C443B]">
                Bayar QR atau Walk-In
              </h3>
              <p className="text-xs text-[#635B57] leading-relaxed">
                Imbas DuitNow QR dalam talian atau pilih Walk-In untuk bayar terus di kaunter tanpa perlu muat naik resit.
              </p>
            </div>

            <div className="p-5 rounded-[1.75rem] bg-white border border-[#EFE5DB] space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-[#FCEBF0] flex items-center justify-center text-[#2C443B] shadow-xs">
                <HeartHandshake className="w-5 h-5 text-[#E89BAE]" />
              </div>
              <h3 className="font-editorial text-xl font-bold text-[#2C443B]">
                Resit Digital Segera
              </h3>
              <p className="text-xs text-[#635B57] leading-relaxed">
                Setiap pesanan mendapat pautan semakan status &amp; e-resit rasmi EmbunnFlorist yang kemas.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Boutique Footer */}
      <footer className="bg-[#2C443B] text-[#FDFBF7] py-12 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Flower2 className="w-6 h-6 text-[#F2C6D0]" />
              <span className="font-editorial text-2xl font-bold">
                {settings.storeName}
              </span>
            </div>
            <p className="text-xs text-[#D5E1DB] leading-relaxed max-w-xs">
              {settings.tagline}. Digubah dengan teliti untuk hari konvokesyen, hari lahir, ulang tahun dan kejutan manis harian.
            </p>
          </div>

          <div className="space-y-2 text-xs text-[#D5E1DB]">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">
              Studio &amp; Walk-In Pickup
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#F2C6D0] shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Instagram className="w-4 h-4 text-[#F2C6D0]" />
              <span>{settings.instagramHandle}</span>
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <p className="font-bold text-white uppercase tracking-wider text-[11px]">
              Hubungi &amp; Pengurusan
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F2C6D0] text-[#231F1E] font-semibold hover:opacity-90 transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Kami</span>
              </a>
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/25 text-white hover:bg-white/10 transition"
              >
                <span>Dashboard Admin</span>
              </Link>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-white/15 flex flex-col sm:flex-row justify-between gap-2 text-[11px] text-[#B9CBBF]">
          <span>© {new Date().getFullYear()} {settings.storeName}. Hak cipta terpelihara.</span>
          <span>Morning Dew Atelier · 2027 Web System</span>
        </div>
      </footer>

      {/* Product Customization Modal */}
      <ProductModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FDFBF7]" />}>
      <StorefrontContent />
    </Suspense>
  );
}
