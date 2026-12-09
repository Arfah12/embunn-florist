import type { Metadata } from "next";
// @ts-ignore Next.js processes global CSS imports at build time.
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { CartDrawer } from "@/components/CartDrawer";

export const metadata: Metadata = {
  title: "EmbunnFlorist — Jambangan Segar Bak Embun Pagi",
  description:
    "Butik bunga moden EmbunnFlorist: Fresh Flower, Koleksi Convo & Add-On comel. Tempah terus tanpa login — pilih warna wrapping, belon, bayar QR atau Walk-In.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ms">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased selection:bg-[#FCEBF0] selection:text-[#2C443B]">
        <StoreProvider>
          {children}
          <CartDrawer />
        </StoreProvider>
      </body>
    </html>
  );
}