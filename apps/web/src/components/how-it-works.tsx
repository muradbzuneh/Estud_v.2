"use client";

import { motion } from "framer-motion";
import { ShieldCheck, Lock, Truck, Banknote } from "lucide-react";
import { useLanguage } from "./language-context";

export function HowItWorks() {
  const { t } = useLanguage();

  const steps = [
    { step: "01", title: t("hiw.step1Title"), description: t("hiw.step1Desc"), icon: ShieldCheck },
    { step: "02", title: t("hiw.step2Title"), description: t("hiw.step2Desc"), icon: Lock },
    { step: "03", title: t("hiw.step3Title"), description: t("hiw.step3Desc"), icon: Truck },
    { step: "04", title: t("hiw.step4Title"), description: t("hiw.step4Desc"), icon: Banknote },
  ];

  return (
    <section id="how-it-works" className="border-t border-slate-200/80 bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t("hiw.title")}
          </h2>
          <p className="mt-3 text-sm text-slate-500 sm:text-base">
            {t("hiw.subtitle")}
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((item, index) => {
            const Icon = item.icon;
            const isOrange = item.step === "02" || item.step === "04";
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: index * 0.08 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="relative flex flex-col rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6 shadow-xs transition duration-200 hover:border-[#F97316]/30 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                      isOrange
                        ? "bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/20"
                        : "bg-[#0A2458]/10 text-[#0A2458] border border-[#0A2458]/20"
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="text-2xl font-black text-slate-200">{item.step}</span>
                </div>
                <h3 className="mt-5 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">{item.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
