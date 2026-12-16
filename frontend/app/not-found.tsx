import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "./components/ui/Logo";
import { buttonClasses } from "./components/ui/Button";

export const metadata: Metadata = {
  title: "Page not found - The Power Trainer",
  description: "The page you are looking for does not exist.",
};

// Rendered inside the root layout (fonts, global styles) — no <html>/<body> here.
export default function NotFoundPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md rounded-card border border-gray-200 bg-white p-8 text-center shadow-card">
        <LogoMark className="mx-auto mb-6 h-14 w-14" />
        <p className="text-sm font-semibold text-brand-700">404</p>
        <h1 className="mt-1 text-h2 font-bold text-gray-900">Page not found</h1>
        <p className="mt-3 text-gray-600">
          The page you are looking for doesn&apos;t exist or may have been moved.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/" className={buttonClasses({ variant: "primary" })}>
            Go to the store
          </Link>
          <Link href="/search" className={buttonClasses({ variant: "secondary" })}>
            Search products
          </Link>
        </div>
      </div>
    </main>
  );
}
