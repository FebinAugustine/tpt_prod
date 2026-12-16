"use client";

import { useAuthStore } from "./store/authStore";
import StoreHome from "./components/StoreHome";

/**
 * Public storefront. Visitors and signed-in users see the same store; approved
 * (verified) accounts additionally see trainer prices. Sign-in and the admin
 * approval flow (/login → /not-verified) are unchanged.
 */
export default function Home() {
  const { user } = useAuthStore();
  return <StoreHome isVerified={!!user?.isVerified} />;
}
