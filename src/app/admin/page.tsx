"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardList,
  Cloud,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Flower2,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Settings,
  Store,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { isFirebaseConfigured } from "@/lib/firebase";
import { isCloudinaryConfigured, uploadImageAsset } from "@/lib/cloudinary";
import {
  deleteOrder,
  fetchOrders,
  removeBanner,
  removeProduct,
  saveBanner,
  saveProduct,
  saveSettings,
  updateOrderStatus,
} from "@/lib/store-service";
import {
  buildAdminSendReceiptWhatsAppLink,
  categoryLabel,
  formatNiceDate,
  formatRM,
  statusMeta,
} from "@/lib/format";
import {
  AdBanner,
  DeliveryZone,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  StoreSettings,
} from "@/types";

type AdminTab = "orders" | "products" | "ads" | "settings";

const ADMIN_SESSION_KEY = "embunn_admin_authed_v1";
const EXPECTED_PIN = process.env.NEXT_PUBLIC_ADMIN_PIN || "embunn2027";

export default function AdminDashboardPage() {
  const { products, banners, settings, refreshStore } = useStore();

  const [authed, setAuthed] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  const [tab, setTab] = useState<AdminTab>("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [orderFilter, setOrderFilter] = useState<"all" | OrderStatus>("all");
  const [payFilter, setPayFilter] = useState<"all" | "qr-online" | "walk-in">("all");
  const [proofPreviewOrder, setProofPreviewOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState("");

  // Product Form State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [pName, setPName] = useState("");
  const [pCat, setPCat] = useState<ProductCategory>("fresh-flower");
  const [pPrice, setPPrice] = useState("120");
  const [pOrigPrice, setPOrigPrice] = useState("");
  const [pBadge, setPBadge] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pImages, setPImages] = useState<string[]>([]);
  const [pWraps, setPWraps] = useState<string[]>([]);
  const [pInStock, setPInStock] = useState(true);
  const [uploadingAsset, setUploadingAsset] = useState(false);

  // Banner Form State
  const [editingBanner, setEditingBanner] = useState<AdBanner | null>(null);
  const [showBannerForm, setShowBannerForm] = useState(false);
  const [bEyebrow, setBEyebrow] = useState("");
  const [bTitle, setBTitle] = useState("");
  const [bSubtitle, setBSubtitle] = useState("");
  const [bCtaLabel, setBCtaLabel] = useState("Teroka Katalog");
  const [bCtaLink, setBCtaLink] = useState("/?cat=fresh-flower");
  const [bImage, setBImage] = useState("");
  const [bActive, setBActive] = useState(true);
  const [bPriority, setBPriority] = useState("1");

  // Settings Draft State
  const [draftSettings, setDraftSettings] = useState<StoreSettings>(settings);
  const [newWrapName, setNewWrapName] = useState("");
  const [newWrapHex, setNewWrapHex] = useState("#F2C6D0");
  const [newZoneName, setNewZoneName] = useState("");
  const [newZoneFee, setNewZoneFee] = useState("15");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "1") {
        setAuthed(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const data = await fetchOrders();
      setOrders(data);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (authed) loadOrders();
  }, [authed, loadOrders]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === EXPECTED_PIN) {
      setAuthed(true);
      setPinError("");
      try {
        window.sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
      } catch {
        // ignore
      }
    } else {
      setPinError("Kata laluan / PIN tidak tepat. Sila cuba lagi.");
    }
  };

  const handleLogout = () => {
    setAuthed(false);
    setPinInput("");
    try {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
  };

  /* ==================== ORDER ACTIONS ==================== */
  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    await updateOrderStatus(orderId, status);
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    showToast(`Status dikemaskini: ${statusMeta(status).label}`);
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm("Padam rekod pesanan ini secara kekal?")) return;
    await deleteOrder(orderId);
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    showToast("Pesanan dipadam.");
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter !== "all" && o.status !== orderFilter) return false;
      if (payFilter !== "all" && o.paymentMethod !== payFilter) return false;
      return true;
    });
  }, [orders, orderFilter, payFilter]);

  const kpis = useMemo(() => {
    const pending = orders.filter((o) => o.status === "pending-verification").length;
    const preparing = orders.filter((o) => o.status === "preparing").length;
    const confirmedRev = orders
      .filter((o) => o.status !== "cancelled" && o.status !== "pending-verification")
      .reduce((sum, o) => sum + o.total, 0);
    return {
      totalCount: orders.length,
      pending,
      preparing,
      confirmedRev,
    };
  }, [orders]);

  /* ==================== PRODUCT ACTIONS ==================== */
  const openNewProduct = () => {
    setEditingProduct(null);
    setPName("");
    setPCat("fresh-flower");
    setPPrice("125");
    setPOrigPrice("");
    setPBadge("New");
    setPDesc("");
    setPImages([]);
    setPWraps(settings.wrappingColors.slice(0, 3).map((w) => w.name));
    setPInStock(true);
    setShowProductForm(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPCat(p.category);
    setPPrice(String(p.price));
    setPOrigPrice(p.originalPrice ? String(p.originalPrice) : "");
    setPBadge(p.badge || "");
    setPDesc(p.description);
    setPImages(p.images);
    setPWraps(p.wrappingColors);
    setPInStock(p.inStock);
    setShowProductForm(true);
  };

  const handleUploadProductImage = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingAsset(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadImageAsset(file, "products");
        uploaded.push(res.url);
      }
      setPImages((prev) => [...prev, ...uploaded]);
      showToast(`${uploaded.length} gambar dimuat naik!`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal muat naik gambar.");
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pPrice) return;
    const product: Product = {
      id: editingProduct?.id || `prod-${Date.now()}`,
      name: pName.trim(),
      category: pCat,
      price: Number(pPrice),
      originalPrice: pOrigPrice ? Number(pOrigPrice) : undefined,
      badge: pBadge.trim() || undefined,
      description: pDesc.trim() || "Gubahan segar EmbunnFlorist.",
      images:
        pImages.length > 0 ? pImages : ["/images/fresh-rose-cloud.jpg"],
      wrappingColors: pWraps,
      sizes: editingProduct?.sizes,
      inStock: pInStock,
      featured: true,
      createdAt: editingProduct?.createdAt || new Date().toISOString(),
    };
    await saveProduct(product);
    await refreshStore();
    setShowProductForm(false);
    showToast(editingProduct ? "Produk dikemaskini!" : "Produk baharu ditambah!");
  };

  const handleToggleStock = async (p: Product) => {
    await saveProduct({ ...p, inStock: !p.inStock });
    await refreshStore();
    showToast(`${p.name}: ${!p.inStock ? "In Stock" : "Habis Stok"}`);
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm("Padam produk ini dari katalog?")) return;
    await removeProduct(id);
    await refreshStore();
    showToast("Produk dipadam.");
  };

  /* ==================== BANNER / AD ACTIONS ==================== */
  const openNewBanner = () => {
    setEditingBanner(null);
    setBEyebrow("Promosi Istimewa");
    setBTitle("");
    setBSubtitle("");
    setBCtaLabel("Lihat Koleksi");
    setBCtaLink("/?cat=convo");
    setBImage("/images/hero-dew.jpg");
    setBActive(true);
    setBPriority(String(banners.length + 1));
    setShowBannerForm(true);
  };

  const openEditBanner = (b: AdBanner) => {
    setEditingBanner(b);
    setBEyebrow(b.eyebrow);
    setBTitle(b.title);
    setBSubtitle(b.subtitle);
    setBCtaLabel(b.ctaLabel);
    setBCtaLink(b.ctaLink);
    setBImage(b.imageUrl);
    setBActive(b.active);
    setBPriority(String(b.priority));
    setShowBannerForm(true);
  };

  const handleUploadBannerImage = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAsset(true);
    try {
      const res = await uploadImageAsset(file, "banners");
      setBImage(res.url);
      showToast("Gambar banner berjaya dimuat naik!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal muat naik banner.");
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) return;
    const banner: AdBanner = {
      id: editingBanner?.id || `banner-${Date.now()}`,
      eyebrow: bEyebrow.trim() || "EmbunnFlorist",
      title: bTitle.trim(),
      subtitle: bSubtitle.trim(),
      ctaLabel: bCtaLabel.trim() || "Lihat Katalog",
      ctaLink: bCtaLink,
      imageUrl: bImage || "/images/hero-dew.jpg",
      active: bActive,
      priority: Number(bPriority) || 1,
    };
    await saveBanner(banner);
    await refreshStore();
    setShowBannerForm(false);
    showToast("Iklan banner disimpan!");
  };

  const handleToggleBanner = async (b: AdBanner) => {
    await saveBanner({ ...b, active: !b.active });
    await refreshStore();
    showToast(`Banner "${b.title}" ${!b.active ? "diaktifkan" : "dinyahaktifkan"}`);
  };

  const handleDeleteBanner = async (id: string) => {
    if (!window.confirm("Padam banner iklan ini?")) return;
    await removeBanner(id);
    await refreshStore();
    showToast("Banner dipadam.");
  };

  /* ==================== SETTINGS ACTIONS ==================== */
  const handleUploadQrImage = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAsset(true);
    try {
      const res = await uploadImageAsset(file, "settings");
      setDraftSettings((prev) => ({ ...prev, qrImageUrl: res.url }));
      showToast("Gambar DuitNow QR dimuat naik! Klik Simpan Tetapan.");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal muat naik QR.");
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleSaveAllSettings = async () => {
    await saveSettings(draftSettings);
    await refreshStore();
    showToast("Semua tetapan kedai berjaya disimpan!");
  };

  const addWrappingColor = () => {
    if (!newWrapName.trim()) return;
    setDraftSettings((prev) => ({
      ...prev,
      wrappingColors: [
        ...prev.wrappingColors,
        { name: newWrapName.trim(), hex: newWrapHex },
      ],
    }));
    setNewWrapName("");
  };

  const addDeliveryZone = () => {
    if (!newZoneName.trim()) return;
    const zone: DeliveryZone = {
      id: `zon-${Date.now()}`,
      name: newZoneName.trim(),
      fee: Number(newZoneFee) || 0,
    };
    setDraftSettings((prev) => ({
      ...prev,
      deliveryZones: [...prev.deliveryZones, zone],
    }));
    setNewZoneName("");
    setNewZoneFee("15");
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";

  /* ==================== LOGIN GATE ==================== */
  if (!authed) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#FDFBF7] via-[#FCEBF0]/50 to-[#E3ECE6]/60 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-[2rem] bg-white border border-[#EFE5DB] p-7 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#FCEBF0] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6 text-[#2C443B]" />
            </div>
            <h1 className="font-editorial text-3xl font-bold text-[#2C443B]">
              EmbunnFlorist Admin
            </h1>
            <p className="text-xs text-[#726965]">
              Panel pengurusan pesanan, bunga, harga, iklan &amp; cetakan 2 resit.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#2C443B] block">
                Kata Laluan / PIN Admin
              </label>
              <input
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Masukkan PIN Admin"
                className="w-full px-4 py-3 rounded-2xl bg-[#FDFBF7] border border-[#E6DCD1] focus:border-[#2C443B] focus:outline-none text-sm"
              />
            </div>

            {pinError && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                {pinError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#2C443B] hover:bg-[#1E3029] text-white text-sm font-semibold shadow-lg transition cursor-pointer"
            >
              Masuk Dashboard Admin
            </button>
          </form>

          {!isFirebaseConfigured && (
            <div className="p-3.5 rounded-2xl bg-[#F6EFE6] text-xs text-[#5E5652] text-center">
              PIN Demo Lalai: <strong className="text-[#2C443B] font-mono">embunn2027</strong>
              <br />
              <span className="text-[11px]">
                (Boleh tukar di <code className="font-mono">NEXT_PUBLIC_ADMIN_PIN</code> Vercel)
              </span>
            </div>
          )}

          <div className="text-center">
            <Link
              href="/"
              className="text-xs font-semibold text-[#726965] hover:text-[#2C443B]"
            >
              ← Kembali ke Katalog Pelanggan
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== ADMIN SHELL ==================== */
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#231F1E]">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl bg-[#2C443B] text-white text-xs font-semibold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#F2C6D0]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#EFE5DB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[#FCEBF0] flex items-center justify-center">
              <Flower2 className="w-5 h-5 text-[#2C443B]" />
            </div>
            <div>
              <h1 className="font-editorial text-xl sm:text-2xl font-bold text-[#2C443B] leading-none">
                {settings.storeName} · Admin
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[10px] font-semibold">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
                    isFirebaseConfigured
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  <Database className="w-2.5 h-2.5" />
                  {isFirebaseConfigured ? "Firestore Live" : "Mod Demo Tempatan"}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
                    isCloudinaryConfigured
                      ? "bg-sky-50 text-sky-700"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  <Cloud className="w-2.5 h-2.5" />
                  {isCloudinaryConfigured ? "Cloudinary Live" : "Local Compress"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#E6DCD1] hover:bg-[#FCEBF0]/70 text-xs font-semibold text-[#2C443B]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lihat Kedai</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#F6EFE6] hover:bg-rose-50 text-xs font-semibold text-[#524A47] hover:text-rose-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Main Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            {
              id: "orders" as AdminTab,
              label: `Pesanan (${orders.length})`,
              icon: ClipboardList,
            },
            {
              id: "products" as AdminTab,
              label: `Bunga & Harga (${products.length})`,
              icon: Package,
            },
            {
              id: "ads" as AdminTab,
              label: `Iklan & Banner (${banners.length})`,
              icon: Megaphone,
            },
            {
              id: "settings" as AdminTab,
              label: "Tetapan QR & Delivery",
              icon: Settings,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? "bg-[#2C443B] text-white shadow-md"
                    : "bg-white border border-[#EFE5DB] text-[#524A47] hover:border-[#E89BAE]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* ==================== TAB 1: ORDERS ==================== */}
        {tab === "orders" && (
          <div className="space-y-5">
            {/* KPI Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-white border border-[#EFE5DB]">
                <span className="text-xs text-[#726965]">Jumlah Pesanan</span>
                <p className="text-2xl font-bold text-[#2C443B] mt-1">
                  {kpis.totalCount}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-[#EFE5DB]">
                <span className="text-xs text-[#726965]">Menunggu Semakan</span>
                <p className="text-2xl font-bold text-amber-600 mt-1">
                  {kpis.pending}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-[#EFE5DB]">
                <span className="text-xs text-[#726965]">Sedang Digubah</span>
                <p className="text-2xl font-bold text-[#B95B74] mt-1">
                  {kpis.preparing}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-[#EFE5DB]">
                <span className="text-xs text-[#726965]">Jualan Disahkan</span>
                <p className="text-2xl font-bold text-emerald-700 mt-1">
                  {formatRM(kpis.confirmedRev)}
                </p>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#EFE5DB]">
              <div className="flex flex-wrap gap-2">
                <select
                  value={orderFilter}
                  onChange={(e) =>
                    setOrderFilter(e.target.value as "all" | OrderStatus)
                  }
                  className="px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1] text-xs font-semibold"
                >
                  <option value="all">Semua Status</option>
                  <option value="pending-verification">Menunggu Semakan</option>
                  <option value="paid">Disahkan (Paid)</option>
                  <option value="preparing">Sedang Digubah</option>
                  <option value="out-for-delivery">Dalam Penghantaran</option>
                  <option value="completed">Selesai</option>
                  <option value="cancelled">Dibatalkan</option>
                </select>

                <select
                  value={payFilter}
                  onChange={(e) =>
                    setPayFilter(
                      e.target.value as "all" | "qr-online" | "walk-in"
                    )
                  }
                  className="px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1] text-xs font-semibold"
                >
                  <option value="all">Semua Kaedah Bayaran</option>
                  <option value="qr-online">DuitNow QR Online</option>
                  <option value="walk-in">Walk-In (Bayar di Kedai)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={loadOrders}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F6EFE6] hover:bg-[#FCEBF0] text-xs font-semibold text-[#2C443B] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Muat Semula</span>
              </button>
            </div>

            {/* Order Cards */}
            {loadingOrders ? (
              <div className="p-10 text-center text-sm text-[#726965]">
                Memuatkan senarai pesanan...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#EFE5DB] p-12 text-center text-sm text-[#726965]">
                Tiada pesanan buat masa ini.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-[1.75rem] bg-white border border-[#EFE5DB] p-5 space-y-4 shadow-xs"
                  >
                    {/* Top Meta Row */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#F4ECE3]">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-base font-extrabold text-[#2C443B]">
                            {order.orderNo}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${
                              statusMeta(order.status).badgeClass
                            }`}
                          >
                            {statusMeta(order.status).label}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F6EFE6] text-[#2C443B] text-[11px] font-semibold">
                            {order.paymentMethod === "walk-in" ? (
                              <>
                                <Store className="w-3 h-3 text-[#B95B74]" />
                                Walk-In (Bayar Kedai)
                              </>
                            ) : (
                              <>DuitNow QR Online</>
                            )}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E3ECE6]/70 text-[#2C443B] text-[11px] font-semibold">
                            {order.fulfillmentType === "walk-in" ? (
                              "Self-Pickup"
                            ) : (
                              <>
                                <Truck className="w-3 h-3" />
                                Delivery
                              </>
                            )}
                          </span>
                        </div>
                        <p className="text-xs text-[#726965]">
                          Ditempah: {formatNiceDate(order.createdAt)} · Tarikh{" "}
                          {order.fulfillmentType === "walk-in" ? "Pickup" : "Delivery"}:{" "}
                          <strong className="text-[#2C443B]">
                            {order.deliveryDate} ({order.deliverySlot})
                          </strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-lg font-extrabold text-[#2C443B]">
                          {formatRM(order.total)}
                        </span>
                        <select
                          value={order.status}
                          onChange={(e) =>
                            handleStatusChange(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="px-3 py-1.5 rounded-xl bg-[#FDFBF7] border border-[#2C443B]/30 text-xs font-bold text-[#2C443B]"
                        >
                          <option value="pending-verification">Menunggu Semakan</option>
                          <option value="paid">Disahkan (Paid)</option>
                          <option value="preparing">Sedang Digubah</option>
                          <option value="out-for-delivery">Dalam Penghantaran</option>
                          <option value="completed">Selesai</option>
                          <option value="cancelled">Dibatalkan</option>
                        </select>
                      </div>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      {/* Column 1: Florist Specs */}
                      <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-[#EFE5DB] space-y-1.5">
                        <p className="font-bold text-[#2C443B] uppercase text-[10px] tracking-wider">
                          Butiran Bunga, Wrapping &amp; Belon
                        </p>
                        {order.items.map((it) => (
                          <div key={it.cartItemId} className="space-y-0.5">
                            <p className="font-bold text-[#2C443B]">
                              {it.quantity}× {it.name}{" "}
                              {it.sizeLabel ? `(${it.sizeLabel})` : ""}
                            </p>
                            {it.wrappingColor && (
                              <p className="text-[#B95B74] font-bold">
                                Wrap: {it.wrappingColor}
                              </p>
                            )}
                            {it.addons.length > 0 && (
                              <p className="text-[#5E5652]">
                                + {it.addons.map((a) => a.name).join(", ")}
                              </p>
                            )}
                            {it.balloonNote && (
                              <p className="italic text-[#726965]">
                                Nota: {it.balloonNote}
                              </p>
                            )}
                          </div>
                        ))}
                        {order.cardMessage && (
                          <p className="pt-1.5 border-t border-[#EFE5DB] italic text-[#524A47]">
                            Kad: &ldquo;{order.cardMessage}&rdquo;
                          </p>
                        )}
                      </div>

                      {/* Column 2: Delivery & Contact */}
                      <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-[#EFE5DB] space-y-1">
                        <p className="font-bold text-[#2C443B] uppercase text-[10px] tracking-wider">
                          Penghantaran &amp; Telefon
                        </p>
                        <p>
                          Pengirim: <strong>{order.senderName}</strong> ({order.senderPhone})
                        </p>
                        <p>
                          Penerima: <strong>{order.recipientName}</strong> (
                          <strong>{order.recipientPhone}</strong>)
                        </p>
                        <p className="text-[#5E5652] pt-1">
                          {order.deliveryAddress}
                        </p>
                        {order.deliveryNotes && (
                          <p className="text-amber-800 bg-amber-50 px-2 py-1 rounded-lg font-medium mt-1">
                            Nota: {order.deliveryNotes}
                          </p>
                        )}
                      </div>

                      {/* Column 3: Payment Proof & Dual Print Actions */}
                      <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-[#EFE5DB] flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <p className="font-bold text-[#2C443B] uppercase text-[10px] tracking-wider">
                            Bukti Bayaran &amp; Cetakan 2 Resit
                          </p>
                          {order.paymentMethod === "walk-in" ? (
                            <p className="text-xs text-[#B95B74] font-semibold bg-[#FCEBF0] px-2.5 py-1.5 rounded-xl">
                              Bayaran Walk-In — Tiada resit upload (kutip bayaran di kedai).
                            </p>
                          ) : order.paymentProofUrl ? (
                            <button
                              type="button"
                              onClick={() => setProofPreviewOrder(order)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E3ECE6] hover:bg-[#D0E1D7] text-[#2C443B] font-semibold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Lihat Bukti Bayaran QR</span>
                            </button>
                          ) : (
                            <span className="text-[#726965]">Tiada bukti</span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EFE5DB]">
                          <Link
                            href={`/print/customer/${order.id}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-[#2C443B]/30 hover:bg-[#FCEBF0] text-[#2C443B] font-bold"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#B95B74]" />
                            <span>Resit User</span>
                          </Link>

                          <Link
                            href={`/print/admin/${order.id}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#2C443B] hover:bg-[#1D2F28] text-white font-bold"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#F2C6D0]" />
                            <span>Slip Admin</span>
                          </Link>

                          <a
                            href={buildAdminSendReceiptWhatsAppLink(order, origin)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WA Resit</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(order.id)}
                            title="Padam pesanan"
                            className="p-2 rounded-xl text-[#9E948F] hover:text-rose-600 hover:bg-rose-50 cursor-pointer ml-auto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: PRODUCTS ==================== */}
        {tab === "products" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-2xl font-bold text-[#2C443B]">
                  Pengurusan Katalog Bunga, Harga &amp; Gambar
                </h2>
                <p className="text-xs text-[#726965]">
                  Gambar yang dimuat naik akan dimampatkan secara automatik sebelum disimpan ke Cloudinary.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewProduct}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2C443B] hover:bg-[#1E3029] text-white text-xs font-semibold shadow-md cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#F2C6D0]" />
                <span>Tambah Produk Baharu</span>
              </button>
            </div>

            {showProductForm && (
              <form
                onSubmit={handleSaveProduct}
                className="rounded-[2rem] bg-white border-2 border-[#2C443B]/20 p-5 sm:p-6 space-y-4 shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-editorial text-2xl font-bold text-[#2C443B]">
                    {editingProduct ? `Edit: ${editingProduct.name}` : "Tambah Bunga / Add-On Baharu"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowProductForm(false)}
                    className="w-8 h-8 rounded-full bg-[#F6EFE6] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-bold block">Nama Produk *</label>
                    <input
                      type="text"
                      required
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="Cth: Blush Rose Cloud Bouquet"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold block">Kategori *</label>
                    <select
                      value={pCat}
                      onChange={(e) => setPCat(e.target.value as ProductCategory)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    >
                      <option value="fresh-flower">Fresh Flower</option>
                      <option value="convo">Convo</option>
                      <option value="addon">Add-On (Belon / Coklat)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold block">Label Badge (Pilihan)</label>
                    <input
                      type="text"
                      value={pBadge}
                      onChange={(e) => setPBadge(e.target.value)}
                      placeholder="Cth: Best Seller / Top Convo"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold block">Harga Jualan (RM) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={pPrice}
                      onChange={(e) => setPPrice(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold block">Harga Asal / Promo (Pilihan)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={pOrigPrice}
                      onChange={(e) => setPOrigPrice(e.target.value)}
                      placeholder="Kosongkan jika tiada diskaun"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pInStock}
                        onChange={(e) => setPInStock(e.target.checked)}
                        className="w-4 h-4 accent-[#2C443B]"
                      />
                      <span>Stok Tersedia (In Stock)</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <label className="font-bold block">Penerangan Ringkas</label>
                  <textarea
                    rows={2}
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    placeholder="Terangkan jenis bunga, gaya balutan dan kesesuaian majlis..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                  />
                </div>

                {/* Wrapping Color Multi-select */}
                <div className="space-y-1.5 text-xs">
                  <label className="font-bold block">Pilihan Warna Wrapping</label>
                  <div className="flex flex-wrap gap-2">
                    {settings.wrappingColors.map((w) => {
                      const active = pWraps.includes(w.name);
                      return (
                        <button
                          key={w.name}
                          type="button"
                          onClick={() =>
                            setPWraps((prev) =>
                              active
                                ? prev.filter((x) => x !== w.name)
                                : [...prev, w.name]
                            )
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border cursor-pointer ${
                            active
                              ? "bg-[#2C443B] text-white border-[#2C443B]"
                              : "bg-white border-[#E6DCD1]"
                          }`}
                        >
                          <span
                            style={{ backgroundColor: w.hex }}
                            className="w-3 h-3 rounded-full border border-black/15"
                          />
                          <span>{w.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Image Upload */}
                <div className="space-y-2 text-xs">
                  <label className="font-bold block">Gambar Produk</label>
                  <div className="flex flex-wrap items-center gap-3">
                    {pImages.map((img, idx) => (
                      <div key={img + idx} className="relative w-20 h-24">
                        <img
                          src={img}
                          alt=""
                          className="w-full h-full rounded-xl object-cover border border-[#EFE5DB]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}

                    <label className="w-24 h-24 rounded-xl border-2 border-dashed border-[#DFC8C0] hover:border-[#2C443B] flex flex-col items-center justify-center gap-1 text-center cursor-pointer bg-[#FDFBF7]">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleUploadProductImage}
                        className="hidden"
                      />
                      {uploadingAsset ? (
                        <Loader2 className="w-5 h-5 animate-spin text-[#2C443B]" />
                      ) : (
                        <>
                          <ImagePlus className="w-5 h-5 text-[#E89BAE]" />
                          <span className="text-[10px] font-semibold text-[#2C443B]">
                            Muat Naik
                          </span>
                        </>
                      )}
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowProductForm(false)}
                    className="px-4 py-2.5 rounded-full border border-[#E6DCD1] text-xs font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#2C443B] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-[#F2C6D0]" />
                    <span>Simpan Produk</span>
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="rounded-[1.5rem] bg-white border border-[#EFE5DB] p-4 flex gap-3.5 items-start shadow-xs"
                >
                  <img
                    src={p.images[0] || "/images/fresh-rose-cloud.jpg"}
                    alt={p.name}
                    className="w-20 h-24 rounded-xl object-cover bg-[#F6EFE6] shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-[#9A8B84]">
                          {categoryLabel(p.category)}
                        </span>
                        <h3 className="font-bold text-sm text-[#2C443B] leading-snug">
                          {p.name}
                        </h3>
                      </div>
                      <span className="font-extrabold text-sm text-[#2C443B] shrink-0">
                        {formatRM(p.price)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleToggleStock(p)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          p.inStock
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-stone-200 text-stone-600"
                        }`}
                      >
                        {p.inStock ? "In Stock" : "Habis Stok"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F6EFE6] hover:bg-[#FCEBF0] text-[11px] font-semibold text-[#2C443B] cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-1.5 rounded-full text-[#9E948F] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: ADS & BANNERS ==================== */}
        {tab === "ads" && (
          <div className="space-y-6">
            {/* Announcement Bar Card */}
            <div className="rounded-[1.75rem] bg-white border border-[#EFE5DB] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-editorial text-2xl font-bold text-[#2C443B]">
                  Bar Pengumuman Atas (Announcement Bar)
                </h2>
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftSettings.announcementEnabled}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        announcementEnabled: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#2C443B]"
                  />
                  <span>Papar di laman utama</span>
                </label>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={draftSettings.announcementText}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      announcementText: e.target.value,
                    }))
                  }
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1] text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveAllSettings}
                  className="px-5 py-2.5 rounded-xl bg-[#2C443B] text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Bar
                </button>
              </div>
            </div>

            {/* Hero Promo Banners */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-2xl font-bold text-[#2C443B]">
                  Iklan Hero &amp; Banner Promosi
                </h2>
                <p className="text-xs text-[#726965]">
                  Banner aktif akan berputar automatik di halaman utama EmbunnFlorist.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewBanner}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2C443B] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#F2C6D0]" />
                <span>Tambah Banner Iklan</span>
              </button>
            </div>

            {showBannerForm && (
              <form
                onSubmit={handleSaveBanner}
                className="rounded-[2rem] bg-white border-2 border-[#2C443B]/20 p-5 sm:p-6 space-y-4 shadow-lg text-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-editorial text-2xl font-bold text-[#2C443B]">
                    {editingBanner ? "Edit Banner Iklan" : "Banner Iklan Baharu"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowBannerForm(false)}
                    className="w-8 h-8 rounded-full bg-[#F6EFE6] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold block">Label Atas (Eyebrow)</label>
                    <input
                      type="text"
                      value={bEyebrow}
                      onChange={(e) => setBEyebrow(e.target.value)}
                      placeholder="Cth: Promosi Konvo 2027"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold block">Tajuk Utama Banner *</label>
                    <input
                      type="text"
                      required
                      value={bTitle}
                      onChange={(e) => setBTitle(e.target.value)}
                      placeholder="Cth: Diskaun 15% Jambangan Konvo!"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-bold block">Keterangan Ringkas</label>
                    <textarea
                      rows={2}
                      value={bSubtitle}
                      onChange={(e) => setBSubtitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold block">Teks Butang CTA</label>
                    <input
                      type="text"
                      value={bCtaLabel}
                      onChange={(e) => setBCtaLabel(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold block">Pautan Sasaran</label>
                    <select
                      value={bCtaLink}
                      onChange={(e) => setBCtaLink(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    >
                      <option value="/?cat=fresh-flower">Kategori: Fresh Flower</option>
                      <option value="/?cat=convo">Kategori: Koleksi Convo</option>
                      <option value="/?cat=addon">Kategori: Add-On &amp; Belon</option>
                      <option value="/">Semua Koleksi</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  {bImage && (
                    <img
                      src={bImage}
                      alt="Pratonton banner"
                      className="w-40 h-24 rounded-xl object-cover border border-[#EFE5DB]"
                    />
                  )}
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FCEBF0] hover:bg-[#F2C6D0] text-[#2C443B] font-bold cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadBannerImage}
                      className="hidden"
                    />
                    <ImagePlus className="w-4 h-4" />
                    <span>{uploadingAsset ? "Memuat naik..." : "Muat Naik Gambar Banner"}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bActive}
                      onChange={(e) => setBActive(e.target.checked)}
                      className="w-4 h-4 accent-[#2C443B]"
                    />
                    <span>Aktifkan Banner</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBannerForm(false)}
                    className="px-4 py-2 rounded-full border border-[#E6DCD1] font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-full bg-[#2C443B] text-white font-semibold cursor-pointer"
                  >
                    Simpan Banner
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {banners.map((b) => (
                <div
                  key={b.id}
                  className="rounded-[1.5rem] bg-white border border-[#EFE5DB] overflow-hidden shadow-xs flex flex-col"
                >
                  <div className="h-40 bg-[#F6EFE6] relative">
                    <img
                      src={b.imageUrl}
                      alt={b.title}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        b.active
                          ? "bg-emerald-600 text-white"
                          : "bg-stone-600 text-white"
                      }`}
                    >
                      {b.active ? "Aktif" : "Disembunyi"}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold text-[#B95B74]">
                        {b.eyebrow}
                      </p>
                      <h3 className="font-editorial text-xl font-bold text-[#2C443B]">
                        {b.title}
                      </h3>
                      <p className="text-xs text-[#6E6560] line-clamp-2 mt-1">
                        {b.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-[#F4ECE3]">
                      <button
                        type="button"
                        onClick={() => handleToggleBanner(b)}
                        className="px-3 py-1.5 rounded-full bg-[#F6EFE6] text-xs font-semibold text-[#2C443B] cursor-pointer"
                      >
                        {b.active ? "Nyahaktif" : "Aktifkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditBanner(b)}
                        className="px-3 py-1.5 rounded-full border border-[#E6DCD1] text-xs font-semibold text-[#2C443B] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBanner(b.id)}
                        className="ml-auto p-1.5 text-[#9E948F] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 4: STORE SETTINGS ==================== */}
        {tab === "settings" && (
          <div className="space-y-6 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-2xl font-bold text-[#2C443B]">
                  Tetapan Kedai, DuitNow QR, Warna Wrapping &amp; Zon Delivery
                </h2>
                <p className="text-[#726965]">
                  Semua perubahan akan terus kelihatan pada halaman pelanggan &amp; resit.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveAllSettings}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2C443B] hover:bg-[#1E3029] text-white text-xs font-bold shadow-md cursor-pointer"
              >
                <Save className="w-4 h-4 text-[#F2C6D0]" />
                <span>Simpan Semua Tetapan</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Store Profile & DuitNow QR */}
              <div className="rounded-[1.75rem] bg-white border border-[#EFE5DB] p-5 space-y-4">
                <h3 className="font-editorial text-xl font-bold text-[#2C443B]">
                  Profil Kedai &amp; DuitNow QR
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold block">Nama Kedai</label>
                    <input
                      type="text"
                      value={draftSettings.storeName}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          storeName: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold block">No. WhatsApp Admin (60...)</label>
                    <input
                      type="text"
                      value={draftSettings.whatsappNumber}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          whatsappNumber: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-bold block">Alamat Kedai (Walk-In Pickup &amp; Resit)</label>
                    <input
                      type="text"
                      value={draftSettings.address}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          address: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold block">Nama Bank</label>
                    <input
                      type="text"
                      value={draftSettings.bankName}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          bankName: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold block">No. Akaun Bank</label>
                    <input
                      type="text"
                      value={draftSettings.bankAccountNo}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          bankAccountNo: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-bold block">Nama Pemegang Akaun</label>
                    <input
                      type="text"
                      value={draftSettings.bankAccountHolder}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          bankAccountHolder: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                  </div>
                </div>

                {/* Upload QR */}
                <div className="pt-2 border-t border-[#F4ECE3] flex flex-wrap items-center gap-4">
                  <img
                    src={draftSettings.qrImageUrl}
                    alt="QR Semasa"
                    className="w-28 h-32 rounded-xl object-contain border border-[#EFE5DB] bg-[#FDFBF7]"
                  />
                  <div className="space-y-2">
                    <p className="font-bold text-[#2C443B]">Gambar DuitNow QR Rasmi</p>
                    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FCEBF0] hover:bg-[#F2C6D0] text-[#2C443B] font-bold cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadQrImage}
                        className="hidden"
                      />
                      <ImagePlus className="w-4 h-4" />
                      <span>{uploadingAsset ? "Memuat naik..." : "Tukar Gambar QR"}</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Wrapping Colors & Delivery Zones */}
              <div className="space-y-5">
                {/* Wrapping Colors */}
                <div className="rounded-[1.75rem] bg-white border border-[#EFE5DB] p-5 space-y-3">
                  <h3 className="font-editorial text-xl font-bold text-[#2C443B]">
                    Senarai Warna Wrapping
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {draftSettings.wrappingColors.map((w) => (
                      <span
                        key={w.name}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FDFBF7] border border-[#E6DCD1]"
                      >
                        <span
                          style={{ backgroundColor: w.hex }}
                          className="w-3.5 h-3.5 rounded-full border border-black/15"
                        />
                        <span className="font-semibold">{w.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftSettings((prev) => ({
                              ...prev,
                              wrappingColors: prev.wrappingColors.filter(
                                (c) => c.name !== w.name
                              ),
                            }))
                          }
                          className="text-[#9E948F] hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={newWrapHex}
                      onChange={(e) => setNewWrapHex(e.target.value)}
                      className="w-10 h-10 rounded-xl border border-[#E6DCD1] cursor-pointer"
                    />
                    <input
                      type="text"
                      value={newWrapName}
                      onChange={(e) => setNewWrapName(e.target.value)}
                      placeholder="Nama warna baharu (cth: Peach Cream)"
                      className="flex-1 px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                    <button
                      type="button"
                      onClick={addWrappingColor}
                      className="px-4 py-2 rounded-xl bg-[#2C443B] text-white font-semibold cursor-pointer"
                    >
                      + Tambah
                    </button>
                  </div>
                </div>

                {/* Delivery Zones */}
                <div className="rounded-[1.75rem] bg-white border border-[#EFE5DB] p-5 space-y-3">
                  <h3 className="font-editorial text-xl font-bold text-[#2C443B]">
                    Zon &amp; Caj Penghantaran (Delivery)
                  </h3>
                  <div className="space-y-2">
                    {draftSettings.deliveryZones.map((z) => (
                      <div
                        key={z.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FDFBF7] border border-[#EFE5DB]"
                      >
                        <span className="font-semibold text-[#2C443B]">
                          {z.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-bold">
                            {z.fee === 0 ? "PERCUMA" : formatRM(z.fee)}
                          </span>
                          {!z.isPickup && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraftSettings((prev) => ({
                                  ...prev,
                                  deliveryZones: prev.deliveryZones.filter(
                                    (x) => x.id !== z.id
                                  ),
                                }))
                              }
                              className="text-[#9E948F] hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newZoneName}
                      onChange={(e) => setNewZoneName(e.target.value)}
                      placeholder="Nama zon baharu (cth: Zon D · Kajang)"
                      className="flex-1 px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                    <input
                      type="number"
                      value={newZoneFee}
                      onChange={(e) => setNewZoneFee(e.target.value)}
                      placeholder="RM"
                      className="w-20 px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E6DCD1]"
                    />
                    <button
                      type="button"
                      onClick={addDeliveryZone}
                      className="px-4 py-2 rounded-xl bg-[#2C443B] text-white font-semibold cursor-pointer"
                    >
                      + Tambah
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Proof Zoom Modal */}
      {proofPreviewOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setProofPreviewOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full rounded-[2rem] bg-white p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono font-bold text-sm text-[#2C443B]">
                  Bukti Bayaran · {proofPreviewOrder.orderNo}
                </p>
                <p className="text-xs text-[#726965]">
                  {proofPreviewOrder.senderName} · Jumlah:{" "}
                  <strong>{formatRM(proofPreviewOrder.total)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProofPreviewOrder(null)}
                className="w-8 h-8 rounded-full bg-[#F6EFE6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {proofPreviewOrder.paymentProofUrl && (
              <img
                src={proofPreviewOrder.paymentProofUrl}
                alt="Bukti pembayaran"
                className="w-full max-h-[60vh] object-contain rounded-2xl border border-[#EFE5DB] bg-[#FDFBF7]"
              />
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  handleStatusChange(proofPreviewOrder.id, "paid");
                  setProofPreviewOrder(null);
                }}
                className="px-5 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
              >
                Sahkan Bayaran (Mark as Paid)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
