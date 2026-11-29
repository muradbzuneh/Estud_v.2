 "use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import {
  ArrowRight,
  GraduationCap,
  ShoppingBag,
} from "lucide-react";

import { useLanguage } from "./language-context";
import { HeroShowcase } from "./hero-showcase";

interface HeroSectionProps {
  onSelectCategory?: (category: string) => void;
}

const containerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const itemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 18,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export function HeroSection({
  onSelectCategory,
}: HeroSectionProps) {
  const { t } = useLanguage();

  const scrollToProducts = (
    e: React.MouseEvent<HTMLAnchorElement>,
    category?: string
  ) => {
    e.preventDefault();

    if (category && onSelectCategory) {
      onSelectCategory(category);
    }

    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <section className="relative isolate min-h-[520px] overflow-hidden bg-[#081C44] text-white sm:min-h-[560px] lg:min-h-[580px]">
      {/* 60% Visible School Supplies Imagery across all devices with transparent text depth */}
      <div className="absolute inset-0 -z-20 overflow-hidden">
        {/* Desktop stationery background */}
        <Image
          src="/images/hero.jpg"
          alt="Estud Student Marketplace Campus Background"
          fill
          priority
          sizes="100vw"
          className="hidden md:block object-cover object-center"
        />

        {/* Mobile stationery background */}
        <Image
          src="/images/2.jpg"
          alt="Estud Student Marketplace Campus Background"
          fill
          priority
          sizes="100vw"
          className="block md:hidden object-cover object-center"
        />
      </div>

      {/* 30% Structural Depth overlay: Deep Royal Navy gradient */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#07193D]/88 via-[#0A2458]/72 to-[#051330]/55 pointer-events-none" />

      {/* 10% Subtle Signature Orange Accent Ribbon */}
      <div className="pointer-events-none absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-[#F97316] via-[#FB923C] to-transparent opacity-95" />

      {/* Main content */}
      <div className="mx-auto flex min-h-[520px] max-w-7xl items-center px-5 py-12 sm:min-h-[560px] sm:px-8 lg:min-h-[580px] lg:px-10 lg:py-16">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">

          {/* Left Column: Clean Typography & Actions */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="relative z-10 mx-auto w-full max-w-2xl text-center lg:col-span-6 lg:mx-0 lg:text-left"
          >
            {/* Minimalist verification pill */}
            <motion.div
              variants={itemVariants}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white/95 backdrop-blur-sm shadow-xs"
            >
              <GraduationCap className="h-4 w-4 text-[#FB923C]" />
              <span>{t("hero.badge")}</span>
            </motion.div>

            {/* Heading */}
            <motion.h1
              variants={itemVariants}
              className="text-3xl font-extrabold leading-[1.12] tracking-[-0.035em] sm:text-5xl lg:text-[3.25rem] xl:text-[3.6rem]"
            >
              <span className="block">
                {t("hero.title1")}
              </span>

              <span className="block">
                {t("hero.title2")}
              </span>

              {/* 10% Signature Orange Focal Accent */}
              <span className="block text-[#FB923C]">
                {t("hero.title3")}
              </span>
            </motion.h1>

            {/* Description */}
            <motion.p
              variants={itemVariants}
              className="mx-auto mt-5 max-w-lg text-sm leading-6 text-slate-200 sm:text-base sm:leading-7 lg:mx-0 font-normal"
            >
              {t("hero.subtitle")}
            </motion.p>

            {/* Actions */}
            <motion.div
              variants={itemVariants}
              className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start"
            >
              <a
                href="#products"
                onClick={scrollToProducts}
                className="group inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] px-7 text-sm font-bold text-white shadow-lg shadow-orange-500/30 transition-all hover:scale-[1.02] active:scale-[0.98] sm:w-auto cursor-pointer"
              >
                {t("hero.btnExplore")}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>

              <Link
                href="/sell"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 hover:bg-white/15 px-7 text-sm font-semibold text-white backdrop-blur-md transition-all hover:scale-[1.02] active:scale-[0.98] sm:w-auto"
              >
                <ShoppingBag className="h-4 w-4 text-[#FB923C]" />
                {t("hero.btnSell")}
              </Link>
            </motion.div>
          </motion.div>

          {/* Right Column: Interactive Campus Hero Showcase Carousel */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="relative z-10 w-full lg:col-span-6"
          >
            <HeroShowcase />
          </motion.div>
        </div>
      </div>

      {/* Bottom seamless transition into Category Dock */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#F5F7FB] dark:from-twilight-900 to-transparent"
      />
    </section>
  );
}
