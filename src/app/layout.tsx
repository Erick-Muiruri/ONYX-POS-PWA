import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
// @ts-expect-error Next.js handles global CSS imports at build time.
import "./globals.css";
import { Providers } from "@/components/providers/Providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ONYX Beauty Shop Cyber — Inventory & POS",
  description: "Point of Sale & Inventory Management for ONYX Beauty Shop & Cyber",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ONYX POS",
  },
};

export const viewport: Viewport = {
  themeColor: "#eab308",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}