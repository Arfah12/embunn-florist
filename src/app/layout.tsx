import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { CartDrawer } from "@/components/CartDrawer";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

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
    <html lang="ms" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="antialiased selection:bg-[#FCEBF0] selection:text-[#2C443B]">
        <StoreProvider>
          {children}
          <CartDrawer />
        </StoreProvider>
      </body>
    </html>
  );
}
