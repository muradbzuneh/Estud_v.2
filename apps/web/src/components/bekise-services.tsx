"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ShoppingBag, ArrowLeftRight, SearchCheck, ArrowRight, Smartphone } from "lucide-react";
import { useLanguage } from "./language-context";

export function BekiseServices() {
  const { t } = useLanguage();

  const services = [
    {
      id: "sell",
      title: t("services.sellTitle"),
      description: t("services.sellDesc"),
      cta: t("services.sellCta"),
      href: "/sell",
      icon: ShoppingBag,
      accent: "emerald" as const,
    },
    {
      id: "exchange",
      title: t("services.exchangeTitle"),
      description: t("services.exchangeDesc"),
      cta: t("services.exchangeCta"),
      href: "/#products",
      icon: ArrowLeftRight,
      accent: "blue" as const,
    },
    {
      id: "lost-found",
      title: t("services.lostFoundTitle"),
      description: t("services.lostFoundDesc"),
      cta: t("services.lostFoundCta"),
      href: "/lost-found",
      icon: SearchCheck,
      accent: "navy" as const,
    },
  ];

  return (
    <section id="bekise-services" className="border-t border-slate-200/80 bg-[#F5F7FB] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t("services.title")}
          </h2>
          <p className="mt-3 text-sm text-slate-500 sm:text-base">
            {t("services.subtitle")}
          </p>
        </motion.div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {services.map((service, index) => {
            const Icon = service.icon;
            const iconBoxClass =
              service.accent === "emerald"
                ? "bg-[#059669] text-white shadow-md shadow-emerald-600/20"
                : service.accent === "blue"
                ? "bg-[#2563EB] text-white shadow-md shadow-blue-600/20"
                : "bg-[#07152B] text-white shadow-md shadow-slate-900/15";
            const ctaTextClass =
              service.accent === "emerald"
                ? "text-[#059669] hover:text-[#047857]"
                : service.accent === "blue"
                ? "text-[#2563EB] hover:text-[#1D4ED8]"
                : "text-[#07152B] hover:text-[#F97316]";

            return (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: index * 0.08 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="flex flex-col rounded-[24px] border border-slate-100 bg-white p-7 shadow-[0_4px_18px_-6px_rgba(15,23,42,0.06)] transition duration-200 hover:border-slate-200 hover:shadow-[0_12px_32px_-10px_rgba(15,23,42,0.12)]"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl ${iconBoxClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <h3 className="mt-5 text-lg font-bold text-slate-900">
                  {service.title}
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-500">
                  {service.description}
                </p>

                <Link
                  href={service.href as any}
                  className={`mt-6 inline-flex items-center gap-1.5 text-xs font-bold transition group ${ctaTextClass}`}
                >
                  <span>{service.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </motion.div>
            );
          })}
        </div>

        {/* Clean App Download & Start Selling Strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.12 }}
          className="mt-10 flex flex-col items-start justify-between gap-6 rounded-[28px] bg-[#07152B] p-7 sm:flex-row sm:items-center sm:p-9 text-white shadow-[0_20px_50px_-20px_rgba(7,21,43,0.4)]"
        >
          <div className="max-w-xl">
            <h3 className="text-lg font-bold tracking-tight sm:text-xl">
              {t("services.ctaTitle")}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {t("services.ctaSubtitle")}
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link
              href="/download"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#F97316] hover:bg-[#EA580C] px-6 text-xs font-bold text-white shadow-md shadow-orange-500/25 transition"
            >
              <Smartphone className="h-4 w-4" />
              <span>{t("services.ctaAndroid")}</span>
            </Link>
            <Link
              href="/sell"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#059669] hover:bg-[#047857] px-6 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition"
            >
              <span>{t("services.sellCta")}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
