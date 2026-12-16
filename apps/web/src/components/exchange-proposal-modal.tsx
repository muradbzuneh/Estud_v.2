"use client";

import React, { useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  AlertCircle,
  X,
  Coins,
  ChevronDown,
} from "lucide-react";
import { ImageUploader } from "./image-uploader";
import { trpc } from "@/trpc/client";
import {
  CLEAN_MODAL_CARD,
  CLEAN_PILL_INPUT,
  CLEAN_SUBCARD,
  CLEAN_TEXTAREA,
  CleanCircleCheck,
  FormStepper,
  getPrimaryBtnClass,
} from "./ui/form-primitives";

interface ExchangeProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetProduct: {
    id: string;
    title: string;
    price: number;
    campus: string;
    sellerName: string;
  };
}

export function ExchangeProposalModal({
  isOpen,
  onClose,
  targetProduct,
}: ExchangeProposalModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [offeredTitle, setOfferedTitle] = useState("");
  const [offeredCondition, setOfferedCondition] = useState("Like New");
  const [offeredEstimatedValue, setOfferedEstimatedValue] = useState<number | "">("");
  const [cashBalanceType, setCashBalanceType] = useState<"none" | "buyer_pays" | "seller_pays">("none");
  const [cashDifference, setCashDifference] = useState<number | "">("");
  const [description, setDescription] = useState("");
  const [offeredImages, setOfferedImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const proposeMutation = trpc.exchanges.proposeMobile.useMutation();

  if (!isOpen) return null;

  const mapCondition = (
    cond: string
  ): "NEW" | "LIKE_NEW" | "GOOD" | "FAIR" => {
    if (cond === "Brand New") return "NEW";
    if (cond === "Like New") return "LIKE_NEW";
    if (cond === "Fair") return "FAIR";
    return "GOOD";
  };

  const handleNext = () => {
    setError(null);
    if (!offeredTitle.trim() || !offeredEstimatedValue) {
      setError("Please describe the item you want to trade and provide an estimated value.");
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (offeredImages.length === 0) {
      setError("Please attach at least 1 photo of your item for condition verification.");
      return;
    }

    const cashNote =
      cashBalanceType !== "none" && cashDifference
        ? `${cashBalanceType === "buyer_pays" ? "Requester adds" : "Seller adds"} ETB ${Number(cashDifference).toLocaleString()}. `
        : "";

    setIsSubmitting(true);
    try {
      await proposeMutation.mutateAsync({
        requestedProductId: targetProduct.id,
        offeredItemTitle: offeredTitle.trim(),
        offeredItemCondition: mapCondition(offeredCondition),
        offeredItemEstimatedValue: Number(offeredEstimatedValue),
        offeredItemImageUrl: offeredImages[0],
        campus: targetProduct.campus,
        notes: `${cashNote}${description.trim()}`.trim() || undefined,
      });
      setIsSuccess(true);
    } catch (err: any) {
      setError(err?.message || "Failed to send exchange proposal. Please sign in and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2458]/40 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className={`${CLEAN_MODAL_CARD} max-w-xl max-h-[92vh] overflow-y-auto`}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F9] text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {isSuccess ? (
          <div className="text-center py-6 space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-600/12 text-[#2563EB] animate-in zoom-in-75">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">Exchange Proposal Sent!</h3>
              <p className="mt-2 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                Your proposal to trade{" "}
                <span className="font-semibold text-slate-900">&ldquo;{offeredTitle}&rdquo;</span>{" "}
                for{" "}
                <span className="font-semibold text-slate-900">
                  &ldquo;{targetProduct.title}&rdquo;
                </span>{" "}
                has been delivered to {targetProduct.sellerName}.
              </p>
            </div>

            <div className={`${CLEAN_SUBCARD} text-left text-xs space-y-1`}>
              <p className="font-bold text-slate-900">Next Steps</p>
              <p className="text-slate-600 leading-relaxed">
                If accepted, Bekise will assign a campus inspection rep at{" "}
                {targetProduct.campus} to verify both items before completing the swap.
              </p>
            </div>

            <button type="button" onClick={onClose} className={getPrimaryBtnClass("blue")}>
              Done &amp; Return to Product
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Centered Header + Stepper */}
            <div className="text-center space-y-2 pt-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2563EB]">
                <ArrowLeftRight className="h-4 w-4" />
                <span>Trading for {targetProduct.title} (ETB {targetProduct.price.toLocaleString()})</span>
              </div>
              <h3 className="text-xl font-bold text-slate-900">Propose Item Exchange</h3>
              <FormStepper
                accent="blue"
                currentStep={step}
                onStepClick={(s) => setStep(s as 1 | 2)}
                steps={[
                  { number: 1, label: "Offered Item" },
                  { number: 2, label: "Photos & Notes" },
                ]}
              />
            </div>

            {error && (
              <div className="rounded-2xl bg-rose-50/90 border border-rose-200/80 p-3.5 flex items-center gap-2.5 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {step === 1 ? (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                      Item You Are Offering *
                    </label>
                    <input
                      type="text"
                      required
                      value={offeredTitle}
                      onChange={(e) => setOfferedTitle(e.target.value)}
                      placeholder="e.g. iPad 9th Gen 64GB WiFi or Galaxy S21"
                      className={CLEAN_PILL_INPUT}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                        Item Condition
                      </label>
                      <div className="relative">
                        <select
                          value={offeredCondition}
                          onChange={(e) => setOfferedCondition(e.target.value)}
                          className={`${CLEAN_PILL_INPUT} appearance-none pr-10 cursor-pointer`}
                        >
                          <option value="Brand New">Brand New / Sealed</option>
                          <option value="Like New">Used • Like New</option>
                          <option value="Good">Used • Good Condition</option>
                          <option value="Fair">Used • Fair</option>
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                        Your Item Value (ETB) *
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={offeredEstimatedValue}
                        onChange={(e) =>
                          setOfferedEstimatedValue(e.target.value === "" ? "" : Number(e.target.value))
                        }
                        placeholder="e.g. 16000"
                        className={CLEAN_PILL_INPUT}
                      />
                    </div>
                  </div>

                  {/* Cash Top-Up Balance */}
                  <div className={`${CLEAN_SUBCARD} space-y-3`}>
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <Coins className="h-4 w-4 text-[#2563EB]" />
                      Cash Difference (Optional)
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <CleanCircleCheck
                        accent="blue"
                        checked={cashBalanceType === "none"}
                        label="Even Trade"
                        onChange={() => {
                          setCashBalanceType("none");
                          setCashDifference("");
                        }}
                      />
                      <CleanCircleCheck
                        accent="blue"
                        checked={cashBalanceType === "buyer_pays"}
                        label="+ I Pay Cash"
                        onChange={() => setCashBalanceType("buyer_pays")}
                      />
                      <CleanCircleCheck
                        accent="blue"
                        checked={cashBalanceType === "seller_pays"}
                        label="+ Seller Pays"
                        onChange={() => setCashBalanceType("seller_pays")}
                      />
                    </div>

                    {cashBalanceType !== "none" && (
                      <div className="pt-1">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                          {cashBalanceType === "buyer_pays"
                            ? "Cash amount you add (ETB)"
                            : "Cash amount requested (ETB)"}
                        </label>
                        <input
                          type="number"
                          required
                          min={10}
                          value={cashDifference}
                          onChange={(e) =>
                            setCashDifference(e.target.value === "" ? "" : Number(e.target.value))
                          }
                          placeholder="e.g. 2000"
                          className="w-full h-11 rounded-full bg-white border border-slate-200/80 px-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB]/60 focus:ring-4 focus:ring-[#2563EB]/10 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button type="button" onClick={handleNext} className={getPrimaryBtnClass("blue")}>
                      Save &amp; Continue
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                      Photos of Your Item *
                    </label>
                    <ImageUploader
                      folder="products"
                      maxImages={3}
                      value={offeredImages}
                      onChange={(urls) => setOfferedImages(urls)}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                      Notes (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Condition details or accessories included..."
                      className={CLEAN_TEXTAREA}
                    />
                  </div>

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
                      className={`${getPrimaryBtnClass("blue")} flex-1`}
                    >
                      {isSubmitting ? "Submitting Proposal..." : "Send Exchange Offer"}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
