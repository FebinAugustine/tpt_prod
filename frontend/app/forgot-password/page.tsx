"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { validateEmail, ValidationError } from "../utils/validation";
import { authApi } from "../services/authApi";
import { useAuthStore } from "../store/authStore";

export default function ForgotPassword() {
  const router = useRouter();
  const { isAuthenticated, isHydrated, user } = useAuthStore();
  // All hooks before any early return (React error #310 otherwise).
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Signed-in users don't need this page: send them to their home.
  useEffect(() => {
    if (!isHydrated || !isAuthenticated || !user) return;
    if (user.role === 'admin') router.push("/admin-dashboard");
    else if (user.isVerified) router.push("/user-dashboard");
    else router.push("/not-verified");
  }, [isHydrated, isAuthenticated, user, router]);

  // Show a loading state while the store is being hydrated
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

  // Redirecting (see effect above)
  if (isAuthenticated && user) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate email
    const validationErrors: ValidationError[] = [];
    const emailError = validateEmail(email);
    if (emailError) validationErrors.push(emailError);

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await authApi.forgotPassword(email);
      
      if (response.success) {
        setSuccess("Password reset email sent successfully! Please check your email inbox (including spam folder) for the reset link.");
        setEmail("");
      } else {
        setError(response.error || "Failed to send reset link");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (errors.length > 0) {
      setErrors([]);
    }
    if (error) {
      setError(null);
    }
    if (success) {
      setSuccess(null);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100"> 
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white border border-gray-300 rounded-card shadow-card p-8 w-full max-w-md"
        >
            <div className="text-center mb-8">
                <h1 className="text-h1 font-bold text-gray-900 mb-2 tracking-tight">
                    Forgot Password
                </h1>
                <p className="text-gray-600">Enter your email to reset your password</p>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-600">
                        Email Address
                    </label>    
                    <input 
                      type="email" 
                      id="email" 
                      value={email}
                      onChange={handleEmailChange}
                      className={`w-full px-4 py-3 mt-1 bg-gray-50 border ${errors.length > 0 ? 'border-red-500' : 'border-gray-300'} rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-600`}
                      placeholder="john@example.com"
                    />
                    {errors.map((err) => (
                      <p key={err.field} className="text-sm text-red-700 mt-1">
                        ⚠️ {err.message}
                      </p>
                    ))}
                </div>

                {error && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                    <p className="text-sm text-red-700 flex items-center gap-2">
                      <span className="text-lg">⚠️</span>
                      {error}
                    </p>
                  </div>
                )}

                {success && (
                  <div className="p-4 bg-green-500/10 border border-green-500/50 rounded-xl">
                    <p className="text-sm text-green-400 flex items-center gap-2">
                      <span className="text-lg">✅</span>
                      {success}
                    </p>
                  </div>
                )}

                <button 
                  type="submit" 
                  disabled={isLoading}
                  className="w-full px-4 py-3 font-semibold text-white transition-all duration-300 bg-linear-to-r from-brand-700 to-brand-800 rounded-lg hover:from-brand-800 hover:to-brand-900 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2 focus:ring-offset-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-gray-900" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Sending...
                    </>
                  ) : (
                    'Send Reset Link'
                  )}
                </button>
            </form>
        </motion.div>
    </div>
  )
}
