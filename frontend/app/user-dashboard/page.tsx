"use client";

import { useEffect } from "react";
import { useAuthStore } from "../store/authStore";
import { useRouter } from "next/navigation";
import StoreHome from "../components/StoreHome";

/** Signed-in home for approved accounts (login lands here). Same store as "/". */
export default function UserDashboard() {
  const { user, isAuthenticated, isHydrated } = useAuthStore();
  const router = useRouter();

  // Handle redirects in useEffect to avoid render cycle issues
  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push("/login");
      return;
    }

    if (!user.isVerified && user.role !== 'admin') {
      router.push("/not-verified");
      return;
    }
  }, [isHydrated, isAuthenticated, user, router]);

  // Don't render dashboard if redirecting
  if (!isAuthenticated || !user || (!user.isVerified && user.role !== 'admin')) {
    return null;
  }

  return <StoreHome isVerified={user.isVerified} />;
}
