"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, FileText, Printer } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { fetchOrderById } from "@/lib/store-service";
import { AdminJobSheetView } from "@/components/AdminJobSheetView";
import { Order } from "@/types";

export default function PrintAdminSlipPage() {
  const params = useParams<{ id: string }>();
  const { settings } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [format, setFormat] = useState<"a4" | "80mm">("a4");

  useEffect(() => {
    fetchOrderById(params.id).then((res) => {
      setOrder(res);
      setLoading(false);
    });
  }, [params.id]);

  return (
    <div className="min-h-screen bg-stone-100 py-6 px-4">
      {/* Toolbar (hidden on print) */}
      <div className="no-print max-w-2xl mx-auto mb-5 flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C443B] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Admin</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-stone-100 p-1 text-xs">
            <button
              type="button"
              onClick={() => setFormat("a4")}
              className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${
                format === "a4"
                  ? "bg-[#111111] text-white"
                  : "text-stone-600"
              }`}
            >
              A4 / A5
            </button>
            <button
              type="button"
              onClick={() => setFormat("80mm")}
              className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${
                format === "80mm"
                  ? "bg-[#111111] text-white"
                  : "text-stone-600"
              }`}
            >
              Thermal 80mm
            </button>
          </div>

          {order && (
            <Link
              href={`/print/customer/${order.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-stone-300 text-xs font-semibold text-stone-800"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Resit User</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Slip Admin</span>
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-center text-sm text-stone-500 py-12">
          Memuatkan salinan admin (Florist &amp; Rider Slip)...
        </p>
      ) : !order ? (
        <p className="text-center text-sm text-rose-600 py-12">
          Pesanan tidak dijumpai.
        </p>
      ) : (
        <AdminJobSheetView order={order} settings={settings} format={format} />
      )}
    </div>
  );
}
