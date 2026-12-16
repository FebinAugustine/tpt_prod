import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ClientLayout from "./ClientLayout";
import RegisterSW from "./pwa-registration";

// Self-hosted by next/font (no request to Google at runtime, no layout shift).
const inter = Inter({
  variable: "--font-inter-next",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">
        <ClientLayout>{children}</ClientLayout>
        <RegisterSW />
      </body>
    </html>
  );
}

export const viewport = {
  themeColor: "#111827", // matches the navbar
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "The Power Trainer - Premium Protein Supplements",
  description: "Your Ultimate Fitness Companion - Premium protein supplements and fitness products",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "The Power Trainer",
  },
  icons: {
    icon: [{ url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" }],
  },
};
