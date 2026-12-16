"use client";

import { useAuthStore } from "../store/authStore";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar";

export default function SettingsPage() {
  const { isAuthenticated, isHydrated } = useAuthStore();
  const router = useRouter();

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-900 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500 mx-auto mb-4"></div>
          <p>Checking authentication...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    router.push("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="container mx-auto px-4 xl:px-12 2xl:px-16 py-8">
        <h1 className="text-h1 font-bold text-gray-900 mb-8">Settings</h1>
        <div className="bg-white border border-gray-300 rounded-card p-6">
          <p className="text-gray-600">Settings page content will be implemented soon.</p>
        </div>
      </div>
    </div>
  );
}
