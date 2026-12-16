import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ClientLayout from "./ClientLayout";
import RegisterSW from "./pwa-registration";

// Inter (variable, Latin subset) committed in app/fonts (OFL-1.1, see
// Inter-OFL-LICENSE.txt; from @fontsource-variable/inter 5.3.2). Local file =
// no Google request at build or run time (a Google Fonts hiccup once failed a
// production build). Characters outside Latin (e.g. ₹) use the system fallback.
const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter-next",
  weight: "100 900",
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
