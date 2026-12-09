"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  MessageCircle,
  Printer,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { fetchOrderById } from "@/lib/store-service";
import { buildAdminSendReceiptWhatsAppLink } from "@/lib/format";
import { CustomerReceiptView } from "@/components/CustomerReceiptView";
import { Order } from "@/types";

export default function PrintCustomerReceiptPage() {
  const params = useParams<{ id: string }>();
  const { settings } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [format, setFormat] = useState<"a4" | "80mm">("a4");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchOrderById(params.id).then((res) => {
      setOrder(res);
      setLoading(false);
    });
  }, [params.id]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="min-h-screen bg-[#F6EFE6] py-6 px-4">
      {/* Toolbar (hidden on print) */}
      <div className="no-print max-w-2xl mx-auto mb-5 flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#EFE5DB] shadow-xs">
        <Link
          href={order ? `/order/${order.id}` : "/"}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C443B] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-[#F6EFE6] p-1 text-xs">
            <button
              type="button"
              onClick={() => setFormat("a4")}
              className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${
                format === "a4"
                  ? "bg-[#2C443B] text-white"
                  : "text-[#524A47]"
              }`}
            >
              A4 / A5
            </button>
            <button
              type="button"
              onClick={() => setFormat("80mm")}
              className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${
                format === "80mm"
                  ? "bg-[#2C443B] text-white"
                  : "text-[#524A47]"
              }`}
            >
              Thermal 80mm
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E6DCD1] text-xs font-semibold text-[#2C443B] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Disalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Link</span>
              </>
            )}
          </button>

          {order && (
            <a
              href={buildAdminSendReceiptWhatsAppLink(order, origin)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCEBF0] text-[#2C443B] text-xs font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#B95B74]" />
              <span>WhatsApp</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#2C443B] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#F2C6D0]" />
            <span>Cetak / Save PDF</span>
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-center text-sm text-[#726965] py-12">
          Memuatkan resit pelanggan...
        </p>
      ) : !order ? (
        <p className="text-center text-sm text-rose-600 py-12">
          Pesanan tidak dijumpai.
        </p>
      ) : (
        <CustomerReceiptView
          order={order}
          settings={settings}
          format={format}
        />
      )}
    </div>
  );
}
