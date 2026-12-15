"use client";

import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Store } from "lucide-react";
import { useAuthStore } from "../store/authStore";

// Routes that belong to the admin area (all guarded by role === 'admin').
const ADMIN_PREFIXES = [
  "/admin",
  "/admin-dashboard",
  "/all-users",
  "/all-products",
  "/all-banners",
  "/all-categories",
];

// Routes where a floating button would get in the way of a task.
const HIDDEN_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/not-verified",
  "/cart",
  "/checkout",
  "/product/",
];

const matches = (path: string, prefixes: string[]) =>
  prefixes.some((p) => path === p || path.startsWith(p.endsWith("/") ? p : `${p}/`));

/**
 * Floating switch for admins: jumps between the admin area and the store.
 * UX convenience only; the backend's AdminGuard is the real security boundary.
 */
export default function AdminViewSwitch() {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuthStore();

  if (!isHydrated || !isAuthenticated || user?.role !== "admin") return null;
  if (matches(pathname, HIDDEN_PREFIXES)) return null;

  const inAdmin = matches(pathname, ADMIN_PREFIXES);
  const label = inAdmin ? "Store view" : "Admin";
  const Icon = inAdmin ? Store : LayoutDashboard;

  return (
    <button
      type="button"
      onClick={() => router.push(inAdmin ? "/user-dashboard" : "/admin-dashboard")}
      aria-label={inAdmin ? "Switch to store view" : "Switch to admin dashboard"}
      className="fixed right-4 bottom-20 lg:right-8 lg:bottom-8 z-[60] inline-flex items-center gap-2 rounded-full bg-gray-900 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-gray-900/25 transition hover:bg-gray-800 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:scale-95"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
      {label}
    </button>
  );
}
