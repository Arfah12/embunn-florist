"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Flower2,
  Home,
  MessageCircle,
  Printer,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useStore } from "@/context/StoreContext";
import { fetchOrderById } from "@/lib/store-service";
import {
  buildCustomerWhatsAppLink,
  formatNiceDate,
  formatRM,
  statusMeta,
} from "@/lib/format";
import { Order } from "@/types";

const STEPS = [
  "Menunggu Semakan",
  "Disahkan (Paid)",
  "Sedang Digubah",
  "Dalam Penghantaran",
  "Selesai",
];

function OrderConfirmationContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { settings } = useStore();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  const isFresh = searchParams.get("new") === "1";

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const found = await fetchOrderById(params.id);
      if (active) {
        setOrder(found);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.id]);

  const handleCopyOrderLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://embunnflorist.vercel.app";

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        {loading ? (
          <div className="rounded-[2rem] bg-white border border-[#EFE5DB] p-12 text-center text-sm text-[#726965]">
            Memuatkan maklumat pesanan...
          </div>
        ) : !order ? (
          <div className="rounded-[2rem] bg-white border border-[#EFE5DB] p-12 text-center space-y-4">
            <Flower2 className="w-10 h-10 text-[#E89BAE] mx-auto" />
            <h1 className="font-editorial text-3xl font-bold text-[#2C443B]">
              Pesanan tidak dijumpai
            </h1>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2C443B] text-white text-xs font-semibold"
            >
              <Home className="w-3.5 h-3.5" />
              Kembali ke Laman Utama
            </Link>
          </div>
        ) : (
          <>
            {/* Celebratory Header Card */}
            <div className="rounded-[2rem] bg-gradient-to-br from-white via-[#FDF8F4] to-[#FCEBF0]/60 border border-[#EFE5DB] p-6 sm:p-8 text-center space-y-3 soft-shadow">
              <div className="w-14 h-14 rounded-full bg-[#E3ECE6] text-[#2C443B] flex items-center justify-center mx-auto shadow-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-700" />
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#EFE5DB] text-xs font-semibold text-[#2C443B]">
                <Sparkles className="w-3.5 h-3.5 text-[#E89BAE]" />
                {isFresh ? "Pesanan Berjaya Dihantar!" : "Status Pesanan EmbunnFlorist"}
              </span>
              <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#2C443B]">
                Terima Kasih, {order.senderName}!
              </h1>
              <p className="font-mono text-lg font-bold text-[#B95B74] tracking-wider">
                {order.orderNo}
              </p>
              <div className="inline-flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full border text-xs font-semibold ${
                    statusMeta(order.status).badgeClass
                  }`}
                >
                  {statusMeta(order.status).label}
                </span>
                <span className="px-3 py-1 rounded-full bg-white border border-[#EFE5DB] text-xs font-semibold text-[#2C443B]">
                  {order.paymentMethod === "walk-in"
                    ? "Bayaran Walk-In di Kedai"
                    : "Bayaran DuitNow QR"}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap justify-center gap-2.5 pt-3">
                <a
                  href={buildCustomerWhatsAppLink(
                    settings.whatsappNumber,
                    order,
                    origin
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#2C443B] hover:bg-[#1E3029] text-white text-xs sm:text-sm font-semibold shadow-md transition"
                >
                  <MessageCircle className="w-4 h-4 text-[#F2C6D0]" />
                  <span>Maklumkan Admin di WhatsApp</span>
                </a>

                <Link
                  href={`/print/customer/${order.id}`}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#E6DCD1] hover:border-[#2C443B] text-[#2C443B] text-xs sm:text-sm font-semibold transition"
                >
                  <Printer className="w-4 h-4 text-[#E89BAE]" />
                  <span>Lihat / Cetak Resit Pelanggan</span>
                </Link>

                <button
                  type="button"
                  onClick={handleCopyOrderLink}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full bg-[#F6EFE6] hover:bg-[#FCEBF0] text-[#2C443B] text-xs font-semibold transition cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Link Disalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Link Semakan</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Live Progress Stepper */}
            {order.status !== "cancelled" && (
              <div className="rounded-[2rem] bg-white border border-[#EFE5DB] p-5 sm:p-6 space-y-4">
                <h2 className="font-editorial text-xl font-bold text-[#2C443B]">
                  Perkembangan Pesanan
                </h2>
                <div className="grid grid-cols-5 gap-2 text-center">
                  {STEPS.map((label, idx) => {
                    const currentStep = statusMeta(order.status).stepIndex;
                    const done = idx <= currentStep;
                    return (
                      <div key={label} className="space-y-1.5">
                        <div
                          className={`h-2 rounded-full transition ${
                            done ? "bg-[#2C443B]" : "bg-[#EFE5DB]"
                          }`}
                        />
                        <p
                          className={`text-[10px] sm:text-xs leading-tight ${
                            done
                              ? "font-bold text-[#2C443B]"
                              : "text-[#9E948F]"
                          }`}
                        >
                          {label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Order Detail Summary */}
            <div className="rounded-[2rem] bg-white border border-[#EFE5DB] p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#F4ECE3] pb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#E89BAE]" />
                  <h2 className="font-editorial text-2xl font-bold text-[#2C443B]">
                    Butiran Tempahan
                  </h2>
                </div>
                <span className="text-xs text-[#726965]">
                  {formatNiceDate(order.createdAt)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-[#EFE5DB] space-y-1">
                  <p className="font-bold text-[#2C443B] flex items-center gap-1.5">
                    {order.fulfillmentType === "walk-in" ? (
                      <Store className="w-3.5 h-3.5 text-[#B95B74]" />
                    ) : (
                      <Truck className="w-3.5 h-3.5 text-[#2C443B]" />
                    )}
                    <span>
                      {order.fulfillmentType === "walk-in"
                        ? "Walk-In / Self-Pickup"
                        : "Penghantaran (Delivery)"}
                    </span>
                  </p>
                  <p>
                    Penerima: <strong>{order.recipientName}</strong> (
                    {order.recipientPhone})
                  </p>
                  <p className="text-[#6E6560]">{order.deliveryAddress}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-[#EFE5DB] space-y-1">
                  <p className="font-bold text-[#2C443B]">Tarikh &amp; Slot Masa</p>
                  <p>
                    <strong>{order.deliveryDate}</strong> · {order.deliverySlot}
                  </p>
                  {order.overallWrappingNote && (
                    <p>
                      Warna Wrapping:{" "}
                      <strong className="text-[#B95B74]">
                        {order.overallWrappingNote}
                      </strong>
                    </p>
                  )}
                  {order.cardMessage && (
                    <p className="italic text-[#6E6560] pt-1">
                      &ldquo;{order.cardMessage}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2 border-t border-[#F4ECE3] pt-4 text-xs sm:text-sm">
                {order.items.map((item) => {
                  const addonSum = item.addons.reduce((s, a) => s + a.price, 0);
                  return (
                    <div
                      key={item.cartItemId}
                      className="flex justify-between gap-3"
                    >
                      <div>
                        <span className="font-semibold text-[#2C443B]">
                          {item.quantity}× {item.name}
                        </span>
                        {item.wrappingColor && (
                          <span className="text-xs text-[#B95B74] ml-1.5">
                            (Wrap: {item.wrappingColor})
                          </span>
                        )}
                        {item.addons.length > 0 && (
                          <p className="text-xs text-[#726965]">
                            + {item.addons.map((a) => a.name).join(", ")}
                          </p>
                        )}
                      </div>
                      <span className="font-semibold text-[#2C443B]">
                        {formatRM((item.unitPrice + addonSum) * item.quantity)}
                      </span>
                    </div>
                  );
                })}
                <div className="flex justify-between text-[#726965] pt-2 border-t border-[#F4ECE3]">
                  <span>Penghantaran ({order.deliveryZoneName})</span>
                  <span>
                    {order.deliveryFee === 0
                      ? "PERCUMA"
                      : formatRM(order.deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#2C443B] pt-1">
                  <span>Jumlah Keseluruhan</span>
                  <span>{formatRM(order.total)}</span>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FDFBF7]" />}>
      <OrderConfirmationContent />
    </Suspense>
  );
}
