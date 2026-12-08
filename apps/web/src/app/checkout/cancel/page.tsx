import React, { Suspense } from "react";
import { CheckoutStatusView } from "@/components/checkout-status-view";

export const metadata = {
  title: "Checkout Canceled | Bekise Marketplace",
  description: "Your TXSure payment was canceled. Resume checkout or inspect order status.",
};

export default function CheckoutCancelPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-xs font-semibold text-slate-500">
          Loading checkout details...
        </div>
      }
    >
      <CheckoutStatusView variant="cancel" />
    </Suspense>
  );
}
