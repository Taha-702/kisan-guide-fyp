"use client";

import { motion, Variants } from "framer-motion";
import { Container } from "../layout/Container";
import { CATEGORIES } from "@/data/categories";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import Image from "next/image";
import { Bug, Leaf, ShieldAlert, Sprout, Sun, TrendingUp } from "lucide-react";

const CATEGORY_ICONS: Record<string, typeof Leaf> = {
  Bug,
  Leaf,
  ShieldAlert,
  Sprout,
  Sun,
  TrendingUp,
};

export function Categories() {
  const { ref, controls, variants } = useScrollReveal();

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
      },
    },
  };

  return (
    <section
      id="categories"
      className="section-padding  bg-gradient-to-l from-primary/5 to-transparent min-h-screen flex items-center"
    >
      <Container>
        {/* Heading */}
        <motion.div
          ref={ref}
          initial="hidden"
          animate={controls}
          variants={variants}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2
            className="text-3xl md:text-4xl text-black mb-4"
            style={{ fontFamily: '"Segoe UI", sans-serif', fontWeight: 800 }}
          >
            Explore Crop <span className="text-[#4CAF50]">Solutions</span>
          </h2>
          <p className="text-lg text-black-800/70">
            Discover smart protection solutions tailored for modern agriculture
            and healthier crop yields.
          </p>
        </motion.div>

        {/* Categories Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate={controls}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category.icon] || Leaf;

            return (
              <motion.div key={category.id} variants={variants}>
                <div className="group relative h-[280px] rounded-2xl overflow-hidden cursor-pointer">

                  {/* Background Image */}
                  <div className="absolute inset-0">
                    <Image
                      src={category.image}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover object-center brightness-90 transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>

                  {/* Dark Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

                  {/* Glass Content */}
                  <div className="relative z-10 flex h-full flex-col justify-end p-3 sm:p-4">
                    <div className="flex items-center gap-3 rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-md transition-all duration-300 group-hover:bg-white/20 sm:gap-4 sm:p-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-500/20 text-green-300">
                        <Icon size={24} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="mb-0.5 text-base font-semibold text-white sm:text-lg">
                          {category.name}
                        </h3>
                        <p className="line-clamp-2 text-xs leading-snug text-white/80 sm:text-sm">
                          {category.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Hover Glow */}
                  <div className="absolute inset-0 rounded-2xl ring-1 ring-transparent group-hover:ring-green-400/40 transition-all duration-300" />
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </Container>
    </section>
  );
}