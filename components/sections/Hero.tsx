"use client";

import { motion, Variants } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Container } from "../layout/Container";
import {
  ArrowRight,
  Bot,
  Leaf,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sprout,
} from "lucide-react";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";


export function Hero() {
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let supabase: ReturnType<typeof createClient>;
    try {
      supabase = createClient();
    } catch (error) {
      console.error("Could not load the signed-in user's name:", error);
      return;
    }

    const updateUsername = (user: { email?: string; user_metadata?: Record<string, unknown> } | null) => {
      const fullName = user?.user_metadata?.full_name;
      const emailName = user?.email?.split("@")[0];
      const name = typeof fullName === "string" && fullName.trim()
        ? fullName.trim().split(/\s+/)[0]
        : emailName;
      if (active) setUsername(name || null);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      updateUsername(session?.user ?? null);
    });

    void supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        updateUsername(data.session?.user ?? null);
      })
      .catch((error: unknown) => {
        console.error("Could not read the user's session for the home greeting:", error);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } },
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-green-50 via-white to-green-100/80 pt-28 pb-16 lg:pt-32 lg:pb-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-agriculture-pattern opacity-30" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-green-200/50 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-emerald-100/70 blur-3xl" />
      <Container className="relative z-10">
        <div className="grid items-center gap-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col items-start text-left"
          >
            <motion.div variants={itemVariants} className="mb-6 inline-flex items-center gap-2 rounded-full border border-green-800/10 bg-white/75 px-4 py-2 text-sm font-semibold text-[#1B5E20] shadow-sm">
              <Sprout size={17} />
              <span>Practical support for Pakistani farmers</span>
            </motion.div>

            {username && (
              <motion.p variants={itemVariants} className="mb-3 text-xl font-bold text-[#1B5E20]">
                Hello, {username}!
              </motion.p>
            )}

            <motion.h1
              variants={itemVariants}
              className="mb-6 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-[#102815] sm:text-5xl md:text-6xl lg:text-[4.25rem]"
            >
              Grow healthier crops with{" "}
              <span className="text-[#388E3C]">guidance you can trust.</span>
            </motion.h1>

            <motion.p variants={itemVariants} className="mb-9 max-w-xl text-lg leading-relaxed text-foreground/70 md:text-xl">
              Get practical crop-care advice, explore protection products, and find nearby agricultural support—all in one place with Kisan Guide.
            </motion.p>

            <motion.div variants={itemVariants} className="flex w-full flex-col gap-4 sm:w-auto sm:flex-row">
              <Button
                size="lg"
                className="group relative h-14 overflow-hidden rounded-full bg-gradient-to-r from-[#2E7D32] via-[#43A047] to-[#66BB6A] px-9 text-base font-bold text-white shadow-[0_6px_30px_rgba(76,175,80,0.35)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_10px_40px_rgba(76,175,80,0.5)]"
              >
                <span className="relative z-10 flex items-center">
                  Explore Products
                  <ArrowRight className="ml-2 h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" />
                </span>
              </Button>

              <Button
                size="lg"
                variant="outline"
                className="group h-14 rounded-full border-[1.5px] border-[#4CAF50]/40 bg-white/70 px-9 text-base font-semibold text-[#1B5E20] transition-all duration-300 hover:scale-[1.03] hover:border-[#4CAF50] hover:bg-[#4CAF50]/10 hover:shadow-[0_8px_25px_rgba(76,175,80,0.18)]"
              >
                <span className="flex items-center">
                  View Categories
                  <ArrowRight className="ml-2 h-4 w-4 opacity-60 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100" />
                </span>
              </Button>
            </motion.div>

            <motion.div variants={itemVariants} className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-[#315D38]">
              <span className="inline-flex items-center gap-2"><Bot size={17} className="text-[#43A047]" /> Crop advice</span>
              <span className="inline-flex items-center gap-2"><ShoppingBag size={16} className="text-[#43A047]" /> Farm products</span>
              <span className="inline-flex items-center gap-2"><MapPin size={16} className="text-[#43A047]" /> Nearby help</span>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.25, ease: "easeOut" }}
            className="relative mx-auto w-full max-w-[540px] py-6 sm:py-8"
          >
            <div aria-hidden="true" className="absolute inset-8 rounded-[3rem] bg-gradient-to-br from-green-200/80 via-emerald-100/70 to-lime-100/80 blur-2xl" />
            <div aria-hidden="true" className="absolute -right-2 top-10 h-24 w-24 rounded-full border border-dashed border-green-700/20 sm:-right-5" />
            <div className="absolute -right-1 top-4 z-20 hidden items-center gap-3 rounded-2xl border border-green-900/5 bg-white px-4 py-3 shadow-[0_12px_30px_rgba(27,94,32,0.12)] sm:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-[#2E7D32]">
                <ShieldCheck size={21} />
              </span>
              <span className="text-left">
                <span className="block text-xs font-bold text-[#1B5E20]">Here for your farm</span>
                <span className="block text-[11px] text-foreground/60">Advice, products & support</span>
              </span>
            </div>

            <div className="relative rounded-[2rem] border border-white/80 bg-white/80 p-4 shadow-[0_28px_80px_rgba(27,94,32,0.16)] backdrop-blur-xl sm:p-5">
              <div className="flex items-center justify-between px-1 pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4CAF50] to-[#1B5E20] text-white shadow-md shadow-green-900/15">
                    <Sprout size={22} />
                  </span>
                  <span className="text-left">
                    <span className="block text-sm font-extrabold text-[#173D20]">Kisan Guide</span>
                    <span className="block text-[11px] font-medium text-foreground/55">Your farming companion</span>
                  </span>
                </div>
                <span className="rounded-full bg-green-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-green-800">Farm toolkit</span>
              </div>

              <div className="relative isolate overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#174D28] via-[#23743A] to-[#3E9B50] p-6 text-white sm:p-7">
                <div aria-hidden="true" className="absolute -right-10 -top-12 h-48 w-48 rounded-full border border-white/10" />
                <div aria-hidden="true" className="absolute -right-2 -top-4 h-32 w-32 rounded-full border border-white/10" />
                <div aria-hidden="true" className="absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-lime-300/10 blur-2xl" />
                <div className="relative max-w-[300px] text-left">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-green-50">
                    <span className="h-1.5 w-1.5 rounded-full bg-lime-300" />
                    Support for every growing season
                  </span>
                  <h2 className="mt-4 text-2xl font-extrabold leading-tight sm:text-3xl">A little guidance can help your farm thrive.</h2>
                  <p className="mt-3 text-sm leading-relaxed text-green-50/80">Find the right next step for your crops, products, and farm care.</p>
                </div>
                <Leaf aria-hidden="true" size={116} strokeWidth={1} className="absolute -bottom-5 -right-4 -rotate-12 text-white/10" />
                <div aria-hidden="true" className="absolute bottom-5 right-24 h-2 w-2 rounded-full bg-lime-200/80" />
                <div aria-hidden="true" className="absolute bottom-10 right-16 h-1.5 w-1.5 rounded-full bg-white/50" />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-4 sm:gap-3">
                <div className="rounded-2xl border border-green-900/5 bg-[#F5FAF5] px-2 py-3 text-center sm:px-3">
                  <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-green-100 text-[#2E7D32]"><MessageCircle size={18} /></span>
                  <span className="mt-2 block text-[11px] font-bold leading-tight text-[#234B2B] sm:text-xs">Ask a question</span>
                </div>
                <div className="rounded-2xl border border-green-900/5 bg-[#F5FAF5] px-2 py-3 text-center sm:px-3">
                  <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><ShoppingBag size={18} /></span>
                  <span className="mt-2 block text-[11px] font-bold leading-tight text-[#234B2B] sm:text-xs">Explore products</span>
                </div>
                <div className="rounded-2xl border border-green-900/5 bg-[#F5FAF5] px-2 py-3 text-center sm:px-3">
                  <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700"><MapPin size={18} /></span>
                  <span className="mt-2 block text-[11px] font-bold leading-tight text-[#234B2B] sm:text-xs">Find nearby help</span>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-1 left-0 z-20 flex items-center gap-3 rounded-2xl border border-green-900/5 bg-white px-4 py-3 shadow-[0_12px_30px_rgba(27,94,32,0.12)] sm:-left-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <Leaf size={20} />
              </span>
              <span className="text-left">
                <span className="block text-xs font-bold text-[#1B5E20]">Made for real farm needs</span>
                <span className="block text-[11px] text-foreground/60">Simple tools, all in one place</span>
              </span>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
