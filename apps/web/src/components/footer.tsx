"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck, MapPin } from "lucide-react";
import { BekiseLogo } from "./bekise-logo";
import { useLanguage } from "./language-context";
import { CampusMapModal } from "./campus-map-modal";

export function Footer() {
  const { t } = useLanguage();
  const [selectedCampus, setSelectedCampus] = useState<string | null>(null);

  const campuses = [
    { id: "wu", label: "Wollo University" },
    { id: "aa", label: "Addis Ababa University" },
    { id: "astu", label: "ASTU Adama" },
    { id: "hu", label: "Hawassa University" },
    { id: "ju", label: "Jimma University" },
    { id: "bdu", label: "More Universities..." },
  ];

  return (
    <footer className="border-t border-slate-200/80 bg-white pt-12 pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2">
            <BekiseLogo size={32} showText={true} />
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-500">
              {t("footer.desc")}
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#F97316]">
              <ShieldCheck className="h-4 w-4" />
              {t("footer.supported")}
            </div>
          </div>

          {/* Marketplace */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Marketplace
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-500">
              {[
                "Textbooks & Study",
                "Laptops & Computers",
                "Calculators & Stationery",
                "Engineering Gear",
                "Dorm & Campus Living",
              ].map((item) => (
                <li key={item}>
                  <Link href="#products" className="hover:text-[#F97316] transition">
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Campuses */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Campuses
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-500">
              {campuses.map(({ id, label }) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setSelectedCampus(id)}
                    className="flex items-center gap-1.5 hover:text-[#F97316] text-left transition cursor-pointer"
                  >
                    <MapPin className="h-3 w-3 shrink-0" />
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Trust */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Trust &amp; Safety
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-500">
              <li>
                <Link href={"/lost-found" as any} className="hover:text-[#F97316] transition font-semibold">
                  Lost &amp; Found
                </Link>
              </li>
              <li>
                <Link href="#how-it-works" className="hover:text-[#F97316] transition">
                  48h SafeTrade Guarantee
                </Link>
              </li>
              <li>
                <Link href="#how-it-works" className="hover:text-[#F97316] transition">
                  Student ID Verification
                </Link>
              </li>
              <li>
                <Link href="#how-it-works" className="hover:text-[#F97316] transition">
                  Hub Handover Security
                </Link>
              </li>
              <li>
                <Link href="/sell" className="hover:text-[#F97316] transition">
                  Seller Fee Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-8 sm:flex-row text-xs text-slate-400">
          <div>&copy; {new Date().getFullYear()} {t("footer.copyright")}</div>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-[#F97316] transition">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#F97316] transition">
              Terms of Service
            </Link>
            <Link href="/lost-found" className="hover:text-[#F97316] transition">
              Support
            </Link>
          </div>
        </div>
      </div>

      <CampusMapModal
        isOpen={!!selectedCampus}
        onClose={() => setSelectedCampus(null)}
        initialCampusId={selectedCampus || undefined}
      />
    </footer>
  );
}
