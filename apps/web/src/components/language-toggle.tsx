"use client";

import React from "react";
import { useLanguage } from "./language-context";

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex items-center rounded-full border border-slate-200 bg-white p-0.5 text-xs font-bold shadow-xs">
      <button
        type="button"
        onClick={() => setLanguage("en")}
        className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${
          language === "en"
            ? "bg-[#0A2458] text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage("am")}
        className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${
          language === "am"
            ? "bg-[#0A2458] text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        አማ
      </button>
    </div>
  );
}
