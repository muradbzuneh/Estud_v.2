"use client";

import React, { Suspense } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { AuthModal } from "@/components/auth-modal";

function AuthModalWrapper() {
  const router = useRouter();
  return (
    <AuthModal
      isOpen={true}
      embedded={true}
      onClose={() => router.push("/")}
      initialMode="signin"
    />
  );
}

export default function AuthPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FB] text-slate-900">
      <Navbar />
      <main className="relative flex-1 flex items-center justify-center p-4 sm:p-8 overflow-hidden bg-gradient-to-b from-[#FFF5EB] via-[#F5F7FB] to-[#F5F7FB]">
        {/* Subtle Warm Ambient Orbs inspired by Bekise Clean Form Design */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-80 w-80 rounded-full bg-[#F97316]/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 -left-16 h-64 w-64 rounded-full bg-[#F97316]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 -right-16 h-56 w-56 rounded-full bg-[#0A2458]/6 blur-3xl"
        />

        <div className="relative z-10 w-full flex justify-center">
          <Suspense fallback={<div className="text-xs text-slate-400">Loading authentication...</div>}>
            <AuthModalWrapper />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
