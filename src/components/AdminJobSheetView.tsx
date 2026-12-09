"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Order, StoreSettings } from "@/types";
import { formatRM } from "@/lib/format";

interface AdminJobSheetViewProps {
  order: Order;
  settings: StoreSettings;
  format: "a4" | "80mm";
}

export function AdminJobSheetView({
  order,
  settings,
  format,
}: AdminJobSheetViewProps) {
  const isThermal = format === "80mm";
  const [mapsQrDataUrl, setMapsQrDataUrl] = useState<string>("");

  useEffect(() => {
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      order.deliveryAddress
    )}`;
    QRCode.toDataURL(mapsUrl, {
      width: 140,
      margin: 1,
      color: { dark: "#111111", light: "#ffffff" },
    })
      .then((url) => setMapsQrDataUrl(url))
      .catch(() => setMapsQrDataUrl(""));
  }, [order.deliveryAddress]);

  const getWrapHex = (name?: string) => {
    if (!name) return "#F3EAE0";
    const found = settings.wrappingColors.find(
      (c) => c.name.toLowerCase() === name.toLowerCase()
    );
    return found?.hex || "#F3EAE0";
  };

  const isPaid =
    order.status === "paid" ||
    order.status === "preparing" ||
    order.status === "out-for-delivery" ||
    order.status === "completed";

  return (
    <div
      className={`print-sheet bg-white border-2 border-[#1C1917] text-[#111111] mx-auto shadow-lg ${
        isThermal
          ? "print-thermal max-w-[320px] p-3.5 rounded-xl text-[11px]"
          : "max-w-2xl p-6 sm:p-8 rounded-2xl text-sm"
      }`}
    >
      {/* Top Operational Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b-2 border-[#111111]">
        <div>
          <span className="inline-block px-2 py-0.5 bg-[#111111] text-white text-[10px] font-extrabold uppercase tracking-widest">
            SALINAN ADMIN · FLORIST &amp; RIDER SLIP
          </span>
          <h1
            className={`font-mono font-black tracking-tight mt-1 ${
              isThermal ? "text-lg" : "text-2xl"
            }`}
          >
            {order.orderNo}
          </h1>
          <p className="text-xs font-bold uppercase">
            {order.fulfillmentType === "walk-in"
              ? "MOD: WALK-IN / SELF-PICKUP DI KEDAI"
              : `MOD: DELIVERY (${order.deliveryZoneName})`}
          </p>
        </div>

        <div className={isThermal ? "text-left" : "text-right"}>
          <div className="inline-block border-2 border-[#111111] px-2.5 py-1.5 text-center">
            <p className="text-[10px] font-bold uppercase">Tarikh &amp; Slot</p>
            <p className="font-black text-sm">{order.deliveryDate}</p>
            <p className="font-extrabold text-xs">{order.deliverySlot}</p>
          </div>
        </div>
      </div>

      {/* Payment Alert Strip */}
      <div className="my-3 p-2.5 border-2 border-dashed border-[#111111] flex flex-wrap items-center justify-between gap-2 text-xs bg-stone-50">
        <div>
          <span className="font-bold uppercase">STATUS BAYARAN: </span>
          <span className="font-black">
            {order.paymentMethod === "walk-in"
              ? isPaid
                ? "WALK-IN — SUDAH DIBAYAR"
                : `WALK-IN — KUTIP ${formatRM(order.total)} DI KAUNTER!`
              : isPaid
              ? `DUITNOW QR — DISAHKAN (${formatRM(order.total)})`
              : `DUITNOW QR — SEMAK BUKTI (${formatRM(order.total)})`}
          </span>
        </div>
        <span className="font-mono font-bold">TOTAL: {formatRM(order.total)}</span>
      </div>

      {/* SECTION A: ARAHAN GUBAHAN (FLORIST) */}
      <div className="py-3 border-b-2 border-[#111111] space-y-3">
        <h2 className="font-black uppercase tracking-wider text-xs bg-[#111111] text-white px-2.5 py-1 inline-block">
          A. ARAHAN GUBAHAN (FLORIST CHECKLIST)
        </h2>

        <div className="space-y-2.5">
          {order.items.map((item) => (
            <div
              key={item.cartItemId}
              className="p-3 border border-[#111111] rounded-lg space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-black text-sm">
                  [ ] {item.quantity}× {item.name}
                  {item.sizeLabel ? ` — ${item.sizeLabel}` : ""}
                </p>
              </div>

              {/* BIG HIGHLIGHT: WARNA WRAPPING */}
              {item.wrappingColor && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-[#111111] bg-stone-100 rounded-md">
                  <span
                    style={{ backgroundColor: getWrapHex(item.wrappingColor) }}
                    className="w-4 h-4 rounded-full border border-[#111111] shrink-0"
                  />
                  <span className="text-xs font-black uppercase">
                    WARNA WRAPPING: {item.wrappingColor}
                  </span>
                </div>
              )}

              {/* BELON & ADD-ONS CHECKBOXES */}
              {item.addons.length > 0 && (
                <div className="pt-1 space-y-1 text-xs">
                  <p className="font-bold uppercase text-[10px]">
                    BELON &amp; ADD-ON WAJIB SERTAKAN:
                  </p>
                  {item.addons.map((addon) => (
                    <p key={addon.id} className="font-bold">
                      [ ] {addon.name}
                    </p>
                  ))}
                </div>
              )}

              {item.balloonNote && (
                <p className="text-xs font-bold bg-amber-50 border border-amber-400 px-2 py-1 rounded">
                  NOTA BELON / REBEN: {item.balloonNote}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Overall Wrap & Balloon Summary */}
        {(order.overallWrappingNote || order.balloonSummary) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {order.overallWrappingNote && (
              <div className="p-2 border border-[#111111] rounded">
                <span className="text-[10px] font-bold uppercase block">
                  Ringkasan Warna Wrap:
                </span>
                <strong className="text-sm uppercase">
                  {order.overallWrappingNote}
                </strong>
              </div>
            )}
            {order.balloonSummary && (
              <div className="p-2 border border-[#111111] rounded">
                <span className="text-[10px] font-bold uppercase block">
                  Ringkasan Belon / Add-On:
                </span>
                <strong className="text-xs">{order.balloonSummary}</strong>
              </div>
            )}
          </div>
        )}

        {/* GIFT CARD CUT-OUT BOX */}
        <div className="p-3 border-2 border-dashed border-[#111111] rounded-lg space-y-1 bg-stone-50">
          <p className="text-[10px] font-black uppercase tracking-wider">
            [ ] TEKS KAD UCAPAN (TULIS / TAMPAL PADA KAD):
          </p>
          <p className="text-sm font-semibold italic leading-relaxed">
            {order.cardMessage
              ? `"${order.cardMessage}"`
              : "(Tiada ucapan kad diminta)"}
          </p>
        </div>
      </div>

      {/* SECTION B: MAKLUMAT PENGHANTARAN (RIDER) */}
      <div className="py-3 border-b-2 border-[#111111] space-y-2.5">
        <h2 className="font-black uppercase tracking-wider text-xs bg-[#111111] text-white px-2.5 py-1 inline-block">
          B. MAKLUMAT PENGHANTARAN (RIDER / PICKUP)
        </h2>

        <div
          className={`flex ${
            isThermal ? "flex-col gap-3" : "items-start justify-between gap-4"
          }`}
        >
          <div className="space-y-1.5 text-xs flex-1">
            <div>
              <span className="text-[10px] font-bold uppercase block">
                PENERIMA:
              </span>
              <p className="text-base font-black">{order.recipientName}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase block">
                NO. TELEFON PENERIMA:
              </span>
              <p className="text-base font-black font-mono">
                {order.recipientPhone}
              </p>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase block">
                ALAMAT PENUH:
              </span>
              <p className="text-sm font-bold leading-snug">
                {order.deliveryAddress}
              </p>
            </div>
            {order.deliveryNotes && (
              <p className="p-2 border border-[#111111] bg-amber-50 font-bold">
                NOTA RIDER: {order.deliveryNotes}
              </p>
            )}
            <div className="pt-1.5 border-t border-dashed border-stone-400">
              <span className="text-[10px] font-bold uppercase">
                PENGIRIM (BACKUP CALL):{" "}
              </span>
              <strong>
                {order.senderName} · {order.senderPhone}
              </strong>
            </div>
          </div>

          {/* Scannable Google Maps QR for Rider */}
          {mapsQrDataUrl && order.fulfillmentType === "delivery" && (
            <div className="shrink-0 text-center border border-[#111111] p-1.5 rounded-lg bg-white self-start">
              <img
                src={mapsQrDataUrl}
                alt="QR Google Maps"
                className="w-24 h-24 mx-auto"
              />
              <p className="text-[9px] font-black uppercase mt-1">
                SCAN MAPS RIDER
              </p>
            </div>
          )}
        </div>
      </div>

      {/* SECTION C: SIGN-OFF */}
      <div className="pt-3 grid grid-cols-2 gap-4 text-[11px]">
        <div className="space-y-3">
          <p className="font-bold">[ ] Siap Digubah &amp; Semak Kad</p>
          <p>Florist: ______________________</p>
        </div>
        <div className="space-y-3">
          <p className="font-bold">[ ] Diserahkan / Diambil</p>
          <p>Rider / Staf: _________________</p>
        </div>
      </div>
    </div>
  );
}
