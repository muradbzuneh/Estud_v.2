"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, X } from "lucide-react";
import { useLanguage } from "./language-context";

interface TopAnnouncementBannerProps {
  autoHideDuration?: number;
}

export function TopAnnouncementBanner({
  autoHideDuration = 5000,
}: TopAnnouncementBannerProps) {
  const { t } = useLanguage();
  const [isVisible, setIsVisible] = useState(true);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => setIsDismissed(true), 400);
    }, autoHideDuration);
    return () => clearTimeout(timer);
  }, [autoHideDuration]);

  if (isDismissed) return null;

  return (
    <div
      className={`relative z-50 w-full bg-[#07152B] text-white transition-all duration-400 ease-in-out ${
        isVisible ? "max-h-12 opacity-100 translate-y-0" : "max-h-0 opacity-0 -translate-y-full overflow-hidden"
      }`}
    >
      <div className="mx-auto flex h-10 max-w-7xl items-center px-4 sm:px-6 text-xs">
        <div className="flex items-center gap-2 mx-auto">
          <ShieldCheck className="h-3.5 w-3.5 text-[#F97316] shrink-0" />
          <span className="font-semibold text-[#F97316]">SafeTrade Escrow</span>
          <span className="hidden sm:inline text-slate-600">•</span>
          <span className="text-slate-300">{t("banner.text")}</span>
        </div>

        <button
          onClick={() => {
            setIsVisible(false);
            setTimeout(() => setIsDismissed(true), 400);
          }}
          aria-label="Dismiss"
          className="absolute right-4 p-1 rounded-full text-slate-400 hover:text-white transition"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
