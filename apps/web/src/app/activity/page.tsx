"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  Lock,
  Copy,
  Check,
  Eye,
  EyeOff,
  ArrowLeftRight,
  Package,
  Building2,
  ChevronRight,
  Sparkles,
  CreditCard,
  BadgeCheck,
  Send,
  ExternalLink,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ImageUploader } from "@/components/image-uploader";
import { trpc } from "@/trpc/client";
import { useSession } from "@/lib/auth-client";

export default function ActivityPage() {
  const { data: session } = useSession();
  const isSignedIn = Boolean(session?.user);
  const [activeTab, setActiveTab] = useState<
    "purchases" | "sales" | "exchanges" | "credentials"
  >("purchases");
  const [showPin, setShowPin] = useState<Record<string, boolean>>({});
  const [copiedPin, setCopiedPin] = useState<string | null>(null);
  const [completedOrderIds, setCompletedOrderIds] = useState<Record<string, boolean>>({});
  const [showAllPurchases, setShowAllPurchases] = useState(false);
  const [showAllListings, setShowAllListings] = useState(false);
  const [showAllSellerOrders, setShowAllSellerOrders] = useState(false);
  const [showAllExchanges, setShowAllExchanges] = useState(false);

  // Posting Fee Proof state (per listing)
  const [payingListingId, setPayingListingId] = useState<string | null>(null);
  const [feeChannel, setFeeChannel] = useState<"TELEBIRR" | "CBE_TRANSFER">("TELEBIRR");
  const [feeRef, setFeeRef] = useState("");
  const [feeScreenshots, setFeeScreenshots] = useState<string[]>([]);
  const [feeStatusMsg, setFeeStatusMsg] = useState<string | null>(null);
  const [txsureNotice, setTxsureNotice] = useState<string | null>(null);
  const [txsureError, setTxsureError] = useState<string | null>(null);

  // Exchange Fee Proof state
  const [payingExchangeId, setPayingExchangeId] = useState<string | null>(null);
  const [exFeeChannel, setExFeeChannel] = useState<"TELEBIRR" | "CBE_TRANSFER">("TELEBIRR");
  const [exFeeRef, setExFeeRef] = useState("");

  // Optional KYC Credentials form state
  const [studentIdNumber, setStudentIdNumber] = useState("");
  const [nationalIdNumber, setNationalIdNumber] = useState("");
  const [telegramHandle, setTelegramHandle] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [payoutChannel, setPayoutChannel] = useState<"TELEBIRR" | "CBE_TRANSFER">("TELEBIRR");
  const [payoutAccountNumber, setPayoutAccountNumber] = useState("");
  const [payoutAccountName, setPayoutAccountName] = useState("");
  const [idDocUrls, setIdDocUrls] = useState<string[]>([]);
  const [kycSuccessMsg, setKycSuccessMsg] = useState<string | null>(null);

  const settingsQuery = trpc.finance.getPlatformSettings.useQuery();
  const ordersQuery = trpc.orders.listMobileOrders.useQuery(
    undefined,
    { enabled: isSignedIn, retry: false, refetchOnWindowFocus: false }
  );
  const sellerOrdersQuery = trpc.orders.listSellerMobileOrders.useQuery(
    undefined,
    { enabled: isSignedIn, retry: false, refetchOnWindowFocus: false }
  );
  const myListingsQuery = trpc.products.listMyMobileListings.useQuery(
    undefined,
    { enabled: isSignedIn, retry: false, refetchOnWindowFocus: false }
  );
  const exchangesQuery = trpc.exchanges.listMobileExchanges.useQuery(
    undefined,
    { enabled: isSignedIn, retry: false, refetchOnWindowFocus: false }
  );
  const credentialsQuery = trpc.auth.getMyCredentials.useQuery(
    undefined,
    { enabled: isSignedIn, retry: false, refetchOnWindowFocus: false }
  );

  React.useEffect(() => {
    const c: any = credentialsQuery.data;
    if (!c) return;
    if (c.studentIdNumber) setStudentIdNumber(c.studentIdNumber);
    if (c.nationalIdNumber) setNationalIdNumber(c.nationalIdNumber);
    if (c.telegramHandle) setTelegramHandle(c.telegramHandle);
    if (c.whatsappNumber) setWhatsappNumber(c.whatsappNumber);
    if (c.payoutChannel === "CBE_TRANSFER" || c.payoutChannel === "TELEBIRR") {
      setPayoutChannel(c.payoutChannel);
    }
    if (c.payoutAccountNumber) setPayoutAccountNumber(c.payoutAccountNumber);
    if (c.payoutAccountName) setPayoutAccountName(c.payoutAccountName);
    if (c.idDocumentUrl) setIdDocUrls([c.idDocumentUrl]);
  }, [credentialsQuery.data]);

  const submitPostingFeeMutation = trpc.products.submitPostingFeePayment.useMutation({
    onSuccess: () => {
      setPayingListingId(null);
      setFeeRef("");
      setFeeScreenshots([]);
      setFeeStatusMsg("Posting fee proof submitted! Admin will verify and publish your listing.");
      myListingsQuery.refetch();
      setTimeout(() => setFeeStatusMsg(null), 5000);
    },
  });

  const initiatePostingFeeMutation = trpc.products.initiatePostingFeeCheckout.useMutation({
    onSuccess: (res) => {
      setTxsureError(null);
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      if (res.publishedImmediately) {
        setFeeStatusMsg("Listing published live!");
        myListingsQuery.refetch();
      }
    },
    onError: (err) => {
      setTxsureError(err.message || "Could not start TXSure checkout.");
    },
  });

  const [disputeOrder, setDisputeOrder] = useState<{ id: string; orderNumber: string } | null>(null);
  const [disputeReason, setDisputeReason] = useState<"DAMAGED_ITEM" | "WRONG_ITEM" | "UNDELIVERED" | "FRAUD_SUSPECTED" | "OTHER">("DAMAGED_ITEM");
  const [disputeDescription, setDisputeDescription] = useState("");
  const [chatTarget, setChatTarget] = useState<{ orderId?: string; exchangeId?: string; label: string } | null>(null);
  const [chatText, setChatText] = useState("");

  const chatMessagesQuery = trpc.messages.list.useQuery(
    chatTarget?.orderId
      ? { orderId: chatTarget.orderId }
      : { exchangeId: chatTarget?.exchangeId },
    { enabled: Boolean(isSignedIn && chatTarget), refetchInterval: 5000 }
  );

  const sendMessageMutation = trpc.messages.send.useMutation({
    onSuccess: () => {
      setChatText("");
      chatMessagesQuery.refetch();
    },
  });

  const respondExchangeMutation = trpc.exchanges.respond.useMutation({
    onSuccess: () => {
      exchangesQuery.refetch();
    },
  });

  const raiseDisputeMutation = trpc.disputes.raiseDispute.useMutation({
    onSuccess: () => {
      setDisputeOrder(null);
      setDisputeDescription("");
      ordersQuery.refetch();
    },
  });

  const confirmHandoverMutation = trpc.orders.confirmP2PHandover.useMutation({
    onSuccess: (_, vars) => {
      if (vars.role === "BUYER") {
        setCompletedOrderIds((prev) => ({ ...prev, [vars.orderId]: true }));
      }
      ordersQuery.refetch();
      sellerOrdersQuery.refetch();
    },
  });

  const submitExchangeFeeMutation = trpc.exchanges.submitExchangeFeeProof.useMutation({
    onSuccess: () => {
      setPayingExchangeId(null);
      setExFeeRef("");
      exchangesQuery.refetch();
    },
  });

  const initiateExchangeFeeMutation = trpc.exchanges.initiateExchangeFeeCheckout.useMutation({
    onSuccess: (res) => {
      setTxsureError(null);
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      if (res.confirmedImmediately) {
        exchangesQuery.refetch();
      }
    },
    onError: (err) => {
      setTxsureError(err.message || "Could not start TXSure checkout.");
    },
  });

  const syncTxsureMutation = trpc.finance.syncTxsurePayment.useMutation({
    onSuccess: (res) => {
      setTxsureError(null);
      if (res.txsureStatus === "approved" || res.localStatus === "VERIFIED") {
        setTxsureNotice("TXSure payment approved! Your item/order has been unlocked.");
      } else if (res.txsureStatus === "submitted" || res.localStatus === "SUBMITTED") {
        setTxsureNotice("Payment proof submitted on TXSure and awaiting merchant approval.");
      } else if (res.txsureStatus === "rejected") {
        setTxsureError("TXSure payment was rejected. Please submit a valid transfer.");
      } else if (res.txsureStatus === "canceled" || res.txsureStatus === "expired") {
        setTxsureError(`TXSure checkout session ${res.txsureStatus}. You can start a new payment.`);
      } else {
        setTxsureNotice(`TXSure status: ${res.txsureStatus}`);
      }
      if (res.purpose === "LISTING_POST_FEE") setActiveTab("sales");
      if (res.purpose === "EXCHANGE_FEE") setActiveTab("exchanges");
      ordersQuery.refetch();
      myListingsQuery.refetch();
      exchangesQuery.refetch();
    },
    onError: (err) => {
      setTxsureError(err.message || "Could not verify TXSure payment status.");
    },
  });

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("txsure_session");
    const paymentId = params.get("payment_id");
    const txsureStatus = params.get("txsure_status");

    if (sessionId || paymentId) {
      if (txsureStatus === "canceled") {
        setTxsureError("TXSure checkout was canceled. You can retry whenever ready.");
      }
      syncTxsureMutation.mutate({
        paymentId: paymentId || undefined,
        sessionId: sessionId && !sessionId.includes("{") ? sessionId : undefined,
      });
      window.history.replaceState({}, "", "/activity");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitCredentialsMutation = trpc.auth.submitCredentials.useMutation({
    onSuccess: () => {
      setKycSuccessMsg("Verification details submitted!");
      credentialsQuery.refetch();
      setTimeout(() => setKycSuccessMsg(null), 4000);
    },
  });

  const deleteOrderMutation = trpc.orders.deleteMyOrder.useMutation({
    onSuccess: () => {
      ordersQuery.refetch();
      sellerOrdersQuery.refetch();
    },
  });

  const clearOrdersMutation = trpc.orders.clearNonPendingOrders.useMutation({
    onSuccess: () => {
      ordersQuery.refetch();
      sellerOrdersQuery.refetch();
    },
  });

  const deleteListingMutation = trpc.products.deleteMyListing.useMutation({
    onSuccess: () => {
      myListingsQuery.refetch();
    },
  });

  const clearListingsMutation = trpc.products.clearNonPendingListings.useMutation({
    onSuccess: () => {
      myListingsQuery.refetch();
    },
  });

  const deleteExchangeMutation = trpc.exchanges.deleteMyExchange.useMutation({
    onSuccess: () => {
      exchangesQuery.refetch();
    },
  });

  const clearExchangesMutation = trpc.exchanges.clearNonPendingExchanges.useMutation({
    onSuccess: () => {
      exchangesQuery.refetch();
    },
  });

  const isOrderDeletable = (order: any) =>
    Boolean(completedOrderIds[order.id]) ||
    ["COMPLETED", "DELIVERED", "SELLER_REJECTED", "CANCELLED", "REFUNDED"].includes(
      order.status
    ) ||
    order.payments?.[0]?.status === "REJECTED";

  const isListingDeletable = (listing: any) =>
    !["DRAFT", "PENDING_VALUATION", "VALUED", "ACCEPTED_AWAITING_FEE", "FEE_SUBMITTED"].includes(
      listing.status
    );

  const isExchangeDeletable = (ex: any) =>
    ["REJECTED", "CANCELLED", "COMPLETED", "HANDOVER_COMPLETED"].includes(ex.status);

  const realOrders = ordersQuery.data ?? [];
  const realSellerOrders = sellerOrdersQuery.data ?? [];
  const realListings = myListingsQuery.data ?? [];
  const realExchanges = exchangesQuery.data ?? [];
  const deletableOrdersCount = realOrders.filter(isOrderDeletable).length;
  const deletableSellerOrdersCount = realSellerOrders.filter(isOrderDeletable).length;
  const deletableListingsCount = realListings.filter(isListingDeletable).length;
  const deletableExchangesCount = realExchanges.filter(isExchangeDeletable).length;
  const displayedOrders = showAllPurchases ? realOrders : realOrders.slice(0, 3);
  const displayedListings = showAllListings ? realListings : realListings.slice(0, 3);
  const displayedSellerOrders = showAllSellerOrders ? realSellerOrders : realSellerOrders.slice(0, 3);
  const displayedExchanges = showAllExchanges ? realExchanges : realExchanges.slice(0, 3);
  const creds: any = credentialsQuery.data;

  const telebirrAccount = settingsQuery.data?.telebirrAccount || "+251911002233 (Bekise Account)";
  const cbeAccount = settingsQuery.data?.cbeAccount || "1000234567891 (Bekise Marketplace)";
  const allowManualFallback =
    settingsQuery.data?.enabledPaymentProviders?.includes("MANUAL_RECEIPT") ?? true;

  const togglePinVisibility = (orderId: string) => {
    setShowPin((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const copyPin = (pin: string, orderId: string) => {
    navigator.clipboard.writeText(pin);
    setCopiedPin(orderId);
    setTimeout(() => setCopiedPin(null), 2500);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 transition-colors duration-200">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-6">
          <Link href="/" className="hover:text-brand-600 transition">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-900 font-bold">Orders, Listings &amp; Verification</span>
        </div>

        {/* Title & Trust Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Orders, Listings &amp; Swaps
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              Track your purchases, item listings, swaps, and optional account verification.
            </p>
          </div>

          <Link
            href="/sell"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#059669] hover:bg-[#047857] text-white px-6 py-3 text-xs font-bold transition shadow-md shadow-emerald-600/20 active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5" /> Post a New Item
          </Link>
        </div>

        {txsureNotice && (
          <div className="mb-5 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-700 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {txsureNotice}
            </span>
            <button
              type="button"
              onClick={() => setTxsureNotice(null)}
              className="text-emerald-600 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {txsureError && (
          <div className="mb-5 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700 flex items-center justify-between gap-3">
            <span>{txsureError}</span>
            <button
              type="button"
              onClick={() => setTxsureError(null)}
              className="text-rose-600 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap border-b border-slate-200 gap-6 sm:gap-8 text-sm font-bold mb-6">
          <button
            onClick={() => setActiveTab("purchases")}
            className={`pb-3 transition relative cursor-pointer ${
              activeTab === "purchases"
                ? "text-[#F97316] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#F97316]"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            My Purchases ({realOrders.length})
          </button>

          <button
            onClick={() => setActiveTab("sales")}
            className={`pb-3 transition relative cursor-pointer ${
              activeTab === "sales"
                ? "text-[#059669] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#059669]"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            My Listings &amp; Sales ({realListings.length})
          </button>

          <button
            onClick={() => setActiveTab("exchanges")}
            className={`pb-3 transition relative cursor-pointer ${
              activeTab === "exchanges"
                ? "text-[#2563EB] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#2563EB]"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Exchange Proposals ({realExchanges.length})
          </button>

          <button
            onClick={() => setActiveTab("credentials")}
            className={`pb-3 transition relative cursor-pointer flex items-center gap-1.5 ${
              activeTab === "credentials"
                ? "text-slate-900 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-slate-900"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <BadgeCheck className="h-4 w-4" />
            Account Verification ({creds?.kycStatus || "UNVERIFIED"})
          </button>
        </div>

        {/* Tab 1: Purchases & Pickup Codes */}
        {activeTab === "purchases" && (
          <div className="space-y-4">
            {deletableOrdersCount > 0 && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-500">
                  Completed or rejected orders can be removed (pending orders are kept).
                </span>
                <button
                  type="button"
                  disabled={clearOrdersMutation.isPending}
                  onClick={() => clearOrdersMutation.mutate({ role: "BUYER" })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 px-3.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {clearOrdersMutation.isPending
                    ? "Clearing..."
                    : `Clear Done & Rejected (${deletableOrdersCount})`}
                </button>
              </div>
            )}
            {ordersQuery.isLoading && (
              <div className="text-center py-16 text-slate-500 text-sm">Loading orders…</div>
            )}
            {!ordersQuery.isLoading && realOrders.length === 0 && (
              <div className="bg-white rounded-3xl border border-slate-200/90 p-10 text-center shadow-xs">
                <Package className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                <p className="font-bold text-slate-900 mb-1">No protected purchases yet</p>
                <p className="text-xs text-slate-500 mb-4">
                  Browse the marketplace — message sellers directly or buy safely with Buyer Protection.
                </p>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white px-5 py-2 text-xs font-bold transition"
                >
                  Browse Marketplace
                </Link>
              </div>
            )}
            {displayedOrders.map((order: any) => {
              const isCompleted = completedOrderIds[order.id] || order.status === "COMPLETED";
              const pin: string | null =
                order.delivery?.recipientHandoverCode ?? order.recipientHandoverCode ?? null;
              const isLocked = !pin;
              const latestPayment = order.payments?.[0];
              const pendingTxsureUrl =
                latestPayment?.provider === "TXSURE" &&
                (latestPayment?.status === "PENDING" || latestPayment?.status === "SUBMITTED")
                  ? latestPayment?.gatewayCheckoutUrl
                  : null;

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-[24px] border border-slate-200/80 p-6 shadow-xs transition hover:shadow-md space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                      {order.product?.images?.[0]?.imageUrl ? (
                        <img
                          src={order.product.images[0].imageUrl}
                          alt={order.product.title}
                          className="h-14 w-14 rounded-2xl object-cover bg-slate-100 shrink-0"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center font-bold text-xs shrink-0">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 leading-snug">
                          {order.product?.title ?? "Item"}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          <span className="font-mono font-semibold text-slate-700">
                            {order.orderNumber ?? order.id.slice(0, 10).toUpperCase()}
                          </span>{" "}
                          &bull; {new Date(order.createdAt ?? Date.now()).toLocaleDateString()} &bull; Seller:{" "}
                          <strong className="text-slate-800">
                            {order.product?.seller?.profile?.fullName ?? order.product?.seller?.name ?? "Seller"}
                          </strong>{" "}
                          &bull; {order.product?.campus?.name ?? "Campus Meetup"}
                        </p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col sm:items-end justify-between gap-1.5 shrink-0">
                      <span
                        className={`text-xs font-bold ${
                          isCompleted
                            ? "text-[#059669]"
                            : order.status === "PAYMENT_VERIFIED" || order.status === "AT_HUB"
                            ? "text-[#F97316]"
                            : "text-slate-600"
                        }`}
                      >
                        {isCompleted
                          ? "Completed & Released"
                          : order.status === "PAYMENT_VERIFIED" || order.status === "AT_HUB"
                          ? "Verified · Ready for Handover PIN"
                          : order.status ?? "Pending"}
                      </span>
                      <span className="text-sm font-black text-slate-900">
                        ETB {Number(order.totalAmount ?? order.totalPayable ?? order.itemValue ?? 0).toLocaleString()}
                      </span>
                      {isOrderDeletable(order) && (
                        <button
                          type="button"
                          disabled={deleteOrderMutation.isPending}
                          onClick={() =>
                            deleteOrderMutation.mutate({ orderId: order.id, role: "BUYER" })
                          }
                          title="Delete order from history"
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-600 transition cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {pendingTxsureUrl && latestPayment && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-orange-50/70 border border-[#F97316]/20 px-4 py-2.5 text-xs">
                      <span className="text-slate-700">
                        <strong>TXSure Checkout:</strong>{" "}
                        {latestPayment.status === "PENDING"
                          ? "Complete your Telebirr / CBE transfer on TXSure."
                          : "Receipt submitted — awaiting verification."}
                      </span>
                      <div className="flex items-center gap-2">
                        {latestPayment.status === "PENDING" && (
                          <a
                            href={pendingTxsureUrl}
                            className="inline-flex items-center gap-1 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white px-3.5 py-1.5 font-bold transition"
                          >
                            Pay on TXSure <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={syncTxsureMutation.isPending}
                          onClick={() => syncTxsureMutation.mutate({ paymentId: latestPayment.id })}
                          className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" /> Sync Status
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Clean Paragraph & Bold Text PIN / Status Row (no nested boxes) */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                          <Lock className="h-3.5 w-3.5 text-[#F97316]" />
                          Pickup Code:
                        </span>
                        <span className="font-mono text-lg font-black tracking-widest text-slate-900">
                          {isLocked ? "• • • •" : showPin[order.id] ? pin : "••••"}
                        </span>
                        {!isLocked && (
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => togglePinVisibility(order.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline cursor-pointer"
                            >
                              {showPin[order.id] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              {showPin[order.id] ? "Hide" : "Reveal"}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyPin(pin!, order.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#F97316] cursor-pointer"
                            >
                              {copiedPin === order.id ? <Check className="h-3.5 w-3.5 text-[#059669]" /> : <Copy className="h-3.5 w-3.5" />}
                              {copiedPin === order.id ? "Copied" : "Copy"}
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {isLocked ? (
                          <>
                            <strong className="text-slate-800">Pending Verification:</strong> PIN unlocks once Admin verifies your payment receipt.
                          </>
                        ) : (
                          <>
                            <strong className="text-slate-800">Buyer Tip:</strong> Inspect the item in person before confirming handover and releasing payment.
                          </>
                        )}
                      </p>
                    </div>

                    {!isCompleted && !isLocked && (order.status === "PAYMENT_VERIFIED" || order.status === "AT_HUB" || order.status === "IN_DELIVERY" || order.status === "DELIVERED") && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          disabled={confirmHandoverMutation.isPending}
                          onClick={() =>
                            confirmHandoverMutation.mutate({
                              orderId: order.id,
                              role: "BUYER",
                              handoverPin: pin || undefined,
                            })
                          }
                          className="rounded-full bg-[#F97316] hover:bg-[#EA580C] px-6 py-2.5 text-xs font-bold text-white transition shadow-sm cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          {confirmHandoverMutation.isPending ? "Releasing..." : "I Inspected & Accept Item"}
                        </button>
                        {order.status !== "DISPUTED" && (
                          <button
                            type="button"
                            onClick={() => {
                              setDisputeOrder({ id: order.id, orderNumber: order.orderNumber });
                              setDisputeDescription("");
                            }}
                            className="rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-2.5 text-xs font-bold text-rose-600 transition cursor-pointer shrink-0"
                          >
                            Report Issue
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setChatTarget({ orderId: order.id, label: order.orderNumber })}
                          className="rounded-full border border-blue-200 bg-blue-50 hover:bg-blue-100 px-4 py-2.5 text-xs font-bold text-blue-700 transition cursor-pointer shrink-0"
                        >
                          Meetup Chat
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {realOrders.length > 3 && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllPurchases((prev) => !prev)}
                  className="rounded-full border border-slate-200 bg-white hover:bg-slate-50 px-6 py-2 text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  {showAllPurchases ? "View Less" : `View More (${realOrders.length - 3} older)`}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: My Listings & Sales */}
        {activeTab === "sales" && (
          <div className="space-y-8">
            {feeStatusMsg && (
              <p className="text-xs font-bold text-[#059669] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{feeStatusMsg}</span>
              </p>
            )}

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  My Submitted Listings ({realListings.length})
                </h2>
                {deletableListingsCount > 0 && (
                  <button
                    type="button"
                    disabled={clearListingsMutation.isPending}
                    onClick={() => clearListingsMutation.mutate()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 px-3.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {clearListingsMutation.isPending
                      ? "Clearing..."
                      : `Clear Non-Pending (${deletableListingsCount})`}
                  </button>
                )}
              </div>

              {myListingsQuery.isLoading && (
                <div className="text-center py-12 text-slate-500 text-sm">Loading listings…</div>
              )}

              {!myListingsQuery.isLoading && realListings.length === 0 && (
                <div className="bg-white rounded-3xl border border-slate-200/90 p-10 text-center shadow-xs">
                  <Package className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                  <p className="font-bold text-slate-900 mb-1">No listings yet</p>
                  <p className="text-xs text-slate-500 mb-4">
                    Submit your item for online review, pay the posting fee, and go live across campuses.
                  </p>
                  <Link
                    href="/sell"
                    className="inline-flex items-center gap-2 rounded-full bg-[#059669] hover:bg-[#047857] text-white px-5 py-2 text-xs font-bold transition"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Start Selling
                  </Link>
                </div>
              )}

              {displayedListings.map((listing: any) => {
                const feeDue = Number(listing.commissionAmount ?? 0);
                const latestListingPayment = listing.payments?.[0];
                const isPaid = Boolean(
                  listing.postingFeePaidAt || latestListingPayment?.status === "VERIFIED"
                );
                const isAwaitingFee = listing.status === "ACCEPTED_AWAITING_FEE";
                const isFeeSubmitted = listing.status === "FEE_SUBMITTED";
                const isRejected = listing.status === "REJECTED" || listing.status === "ARCHIVED";
                const isPendingReview = listing.status === "PENDING_VALUATION";
                const isFormOpen = payingListingId === listing.id;
                const needsOneTimePayment =
                  (isPendingReview || isFeeSubmitted) && !isPaid && feeDue > 0;

                return (
                  <div
                    key={listing.id}
                    className="bg-white rounded-[24px] border border-slate-200/80 p-6 shadow-xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{listing.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {listing.campus?.name ?? "Campus"} &bull;{" "}
                          <strong className="text-slate-900">
                            ETB {Number(listing.publishedPrice ?? listing.proposedPrice ?? 0).toLocaleString()}
                          </strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`text-xs font-bold ${
                            listing.status === "APPROVED"
                              ? "text-[#059669]"
                              : isRejected
                              ? "text-rose-600"
                              : isPaid || isFeeSubmitted
                              ? "text-[#2563EB]"
                              : "text-[#F97316]"
                          }`}
                        >
                          {listing.status === "APPROVED"
                            ? "Live on Marketplace"
                            : isAwaitingFee
                            ? `Pay ETB ${feeDue.toFixed(2)} Fee`
                            : isPaid && isPendingReview
                            ? "Fee Paid ✓ · Waiting for Admin Review"
                            : isFeeSubmitted
                            ? "Confirming Payment"
                            : isRejected
                            ? "Rejected by Admin"
                            : isPendingReview
                            ? "Pending Admin Review"
                            : listing.status ?? "Pending"}
                        </span>
                        {isListingDeletable(listing) && (
                          <button
                            type="button"
                            disabled={deleteListingMutation.isPending}
                            onClick={() =>
                              deleteListingMutation.mutate({ productId: listing.id })
                            }
                            title="Delete listing"
                            className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-600 transition cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        )}
                      </div>
                    </div>

                    {needsOneTimePayment && (
                      <div className="border-t border-slate-100 pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <p className="text-slate-600 leading-relaxed">
                          <strong className="text-slate-900">
                            One-Time Listing Fee (ETB {feeDue.toFixed(2)}):
                          </strong>{" "}
                          Complete payment via TXSure so your item goes live right after Admin approves.
                        </p>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {latestListingPayment?.gatewayCheckoutUrl ? (
                            <a
                              href={latestListingPayment.gatewayCheckoutUrl}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] hover:bg-[#047857] text-white px-4 py-2 text-xs font-bold transition"
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> Pay on TXSure
                            </a>
                          ) : (
                            <button
                              type="button"
                              disabled={initiatePostingFeeMutation.isPending}
                              onClick={() =>
                                initiatePostingFeeMutation.mutate({
                                  productId: listing.id,
                                  returnPath: "/activity",
                                  webBaseUrl:
                                    typeof window !== "undefined" ? window.location.origin : undefined,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] hover:bg-[#047857] text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              {initiatePostingFeeMutation.isPending
                                ? "Opening TXSure..."
                                : `Pay ETB ${feeDue.toFixed(2)} via TXSure`}
                            </button>
                          )}
                          {latestListingPayment?.id && (
                            <button
                              type="button"
                              disabled={syncTxsureMutation.isPending}
                              onClick={() => syncTxsureMutation.mutate({ paymentId: latestListingPayment.id })}
                              className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <RefreshCw className="h-3 w-3" /> Sync Status
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {isAwaitingFee && (
                      <div className="border-t border-slate-100 pt-3.5 space-y-3 text-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <p className="text-slate-600 leading-relaxed">
                            <strong className="text-slate-900">
                              Posting Fee Due (ETB {feeDue.toFixed(2)}):
                            </strong>{" "}
                            Pay instantly via TXSure (Telebirr / CBE / Awash) to publish your listing.
                          </p>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={initiatePostingFeeMutation.isPending}
                              onClick={() =>
                                initiatePostingFeeMutation.mutate({
                                  productId: listing.id,
                                  returnPath: "/activity",
                                  webBaseUrl:
                                    typeof window !== "undefined" ? window.location.origin : undefined,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] hover:bg-[#047857] text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              {initiatePostingFeeMutation.isPending
                                ? "Opening TXSure..."
                                : `Pay ETB ${feeDue.toFixed(2)} via TXSure (Recommended)`}
                            </button>
                            {allowManualFallback && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPayingListingId(isFormOpen ? null : listing.id);
                                  setFeeRef("");
                                  setFeeScreenshots([]);
                                }}
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                              >
                                <CreditCard className="h-3 w-3" />
                                {isFormOpen ? "Close Manual" : "Manual Transfer"}
                              </button>
                            )}
                          </div>
                        </div>

                        {isFormOpen && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              submitPostingFeeMutation.mutate({
                                productId: listing.id,
                                channel: feeChannel,
                                bankTransactionReference: feeRef.trim(),
                                screenshotUrl: feeScreenshots[0] || undefined,
                              });
                            }}
                            className="space-y-3.5 pt-2 border-t border-slate-100"
                          >
                            <p className="text-[11px] text-slate-500">
                              Manual Transfer: Send to Telebirr (<strong>{telebirrAccount}</strong>) or CBE (<strong>{cbeAccount}</strong>) and enter your transfer ref.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Payment Channel</label>
                                <select
                                  value={feeChannel}
                                  onChange={(e) => setFeeChannel(e.target.value as any)}
                                  className="w-full h-10 rounded-full border border-transparent bg-[#F3F5F9] px-4 text-xs text-slate-900 focus:bg-white focus:border-[#059669]/60 focus:ring-4 focus:ring-[#059669]/10 focus:outline-none"
                                >
                                  <option value="TELEBIRR">Telebirr</option>
                                  <option value="CBE_TRANSFER">CBE / CBE Birr</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">SMS Transaction Reference *</label>
                                <input
                                  type="text"
                                  required
                                  value={feeRef}
                                  onChange={(e) => setFeeRef(e.target.value)}
                                  placeholder="e.g. 7GA829104 or FT260948"
                                  className="w-full h-10 rounded-full border border-transparent bg-[#F3F5F9] px-4 text-xs font-mono text-slate-900 focus:bg-white focus:border-[#059669]/60 focus:ring-4 focus:ring-[#059669]/10 focus:outline-none"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Receipt Screenshot (Optional)</label>
                              <ImageUploader value={feeScreenshots} onChange={setFeeScreenshots} maxImages={1} />
                            </div>

                            <button
                              type="submit"
                              disabled={submitPostingFeeMutation.isPending}
                              className="inline-flex items-center gap-2 rounded-full bg-[#059669] hover:bg-[#047857] text-white px-6 py-2.5 text-xs font-bold shadow-md shadow-emerald-600/20 cursor-pointer disabled:opacity-50"
                            >
                              <Send className="h-3.5 w-3.5" />
                              {submitPostingFeeMutation.isPending ? "Submitting Proof..." : `Submit ETB ${feeDue.toFixed(2)} Fee Proof`}
                            </button>
                          </form>
                        )}
                      </div>
                    )}

                    {listing.adminNotes && (
                      <p className="border-t border-slate-100 pt-3 text-xs text-slate-600">
                        <strong className={isRejected ? "text-rose-600" : "text-[#059669]"}>
                          Admin Note:
                        </strong>{" "}
                        {listing.adminNotes}
                      </p>
                    )}

                    {isFeeSubmitted && !needsOneTimePayment && (
                      <p className="border-t border-slate-100 pt-3 text-xs text-slate-600">
                        <strong className="text-[#2563EB]">Confirming Payment:</strong> Your listing will go live automatically once payment is confirmed.
                      </p>
                    )}
                  </div>
                );
              })}

              {realListings.length > 3 && (
                <div className="pt-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllListings((prev) => !prev)}
                    className="rounded-full border border-slate-200 bg-white hover:bg-slate-50 px-6 py-2 text-xs font-bold text-slate-700 transition cursor-pointer"
                  >
                    {showAllListings ? "View Less" : `View More (${realListings.length - 3} older)`}
                  </button>
                </div>
              )}
            </div>

            {/* Incoming Seller Orders */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Incoming Buyer Orders ({realSellerOrders.length})
                </h2>
                {deletableSellerOrdersCount > 0 && (
                  <button
                    type="button"
                    disabled={clearOrdersMutation.isPending}
                    onClick={() => clearOrdersMutation.mutate({ role: "SELLER" })}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 px-3.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {clearOrdersMutation.isPending
                      ? "Clearing..."
                      : `Clear Done & Rejected (${deletableSellerOrdersCount})`}
                  </button>
                )}
              </div>

              {realSellerOrders.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No incoming buyer orders yet. Buyers can also message or call you directly if enabled on your listing.
                </p>
              ) : (
                <>
                  {displayedSellerOrders.map((order: any) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-[24px] border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900 text-sm">
                        {order.product?.title || "Item"} — {order.orderNumber}
                      </div>
                      <p className="text-slate-500 mt-1">
                        Buyer: <strong className="text-slate-800">{order.buyer?.profile?.fullName || order.buyer?.name || "Student Buyer"}</strong> &bull; Value: <strong className="text-slate-900">ETB {Number(order.itemValue || 0).toLocaleString()}</strong> &bull; Status: <strong className="text-[#059669]">{order.status}</strong>
                        {order.sellerHandoverConfirmed ? " · Handover Confirmed ✓" : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!order.sellerHandoverConfirmed &&
                        (order.status === "PAYMENT_VERIFIED" ||
                          order.status === "IN_DELIVERY" ||
                          order.status === "DELIVERED") && (
                        <button
                          type="button"
                          disabled={confirmHandoverMutation.isPending}
                          onClick={() =>
                            confirmHandoverMutation.mutate({
                              orderId: order.id,
                              role: "SELLER",
                            })
                          }
                          className="rounded-full bg-[#059669] hover:bg-[#047857] text-white px-4 py-2 text-xs font-bold cursor-pointer shrink-0"
                        >
                          Confirm Item Handed Over
                        </button>
                      )}
                      {isOrderDeletable(order) && (
                        <button
                          type="button"
                          disabled={deleteOrderMutation.isPending}
                          onClick={() =>
                            deleteOrderMutation.mutate({ orderId: order.id, role: "SELLER" })
                          }
                          title="Delete order from history"
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-[11px] font-bold text-rose-600 transition cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                  ))}
                  {realSellerOrders.length > 3 && (
                    <div className="pt-1 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setShowAllSellerOrders((prev) => !prev)}
                        className="rounded-full border border-slate-200 bg-white hover:bg-slate-50 px-6 py-2 text-xs font-bold text-slate-700 transition cursor-pointer"
                      >
                        {showAllSellerOrders
                          ? "View Less"
                          : `View More (${realSellerOrders.length - 3} older)`}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Exchange Proposals */}
        {activeTab === "exchanges" && (
          <div className="space-y-4">
            {deletableExchangesCount > 0 && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-500">
                  Completed or rejected swaps can be removed (pending proposals are kept).
                </span>
                <button
                  type="button"
                  disabled={clearExchangesMutation.isPending}
                  onClick={() => clearExchangesMutation.mutate()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 px-3.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {clearExchangesMutation.isPending
                    ? "Clearing..."
                    : `Clear Done & Rejected (${deletableExchangesCount})`}
                </button>
              </div>
            )}
            {exchangesQuery.isLoading && (
              <div className="text-center py-16 text-slate-500 text-sm">Loading exchanges…</div>
            )}
            {!exchangesQuery.isLoading && realExchanges.length === 0 && (
              <div className="bg-white rounded-3xl border border-slate-200/90 p-10 text-center shadow-xs">
                <ArrowLeftRight className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                <p className="font-bold text-slate-900 mb-1">No swap proposals yet</p>
                <p className="text-xs text-slate-500">
                  Open any product and propose an item swap.
                </p>
              </div>
            )}
            {displayedExchanges.map((ex: any) => (
              <div
                key={ex.id}
                className="bg-white rounded-[24px] border border-slate-200/80 p-6 shadow-xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center font-bold shrink-0">
                      <ArrowLeftRight className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {ex.offeredProduct?.title || ex.offeredItemDescription || "Exchange Proposal"}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Status:{" "}
                        <strong
                          className={
                            ex.status === "APPROVED" || ex.status === "FEE_CONFIRMED" || ex.status === "ACCEPTED"
                              ? "text-[#059669]"
                              : ex.status === "REJECTED"
                              ? "text-rose-600"
                              : "text-[#2563EB]"
                          }
                        >
                          {ex.status ?? "Pending"}
                        </strong>
                        {Number(ex.estudFee || 0) > 0 ? (
                          <> &bull; Exchange Fee: <strong className="text-slate-900">ETB {Number(ex.estudFee).toFixed(2)}</strong></>
                        ) : null}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {ex.status === "PROPOSED" && ex.receiverId === session?.user?.id && (
                      <>
                        <button
                          type="button"
                          disabled={respondExchangeMutation.isPending}
                          onClick={() =>
                            respondExchangeMutation.mutate({ exchangeId: ex.id, accept: true })
                          }
                          className="rounded-full bg-[#059669] hover:bg-[#047857] text-white px-4 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                        >
                          Accept Swap
                        </button>
                        <button
                          type="button"
                          disabled={respondExchangeMutation.isPending}
                          onClick={() =>
                            respondExchangeMutation.mutate({ exchangeId: ex.id, accept: false })
                          }
                          className="rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 px-4 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {ex.status === "PAYMENT_PENDING" && (
                      <>
                        <button
                          type="button"
                          disabled={initiateExchangeFeeMutation.isPending}
                          onClick={() =>
                            initiateExchangeFeeMutation.mutate({
                              exchangeId: ex.id,
                              returnPath: "/activity",
                              webBaseUrl:
                                typeof window !== "undefined" ? window.location.origin : undefined,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {initiateExchangeFeeMutation.isPending ? "Opening TXSure..." : "TXSure (Recommended)"}
                        </button>
                        {allowManualFallback && (
                          <button
                            type="button"
                            onClick={() => setPayingExchangeId(payingExchangeId === ex.id ? null : ex.id)}
                            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            {payingExchangeId === ex.id ? "Close" : "Manual Transfer"}
                          </button>
                        )}
                      </>
                    )}
                    {isExchangeDeletable(ex) && (
                      <button
                        type="button"
                        disabled={deleteExchangeMutation.isPending}
                        onClick={() => deleteExchangeMutation.mutate({ exchangeId: ex.id })}
                        title="Delete exchange from history"
                        className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-[11px] font-bold text-rose-600 transition cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    )}
                  </div>
                </div>

                {payingExchangeId === ex.id && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitExchangeFeeMutation.mutate({
                        exchangeId: ex.id,
                        channel: exFeeChannel,
                        bankTransactionReference: exFeeRef.trim(),
                      });
                    }}
                    className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-end"
                  >
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Channel</label>
                      <select
                        value={exFeeChannel}
                        onChange={(e) => setExFeeChannel(e.target.value as any)}
                        className="w-full h-10 rounded-full border border-transparent bg-[#F3F5F9] px-4 focus:bg-white focus:border-[#2563EB]/60 focus:ring-4 focus:ring-[#2563EB]/10 focus:outline-none"
                      >
                        <option value="TELEBIRR">Telebirr</option>
                        <option value="CBE_TRANSFER">CBE</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Transaction Reference</label>
                      <input
                        type="text"
                        required
                        value={exFeeRef}
                        onChange={(e) => setExFeeRef(e.target.value)}
                        placeholder="SMS Ref code"
                        className="w-full h-10 rounded-full border border-transparent bg-[#F3F5F9] px-4 font-mono focus:bg-white focus:border-[#2563EB]/60 focus:ring-4 focus:ring-[#2563EB]/10 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitExchangeFeeMutation.isPending}
                      className="h-10 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold px-5 shadow-md shadow-blue-600/20 cursor-pointer disabled:opacity-50"
                    >
                      {submitExchangeFeeMutation.isPending ? "Sending..." : "Submit Proof"}
                    </button>
                  </form>
                )}
              </div>
            ))}
            {realExchanges.length > 3 && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllExchanges((prev) => !prev)}
                  className="rounded-full border border-slate-200 bg-white hover:bg-slate-50 px-6 py-2 text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  {showAllExchanges ? "View Less" : `View More (${realExchanges.length - 3} older)`}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Optional Account Verification */}
        {activeTab === "credentials" && (
          <div className="bg-white rounded-[28px] border border-slate-100 p-6 sm:p-8 shadow-[0_16px_48px_-16px_rgba(15,23,42,0.10)] max-w-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <BadgeCheck className="h-5 w-5 text-[#F97316]" /> Account Verification (Optional)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Optional — you can buy and sell right away without filling this out. Adding your student ID and payout details gives you a Verified Seller badge.
                </p>
              </div>
              <span className="rounded-full px-3 py-1 text-xs font-bold border bg-orange-50 text-[#F97316] border-orange-200/70 shrink-0">
                {creds?.kycStatus || "UNVERIFIED"}
              </span>
            </div>

            {kycSuccessMsg && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200/70 p-3.5 text-xs font-semibold text-emerald-700">
                {kycSuccessMsg}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitCredentialsMutation.mutate({
                  studentIdNumber,
                  nationalIdNumber,
                  telegramHandle,
                  whatsappNumber,
                  payoutChannel,
                  payoutAccountNumber,
                  payoutAccountName,
                  idDocumentUrl: idDocUrls[0] || "",
                  termsAccepted: true,
                });
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Student ID Number</label>
                  <input
                    type="text"
                    value={studentIdNumber}
                    onChange={(e) => setStudentIdNumber(e.target.value)}
                    placeholder="e.g. UGR/1234/14"
                    className="w-full h-11 rounded-full bg-[#F3F5F9] border border-transparent px-4 text-slate-900 placeholder:text-slate-400 transition-all focus:bg-white focus:border-[#F97316]/60 focus:ring-4 focus:ring-[#F97316]/10 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">National / Fayda ID</label>
                  <input
                    type="text"
                    value={nationalIdNumber}
                    onChange={(e) => setNationalIdNumber(e.target.value)}
                    placeholder="Optional National ID"
                    className="w-full h-11 rounded-full bg-[#F3F5F9] border border-transparent px-4 text-slate-900 placeholder:text-slate-400 transition-all focus:bg-white focus:border-[#F97316]/60 focus:ring-4 focus:ring-[#F97316]/10 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Telegram Handle</label>
                  <input
                    type="text"
                    value={telegramHandle}
                    onChange={(e) => setTelegramHandle(e.target.value)}
                    placeholder="@username"
                    className="w-full h-11 rounded-full bg-[#F3F5F9] border border-transparent px-4 text-slate-900 placeholder:text-slate-400 transition-all focus:bg-white focus:border-[#F97316]/60 focus:ring-4 focus:ring-[#F97316]/10 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">WhatsApp Number</label>
                  <input
                    type="text"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+251 9..."
                    className="w-full h-11 rounded-full bg-[#F3F5F9] border border-transparent px-4 text-slate-900 placeholder:text-slate-400 transition-all focus:bg-white focus:border-[#F97316]/60 focus:ring-4 focus:ring-[#F97316]/10 focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#F3F5F9] border border-slate-200/40 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Payout Method</label>
                  <select
                    value={payoutChannel}
                    onChange={(e) => setPayoutChannel(e.target.value as any)}
                    className="w-full h-11 rounded-full bg-white border border-slate-200/70 px-4 text-slate-900 focus:border-[#F97316]/60 focus:ring-4 focus:ring-[#F97316]/10 focus:outline-none"
                  >
                    <option value="TELEBIRR">Telebirr</option>
                    <option value="CBE_TRANSFER">CBE</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Payout Account / Phone</label>
                  <input
                    type="text"
                    value={payoutAccountNumber}
                    onChange={(e) => setPayoutAccountNumber(e.target.value)}
                    placeholder="Account number"
                    className="w-full h-11 rounded-full bg-white border border-slate-200/70 px-4 text-slate-900 focus:border-[#F97316]/60 focus:ring-4 focus:ring-[#F97316]/10 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Account Holder Name</label>
                  <input
                    type="text"
                    value={payoutAccountName}
                    onChange={(e) => setPayoutAccountName(e.target.value)}
                    placeholder="Full name"
                    className="w-full h-11 rounded-full bg-white border border-slate-200/70 px-4 text-slate-900 focus:border-[#F97316]/60 focus:ring-4 focus:ring-[#F97316]/10 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Student / National ID Photo (Optional)</label>
                <ImageUploader value={idDocUrls} onChange={setIdDocUrls} maxImages={1} />
              </div>

              <button
                type="submit"
                disabled={submitCredentialsMutation.isPending}
                className="rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white px-7 py-3 text-xs font-bold shadow-md shadow-orange-500/25 cursor-pointer disabled:opacity-50"
              >
                {submitCredentialsMutation.isPending ? "Saving Credentials..." : "Save & Submit Optional KYC"}
              </button>
            </form>
          </div>
        )}
      </main>

      {disputeOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-slate-200 space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Report Order Issue</h3>
              <p className="text-xs text-slate-500 mt-1">
                Order {disputeOrder.orderNumber} &bull; Escrow payout will be paused during admin review.
              </p>
            </div>
            <select
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value as any)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800"
            >
              <option value="DAMAGED_ITEM">Damaged Item</option>
              <option value="WRONG_ITEM">Wrong Item</option>
              <option value="UNDELIVERED">Item Not Delivered</option>
              <option value="FRAUD_SUSPECTED">Fraud Suspected</option>
              <option value="OTHER">Other</option>
            </select>
            <textarea
              rows={3}
              value={disputeDescription}
              onChange={(e) => setDisputeDescription(e.target.value)}
              placeholder="Describe the issue (minimum 10 characters)..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-900"
            />
            {raiseDisputeMutation.error && (
              <p className="text-xs text-rose-600">{raiseDisputeMutation.error.message}</p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisputeOrder(null)}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={raiseDisputeMutation.isPending || disputeDescription.trim().length < 10}
                onClick={() =>
                  raiseDisputeMutation.mutate({
                    orderId: disputeOrder.id,
                    reason: disputeReason,
                    description: disputeDescription.trim(),
                  })
                }
                className="rounded-full bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {raiseDisputeMutation.isPending ? "Submitting..." : "Submit Dispute"}
              </button>
            </div>
          </div>
        </div>
      )}

      {chatTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">In-App Meetup Chat</h3>
                <p className="text-xs text-slate-500">{chatTarget.label} &bull; Coordinate safely without sharing phone numbers</p>
              </div>
              <button
                type="button"
                onClick={() => setChatTarget(null)}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-2 rounded-2xl bg-slate-50 p-3 border border-slate-100">
              {(chatMessagesQuery.data ?? []).length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  No messages yet. Suggest a campus meetup spot and time!
                </p>
              ) : (
                (chatMessagesQuery.data ?? []).map((m: any) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl px-3 py-2 text-xs max-w-[85%] ${
                      m.isMe
                        ? "ml-auto bg-[#0A2458] text-white"
                        : "bg-white border border-slate-200 text-slate-800"
                    }`}
                  >
                    <p className="font-bold text-[10px] opacity-75 mb-0.5">{m.isMe ? "You" : m.senderName}</p>
                    <p>{m.body}</p>
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                sendMessageMutation.mutate({
                  orderId: chatTarget.orderId,
                  exchangeId: chatTarget.exchangeId,
                  body: chatText.trim(),
                });
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Type campus meetup spot or time..."
                className="flex-1 rounded-full border border-slate-200 px-4 py-2 text-xs text-slate-900"
              />
              <button
                type="submit"
                disabled={sendMessageMutation.isPending || !chatText.trim()}
                className="rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
