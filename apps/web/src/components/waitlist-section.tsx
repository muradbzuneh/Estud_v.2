"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Mail, Sparkles, Users } from "lucide-react";

const UPCOMING_CAMPUSES = [
  "Addis Ababa University (AAU - 4 Kilo / 6 Kilo)",
  "Adama Science & Technology University (ASTU)",
  "Hawassa University",
  "Jimma University",
  "Bahir Dar University",
  "Wollo University (Dessie Campus)",
  "Other Ethiopian University / iOS App",
];

export function WaitlistSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [campus, setCampus] = useState(UPCOMING_CAMPUSES[0]);
  const [count, setCount] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/waitlist", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.count === "number") {
          setCount(data.count);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || undefined,
          email: email.trim(),
          campus,
          source: "bekise-web",
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
        count?: number;
      };

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Could not join the waitlist.");
      }

      setSuccessMsg(data.message || "You're on the Bekise waitlist!");
      if (typeof data.count === "number") {
        setCount(data.count);
      } else {
        setCount((c) => (c !== null ? c + 1 : 1));
      }
      setName("");
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 border border-orange-200/70 px-3 py-1 text-xs font-bold text-[#F97316]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Campus Expansion &amp; Early Access</span>
        </div>

        {count !== null && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/70 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Users className="h-3.5 w-3.5" />
            <span>{count.toLocaleString()} students joined</span>
          </div>
        )}
      </div>

      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
        Bring Bekise to Your Campus Next
      </h1>
      <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">
        Bekise is live at Wollo University (KIOT). Join the waitlist to get notified first when we launch at your university campus or release new early-access features.
      </p>

      {successMsg ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-emerald-900">{successMsg}</p>
            <p className="mt-1 text-xs text-emerald-700">
              We&apos;ll email you as soon as your campus hub opens.
            </p>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
              className="mt-3 text-xs font-bold text-emerald-800 underline cursor-pointer"
            >
              Add another email
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name (Optional)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Abebe Bikila"
                className="w-full h-10 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#F97316] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Student / Personal Email *
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu.et"
                  className="w-full h-10 rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#F97316] focus:bg-white focus:outline-none"
                />
                <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              University / Campus
            </label>
            <select
              value={campus}
              onChange={(e) => setCampus(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-xs font-medium text-slate-800 focus:border-[#F97316] focus:bg-white focus:outline-none"
            >
              {UPCOMING_CAMPUSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] px-6 h-10 text-xs font-bold text-white shadow-sm transition cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Joining Waitlist...</span>
              </>
            ) : (
              <span>Join Bekise Waitlist</span>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
