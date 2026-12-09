"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Check,
  Flower2,
  PackageSearch,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { OrderTrackModal } from "@/components/OrderTrackModal";

interface NavbarProps {
  onSelectCategory?: (cat: "all" | "fresh-flower" | "convo" | "addon") => void;
}

export function Navbar({ onSelectCategory }: NavbarProps) {
  const { settings, cartCount, setCartOpen } = useStore();
  const [copied, setCopied] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: settings.storeName,
          text: `${settings.storeName} — ${settings.tagline}`,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // fall through to copy
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <>
      {settings.announcementEnabled && settings.announcementText && (
        <div className="no-print bg-[#2C443B] text-[#FDFBF7] text-xs py-2 px-4 text-center font-medium tracking-wide">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#F2C6D0] shrink-0" />
            <span>{settings.announcementText}</span>
          </div>
        </div>
      )}

      <header className="no-print sticky top-0 z-40 dew-glass border-b border-[#E89BAE]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 group shrink-0"
            onClick={() => onSelectCategory?.("all")}
          >
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FCEBF0] to-[#E3ECE6] border border-[#E89BAE]/40 flex items-center justify-center shadow-sm group-hover:scale-105 transition">
              <Flower2 className="w-5 h-5 text-[#2C443B]" />
            </div>
            <div className="leading-tight">
              <span className="font-editorial text-xl sm:text-2xl font-bold tracking-tight text-[#2C443B] block">
                {settings.storeName}
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#726965] hidden sm:block">
                Botanical Atelier
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#524A47]">
            <Link
              href="/?cat=fresh-flower#katalog"
              onClick={() => onSelectCategory?.("fresh-flower")}
              className="hover:text-[#2C443B] transition"
            >
              Fresh Flower
            </Link>
            <Link
              href="/?cat=convo#katalog"
              onClick={() => onSelectCategory?.("convo")}
              className="hover:text-[#2C443B] transition"
            >
              Koleksi Convo
            </Link>
            <Link
              href="/?cat=addon#katalog"
              onClick={() => onSelectCategory?.("addon")}
              className="hover:text-[#2C443B] transition"
            >
              Add-On &amp; Belon
            </Link>
            <button
              type="button"
              onClick={() => setTrackOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#2C443B] transition cursor-pointer"
            >
              <PackageSearch className="w-4 h-4 text-[#E89BAE]" />
              <span>Semak Order</span>
            </button>
          </nav>

          {/* Actions (No User Login needed!) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTrackOpen(true)}
              title="Semak Status Pesanan"
              className="md:hidden p-2 rounded-full bg-[#F6EFE6] text-[#2C443B] hover:bg-[#FCEBF0] transition cursor-pointer"
            >
              <PackageSearch className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#E6DCD1] bg-white/80 hover:bg-[#FCEBF0]/70 text-xs font-medium text-[#2C443B] transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="hidden sm:inline">Link Disalin!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Kongsi Link</span>
                </>
              )}
            </button>

            <Link
              href="/admin"
              title="Panel Admin"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-[#E6DCD1] bg-white/80 hover:bg-[#E3ECE6] text-xs font-medium text-[#2C443B] transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#2C443B] hover:bg-[#22352E] text-[#FDFBF7] text-xs sm:text-sm font-semibold shadow-md transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#F2C6D0]" />
              <span className="hidden sm:inline">Bakul</span>
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[#F2C6D0] text-[#231F1E] text-xs font-bold">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <OrderTrackModal open={trackOpen} onClose={() => setTrackOpen(false)} />
    </>
  );
}
