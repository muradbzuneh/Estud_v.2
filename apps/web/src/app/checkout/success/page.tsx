import React, { Suspense } from "react";
import { CheckoutStatusView } from "@/components/checkout-status-view";

export const metadata = {
  title: "Checkout Status | Bekise Marketplace",
  description: "Verify your TXSure payment status, view order details, and unlock your pickup code.",
};

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-xs font-semibold text-slate-500">
          Loading checkout status...
        </div>
      }
    >
      <CheckoutStatusView variant="success" />
    </Suspense>
  );
}
