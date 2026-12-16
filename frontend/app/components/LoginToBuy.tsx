"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "../store/authStore";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./ui/Button";
import { loginHref } from "../utils/redirect";

/**
 * True once the auth state is known and nobody is signed in. Before the store
 * has hydrated this is false, so signed-in shoppers never see a flash of
 * "Login to buy".
 */
export function useLoggedOut(): boolean {
  const { isAuthenticated, isHydrated, user } = useAuthStore();
  return isHydrated && (!isAuthenticated || !user);
}

/** Shown instead of Add to cart / Buy now to visitors who are not signed in. */
export default function LoginToBuy({
  size = "md",
  variant = "primary",
  fullWidth = false,
  className = "",
}: {
  size?: ButtonSize;
  variant?: ButtonVariant;
  fullWidth?: boolean;
  className?: string;
}) {
  const pathname = usePathname() || "/";
  return (
    <Link href={loginHref(pathname)} className={buttonClasses({ variant, size, fullWidth, className })}>
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
      </svg>
      <span>Login to buy</span>
    </Link>
  );
}
