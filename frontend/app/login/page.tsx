"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { validateEmail, validatePassword, ValidationError } from "../utils/validation";
import { useAuthStore } from "../store/authStore";
import { safeNextPath } from "../utils/redirect";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

// "?next=/product/â€¦" from "Login to buy"; only same-site paths are honoured.
function nextPath(): string | null {
  if (typeof window === "undefined") return null;
  return safeNextPath(new URLSearchParams(window.location.search).get("next"));
}
export default function Login() {
  const router = useRouter();
  const { login, isLoading, error, clearError, isAuthenticated, isHydrated, user } = useAuthStore();

  // All useState hooks MUST be called before any conditional returns
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [showPassword, setShowPassword] = useState(false);

  // Handle authenticated user redirect in useEffect to avoid render cycle issues
  useEffect(() => {
    if (!isHydrated) return;

    if (isAuthenticated && user) {
      if (user.role === 'admin') {
        router.push("/admin-dashboard");
      } else if (user.isVerified) {
        router.push(nextPath() ?? "/user-dashboard");
      } else {
        router.push("/not-verified");
      }
    }
  }, [isHydrated, isAuthenticated, user, router]);

  // Don't render the form if authenticated (will be handled by useEffect redirect)
  if (isAuthenticated && user) {
    return null;
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    // Clear error for the field being edited
    if (type !== "checkbox") {
      setErrors((prev) => prev.filter((err) => err.field !== name));
    }
    
    // Clear global error
    if (error) {
      clearError();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    const validationErrors: ValidationError[] = [];
    
    const emailError = validateEmail(formData.email);
    if (emailError) validationErrors.push(emailError);
    
    const passwordError = validatePassword(formData.password);
    if (passwordError) validationErrors.push(passwordError);

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    // Form is valid - handle login logic here
    const success = await login(formData.email, formData.password);
    
    if (success) {
      // Get the updated user from store after login
      const loggedInUser = useAuthStore.getState().user;
      if (loggedInUser?.role === 'admin') {
        router.push("/admin-dashboard");
      } else if (loggedInUser?.isVerified) {
        router.push(nextPath() ?? "/user-dashboard");
      } else {
        router.push("/not-verified");
      }
    }
  };

  const getFieldError = (fieldName: string): string | null => {
    const error = errors.find((err) => err.field === fieldName);
    return error ? error.message : null;
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">

        {/* Login Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative z-10 w-full max-w-md px-6 mt-10 mb-10"
        >
          <div className="bg-white border border-gray-300 rounded-card shadow-card p-8">
            {/* Header Section */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
              className="text-center mb-8"
            >
              <h1 className="text-h1 font-bold text-gray-900 mb-2 tracking-tight">
                Welcome Back
              </h1>
              <p className="text-gray-600">Sign in to continue your fitness journey</p>
            </motion.div>

            {/* Login Form */}
            <motion.form
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              onSubmit={handleSubmit}
              className="space-y-6"
            >
              {/* Email Input */}
              <div className="space-y-2">
                <label htmlFor="email" className="block text-sm font-medium text-gray-900">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="john@example.com"
                  className={`w-full px-4 py-3 rounded-xl bg-white border transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-brand-600 ${
 getFieldError("email")
 ? "border-red-500 focus:border-red-500"
 : "border-gray-300 focus:border-brand-600"
 }`}
                />
                {getFieldError("email") && (
                  <p className="text-sm text-red-700 flex items-center gap-1">
                    <span className="text-lg">⚠️</span>
                    {getFieldError("email")}
                  </p>
                )}
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <label htmlFor="password" className="block text-sm font-medium text-gray-900">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="••••••••"
                    className={`w-full px-4 py-3 rounded-xl bg-white border transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-brand-600 pr-12 ${
 getFieldError("password")
 ? "border-red-500 focus:border-red-500"
 : "border-gray-300 focus:border-brand-600"
 }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L19.656 19.656M9.878 9.878L19.656 3M3 19.656L9.878 12.778"
                        />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                    )}
                  </button>
                </div>
                {getFieldError("password") && (
                  <p className="text-sm text-red-700 flex items-center gap-1">
                    <span className="text-lg">⚠️</span>
                    {getFieldError("password")}
                  </p>
                )}
              </div>

              {/* Forgot Password */}
              <div className="text-right">
                <Link
                  href="/forgot-password"
                  className="text-sm text-brand-700 hover:text-brand-800 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                  <p className="text-sm text-red-700 flex items-center gap-2">
                    <span className="text-lg">⚠️</span>
                    {error}
                  </p>
                </div>
              )}

              {/* Login Button */}
              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={isLoading}
                className="w-full px-6 py-4 font-semibold text-white transition-all duration-300 bg-linear-to-r from-brand-700 to-brand-800 rounded-card hover:from-brand-800 hover:to-brand-900 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 focus:ring-offset-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-gray-900" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </motion.button>
            </motion.form>

            {/* Register Link */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="mt-6 text-center"
            >
              <p className="text-gray-600">
                Don't have an account?{" "}
                <Link
                  href="/register"
                  className="text-brand-700 hover:text-brand-800 font-medium transition-colors"
                >
                  Create Account
                </Link>
              </p>
            </motion.div>
          </div>
        </motion.div>
      </div>
      <Footer />
    </>
  );
}
