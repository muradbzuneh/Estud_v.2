import React from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { WaitlistSection } from "@/components/waitlist-section";

export default function WaitlistPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 py-10 sm:py-14">
        <WaitlistSection />
      </main>
      <Footer />
    </div>
  );
}
