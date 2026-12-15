"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle, Leaf, Lock } from "lucide-react";
import { AuthVisual } from "@/components/auth/AuthVisual";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setUpdated(true);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to update your password.";
      setError(message.toLowerCase().includes("session")
        ? "This reset link is invalid or expired. Request a new password reset email."
        : message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:block lg:w-[45%] xl:w-1/2 h-screen sticky top-0">
        <AuthVisual
          heading="Choose a New Password"
          subheading="Set a strong password to secure your Kisan Guide account."
        />
      </div>
      <div className="flex-1 min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-3xl border border-white/60 bg-white/80 p-8 shadow-2xl shadow-green-900/10 md:p-10"
        >
          <Link href="/" className="mb-8 inline-flex items-center gap-2 lg:hidden">
            <Leaf className="h-7 w-7 text-[#4CAF50]" />
            <span className="text-2xl font-extrabold text-[#1B5E20]">Kisan <span className="text-[#4CAF50]">Guide</span></span>
          </Link>

          {updated ? (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <CheckCircle className="h-12 w-12 text-[#4CAF50]" />
              <h1 className="text-2xl font-extrabold text-[#1B5E20]">Password updated</h1>
              <p className="text-sm text-zinc-600">Your new password is ready to use.</p>
              <Link href="/" className="mt-2 text-sm font-semibold text-[#2E7D32] hover:underline">
                Continue to Kisan Guide
              </Link>
            </div>
          ) : (
            <>
              <Link href="/login" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-zinc-500 hover:text-[#1B5E20]">
                <ArrowLeft className="h-4 w-4" />
                Back to sign in
              </Link>
              <h1 className="mb-2 text-2xl font-extrabold text-[#1B5E20] md:text-3xl">Set a new password</h1>
              <p className="mb-7 text-sm text-zinc-500">Choose a password with at least 8 characters.</p>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-sm font-semibold text-zinc-600">New password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="h-12 rounded-xl border-zinc-200 bg-white pl-10 text-zinc-800" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword" className="text-sm font-semibold text-zinc-600">Confirm password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <Input id="confirmPassword" name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" className="h-12 rounded-xl border-zinc-200 bg-white pl-10 text-zinc-800" />
                  </div>
                </div>
                {error && (
                  <div role="alert" className="space-y-1 text-sm font-medium text-red-600">
                    <p>{error}</p>
                    {error.includes("expired") && <Link href="/forgot-password" className="underline">Request a new reset link</Link>}
                  </div>
                )}
                <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl bg-gradient-to-r from-[#2E7D32] to-[#4CAF50] font-bold text-white disabled:opacity-70">
                  {loading ? "Updating password..." : "Update password"}
                </Button>
              </form>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
