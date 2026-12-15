"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AuthVisual } from "@/components/auth/AuthVisual";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Mail, Lock, ArrowRight, Leaf } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) throw authError;
      router.replace("/");
      router.refresh();
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  } as const;
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
  } as const;

  return (
    <div className="min-h-screen flex bg-[#f3f0e5]">

      {/* ── LEFT: Visual Panel ── */}
      <div className="hidden lg:block lg:w-[45%] xl:w-1/2 h-screen sticky top-0">
        <AuthVisual
          heading="Welcome Back, Farmer 🌱"
          subheading="Protect your crops with intelligence. Log in to access smart agronomy tools and personalised crop insights."
        />
      </div>

      {/* ── RIGHT: Form Panel ── */}
      <div className="flex-1 h-screen overflow-y-auto flex items-center justify-center bg-[#f3f0e5] px-6 py-12">

        {/* Soft background orb */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-green-200/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-emerald-200/20 rounded-full blur-3xl pointer-events-none" />

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="relative w-full max-w-md z-10"
        >
          {/* Mobile logo (visible only when visual is hidden) */}
          <motion.div variants={itemVariants} className="flex items-center gap-2 mb-8 lg:hidden">
            <Leaf className="w-7 h-7 text-[#4CAF50]" />
            <span className="text-2xl font-extrabold text-[#1B5E20]" style={{ fontFamily: '"Segoe UI", sans-serif' }}>
              Kisan <span className="text-[#4CAF50]">Guide</span>
            </span>
          </motion.div>

          {/* Card */}
          <motion.div
            variants={itemVariants}
            className="rounded-[1.5rem] border border-[#d8d5c7] bg-[#fffdf6] p-8 shadow-[0_24px_70px_rgba(35,52,40,0.12)] md:p-10"
          >
            {/* Header */}
            <motion.div variants={itemVariants} className="mb-8">
              <h1
                className="mb-2 text-3xl text-[#21372b] md:text-4xl"
                style={{ fontFamily: '"Segoe UI", sans-serif', fontWeight: 800 }}
              >
                Sign In
              </h1>
              <p className="text-sm text-zinc-500">
                Don&apos;t have an account?{" "}
                <Link href="/signup" className="font-semibold text-[#b45d3c] hover:underline">
                  Create one free
                </Link>
              </p>
            </motion.div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <motion.div variants={itemVariants} className="space-y-1.5">
                <Label htmlFor="email" className="text-sm font-semibold text-zinc-600">Email Address</Label>
                <div
                  className={`relative rounded-xl transition-all duration-300 ${
                    focused === "email" ? "ring-2 ring-[#4CAF50]/40" : ""
                  }`}
                >
                  <Mail className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors duration-200 ${focused === "email" ? "text-[#4CAF50]" : "text-zinc-400"}`} />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    required
                    onFocus={() => setFocused("email")}
                    onBlur={() => setFocused(null)}
                    className="pl-10 h-12 rounded-xl border-zinc-200 bg-white/80 focus-visible:ring-0 focus-visible:border-[#4CAF50] transition-all duration-300 text-zinc-800 placeholder:text-zinc-400"
                  />
                </div>
              </motion.div>

              {/* Password */}
              <motion.div variants={itemVariants} className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <Label htmlFor="password" className="text-sm font-semibold text-zinc-600">Password</Label>
                  <Link href="/forgot-password" className="text-xs font-medium text-[#b45d3c] hover:underline">Forgot password?</Link>
                </div>
                <div
                  className={`relative rounded-xl transition-all duration-300 ${
                    focused === "password" ? "ring-2 ring-[#4CAF50]/40" : ""
                  }`}
                >
                  <Lock className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors duration-200 ${focused === "password" ? "text-[#4CAF50]" : "text-zinc-400"}`} />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    required
                    onFocus={() => setFocused("password")}
                    onBlur={() => setFocused(null)}
                    className="pl-10 pr-10 h-12 rounded-xl border-zinc-200 bg-white/80 focus-visible:ring-0 focus-visible:border-[#4CAF50] transition-all duration-300 text-zinc-800 placeholder:text-zinc-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#4CAF50] transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </motion.div>
              {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}

              {/* Submit */}
              <motion.div variants={itemVariants} className="pt-2">
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl font-bold text-white text-base relative overflow-hidden group
                    bg-[#244a37]
                    shadow-[0_8px_20px_rgba(36,74,55,0.2)]
                    hover:bg-[#315e45]
                    hover:scale-[1.02] transition-all duration-300 disabled:opacity-70"
                >
                  <span className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  {loading ? (
                    <span className="flex items-center gap-2 justify-center">
                      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      Signing in...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2 justify-center">
                      Sign In
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                    </span>
                  )}
                </Button>
              </motion.div>
            </form>

          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
