"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { ArrowRight, ShoppingBag, ShieldCheck, Percent, Users } from "lucide-react";
import { useLanguage } from "./language-context";

interface HeroSectionProps {
  onSelectCategory?: (category: string) => void;
}

const containerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } },
};

export function HeroSection({ onSelectCategory }: HeroSectionProps) {
  const { t } = useLanguage();

  const scrollToProducts = (e: React.MouseEvent<HTMLAnchorElement>, category?: string) => {
    e.preventDefault();
    if (category && onSelectCategory) onSelectCategory(category);
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="relative isolate min-h-[520px] overflow-hidden bg-[#07152B] text-white sm:min-h-[560px] lg:min-h-[580px]">
      {/* Background images */}
      <div className="absolute inset-0 -z-20 overflow-hidden">
        <Image
          src="/images/hero.jpg"
          alt="Bekise Student Marketplace"
          fill
          priority
          sizes="100vw"
          className="hidden md:block object-cover object-center"
        />
        <Image
          src="/images/2.jpg"
          alt="Bekise Student Marketplace"
          fill
          priority
          sizes="100vw"
          className="block md:hidden object-cover object-center"
        />
      </div>

      {/* Navy overlay */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#07152B]/90 via-[#07152B]/70 to-[#07152B]/40 pointer-events-none" />

      {/* Orange accent line */}
      <div className="pointer-events-none absolute left-0 top-0 h-1 w-full bg-[#F97316]" />

      {/* Content */}
      <div className="mx-auto flex min-h-[520px] max-w-7xl items-center px-5 py-12 sm:min-h-[560px] sm:px-8 lg:min-h-[580px] lg:px-10 lg:py-16">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="relative z-10 mx-auto w-full max-w-2xl text-center lg:mx-0 lg:text-left"
        >
          <motion.h1
            variants={itemVariants}
            className="text-3xl font-extrabold leading-[1.12] tracking-[-0.035em] sm:text-5xl lg:text-[3.25rem] xl:text-[3.6rem]"
          >
            <span className="block">{t("hero.title1")}</span>
            <span className="block">{t("hero.title2")}</span>
            <span className="block text-[#F97316]">{t("hero.title3")}</span>
          </motion.h1>

          <motion.p
            variants={itemVariants}
            className="mx-auto mt-5 max-w-lg text-sm leading-6 text-slate-200 sm:text-base sm:leading-7 lg:mx-0"
          >
            {t("hero.subtitle")}
          </motion.p>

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
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-7 text-sm font-semibold text-white backdrop-blur-md transition-all hover:scale-[1.02] active:scale-[0.98] sm:w-auto"
            >
              <ShoppingBag className="h-4 w-4 text-emerald-400" />
              {t("hero.btnSell")}
            </Link>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs font-medium text-slate-300 lg:justify-start"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#F97316]" />
              <span>{t("hero.trustVerified")}</span>
            </div>
            <div className="flex items-center gap-2">
              <Percent className="h-4 w-4 text-[#F97316]" />
              <span>{t("hero.trustFee")}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#F97316]" />
              <span>{t("hero.trustCommunity")}</span>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Bottom fade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#F5F7FB] to-transparent"
      />
    </section>
  );
}
