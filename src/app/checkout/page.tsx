"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Flower2,
  Heart,
  ImagePlus,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  UploadCloud,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { Navbar } from "@/components/Navbar";
import { uploadImageAsset } from "@/lib/cloudinary";
import { createOrder } from "@/lib/store-service";
import { formatRM, generateOrderNo } from "@/lib/format";
import { FulfillmentType, Order, PaymentMethod } from "@/types";

const TIME_SLOTS = [
  "9:30 AM – 12:00 PM",
  "12:00 PM – 3:00 PM",
  "3:00 PM – 6:00 PM",
  "6:00 PM – 8:00 PM",
];

const CARD_TEMPLATES = [
  {
    label: "Konvo",
    text: "Tahniah atas konvokesyen awak! Semoga terus berjaya, cemerlang dan dirahmati selalu.",
  },
  {
    label: "Hari Lahir",
    text: "Selamat Hari Lahir! Semoga hari istimewa ini penuh dengan kebahagiaan dan bunga-bunga indah.",
  },
  {
    label: "Romantik",
    text: "Seindah embun pagi, terima kasih kerana sentiasa menceriakan hidup saya setiap hari.",
  },
  {
    label: "Terima Kasih",
    text: "Terima kasih atas segala jasa dan kebaikan. Semoga jambangan ini membawa senyuman!",
  },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, cartSubtotal, settings, clearCart } = useStore();

  const [fulfillment, setFulfillment] = useState<FulfillmentType>("delivery");
  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    settings.deliveryZones.find((z) => !z.isPickup)?.id ||
      settings.deliveryZones[0]?.id ||
      "walk-in"
  );
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  });
  const [deliverySlot, setDeliverySlot] = useState(TIME_SLOTS[0]);

  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [cardMessage, setCardMessage] = useState("");
  const [overallWrappingNote, setOverallWrappingNote] = useState("");

  // Payment: QR Online vs Walk-In (no upload needed!)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("qr-online");
  const [proofUrl, setProofUrl] = useState<string>("");
  const [proofMeta, setProofMeta] = useState<string>("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [onePaymentConfirmed, setOnePaymentConfirmed] = useState(false);

  const [copiedAcc, setCopiedAcc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (fulfillment === "walk-in") {
      const pickupZone = settings.deliveryZones.find((z) => z.isPickup);
      if (pickupZone) setSelectedZoneId(pickupZone.id);
    } else {
      const currentZone = settings.deliveryZones.find(
        (z) => z.id === selectedZoneId
      );
      if (!currentZone || currentZone.isPickup) {
        const firstDeliv = settings.deliveryZones.find((z) => !z.isPickup);
        if (firstDeliv) setSelectedZoneId(firstDeliv.id);
      }
    }
  }, [fulfillment, settings.deliveryZones, selectedZoneId]);

  const activeZone = useMemo(
    () =>
      settings.deliveryZones.find((z) => z.id === selectedZoneId) ||
      settings.deliveryZones[0],
    [settings.deliveryZones, selectedZoneId]
  );

  const deliveryFee =
    fulfillment === "walk-in" ? 0 : activeZone?.fee ?? 0;
  const grandTotal = cartSubtotal + deliveryFee;

  const autoWrapSummary = useMemo(() => {
    const wraps = Array.from(
      new Set(cart.map((c) => c.wrappingColor).filter(Boolean))
    );
    return wraps.join(", ");
  }, [cart]);

  const autoBalloonSummary = useMemo(() => {
    const list: string[] = [];
    cart.forEach((c) => {
      c.addons.forEach((a) => list.push(a.name));
      if (c.category === "addon") list.push(`${c.quantity}x ${c.name}`);
      if (c.balloonNote) list.push(`(${c.balloonNote})`);
    });
    return list.length > 0 ? list.join(" · ") : "Tiada add-on belon";
  }, [cart]);

  const handleUploadProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    setFormError("");
    try {
      const result = await uploadImageAsset(file, "receipts");
      setProofUrl(result.url);
      setProofMeta(
        `${file.name} (${result.sizeKb} KB · ${
          result.mode === "cloudinary" ? "Cloudinary" : "Compressed"
        })`
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Gagal memuat naik bukti bayaran. Cuba lagi."
      );
    } finally {
      setUploadingProof(false);
    }
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(
        settings.bankAccountNo.replace(/\s+/g, "")
      );
      setCopiedAcc(true);
      setTimeout(() => setCopiedAcc(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadQr = () => {
    const link = document.createElement("a");
    link.href = settings.qrImageUrl;
    link.download = "EmbunnFlorist-DuitNow-QR";
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const canSubmit = useMemo(() => {
    if (cart.length === 0) return false;
    if (!senderName.trim() || !senderPhone.trim()) return false;
    if (fulfillment === "delivery") {
      if (!recipientName.trim() || !recipientPhone.trim() || !deliveryAddress.trim()) {
        return false;
      }
    }
    if (!onePaymentConfirmed) return false;
    if (paymentMethod === "qr-online" && !proofUrl) return false;
    return true;
  }, [
    cart.length,
    senderName,
    senderPhone,
    fulfillment,
    recipientName,
    recipientPhone,
    deliveryAddress,
    onePaymentConfirmed,
    paymentMethod,
    proofUrl,
  ]);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!canSubmit) {
      setFormError(
        paymentMethod === "qr-online" && !proofUrl
          ? "Sila muat naik gambar bukti pembayaran QR, atau pilih kaedah Walk-In jika bayar di kedai."
          : "Sila lengkapkan maklumat wajib dan tick pengesahan pesanan."
      );
      return;
    }

    setSubmitting(true);
    try {
      const orderNo = generateOrderNo();
      const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const newOrder: Order = {
        id: orderId,
        orderNo,
        createdAt: new Date().toISOString(),
        items: cart,
        subtotal: cartSubtotal,
        deliveryFee,
        total: grandTotal,
        fulfillmentType: fulfillment,
        deliveryZoneName:
          fulfillment === "walk-in"
            ? "Walk-In / Self-Pickup di Kedai"
            : activeZone?.name || "Delivery",
        deliveryDate,
        deliverySlot,
        senderName: senderName.trim(),
        senderPhone: senderPhone.trim(),
        recipientName:
          fulfillment === "walk-in"
            ? recipientName.trim() || `${senderName.trim()} (Walk-In)`
            : recipientName.trim(),
        recipientPhone:
          fulfillment === "walk-in"
            ? recipientPhone.trim() || senderPhone.trim()
            : recipientPhone.trim(),
        deliveryAddress:
          fulfillment === "walk-in"
            ? `Self-Pickup / Walk-In di ${settings.storeName}: ${settings.address}`
            : deliveryAddress.trim(),
        deliveryNotes: deliveryNotes.trim() || undefined,
        overallWrappingNote:
          overallWrappingNote.trim() || autoWrapSummary || undefined,
        balloonSummary: autoBalloonSummary,
        cardMessage: cardMessage.trim() || undefined,
        paymentMethod,
        paymentProofUrl:
          paymentMethod === "qr-online" ? proofUrl : undefined,
        onePaymentConfirmed: true,
        status: "pending-verification",
      };

      await createOrder(newOrder);
      clearCart();
      router.push(`/order/${orderId}?new=1`);
    } catch {
      setFormError("Maaf, berlaku ralat semasa menghantar pesanan. Sila cuba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/#katalog"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#726965] hover:text-[#2C443B] mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Katalog</span>
            </Link>
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#2C443B]">
              Borang Tempahan &amp; Pembayaran
            </h1>
            <p className="text-xs sm:text-sm text-[#6E6560] mt-0.5">
              Terus tempah sebagai tetamu (tiada login diperlukan) — pilih bayaran QR Online atau Walk-In di kedai.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FCEBF0] text-[#2C443B] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-[#E89BAE]" />
            Guest Checkout · Pantas
          </span>
        </div>

        {cart.length === 0 ? (
          <div className="rounded-[2rem] bg-white border border-[#EFE5DB] p-12 text-center space-y-4 soft-shadow">
            <div className="w-16 h-16 rounded-full bg-[#FCEBF0] flex items-center justify-center mx-auto">
              <Flower2 className="w-8 h-8 text-[#E89BAE]" />
            </div>
            <h2 className="font-editorial text-2xl font-bold text-[#2C443B]">
              Bakul tempahan anda masih kosong
            </h2>
            <p className="text-xs sm:text-sm text-[#726965] max-w-md mx-auto">
              Pilih bunga segar, jambangan convo, atau belon comel terlebih dahulu sebelum mengisi borang penghantaran.
            </p>
            <Link
              href="/#katalog"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2C443B] text-white text-sm font-semibold"
            >
              Pilih Bunga di Katalog
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmitOrder}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* LEFT COLUMN: Form & Details */}
            <div className="lg:col-span-7 space-y-6">
              {/* 1. Fulfillment Mode */}
              <div className="rounded-[2rem] bg-white border border-[#EFE5DB] p-5 sm:p-6 space-y-4 soft-shadow">
                <h2 className="font-editorial text-2xl font-bold text-[#2C443B]">
                  1. Kaedah Penerimaan
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFulfillment("delivery")}
                    className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer flex items-start gap-3 ${
                      fulfillment === "delivery"
                        ? "border-[#2C443B] bg-[#E3ECE6]/50"
                        : "border-[#EFE5DB] bg-[#FDFBF7] hover:border-[#E89BAE]"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-xs">
                      <Truck className="w-5 h-5 text-[#2C443B]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#2C443B]">
                        Penghantaran (Delivery)
                      </p>
                      <p className="text-xs text-[#6E6560] mt-0.5">
                        Runner hantar ke rumah, pejabat atau dewan konvo.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFulfillment("walk-in");
                      setPaymentMethod("walk-in");
                    }}
                    className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer flex items-start gap-3 ${
                      fulfillment === "walk-in"
                        ? "border-[#2C443B] bg-[#FCEBF0]/60"
                        : "border-[#EFE5DB] bg-[#FDFBF7] hover:border-[#E89BAE]"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-xs">
                      <Store className="w-5 h-5 text-[#B95B74]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#2C443B]">
                        Walk-In / Self-Pickup (RM 0)
                      </p>
                      <p className="text-xs text-[#6E6560] mt-0.5">
                        Ambil di kedai &amp; boleh bayar terus semasa Walk-In!
                      </p>
                    </div>
                  </button>
                </div>

                {/* Delivery Zone selector (only if delivery) */}
                {fulfillment === "delivery" && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#2C443B] block">
                      Pilih Zon Penghantaran *
                    </label>
                    <select
                      value={selectedZoneId}
                      onChange={(e) => setSelectedZoneId(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm font-medium"
                    >
                      {settings.deliveryZones
                        .filter((z) => !z.isPickup)
                        .map((zone) => (
                          <option key={zone.id} value={zone.id}>
                            {zone.name} (+{formatRM(zone.fee)})
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                {/* Date & Time Slot */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#2C443B] block">
                      Tarikh {fulfillment === "walk-in" ? "Ambil" : "Delivery"} *
                    </label>
                    <input
                      type="date"
                      required
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#2C443B] block">
                      Slot Masa *
                    </label>
                    <select
                      value={deliverySlot}
                      onChange={(e) => setDeliverySlot(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 2. Sender & Recipient Details */}
              <div className="rounded-[2rem] bg-white border border-[#EFE5DB] p-5 sm:p-6 space-y-4 soft-shadow">
                <h2 className="font-editorial text-2xl font-bold text-[#2C443B]">
                  2. Maklumat Pelanggan &amp; Penghantaran
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#2C443B] block">
                      Nama Anda (Pengirim) *
                    </label>
                    <input
                      type="text"
                      required
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Cth: Aina Sofea"
                      className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#2C443B] block">
                      No. Telefon / WhatsApp Anda *
                    </label>
                    <input
                      type="tel"
                      required
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      placeholder="Cth: 012-345 6789"
                      className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
                    />
                  </div>
                </div>

                {fulfillment === "delivery" ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F4ECE3]">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-[#2C443B] block">
                          Nama Penerima *
                        </label>
                        <input
                          type="text"
                          required
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          placeholder="Cth: Nurul Huda"
                          className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-[#2C443B] block">
                          No. Telefon Penerima *
                        </label>
                        <input
                          type="tel"
                          required
                          value={recipientPhone}
                          onChange={(e) => setRecipientPhone(e.target.value)}
                          placeholder="Cth: 019-876 5432"
                          className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#2C443B] block">
                        Alamat Penuh Penghantaran *
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="No. rumah/unit, jalan, taman, poskod & bandar (atau nama dewan konvo & gate)"
                        className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#2C443B] block">
                        Nota Rider (Pilihan)
                      </label>
                      <input
                        type="text"
                        value={deliveryNotes}
                        onChange={(e) => setDeliveryNotes(e.target.value)}
                        placeholder="Cth: Kejutan — jangan beritahu ini bunga, call 10 minit sebelum sampai"
                        className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
                      />
                    </div>
                  </>
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FCEBF0]/60 border border-[#F2C6D0] text-xs text-[#2C443B] space-y-1">
                    <p className="font-bold">Lokasi Self-Pickup / Walk-In:</p>
                    <p>{settings.address}</p>
                    <p className="text-[#6E6560]">
                      Anda hanya perlu sebut No. Order atau nama anda semasa tiba di kedai.
                    </p>
                  </div>
                )}
              </div>

              {/* 3. Gift Card Message & Wrapping Confirmation */}
              <div className="rounded-[2rem] bg-white border border-[#EFE5DB] p-5 sm:p-6 space-y-4 soft-shadow">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-editorial text-2xl font-bold text-[#2C443B]">
                    3. Kad Ucapan &amp; Nota Gubahan
                  </h2>
                  <Heart className="w-5 h-5 text-[#E89BAE]" />
                </div>

                {/* Cute quick card templates */}
                <div className="space-y-1.5">
                  <span className="text-xs text-[#726965] block">
                    Pilih contoh ayat comel (klik untuk isi pantas):
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {CARD_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => setCardMessage(tpl.text)}
                        className="px-3 py-1.5 rounded-full bg-[#FCEBF0] hover:bg-[#F2C6D0] text-[#2C443B] text-xs font-semibold transition cursor-pointer"
                      >
                        + {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#2C443B] block">
                    Mesej Kad Ucapan (Percuma)
                  </label>
                  <textarea
                    rows={3}
                    value={cardMessage}
                    onChange={(e) => setCardMessage(e.target.value)}
                    placeholder="Tulis ucapan istimewa anda untuk diletakkan pada kad..."
                    className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#2C443B] block">
                    Nota Tambahan Warna Wrapping / Belon untuk Florist (Pilihan)
                  </label>
                  <input
                    type="text"
                    value={overallWrappingNote}
                    onChange={(e) => setOverallWrappingNote(e.target.value)}
                    placeholder={
                      autoWrapSummary
                        ? `Pilihan semasa: ${autoWrapSummary} (boleh tambah nota extra)`
                        : "Cth: Nak kertas luar cream, dalam blush pink"
                    }
                    className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
                  />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Summary + Payment (QR Online OR Walk-In without upload!) */}
            <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
              {/* Order Summary Card */}
              <div className="rounded-[2rem] bg-white border border-[#EFE5DB] p-5 sm:p-6 space-y-4 soft-shadow">
                <h2 className="font-editorial text-2xl font-bold text-[#2C443B]">
                  Ringkasan Pesanan
                </h2>

                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {cart.map((item) => {
                    const addonSum = item.addons.reduce((s, a) => s + a.price, 0);
                    return (
                      <div
                        key={item.cartItemId}
                        className="flex items-start justify-between gap-3 text-xs pb-3 border-b border-[#F4ECE3] last:border-b-0 last:pb-0"
                      >
                        <div className="flex gap-2.5 min-w-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-12 h-14 rounded-xl object-cover shrink-0 bg-[#F6EFE6]"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-[#2C443B]">
                              {item.quantity}× {item.name}
                            </p>
                            {item.sizeLabel && (
                              <p className="text-[#726965]">{item.sizeLabel}</p>
                            )}
                            {item.wrappingColor && (
                              <p className="text-[#B95B74] font-semibold">
                                Wrap: {item.wrappingColor}
                              </p>
                            )}
                            {item.addons.length > 0 && (
                              <p className="text-[#726965]">
                                + {item.addons.map((a) => a.name).join(", ")}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="font-bold text-[#2C443B] shrink-0">
                          {formatRM((item.unitPrice + addonSum) * item.quantity)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-[#EFE5DB] space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#6E6560]">
                    <span>Jumlah Kecil</span>
                    <span>{formatRM(cartSubtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#6E6560]">
                    <span>
                      {fulfillment === "walk-in"
                        ? "Walk-In / Self-Pickup"
                        : "Caj Penghantaran"}
                    </span>
                    <span>
                      {deliveryFee === 0 ? "PERCUMA" : formatRM(deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 border-t border-[#EFE5DB]">
                    <span className="font-bold text-[#2C443B]">
                      Jumlah Keseluruhan
                    </span>
                    <span className="text-xl font-extrabold text-[#2C443B]">
                      {formatRM(grandTotal)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Card: Toggle Online QR vs Walk-In (No File Upload!) */}
              <div className="rounded-[2rem] bg-white border border-[#EFE5DB] p-5 sm:p-6 space-y-4 soft-shadow">
                <h2 className="font-editorial text-2xl font-bold text-[#2C443B]">
                  4. Kaedah Pembayaran
                </h2>

                {/* Payment Method Switch */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod("qr-online");
                      setOnePaymentConfirmed(false);
                    }}
                    className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                      paymentMethod === "qr-online"
                        ? "border-[#2C443B] bg-[#E3ECE6]/55"
                        : "border-[#EFE5DB] bg-[#FDFBF7]"
                    }`}
                  >
                    <QrCode className="w-5 h-5 text-[#2C443B] mb-1" />
                    <p className="text-xs font-bold text-[#2C443B]">
                      DuitNow QR Online
                    </p>
                    <p className="text-[11px] text-[#726965]">
                      Imbas QR &amp; muat naik bukti
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod("walk-in");
                      setOnePaymentConfirmed(false);
                    }}
                    className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                      paymentMethod === "walk-in"
                        ? "border-[#2C443B] bg-[#FCEBF0]/70"
                        : "border-[#EFE5DB] bg-[#FDFBF7]"
                    }`}
                  >
                    <Store className="w-5 h-5 text-[#B95B74] mb-1" />
                    <p className="text-xs font-bold text-[#2C443B]">
                      Bayar Walk-In (Kedai)
                    </p>
                    <p className="text-[11px] text-[#726965]">
                      Tak perlu upload resit
                    </p>
                  </button>
                </div>

                {paymentMethod === "qr-online" ? (
                  <div className="space-y-4">
                    {/* QR Showcase */}
                    <div className="p-4 rounded-2xl bg-[#FDFBF7] border border-[#EFE5DB] flex flex-col items-center text-center gap-3">
                      <img
                        src={settings.qrImageUrl || "/images/sample-duitnow-qr.svg"}
                        alt="DuitNow QR EmbunnFlorist"
                        className="w-52 h-auto rounded-2xl border border-[#EFE5DB] shadow-xs bg-white"
                      />
                      <div className="text-xs space-y-0.5">
                        <p className="font-bold text-[#2C443B]">
                          {settings.bankAccountHolder}
                        </p>
                        <p className="text-[#6E6560]">
                          {settings.bankName} · {settings.bankAccountNo}
                        </p>
                        <p className="text-sm font-extrabold text-[#B95B74] pt-1">
                          Jumlah Bayaran: {formatRM(grandTotal)}
                        </p>
                      </div>
                      <div className="flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={handleDownloadQr}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#2C443B] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#F2C6D0]" />
                          <span>Muat Turun QR</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyAccount}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#E6DCD1] text-[#2C443B] text-xs font-semibold cursor-pointer"
                        >
                          {copiedAcc ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Disalin!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Salin No. Akaun</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Upload Payment Proof */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#2C443B] block">
                        Muat Naik Bukti Pembayaran (Resit Transfer) *
                      </label>
                      <label className="block cursor-pointer">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadProof}
                          className="hidden"
                        />
                        <div className="p-4 rounded-2xl border-2 border-dashed border-[#DFC8C0] hover:border-[#2C443B] bg-[#FDFBF7] text-center transition">
                          {uploadingProof ? (
                            <div className="flex items-center justify-center gap-2 text-xs text-[#2C443B] py-2">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Memampatkan &amp; memuat naik resit...</span>
                            </div>
                          ) : proofUrl ? (
                            <div className="space-y-2">
                              <img
                                src={proofUrl}
                                alt="Bukti pembayaran"
                                className="max-h-36 mx-auto rounded-xl border border-[#EFE5DB] object-contain"
                              />
                              <p className="text-xs font-semibold text-emerald-700 flex items-center justify-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{proofMeta}</span>
                              </p>
                              <span className="text-[11px] text-[#726965] underline">
                                Klik untuk tukar gambar resit
                              </span>
                            </div>
                          ) : (
                            <div className="space-y-1.5 py-2">
                              <UploadCloud className="w-7 h-7 text-[#E89BAE] mx-auto" />
                              <p className="text-xs font-semibold text-[#2C443B]">
                                Klik untuk pilih gambar resit bayaran
                              </p>
                              <p className="text-[11px] text-[#726965]">
                                JPG / PNG / Screenshot · Auto-compress
                              </p>
                            </div>
                          )}
                        </div>
                      </label>
                    </div>
                  </div>
                ) : (
                  /* WALK-IN PAYMENT MODE — NO FILE UPLOAD REQUIRED! */
                  <div className="p-4 rounded-2xl bg-[#FCEBF0]/65 border border-[#F2C6D0] space-y-2 text-xs text-[#2C443B]">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      <Store className="w-4 h-4 text-[#B95B74]" />
                      <span>Mod Pembayaran Walk-In Aktif</span>
                    </div>
                    <p className="leading-relaxed text-[#524A47]">
                      <strong>Tiada fail bukti bayaran perlu dimuat naik.</strong> Anda boleh terus buat bayaran secara tunai atau imbas QR di kaunter <strong>{settings.storeName}</strong> semasa datang nanti.
                    </p>
                    <p className="font-semibold text-[#2C443B]">
                      Jumlah perlu dibayar di kedai: {formatRM(grandTotal)}
                    </p>
                  </div>
                )}

                {/* Mandatory One Payment / Confirmation Checkbox */}
                <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#F6EFE6]/80 border border-[#E6DCD1] text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onePaymentConfirmed}
                    onChange={(e) => setOnePaymentConfirmed(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#2C443B] shrink-0"
                  />
                  <span className="text-[#231F1E] leading-relaxed">
                    {paymentMethod === "qr-online" ? (
                      <>
                        <strong>Pengesahan One Payment:</strong> Saya sahkan pembayaran penuh <strong>{formatRM(grandTotal)}</strong> telah dibuat sekali gus dan bukti resit yang dimuat naik adalah sah.
                      </>
                    ) : (
                      <>
                        <strong>Pengesahan Tempahan Walk-In:</strong> Saya sahkan tempahan ini dan bersetuju untuk membuat bayaran penuh <strong>{formatRM(grandTotal)}</strong> secara Walk-In di kedai.
                      </>
                    )}
                  </span>
                </label>

                {formError && (
                  <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!canSubmit || submitting}
                  className="w-full py-4 px-5 rounded-full bg-[#2C443B] hover:bg-[#1E3029] disabled:bg-[#BFB7B1] text-[#FDFBF7] text-sm font-bold shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menghantar Pesanan...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4 text-[#F2C6D0]" />
                      <span>
                        {paymentMethod === "walk-in"
                          ? `Hantar Tempahan Walk-In · ${formatRM(grandTotal)}`
                          : `Hantar Pesanan & Bukti QR · ${formatRM(grandTotal)}`}
                      </span>
                    </>
                  )}
                </button>

                {!proofUrl && paymentMethod === "qr-online" && (
                  <p className="text-[11px] text-center text-[#726965] flex items-center justify-center gap-1">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Muat naik bukti bayaran untuk aktifkan butang hantar (atau tukar ke Walk-In).</span>
                  </p>
                )}
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
