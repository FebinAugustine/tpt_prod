'use client';

import Link from "next/link";
import { buttonClasses } from "./components/ui/Button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md rounded-card border border-gray-200 bg-white p-8 text-center shadow-card">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
          <svg className="h-8 w-8 text-red-700" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 className="text-h2 font-bold text-gray-900">Something went wrong</h1>
        <p className="mt-3 text-gray-600">
          {error?.message || 'An unexpected error occurred while loading this page.'}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" onClick={() => reset()} className={buttonClasses({ variant: "primary" })}>
            Try again
          </button>
          <Link href="/" className={buttonClasses({ variant: "secondary" })}>
            Go to the store
          </Link>
        </div>
      </div>
    </main>
  );
}
