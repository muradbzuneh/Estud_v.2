import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, Scale, CheckCircle2, Clock, DollarSign } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export const metadata = {
  title: "Terms of SafeTrade Service | Bekise Ethiopian Campus Marketplace",
  description: "Official terms governing campus SafeTrade payments, physical inspection PIN release, and dispute resolution.",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 transition-colors duration-200">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-12 md:py-16">
        {/* Back Link */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline mb-8"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Marketplace
        </Link>

        {/* Header */}
        <div className="border-b border-slate-200 pb-8 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 text-xs font-bold uppercase tracking-wider mb-3">
            <Scale className="h-4 w-4" />
            Binding Campus Agreement
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">
            Terms of SafeTrade Service
          </h1>
          <p className="mt-3 text-sm text-slate-600">
            Last updated: November 2026 • Governing all student-to-student transactions across Ethiopian university hubs.
          </p>
        </div>

        {/* Content Body */}
        <div className="space-y-8 text-sm leading-relaxed text-slate-700">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Scale className="h-5 w-5 text-brand-500" /> 1. Campus SafeTrade Architecture
            </h2>
            <p>
              Bekise operates a dedicated campus SafeTrade buyer protection framework. When a buyer places an order and submits payment via Telebirr or Commercial Bank of Ethiopia (CBE), funds are held in secure protection custody until the item is physically verified at an authorized campus hub.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500" /> 2. Payment Verification &amp; Inspection PIN Release
            </h2>
            <p>
              To ensure total transaction integrity, the 4-digit secret Inspection PIN remains <strong>strictly locked</strong> until Bekise administrators confirm receipt of bank transfer proof in the Operations Portal.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Lock Rule:</strong> Neither buyer nor seller may release protected funds or mark an order completed before administrator payment verification is finalized.
              </li>
              <li>
                <strong>Physical Inspection:</strong> The buyer has 48 hours to inspect the item in person at the campus hub.
              </li>
              <li>
                <strong>Handover PIN Exchange:</strong> Once satisfied with condition, the buyer reveals the secret PIN to the seller to authorize instantaneous payout release.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-emerald-500" /> 3. Fee Transparency &amp; Listing Flow
            </h2>
            <p>
              Bekise operates on a transparent Jiji + Binance P2P hybrid model:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>0% Buyer Markup:</strong> Buyers pay the listed item price with zero hidden marketplace markup added by default.</li>
              <li><strong>Customizable Seller Posting Fee:</strong> Sellers submit listings for online review. Once accepted, sellers pay the admin-configured posting fee (% or fixed ETB) to publish live. Exchange/barter postings follow the same configurable posting fee rule.</li>
              <li><strong>Direct Contact vs. Optional P2P SafeTrade:</strong> Sellers may optionally display phone/Telegram/WhatsApp contact details for direct deals (Bekise does not manage third-party delivery or runner fees), or users may trade via Bekise&apos;s optional In-App P2P SafeTrade Escrow with handover PIN and dispute protection.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-red-500" /> 4. Dispute &amp; Rejection Protocol
            </h2>
            <p>
              If an item fails physical inspection (e.g., undisclosed laptop battery defect or broken textbook spine), the buyer reports rejection directly at the hub desk. Protected funds are refunded in full to the buyer's original payment account within 24 business hours.
            </p>
          </section>

          <section className="space-y-3 border-t border-slate-200 pt-6">
            <h2 className="text-xl font-bold text-slate-900">
              5. Campus Jurisdiction &amp; Inquiries
            </h2>
            <p>
              These terms are governed by the commercial and consumer protection codes of the Federal Democratic Republic of Ethiopia. For support, contact{" "}
              <a href="mailto:support@bekise.et" className="text-brand-600 font-semibold underline">
                support@bekise.et
              </a>{" "}
              or contact your campus hub representative.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
