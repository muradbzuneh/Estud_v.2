"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  AlertCircle,
  Lock,
  ArrowRight,
  ExternalLink,
  X,
  UserCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { ImageUploader } from "./image-uploader";
import { trpc } from "@/trpc/client";
import { useSession } from "@/lib/auth-client";
import {
  CLEAN_MODAL_CARD,
  CLEAN_PILL_INPUT,
  CLEAN_PRIMARY_BTN,
  CLEAN_SUBCARD,
  CleanCircleCheck,
  FormStepper,
} from "./ui/form-primitives";

interface EscrowCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: {
    id: string;
    title: string;
    price: number;
    campus: string;
    sellerName: string;
  };
}

export function EscrowCheckoutModal({ isOpen, onClose, product }: EscrowCheckoutModalProps) {
  const router = useRouter();
  const { data: session } = useSession();

  const settingsQuery = trpc.finance.getPlatformSettings.useQuery(undefined, {
    enabled: isOpen,
  });

  const [mode, setMode] = useState<"txsure" | "manual">("manual");
  const [step, setStep] = useState<1 | 2>(1);
  const [paymentProvider, setPaymentProvider] = useState<"telebirr" | "cbe">("telebirr");
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);
  const [transactionRef, setTransactionRef] = useState("");
  const [evidenceUrls, setEvidenceUrls] = useState<string[]>([]);
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [autoVerified, setAutoVerified] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const txsureCheckoutMutation = trpc.orders.initiateTxsureEscrowCheckout.useMutation();
  const manualCheckoutMutation = trpc.orders.checkoutWithEscrow.useMutation();

  if (!isOpen) return null;

  const isValidProductUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(product.id);

  const itemPrice = Number(product.price || 0);
  const escrowFeeType = settingsQuery.data?.escrowFeeType === "FIXED" ? "FIXED" : "PERCENTAGE";
  const escrowFeeValue = Number(settingsQuery.data?.escrowFeeValue ?? 0);
  const escrowFee =
    escrowFeeType === "FIXED"
      ? Number(escrowFeeValue.toFixed(2))
      : Number(((itemPrice * escrowFeeValue) / 100).toFixed(2));
  const totalAmount = Number((itemPrice + escrowFee).toFixed(2));

  const telebirrAccount = settingsQuery.data?.telebirrAccount || "0911 002 233";
  const cbeAccount = settingsQuery.data?.cbeAccount || "1000 2345 6789 1";
  const enabledProviders = settingsQuery.data?.enabledPaymentProviders ?? ["TXSURE", "MANUAL_RECEIPT"];
  const allowManualFallback = enabledProviders.includes("MANUAL_RECEIPT");
  const allowTxsure =
    settingsQuery.data?.txsureConfigured !== false && enabledProviders.includes("TXSURE");

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAccount(key);
    setTimeout(() => setCopiedAccount(null), 2500);
  };

  const cleanErrorMessage = (err: unknown): string => {
    if (!err) return "Failed to initialize payment. Please verify your connection.";
    let rawMsg = (err as any)?.message || String(err);

    if (typeof rawMsg === "string" && rawMsg.startsWith("TRPCClientError:")) {
      rawMsg = rawMsg.replace(/^TRPCClientError:\s*/, "");
    }

    try {
      const parsed = JSON.parse(rawMsg);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .map((item: any) => item?.message || (typeof item === "string" ? item : null))
          .filter(Boolean)
          .join(". ");
      }
      if (parsed && typeof parsed === "object") {
        if (parsed.message) return String(parsed.message);
        if (parsed.error) return String(parsed.error);
      }
    } catch {
      // not JSON
    }

    if (typeof rawMsg === "string") {
      const match = rawMsg.match(/["']message["']\s*:\s*["']([^"']+)["']/);
      if (match && match[1]) return match[1];
    }

    return rawMsg;
  };

  const handleTxsurePay = async () => {
    if (!termsAccepted) {
      setErrorMsg("Please accept the Terms of Service before proceeding.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const result = await txsureCheckoutMutation.mutateAsync({
        productId: product.id,
        returnPath: "/activity",
        webBaseUrl: typeof window !== "undefined" ? window.location.origin : undefined,
        termsAccepted: true,
      });

      if (result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
        return;
      }
      setErrorMsg("TXSure did not return a checkout URL.");
    } catch (err: unknown) {
      setErrorMsg(cleanErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleManualSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termsAccepted) {
      setErrorMsg("Please accept the Terms of Service before submitting.");
      return;
    }

    const cleanRef = transactionRef.trim();
    if (!cleanRef || cleanRef.length < 2) {
      setErrorMsg("Please enter a valid SMS transaction reference code (e.g. 7GA829104 or FT260948).");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const channelMap: Record<string, "TELEBIRR" | "CBE_TRANSFER"> = {
      telebirr: "TELEBIRR",
      cbe: "CBE_TRANSFER",
    };

    try {
      const res = await manualCheckoutMutation.mutateAsync({
        productId: product.id,
        channel: channelMap[paymentProvider] || "TELEBIRR",
        bankTransactionReference: cleanRef,
        screenshotUrl: evidenceUrls[0] || "",
        senderAccountOrPhone: session?.user?.name || "Student Buyer",
        notes: `In-App P2P SafeTrade Escrow for ${product.title}`,
        termsAccepted: true,
      });
      setAutoVerified(Boolean((res as any)?.autoVerified));
      setIsSuccess(true);
    } catch (err: unknown) {
      setErrorMsg(cleanErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2458]/40 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className={`${CLEAN_MODAL_CARD} max-w-lg max-h-[92vh] overflow-y-auto`}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F9] text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {!isValidProductUuid ? (
          <div className="text-center py-6 space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/12 text-amber-600">
              <AlertCircle className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Sample Preview Listing</h3>
              <p className="mt-1.5 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                <strong>{product.title}</strong> ({product.id}) is a sample catalog preview, not a live database listing. Please open a live student listing from the marketplace to test checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className={`${CLEAN_PRIMARY_BTN} w-full`}
            >
              Close Preview
            </button>
          </div>
        ) : !session?.user ? (
          <div className="text-center py-6 space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F97316]/12 text-[#F97316]">
              <Lock className="h-7 w-7" />
            </div>

            <div>
              <h3 className="text-xl font-bold tracking-tight text-slate-900">
                Sign In Required for Protected Checkout
              </h3>
              <p className="mt-2 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                Bekise protects your money by holding it securely until you check the item and confirm pickup with your code. Please sign in to continue.
              </p>
            </div>

            <div className="pt-2 flex flex-col items-center gap-2 max-w-xs mx-auto">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  router.push(`/auth?callbackUrl=/products/${product.id}` as any);
                }}
                className={`${CLEAN_PRIMARY_BTN} w-full`}
              >
                <UserCheck className="h-4 w-4" /> Sign In to Continue
              </button>

              <button
                type="button"
                onClick={onClose}
                className="py-2 text-xs font-medium text-slate-500 hover:text-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : isSuccess ? (
          <div className="text-center py-6 space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 animate-in zoom-in-75">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-slate-900">
                {autoVerified ? "Transfer Verified & PIN Unlocked!" : "Payment Proof Submitted!"}
              </h3>
              <p className="mt-1.5 text-xs text-slate-500 max-w-sm mx-auto">
                {autoVerified ? (
                  <>
                    Your payment of{" "}
                    <strong className="text-slate-900">ETB {totalAmount.toLocaleString()}</strong> was verified instantly under Buyer Protection.
                  </>
                ) : (
                  <>
                    Your payment of{" "}
                    <strong className="text-slate-900">ETB {totalAmount.toLocaleString()}</strong> is awaiting verification under Buyer Protection.
                  </>
                )}
              </p>
            </div>

            <div className={`${CLEAN_SUBCARD} text-left`}>
              <div className="flex items-start gap-2.5">
                <Lock className="h-4 w-4 text-[#F97316] shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700 leading-relaxed">
                  <span className="font-bold text-slate-900">
                    {autoVerified ? "Pickup Code Ready!" : "Next Step: Verification & Pickup Code"}
                  </span>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {autoVerified ? (
                      <>
                        Transfer ref <strong>{transactionRef}</strong> verified. Your 4-digit pickup code is unlocked now in <strong>My Activity</strong>.
                      </>
                    ) : (
                      <>
                        Once verified (ref <strong>{transactionRef}</strong>), your 4-digit pickup code unlocks in <strong>My Activity</strong>.
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                router.push("/activity" as any);
              }}
              className={`${CLEAN_PRIMARY_BTN} w-full`}
            >
              View Order in My Activity
            </button>
          </div>
        ) : mode === "txsure" ? (
          <div className="space-y-5">
            <div className="text-center space-y-1.5 pt-1">
              <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200/70">
                <ShieldCheck className="h-3.5 w-3.5" /> Powered by TXSure Gateway
              </div>
              <h2 className="text-xl font-bold text-slate-900">Protected Checkout</h2>
              <p className="text-xs text-slate-500">
                Pay securely via Telebirr, CBE, CBE Birr, or Awash on TXSure hosted checkout.
              </p>
            </div>

            {errorMsg && (
              <div className="rounded-2xl bg-rose-50/90 border border-rose-200/80 p-3.5 flex items-start gap-2.5 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className={CLEAN_SUBCARD}>
              <div className="flex justify-between items-start gap-3">
                <div>
                  <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                    {product.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Seller: {product.sellerName} &bull; {product.campus}
                  </p>
                </div>
                <span className="text-xs font-extrabold text-slate-900 shrink-0">
                  ETB {itemPrice.toLocaleString()}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-200/70 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Service Fee</span>
                  <span className="font-semibold text-emerald-600">
                    {escrowFee <= 0
                      ? "ETB 0 (0% Buyer Fee)"
                      : `ETB ${escrowFee.toLocaleString()}`}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-900 pt-1">
                  <span>Total Protected Payment</span>
                  <span className="text-[#F97316]">ETB {totalAmount.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Method Switcher: Manual Transfer (Recommended) vs TXSure */}
            {allowManualFallback && allowTxsure && (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setMode("manual");
                    setStep(1);
                  }}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFC] hover:border-slate-300 p-3 text-left transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-slate-900">Manual Transfer</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9.5px] font-bold text-emerald-700">
                      Recommended
                    </span>
                  </div>
                  <p className="mt-1 text-[10.5px] text-slate-500">
                    Instant Telebirr / CBE code verify
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setMode("txsure");
                  }}
                  className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                    mode === "txsure"
                      ? "border-[#059669] bg-emerald-50/70"
                      : "border-slate-200 bg-[#F8FAFC] hover:border-slate-300"
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">TXSure Payment</div>
                  <p className="mt-1 text-[10.5px] text-slate-500">
                    Online Telebirr, CBE, or Awash
                  </p>
                </button>
              </div>
            )}

            <div className={`${CLEAN_SUBCARD} bg-orange-50/50 border-[#F97316]/20 text-xs text-slate-600 space-y-1`}>
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#F97316]" /> Pickup PIN Unlocks After Transfer
              </div>
              <p className="text-[11px] leading-relaxed">
                Complete your transfer via TXSure online checkout. Once transfer is verified, your 4-digit pickup code unlocks automatically in <strong>My Activity</strong>.
              </p>
            </div>

            <div className="space-y-1">
              <CleanCircleCheck
                checked={termsAccepted}
                label="Accept Checkout Terms"
                onChange={() => setTermsAccepted((v) => !v)}
              />
              <p className="text-[11px] text-slate-400 pl-1">
                Read{" "}
                <Link href="/terms" className="text-[#F97316] font-semibold underline" target="_blank">
                  Terms of Service
                </Link>
                .
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleTxsurePay}
                className={`${CLEAN_PRIMARY_BTN} flex-1 sm:flex-none`}
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Opening TXSure Checkout...
                  </span>
                ) : (
                  <>
                    Pay ETB {totalAmount.toLocaleString()} via TXSure{" "}
                    <ExternalLink className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            {allowManualFallback && (
              <div className="pt-1 border-t border-slate-100 text-center">
                <p className="text-[11px] text-slate-400">
                  Prefer direct transfer? Switch to <strong>Manual Transfer</strong> above.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="text-center space-y-2 pt-1">
              <h2 className="text-xl font-bold text-slate-900">Manual Transfer</h2>
              <FormStepper
                currentStep={step}
                onStepClick={(s) => setStep(s as 1 | 2)}
                steps={[
                  { number: 1, label: "Order & Wallet" },
                  { number: 2, label: "Confirm Proof" },
                ]}
              />
            </div>

            {errorMsg && (
              <div className="rounded-2xl bg-rose-50/90 border border-rose-200/80 p-3.5 flex items-start gap-2.5 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Select Transfer Wallet
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPaymentProvider("telebirr")}
                      className={`flex items-center justify-center gap-2 rounded-2xl border py-2.5 px-3 text-xs font-bold transition cursor-pointer ${
                        paymentProvider === "telebirr"
                          ? "border-[#0078D4] bg-[#0078D4]/10 text-[#0078D4]"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      <img
                        src="/images/logos/telebirr-icon.png"
                        alt="Telebirr"
                        className="h-5 w-5 object-contain shrink-0"
                      />
                      <span>Telebirr</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentProvider("cbe")}
                      className={`flex items-center justify-center gap-2 rounded-2xl border py-2.5 px-3 text-xs font-bold transition cursor-pointer ${
                        paymentProvider === "cbe"
                          ? "border-[#8B2F9E] bg-[#8B2F9E]/10 text-[#8B2F9E]"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      <img
                        src="/images/logos/cbe-icon.png"
                        alt="CBE"
                        className="h-5 w-5 object-contain shrink-0"
                      />
                      <span>CBE / Bank</span>
                    </button>
                  </div>
                </div>

                <div className={`${CLEAN_SUBCARD} flex items-center justify-between gap-2 bg-orange-50/50 border-[#F97316]/20`}>
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500">
                      Transfer to {paymentProvider === "telebirr" ? "Telebirr Account" : "CBE Account"}:
                    </div>
                    <div className="text-sm font-mono font-bold text-slate-900 truncate mt-0.5">
                      {paymentProvider === "telebirr" ? telebirrAccount : cbeAccount}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        (paymentProvider === "telebirr" ? telebirrAccount : cbeAccount).split(" ")[0] || "",
                        paymentProvider
                      )
                    }
                    className="flex items-center gap-1.5 shrink-0 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-[#F97316] border border-[#F97316]/30 hover:bg-orange-50 transition cursor-pointer shadow-2xs"
                  >
                    {copiedAccount === paymentProvider ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedAccount === paymentProvider ? "Copied" : "Copy"}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setMode("txsure")}
                    className="px-4 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition cursor-pointer"
                  >
                    Use TXSure Instead
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className={`${CLEAN_PRIMARY_BTN} flex-1 sm:flex-none`}
                  >
                    I Have Transferred ETB {totalAmount.toLocaleString()}{" "}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <form onSubmit={handleManualSubmitPayment} className="space-y-4">
                <div className={`${CLEAN_SUBCARD} flex items-center justify-between text-xs`}>
                  <span className="font-medium text-slate-600 truncate pr-3">{product.title}</span>
                  <span className="font-bold text-[#F97316] shrink-0">
                    ETB {totalAmount.toLocaleString()}
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                    SMS Transaction Reference *
                  </label>
                  <input
                    type="text"
                    required
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder={
                      paymentProvider === "telebirr"
                        ? "e.g. 7GA829104 or FT260948"
                        : "e.g. CBE-84920194"
                    }
                    className={`${CLEAN_PILL_INPUT} font-mono`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                    Receipt Screenshot (Optional)
                  </label>
                  <ImageUploader
                    value={evidenceUrls}
                    onChange={(urls) => setEvidenceUrls(urls)}
                    maxImages={1}
                  />
                </div>

                <CleanCircleCheck
                  checked={termsAccepted}
                  label="Accept Checkout Terms"
                  onChange={() => setTermsAccepted((v) => !v)}
                />

                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-full px-5 py-3 text-xs font-semibold text-slate-600 hover:bg-[#F3F5F9] transition cursor-pointer"
                  >
                    Back
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`${CLEAN_PRIMARY_BTN} flex-1`}
                  >
                    {isSubmitting ? "Submitting Proof..." : "Confirm & Pay Safely"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
