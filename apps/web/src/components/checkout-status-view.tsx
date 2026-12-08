"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  XCircle,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Phone,
  Mail,
  MessageCircle,
  ArrowRight,
  Lock,
  RotateCcw,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { trpc } from "@/trpc/client";

interface CheckoutStatusViewProps {
  variant: "success" | "cancel";
}

function formatPurposeLabel(purpose?: string | null): string {
  switch (purpose) {
    case "LISTING_POST_FEE":
      return "One-Time Listing Fee";
    case "EXCHANGE_FEE":
      return "Item Swap Fee";
    case "ORDER_ESCROW":
    default:
      return "Buyer Protected Order";
  }
}

function getStatusBadgeInfo(txsureStatus?: string | null, localStatus?: string | null) {
  if (txsureStatus === "approved" || localStatus === "VERIFIED") {
    return {
      label: "Payment Confirmed",
      tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (txsureStatus === "submitted" || localStatus === "SUBMITTED") {
    return {
      label: "Submitted • Reviewing Receipt",
      tone: "bg-blue-50 text-blue-700 border-blue-200",
    };
  }
  if (txsureStatus === "rejected") {
    return {
      label: "Payment Declined",
      tone: "bg-rose-50 text-rose-700 border-rose-200",
    };
  }
  if (txsureStatus === "canceled") {
    return {
      label: "Checkout Canceled",
      tone: "bg-slate-100 text-slate-700 border-slate-200",
    };
  }
  if (txsureStatus === "expired") {
    return {
      label: "Session Expired",
      tone: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return {
    label: "Awaiting Transfer Confirmation",
    tone: "bg-amber-50 text-amber-800 border-amber-200",
  };
}

export function CheckoutStatusView({ variant }: CheckoutStatusViewProps) {
  const searchParams = useSearchParams();
  const rawSessionId =
    searchParams.get("session_id") ||
    searchParams.get("txsure_session") ||
    searchParams.get("checkout_id") ||
    undefined;
  const sessionId =
    rawSessionId && !rawSessionId.includes("{") && !rawSessionId.includes("}")
      ? rawSessionId.trim()
      : undefined;
  const paymentId = searchParams.get("payment_id")?.trim() || undefined;
  const urlStatus = (
    searchParams.get("status") ||
    searchParams.get("txsure_status") ||
    variant
  ).toLowerCase();
  const nextPath = searchParams.get("next") || "/activity";
  const safeNextPath = nextPath.startsWith("/") ? nextPath : "/activity";

  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [tookLong, setTookLong] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const hasAutoSyncedRef = useRef(false);

  const syncMutation = trpc.finance.syncTxsurePayment.useMutation({
    onSuccess: () => {
      setLastCheckedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      setActionError(null);
    },
    onError: (err) => {
      setActionError(err.message || "Could not check TXSure payment status.");
    },
  });

  const retryOrderMutation = trpc.orders.initiateTxsureEscrowCheckout.useMutation({
    onSuccess: (res) => {
      if (res.checkoutUrl) window.location.href = res.checkoutUrl;
    },
    onError: (err) => setActionError(err.message || "Could not restart order payment."),
  });

  const retryListingFeeMutation = trpc.products.initiatePostingFeeCheckout.useMutation({
    onSuccess: (res) => {
      if (res.checkoutUrl) window.location.href = res.checkoutUrl;
    },
    onError: (err) => setActionError(err.message || "Could not restart listing fee checkout."),
  });

  const retryExchangeFeeMutation = trpc.exchanges.initiateExchangeFeeCheckout.useMutation({
    onSuccess: (res) => {
      if (res.checkoutUrl) window.location.href = res.checkoutUrl;
    },
    onError: (err) => setActionError(err.message || "Could not restart swap fee checkout."),
  });

  const handleRefreshStatus = useCallback(() => {
    if (!paymentId && !sessionId) return;
    syncMutation.mutate({ paymentId, sessionId });
  }, [paymentId, sessionId, syncMutation]);

  useEffect(() => {
    if (hasAutoSyncedRef.current) return;
    if (!paymentId && !sessionId) return;
    hasAutoSyncedRef.current = true;
    syncMutation.mutate({ paymentId, sessionId });
  }, [paymentId, sessionId, syncMutation]);

  // Flag if status remains pending/submitted for >25 seconds on this screen
  useEffect(() => {
    const timer = setTimeout(() => setTookLong(true), 25000);
    return () => clearTimeout(timer);
  }, []);

  const data = syncMutation.data as any;
  const txsureStatus: string | undefined = data?.txsureStatus;
  const localStatus: string | undefined = data?.localStatus;
  const isConfirmed = txsureStatus === "approved" || localStatus === "VERIFIED";
  const isSubmitted = txsureStatus === "submitted" || localStatus === "SUBMITTED";
  const isRejected = txsureStatus === "rejected";
  const isCanceledOrExpired =
    txsureStatus === "canceled" || txsureStatus === "expired" || (variant === "cancel" && !isConfirmed && !isSubmitted);
  const isPendingTransfer = !isConfirmed && !isSubmitted && !isRejected && !isCanceledOrExpired;

  const isRetrying =
    retryOrderMutation.isPending ||
    retryListingFeeMutation.isPending ||
    retryExchangeFeeMutation.isPending;

  const handleStartNewPayment = () => {
    setActionError(null);
    const origin = typeof window !== "undefined" ? window.location.origin : undefined;

    if (
      (txsureStatus === "created" || txsureStatus === "awaiting_submission") &&
      data?.checkoutUrl
    ) {
      window.location.href = data.checkoutUrl;
      return;
    }

    if (data?.purpose === "LISTING_POST_FEE" && data?.productId) {
      retryListingFeeMutation.mutate({
        productId: data.productId,
        returnPath: safeNextPath,
        webBaseUrl: origin,
      });
      return;
    }

    if (data?.purpose === "EXCHANGE_FEE" && data?.exchangeId) {
      retryExchangeFeeMutation.mutate({
        exchangeId: data.exchangeId,
        returnPath: safeNextPath,
        webBaseUrl: origin,
      });
      return;
    }

    if (data?.purpose === "ORDER_ESCROW" && data?.productId) {
      retryOrderMutation.mutate({
        productId: data.productId,
        returnPath: safeNextPath,
        webBaseUrl: origin,
        termsAccepted: true,
      });
      return;
    }

    if (data?.checkoutUrl) {
      window.location.href = data.checkoutUrl;
    }
  };

  const badge = getStatusBadgeInfo(txsureStatus, localStatus);
  const missingQueryIds = !paymentId && !sessionId;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Navbar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.08)] overflow-hidden">
          {/* Status Hero Header */}
          <div className="p-6 sm:p-8 border-b border-slate-100 text-center space-y-3">
            <div
              className={`mx-auto h-16 w-16 rounded-full flex items-center justify-center ${
                isConfirmed
                  ? "bg-emerald-50 text-emerald-600"
                  : isSubmitted
                  ? "bg-blue-50 text-blue-600"
                  : isRejected
                  ? "bg-rose-50 text-rose-600"
                  : isCanceledOrExpired
                  ? "bg-slate-100 text-slate-600"
                  : "bg-amber-50 text-amber-600"
              }`}
            >
              {isConfirmed ? (
                <CheckCircle2 className="h-8 w-8" />
              ) : isRejected || isCanceledOrExpired ? (
                <XCircle className="h-8 w-8" />
              ) : (
                <Clock className="h-8 w-8" />
              )}
            </div>

            <div className="flex justify-center">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${badge.tone}`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {badge.label}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              {isConfirmed
                ? "Payment Verified!"
                : isSubmitted
                ? "Receipt Submitted — Verifying"
                : isRejected
                ? "Payment Was Declined"
                : variant === "cancel" || isCanceledOrExpired
                ? "Checkout Canceled"
                : "Checkout Status"}
            </h1>

            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              {isConfirmed
                ? data?.purpose === "LISTING_POST_FEE"
                  ? "Your one-time listing fee is confirmed! Admin will review your item and publish it live shortly."
                  : "Your payment has been approved via TXSure. Your order details and pickup code are ready below."
                : isSubmitted
                ? "TXSure received your transfer reference and receipt. Click Refresh Status below to check once it is approved."
                : isRejected
                ? data?.rejectionReason ||
                  "The submitted payment proof was declined. You can start a new payment anytime."
                : variant === "cancel"
                ? "No payment was completed yet. You can resume or start a fresh payment below whenever you are ready."
                : "Finish your Telebirr / CBE transfer on TXSure, then tap Refresh Status below to sync."}
            </p>
          </div>

          {/* Body Content */}
          <div className="p-6 sm:p-8 space-y-6">
            {missingQueryIds && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  No <code className="font-mono font-bold">session_id</code> or{" "}
                  <code className="font-mono font-bold">payment_id</code> was found in this URL. Check your recent payments in{" "}
                  <Link href="/activity" className="underline font-bold">
                    My Activity
                  </Link>
                  .
                </div>
              </div>
            )}

            {actionError && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{actionError}</span>
              </div>
            )}

            {/* Order / Listing Summary Card */}
            {syncMutation.isPending && !data ? (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 text-center text-xs text-slate-500 space-y-2">
                <RefreshCw className="h-5 w-5 animate-spin mx-auto text-[#F97316]" />
                <p>Checking live payment details from TXSure...</p>
              </div>
            ) : data ? (
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 space-y-4">
                {/* Item Header */}
                <div className="flex items-center gap-3.5 pb-4 border-b border-slate-200/80">
                  {data.imageUrl ? (
                    <img
                      src={data.imageUrl}
                      alt={data.title}
                      className="h-14 w-14 rounded-xl object-cover bg-white border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-xl bg-orange-100 text-[#F97316] flex items-center justify-center shrink-0">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {formatPurposeLabel(data.purpose)}
                    </div>
                    <h2 className="text-base font-bold text-slate-900 truncate">{data.title}</h2>
                    <p className="text-xs text-slate-500">
                      {data.campusName}
                      {data.sellerName ? ` • Seller: ${data.sellerName}` : ""}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Amount</div>
                    <div className="text-base font-black text-slate-900">
                      ETB {Number(data.amount || 0).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Metadata Grid */}
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-white border border-slate-200/70 px-3.5 py-2.5">
                    <dt className="text-[10px] font-bold uppercase text-slate-400">Callback / Gateway Status</dt>
                    <dd className="font-bold text-slate-900 mt-0.5 capitalize">
                      {data.txsureStatus || urlStatus} ({data.localStatus})
                    </dd>
                  </div>

                  <div className="rounded-xl bg-white border border-slate-200/70 px-3.5 py-2.5">
                    <dt className="text-[10px] font-bold uppercase text-slate-400">TXSure Reference</dt>
                    <dd className="font-mono font-bold text-slate-900 mt-0.5 truncate">
                      {data.txsureReference || data.paymentReference || "Pending"}
                    </dd>
                  </div>

                  {data.orderNumber && (
                    <div className="rounded-xl bg-white border border-slate-200/70 px-3.5 py-2.5">
                      <dt className="text-[10px] font-bold uppercase text-slate-400">Order Number</dt>
                      <dd className="font-mono font-bold text-slate-900 mt-0.5">{data.orderNumber}</dd>
                    </div>
                  )}

                  {data.exchangeNumber && (
                    <div className="rounded-xl bg-white border border-slate-200/70 px-3.5 py-2.5">
                      <dt className="text-[10px] font-bold uppercase text-slate-400">Swap Reference</dt>
                      <dd className="font-mono font-bold text-slate-900 mt-0.5">{data.exchangeNumber}</dd>
                    </div>
                  )}

                  <div className="rounded-xl bg-white border border-slate-200/70 px-3.5 py-2.5">
                    <dt className="text-[10px] font-bold uppercase text-slate-400">Checkout Session ID</dt>
                    <dd className="font-mono text-[11px] font-semibold text-slate-700 mt-0.5 truncate">
                      {data.txsureSessionId || sessionId || data.paymentId}
                    </dd>
                  </div>

                  <div className="rounded-xl bg-white border border-slate-200/70 px-3.5 py-2.5">
                    <dt className="text-[10px] font-bold uppercase text-slate-400">Payment Channel / Bank Ref</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5 truncate">
                      {data.bankCode ? `${data.bankCode.toUpperCase()}` : "TXSure"}
                      {data.transactionRef ? ` • ${data.transactionRef}` : ""}
                    </dd>
                  </div>
                </dl>

                {/* Unlocked Pickup Code Banner (when Buyer Order is verified) */}
                {data.handoverPin && (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <Lock className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-emerald-900">Your Pickup Code is Unlocked</div>
                        <p className="text-[11px] text-emerald-700">
                          Inspect the item in person first, then share or confirm this code at handover.
                        </p>
                      </div>
                    </div>
                    <div className="font-mono text-2xl font-black tracking-widest text-emerald-900 bg-white px-4 py-1.5 rounded-xl border border-emerald-200 text-center">
                      {data.handoverPin}
                    </div>
                  </div>
                )}

                {lastCheckedAt && (
                  <div className="text-[11px] text-slate-400 text-right">
                    Last checked live from TXSure at {lastCheckedAt}
                  </div>
                )}
              </div>
            ) : null}

            {/* Action Buttons Row */}
            <div className="flex flex-wrap items-center gap-3">
              {!missingQueryIds && (
                <button
                  type="button"
                  disabled={syncMutation.isPending}
                  onClick={handleRefreshStatus}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 px-5 py-2.5 text-xs font-bold text-slate-800 transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncMutation.isPending ? "animate-spin" : ""}`} />
                  {syncMutation.isPending ? "Checking Status..." : "Refresh Status"}
                </button>
              )}

              {(isPendingTransfer || isCanceledOrExpired || isRejected) && data && (
                <button
                  type="button"
                  disabled={isRetrying}
                  onClick={handleStartNewPayment}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#059669] hover:bg-[#047857] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition cursor-pointer disabled:opacity-50"
                >
                  {isPendingTransfer && data.checkoutUrl ? (
                    <>
                      <ExternalLink className="h-3.5 w-3.5" />
                      Complete Payment on TXSure
                    </>
                  ) : (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      {isRetrying ? "Opening TXSure..." : "Try Payment Again"}
                    </>
                  )}
                </button>
              )}

              <Link
                href={safeNextPath as any}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F97316] hover:bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition"
              >
                Go to My Activity <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white hover:bg-slate-50 px-5 py-2.5 text-xs font-semibold text-slate-600 transition"
              >
                Browse Marketplace
              </Link>
            </div>

            {/* Support / Contact Info if Verification Takes Too Long */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 space-y-2.5 text-xs ${
                tookLong || isSubmitted || isPendingTransfer
                  ? "border-blue-200/80 bg-blue-50/50"
                  : "border-slate-200/80 bg-slate-50/70"
              }`}
            >
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-[#2563EB]" />
                {tookLong || isSubmitted
                  ? "Taking Longer Than Expected? Contact Bekise Support"
                  : "Need Help With This Payment?"}
              </div>
              <p className="text-slate-600 leading-relaxed">
                TXSure payments are verified quickly once you upload your receipt. If approval takes longer than usual, reach our support team and share your TXSure reference{" "}
                <strong className="font-mono text-slate-900">
                  {data?.txsureReference || data?.paymentReference || sessionId || "N/A"}
                </strong>
                .
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-slate-700 font-semibold">
                <a
                  href={`mailto:${data?.supportContact?.email || "support@bekise.et"}`}
                  className="inline-flex items-center gap-1.5 hover:text-[#2563EB]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#2563EB]" />
                  {data?.supportContact?.email || "support@bekise.et"}
                </a>
                {data?.supportContact?.telebirrSupport && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#059669]" />
                    {data.supportContact.telebirrSupport}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle className="h-3.5 w-3.5 text-[#2563EB]" />
                  Telegram: {data?.supportContact?.telegram || "@BekiseSupport"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
