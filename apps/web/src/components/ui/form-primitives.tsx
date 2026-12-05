"use client";

import React from "react";
import { Check } from "lucide-react";

export const CLEAN_PILL_INPUT =
  "w-full h-11 rounded-full bg-[#F3F5F9] border border-transparent px-4 text-xs text-slate-900 placeholder:text-slate-400 transition-all focus:bg-white focus:border-[#F97316]/60 focus:ring-4 focus:ring-[#F97316]/10 focus:outline-none";

export const CLEAN_TEXTAREA =
  "w-full rounded-2xl bg-[#F3F5F9] border border-transparent px-4 py-3 text-xs text-slate-900 placeholder:text-slate-400 transition-all focus:bg-white focus:border-[#F97316]/60 focus:ring-4 focus:ring-[#F97316]/10 focus:outline-none";

export const CLEAN_SUBCARD =
  "rounded-2xl bg-[#F3F5F9] border border-slate-200/40 p-4";

export const CLEAN_MODAL_CARD =
  "relative w-full rounded-[28px] bg-white p-6 sm:p-8 shadow-[0_24px_64px_-16px_rgba(15,23,42,0.16)] border border-slate-100 text-slate-900";

export type FormAccent = "orange" | "emerald" | "blue";

const ACCENT_MAP: Record<FormAccent, { bg: string; hover: string; shadow: string; ring: string; border: string }> = {
  orange: {
    bg: "bg-[#F97316]",
    hover: "hover:bg-[#EA580C]",
    shadow: "shadow-[0_0_0_4px_rgba(249,115,22,0.16)]",
    ring: "shadow-orange-500/25",
    border: "border-[#F97316]/40",
  },
  emerald: {
    bg: "bg-[#059669]",
    hover: "hover:bg-[#047857]",
    shadow: "shadow-[0_0_0_4px_rgba(5,150,105,0.16)]",
    ring: "shadow-emerald-600/25",
    border: "border-[#059669]/40",
  },
  blue: {
    bg: "bg-[#2563EB]",
    hover: "hover:bg-[#1D4ED8]",
    shadow: "shadow-[0_0_0_4px_rgba(37,99,235,0.16)]",
    ring: "shadow-blue-600/25",
    border: "border-[#2563EB]/40",
  },
};

export function getPrimaryBtnClass(accent: FormAccent = "orange") {
  const c = ACCENT_MAP[accent];
  return `inline-flex items-center justify-center gap-2 rounded-full ${c.bg} ${c.hover} px-7 py-3 text-xs font-bold text-white shadow-md ${c.ring} transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer`;
}

export const CLEAN_PRIMARY_BTN =
  "inline-flex items-center justify-center gap-2 rounded-full bg-[#F97316] hover:bg-[#EA580C] px-7 py-3 text-xs font-bold text-white shadow-md shadow-orange-500/25 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer";

export const CLEAN_SECONDARY_BTN =
  "inline-flex items-center justify-center gap-2 rounded-full bg-[#F3F5F9] hover:bg-slate-200/80 px-6 py-3 text-xs font-semibold text-slate-700 transition-all cursor-pointer";

export interface StepItem {
  number: number;
  label: string;
}

interface FormStepperProps {
  steps: StepItem[];
  currentStep: number;
  onStepClick?: (stepNumber: number) => void;
  accent?: FormAccent;
}

/**
 * Clean numbered horizontal stepper matching Bekise's soft white form aesthetic.
 */
export function FormStepper({ steps, currentStep, onStepClick, accent = "orange" }: FormStepperProps) {
  const c = ACCENT_MAP[accent];
  return (
    <div className="flex items-start justify-center w-full max-w-md mx-auto pt-1 pb-2">
      {steps.map((s, idx) => {
        const isActive = currentStep === s.number;
        const isCompleted = currentStep > s.number;
        const isClickable = Boolean(onStepClick && s.number <= currentStep);

        return (
          <React.Fragment key={s.number}>
            <button
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && onStepClick?.(s.number)}
              className={`flex flex-col items-center gap-1.5 shrink-0 ${
                isClickable ? "cursor-pointer" : "cursor-default"
              }`}
            >
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold transition-all ${
                  isActive
                    ? `${c.bg} text-white ${c.shadow}`
                    : isCompleted
                    ? `${c.bg} text-white`
                    : "bg-[#F1F5F9] text-slate-400"
                }`}
              >
                {isCompleted ? <Check className="h-3.5 w-3.5 stroke-[2.8]" /> : s.number}
              </div>
              <span
                className={`text-[11px] font-medium whitespace-nowrap ${
                  isActive || isCompleted ? "text-slate-800 font-semibold" : "text-slate-400"
                }`}
              >
                {s.label}
              </span>
            </button>

            {idx < steps.length - 1 && (
              <div
                className={`flex-1 h-[1.5px] mt-3.5 mx-2 sm:mx-3 transition-colors ${
                  isCompleted ? c.bg : "bg-slate-200"
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

interface CleanCircleCheckProps {
  checked: boolean;
  label: string;
  description?: string;
  onChange: () => void;
  accent?: FormAccent;
}

/**
 * Circular checkmark selector matching the clean radio/checkbox style.
 */
export function CleanCircleCheck({
  checked,
  label,
  description,
  onChange,
  accent = "orange",
}: CleanCircleCheckProps) {
  const c = ACCENT_MAP[accent];
  return (
    <button
      type="button"
      onClick={onChange}
      className={`w-full flex items-start gap-3 rounded-2xl p-3.5 text-left transition-all cursor-pointer border ${
        checked
          ? `bg-white ${c.border} shadow-xs`
          : "bg-[#F3F5F9] border-transparent hover:bg-slate-200/60"
      }`}
    >
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all ${
          checked
            ? `${c.bg} text-white shadow-xs ${c.ring}`
            : "bg-white border border-slate-300"
        }`}
      >
        {checked && <Check className="h-3 w-3 stroke-[3]" />}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-xs font-semibold text-slate-900">{label}</span>
        {description && (
          <span className="block text-[11px] text-slate-500 mt-0.5 leading-relaxed">
            {description}
          </span>
        )}
      </span>
    </button>
  );
}
