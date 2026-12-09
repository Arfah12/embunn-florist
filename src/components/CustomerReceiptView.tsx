"use client";

import { Flower2 } from "lucide-react";
import { Order, StoreSettings } from "@/types";
import { formatNiceDate, formatRM, statusMeta } from "@/lib/format";

interface CustomerReceiptViewProps {
  order: Order;
  settings: StoreSettings;
  format: "a4" | "80mm";
}

export function CustomerReceiptView({
  order,
  settings,
  format,
}: CustomerReceiptViewProps) {
  const isThermal = format === "80mm";
  const isPaid =
    order.status === "paid" ||
    order.status === "preparing" ||
    order.status === "out-for-delivery" ||
    order.status === "completed";

  return (
    <div
      className={`print-sheet bg-white border border-[#EAE0D5] text-[#231F1E] mx-auto shadow-lg ${
        isThermal
          ? "print-thermal max-w-[320px] p-4 rounded-xl text-[11px]"
          : "max-w-2xl p-7 sm:p-10 rounded-[2rem] text-sm"
      }`}
    >
      {/* Header */}
      <div
        className={`flex ${
          isThermal
            ? "flex-col items-center text-center gap-2"
            : "items-start justify-between gap-4"
        } pb-5 border-b border-[#EFE5DB]`}
      >
        <div className={isThermal ? "space-y-1" : "space-y-1.5"}>
          <div
            className={`inline-flex items-center gap-2 ${
              isThermal ? "justify-center" : ""
            }`}
          >
            <div className="w-8 h-8 rounded-xl bg-[#FCEBF0] flex items-center justify-center">
              <Flower2 className="w-4 h-4 text-[#2C443B]" />
            </div>
            <span className="font-editorial text-2xl font-bold text-[#2C443B]">
              {settings.storeName}
            </span>
          </div>
          <p className="text-xs text-[#726965] max-w-xs">{settings.address}</p>
          <p className="text-xs text-[#726965]">
            WhatsApp: +{settings.whatsappNumber} · {settings.instagramHandle}
          </p>
        </div>

        <div className={isThermal ? "text-center" : "text-right"}>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F6EFE6] text-[#2C443B] text-[10px] font-bold uppercase tracking-wider">
            Resit Pelanggan
          </span>
          <p className="font-mono text-base font-bold text-[#2C443B] mt-1">
            {order.orderNo}
          </p>
          <p className="text-xs text-[#726965]">
            {formatNiceDate(order.createdAt)}
          </p>
          <span
            className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
              isPaid
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-amber-50 text-amber-800 border-amber-200"
            }`}
          >
            {isPaid
              ? "DISAHKAN / PAID"
              : order.paymentMethod === "walk-in"
              ? "WALK-IN (BAYAR DI KEDAI)"
              : statusMeta(order.status).label.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Customer & Delivery Meta */}
      <div
        className={`grid ${
          isThermal ? "grid-cols-1 gap-2" : "grid-cols-2 gap-4"
        } py-4 border-b border-[#EFE5DB] text-xs`}
      >
        <div className="space-y-0.5">
          <p className="text-[#726965] uppercase tracking-wider text-[10px] font-bold">
            Dibilkan Kepada
          </p>
          <p className="font-bold text-[#2C443B] text-sm">{order.senderName}</p>
          <p className="text-[#5E5652]">{order.senderPhone}</p>
        </div>
        <div className={isThermal ? "space-y-0.5" : "text-right space-y-0.5"}>
          <p className="text-[#726965] uppercase tracking-wider text-[10px] font-bold">
            {order.fulfillmentType === "walk-in"
              ? "Walk-In / Self-Pickup"
              : "Maklumat Penghantaran"}
          </p>
          <p className="font-bold text-[#2C443B]">
            {order.deliveryDate} · {order.deliverySlot}
          </p>
          <p className="text-[#5E5652]">Penerima: {order.recipientName}</p>
        </div>
      </div>

      {/* Itemized Table */}
      <div className="py-4 space-y-3 border-b border-[#EFE5DB]">
        <div className="flex justify-between text-[10px] uppercase tracking-wider font-bold text-[#726965]">
          <span>Item Gubahan</span>
          <span>Jumlah</span>
        </div>
        {order.items.map((item) => {
          const addonSum = item.addons.reduce((s, a) => s + a.price, 0);
          return (
            <div key={item.cartItemId} className="space-y-1">
              <div className="flex justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#2C443B]">
                    {item.quantity}× {item.name}
                    {item.sizeLabel ? ` (${item.sizeLabel})` : ""}
                  </p>
                  {item.wrappingColor && (
                    <p className="text-xs text-[#726965]">
                      Wrapping: {item.wrappingColor}
                    </p>
                  )}
                  {item.addons.map((a) => (
                    <p key={a.id} className="text-xs text-[#726965]">
                      + {a.name} ({formatRM(a.price)})
                    </p>
                  ))}
                </div>
                <span className="font-semibold text-[#2C443B] shrink-0">
                  {formatRM((item.unitPrice + addonSum) * item.quantity)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Totals */}
      <div className="py-4 space-y-1.5 text-xs">
        <div className="flex justify-between text-[#6E6560]">
          <span>Jumlah Kecil</span>
          <span>{formatRM(order.subtotal)}</span>
        </div>
        <div className="flex justify-between text-[#6E6560]">
          <span>{order.deliveryZoneName}</span>
          <span>
            {order.deliveryFee === 0 ? "PERCUMA" : formatRM(order.deliveryFee)}
          </span>
        </div>
        <div className="flex justify-between items-baseline pt-2.5 border-t border-[#EFE5DB] text-base font-bold text-[#2C443B]">
          <span>
            Jumlah (
            {order.paymentMethod === "walk-in" ? "Walk-In" : "DuitNow QR"})
          </span>
          <span>{formatRM(order.total)}</span>
        </div>
      </div>

      {/* Warm Boutique Footer */}
      <div className="pt-4 border-t border-dashed border-[#DFD3C8] text-center space-y-1">
        <p className="font-editorial text-lg font-bold text-[#2C443B]">
          Terima kasih kerana memilih {settings.storeName}
        </p>
        <p className="text-xs text-[#726965]">
          Semoga jambangan ini menceriakan hari insan tersayang. Ini adalah resit digital rasmi dan tidak memerlukan tandatangan.
        </p>
      </div>
    </div>
  );
}
