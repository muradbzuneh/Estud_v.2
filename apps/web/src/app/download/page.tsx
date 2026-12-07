"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Smartphone,
  Download,
  CheckCircle2,
  Sparkles,
  QrCode,
  ExternalLink,
  ChevronRight,
  ArrowLeftRight,
  Globe2,
  Lock,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { trpc } from "@/trpc/client";

const FALLBACK_APK_URL = "/download/bekise-latest.apk";

export default function DownloadPage() {
  const [downloadStarted, setDownloadStarted] = useState(false);
  const releaseQuery = trpc.broadcasts.getLatestRelease.useQuery();
  const activeVersion = releaseQuery.data?.version
    ? releaseQuery.data.version.replace(/^v/i, "")
    : "2.5.3";
  const apkHref = releaseQuery.data?.downloadUrl?.trim() || FALLBACK_APK_URL;

  const handleDownload = () => {
    setDownloadStarted(true);
    const link = document.createElement("a");
    link.href = apkHref;
    link.download = `bekise-v${activeVersion}.apk`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => setDownloadStarted(false), 5000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FB] text-[#0A1B3D] selection:bg-[#F97316] selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-10 space-y-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/" className="hover:text-[#F97316] transition">Marketplace</Link>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <span className="text-[#0A2458] font-semibold">Download Mobile App</span>
        </nav>

        {/* Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200/80 p-8 sm:p-12 shadow-xl">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#F97316]/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Left Content */}
            <div className="md:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 border border-orange-200 px-3.5 py-1 text-xs font-bold text-[#F97316]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>OFFICIAL RELEASE &bull; v{activeVersion} (STABLE)</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-[#0A2458]">
                Get <span className="text-[#F97316]">Bekise Mobile</span> for Android
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                Experience ultra-fast student commerce, 100% SafeTrade Escrow protection with campus pickup PINs, live Barter Exchanges, and Campus Lost &amp; Found desk.
              </p>

              {/* Version Specs */}
              <div className="grid grid-cols-3 gap-3 py-2 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Version</div>
                  <div className="font-mono font-bold text-[#F97316]">v{activeVersion} Signed</div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Format</div>
                  <div className="font-mono font-bold text-[#0A2458]">Android APK</div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Target OS</div>
                  <div className="font-mono font-bold text-emerald-600">Android 8.0+</div>
                </div>
              </div>

              {/* Download Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="flex items-center justify-center gap-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] px-6 py-4 text-sm font-black text-white shadow-lg shadow-orange-500/25 hover:shadow-xl transition active:scale-[0.98] cursor-pointer"
                >
                  <Download className="h-5 w-5 stroke-[2.5]" />
                  <span>{downloadStarted ? "Downloading APK..." : `Download Bekise v${activeVersion} APK`}</span>
                </button>

                <a
                  href="https://expo.dev/accounts/muradbzuneh/projects/estud-monorepo/builds"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 px-5 py-4 text-sm font-bold text-[#0A2458] transition cursor-pointer"
                >
                  <span>Expo EAS Cloud Builds</span>
                  <ExternalLink className="h-4 w-4 text-slate-500" />
                </a>
              </div>

              {downloadStarted && (
                <div className="flex items-center gap-2 text-xs text-emerald-600 animate-in fade-in">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Download started! File: <code className="font-mono font-semibold text-[#0A2458]">bekise-v{activeVersion}.apk</code></span>
                </div>
              )}
            </div>

            {/* Right Card: QR Code & Release Card */}
            <div className="md:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-xs rounded-2xl bg-[#0A2458] p-6 space-y-4 shadow-xl text-center text-white">
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-blue-200">
                  <QrCode className="h-4 w-4 text-[#F97316]" />
                  <span>Direct Mobile Install Link</span>
                </div>

                <div className="mx-auto w-44 h-44 rounded-2xl bg-white p-4 flex items-center justify-center shadow-inner">
                  <img
                    src="/images/logos/bekise-icon.png"
                    alt="Bekise App Icon"
                    className="w-32 h-32 object-contain"
                  />
                </div>

                <p className="text-[11px] text-slate-300">
                  Open on your Android phone:<br />
                  <span className="font-mono text-[#FB923C] font-semibold">https://bekise.et/download</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-[#0A2458]">What&apos;s New in v{activeVersion}</h2>
            <p className="text-xs text-slate-500">Built specifically for Ethiopian higher education campuses</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-3 shadow-xs">
              <div className="h-10 w-10 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-[#F97316]">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-sm text-[#0A2458]">SafeTrade Escrow Protection</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Money is held safely until you inspect your item at the campus hub. Complete handovers using your secret 4-digit PIN.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-3 shadow-xs">
              <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1D6BF3]">
                <Globe2 className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-sm text-[#0A2458]">Full Amharic (አማርኛ) Support</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Single-toggle language switcher enables instant full localization across product listings, activity, and notifications.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-3 shadow-xs">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                <ArrowLeftRight className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-sm text-[#0A2458]">Direct Deals &amp; Campus Barter</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Trade directly with 0% buyer markup, propose item swaps, or use in-app SafeTrade escrow and campus Lost &amp; Found.
              </p>
            </div>
          </div>
        </div>

        {/* Installation Instructions */}
        <div className="rounded-2xl bg-white border border-slate-200/80 p-6 sm:p-8 space-y-5 shadow-xs">
          <h3 className="text-lg font-bold text-[#0A2458] flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#F97316]" />
            3-Step Android Installation Guide
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="rounded-xl bg-slate-50 p-4 space-y-2 border border-slate-200">
              <div className="h-6 w-6 rounded-full bg-[#F97316] text-white font-bold flex items-center justify-center text-xs">
                1
              </div>
              <div className="font-bold text-[#0A2458]">Download the APK</div>
              <p className="text-slate-500 leading-relaxed">
                Tap &ldquo;Download Bekise v{activeVersion} APK&rdquo; above. If prompted by your browser, tap &ldquo;Download anyway&rdquo;.
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 space-y-2 border border-slate-200">
              <div className="h-6 w-6 rounded-full bg-[#F97316] text-white font-bold flex items-center justify-center text-xs">
                2
              </div>
              <div className="font-bold text-[#0A2458]">Allow Unknown Sources</div>
              <p className="text-slate-500 leading-relaxed">
                Open downloaded file. If Android asks for permission, enable &ldquo;Allow from this source&rdquo; in Settings.
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 space-y-2 border border-slate-200">
              <div className="h-6 w-6 rounded-full bg-[#F97316] text-white font-bold flex items-center justify-center text-xs">
                3
              </div>
              <div className="font-bold text-[#0A2458]">Install &amp; Sign In</div>
              <p className="text-slate-500 leading-relaxed">
                Tap &ldquo;Install&rdquo;. Open Bekise, select your campus (e.g. AAU 4 Kilo), and sign in with Google in one tap!
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
