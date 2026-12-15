"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle, Leaf, Mail } from "lucide-react";
import { AuthVisual } from "@/components/auth/AuthVisual";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();

    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) throw resetError;
      setSent(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to send a password reset email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:block lg:w-[45%] xl:w-1/2 h-screen sticky top-0">
        <AuthVisual
          heading="Reset Your Password"
          subheading="We'll send a secure link to the email address associated with your account."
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

          {sent ? (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <CheckCircle className="h-12 w-12 text-[#4CAF50]" />
              <h1 className="text-2xl font-extrabold text-[#1B5E20]">Check your email</h1>
              <p className="text-sm text-zinc-600">
                If an account exists for that address, Supabase will send a password reset link.
              </p>
              <Link href="/login" className="mt-2 text-sm font-semibold text-[#2E7D32] hover:underline">
                Return to sign in
              </Link>
            </div>
          ) : (
            <>
              <Link href="/login" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-zinc-500 hover:text-[#1B5E20]">
                <ArrowLeft className="h-4 w-4" />
                Back to sign in
              </Link>
              <h1 className="mb-2 text-2xl font-extrabold text-[#1B5E20] md:text-3xl">Forgot your password?</h1>
              <p className="mb-7 text-sm text-zinc-500">Enter your account email and we’ll send you a reset link.</p>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-sm font-semibold text-zinc-600">Email address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      className="h-12 rounded-xl border-zinc-200 bg-white pl-10 text-zinc-800"
                    />
                  </div>
                </div>
                {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
                <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl bg-gradient-to-r from-[#2E7D32] to-[#4CAF50] font-bold text-white disabled:opacity-70">
                  {loading ? "Sending reset link..." : "Send reset link"}
                </Button>
              </form>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
