import { useState } from "react";
import { useAuth } from "../lib/AuthContext";
import { motion, AnimatePresence } from "motion/react";
import { Package, ShieldCheck } from "lucide-react";

export default function Login() {
  const { loginWithGoogle, logout, error: authError } = useAuth();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const error = localError || authError;

  const handleLogin = async () => {
    if (isLoggingIn) return;
    setIsLoggingIn(true);
    setLocalError(null);
    try {
      await loginWithGoogle();
    } catch (e: any) {
      console.error("Login failed:", e);
      if (e.code !== "auth/cancelled-popup-request") {
        setLocalError(e.message || "Authenticaton failed. Ensure popups are allowed.");
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleResetSession = async () => {
    try {
      await logout();
      setLocalError("Session cleared. Please try signing in again.");
    } catch (e) {
      setLocalError("Reset failed. Try clearing browser cache.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center overflow-hidden relative">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500 rounded-full blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-8 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl relative z-10"
      >
        <div className="text-center mb-10">
          <div className="inline-flex p-4 rounded-2xl bg-indigo-500/10 mb-6">
            <Package className="w-12 h-12 text-indigo-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2 font-sans tracking-tight">Smart Supply Chain</h1>
          <p className="text-slate-400">AI-optimized logistics & risk management</p>
        </div>

        <div className="space-y-4">
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-xs text-center mb-4 overflow-hidden"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>
          
          <button
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="w-full h-12 bg-white text-slate-900 rounded-lg flex items-center justify-center gap-3 font-semibold hover:bg-slate-100 transition-all shadow-lg active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoggingIn ? (
              <div className="w-5 h-5 border-2 border-slate-900/20 border-t-slate-900 rounded-full animate-spin" />
            ) : (
              <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
            )}
            {isLoggingIn ? "Signing in..." : "Sign in with Google"}
          </button>
          
          <div className="relative py-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-800"></span>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-slate-900 px-2 text-slate-500">Corporate Single Sign-On</span>
            </div>
          </div>

          <div className="text-center pt-2">
            <button 
              onClick={handleResetSession}
              className="text-[10px] text-slate-600 hover:text-indigo-400 underline transition-colors"
            >
              Stuck? Clear auth session and retry
            </button>
            <p className="text-xs text-slate-500 flex items-center justify-center gap-1 mt-4">
              <ShieldCheck size={14} className="text-emerald-500" />
              Secure Enterprise Environment
            </p>
          </div>
        </div>
      </motion.div>

      <div className="absolute bottom-6 text-slate-600 text-xs">
        © 2026 Smart Supply Chain Optimizer. All rights reserved.
      </div>
    </div>
  );
}
