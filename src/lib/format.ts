import { Order, OrderStatus, ProductCategory } from "@/types";

export function formatRM(amount: number): string {
  return `RM ${amount.toFixed(2)}`;
}

export function generateOrderNo(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `EMB-${year}-${rand}`;
}

export function categoryLabel(cat: ProductCategory): string {
  switch (cat) {
    case "fresh-flower":
      return "Fresh Flower";
    case "convo":
      return "Convo";
    case "addon":
      return "Add-On";
  }
}

export function statusMeta(status: OrderStatus): {
  label: string;
  short: string;
  badgeClass: string;
  stepIndex: number;
} {
  switch (status) {
    case "pending-verification":
      return {
        label: "Menunggu Semakan",
        short: "Menunggu",
        badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
        stepIndex: 0,
      };
    case "paid":
      return {
        label: "Disahkan (Paid)",
        short: "Disahkan",
        badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
        stepIndex: 1,
      };
    case "preparing":
      return {
        label: "Sedang Digubah",
        short: "Digubah",
        badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
        stepIndex: 2,
      };
    case "out-for-delivery":
      return {
        label: "Dalam Penghantaran",
        short: "Dihantar",
        badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
        stepIndex: 3,
      };
    case "completed":
      return {
        label: "Selesai",
        short: "Selesai",
        badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
        stepIndex: 4,
      };
    case "cancelled":
      return {
        label: "Dibatalkan",
        short: "Batal",
        badgeClass: "bg-stone-100 text-stone-600 border-stone-200",
        stepIndex: -1,
      };
  }
}

export function buildCustomerWhatsAppLink(
  whatsappNumber: string,
  order: Order,
  originUrl: string
): string {
  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, "");
  const itemsText = order.items
    .map((it) => {
      const wrap = it.wrappingColor ? ` [Wrap: ${it.wrappingColor}]` : "";
      const addons =
        it.addons.length > 0
          ? ` + ${it.addons.map((a) => a.name).join(", ")}`
          : "";
      return `• ${it.quantity}x ${it.name}${it.sizeLabel ? ` (${it.sizeLabel})` : ""}${wrap}${addons}`;
    })
    .join("\n");

  const payLabel =
    order.paymentMethod === "walk-in"
      ? "Walk-In (Bayar di Kedai)"
      : "DuitNow QR (Bukti telah dimuat naik)";

  const msg = [
    `Hai EmbunnFlorist! Saya baru buat pesanan:`,
    ``,
    `No. Order: *${order.orderNo}*`,
    `Nama: ${order.senderName}`,
    `Kaedah: ${order.fulfillmentType === "walk-in" ? "Walk-In / Self-Pickup" : `Delivery (${order.deliveryZoneName})`}`,
    `Tarikh/Slot: ${order.deliveryDate} (${order.deliverySlot})`,
    `Bayaran: ${payLabel}`,
    `Jumlah: *${formatRM(order.total)}*`,
    ``,
    `Item:`,
    itemsText,
    ``,
    `Link Order: ${originUrl}/order/${order.id}`,
  ].join("\n");

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
}

export function buildAdminSendReceiptWhatsAppLink(
  order: Order,
  originUrl: string
): string {
  let clean = order.senderPhone.replace(/[^0-9]/g, "");
  if (clean.startsWith("0")) clean = `6${clean}`;
  const msg = [
    `Hai ${order.senderName}, terima kasih kerana menempah bersama *EmbunnFlorist*!`,
    ``,
    `Pesanan anda *${order.orderNo}* telah dikemaskini kepada: *${statusMeta(order.status).label}*.`,
    `Lihat / muat turun resit pelanggan anda di sini:`,
    `${originUrl}/print/customer/${order.id}`,
    ``,
    `Terima kasih & semoga hari anda seindah embun pagi!`,
  ].join("\n");
  return `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`;
}

export function formatNiceDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("ms-MY", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}
