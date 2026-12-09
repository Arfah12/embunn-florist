"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PackageSearch, Search, X } from "lucide-react";
import { fetchOrderById } from "@/lib/store-service";

interface OrderTrackModalProps {
  open: boolean;
  onClose: () => void;
}

export function OrderTrackModal({ open, onClose }: OrderTrackModalProps) {
  const router = useRouter();
  const [queryText, setQueryText] = useState("");
  const [error, setError] = useState("");
  const [searching, setSearching] = useState(false);

  if (!open) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryText.trim()) return;
    setSearching(true);
    setError("");
    try {
      const found = await fetchOrderById(queryText.trim());
      if (!found) {
        setError(
          "Nombor pesanan tidak dijumpai. Cuba contoh: EMB-2026-0042 atau EMB-2026-0041."
        );
        return;
      }
      onClose();
      router.push(`/order/${found.id}`);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231F1E]/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[2rem] bg-[#FDFBF7] border border-[#EFE5DB] p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FCEBF0] flex items-center justify-center">
              <PackageSearch className="w-5 h-5 text-[#2C443B]" />
            </div>
            <div>
              <h3 className="font-editorial text-2xl font-bold text-[#2C443B]">
                Semak Pesanan
              </h3>
              <p className="text-xs text-[#726965]">
                Tanpa login — masukkan No. Order anda
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F6EFE6] flex items-center justify-center text-[#2C443B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9E948F] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Cth: EMB-2026-0042"
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
            />
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <button
            type="submit"
            disabled={searching}
            className="w-full py-3 rounded-full bg-[#2C443B] hover:bg-[#1E3029] text-white text-sm font-semibold transition cursor-pointer"
          >
            {searching ? "Mencari..." : "Semak Status & Resit"}
          </button>
        </form>
      </div>
    </div>
  );
}
