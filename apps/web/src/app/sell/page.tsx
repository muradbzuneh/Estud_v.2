"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Lock,
  UserCheck,
  Loader2,
  Phone,
  ShieldCheck,
  MapPin,
  Package,
  ChevronDown,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ImageUploader } from "@/components/image-uploader";
import {
  CLEAN_MODAL_CARD,
  CLEAN_PILL_INPUT,
  CLEAN_SUBCARD,
  CLEAN_TEXTAREA,
  CleanCircleCheck,
  FormStepper,
  getPrimaryBtnClass,
} from "@/components/ui/form-primitives";
import { trpc } from "@/trpc/client";
import { useSession } from "@/lib/auth-client";

export default function SellPage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = useSession();

  const institutionsQuery = trpc.auth.listInstitutions.useQuery();
  const adminCampusOptions = React.useMemo(() => {
    const insts = institutionsQuery.data ?? [];
    const options: Array<{ campusId: string; institutionId: string; label: string }> = [];
    for (const inst of insts) {
      if (inst.campuses && inst.campuses.length > 0) {
        for (const c of inst.campuses) {
          options.push({
            campusId: c.id,
            institutionId: inst.id,
            label: `${inst.shortCode} – ${c.name}`,
          });
        }
      }
    }
    return options;
  }, [institutionsQuery.data]);

  // Multi-step continuous form state (1 = Item Details, 2 = Visibility & Contact)
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1: Item Details
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [condition, setCondition] = useState("like_new");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState<number | "">("");
  const [images, setImages] = useState<string[]>([]);
  const [allowExchange, setAllowExchange] = useState(true);

  // Step 2: Campus / Address & Visibility Preferences
  const [selectedCampusId, setSelectedCampusId] = useState("");
  const [sellerContactAddress, setSellerContactAddress] = useState("");
  const [showSellerContact, setShowSellerContact] = useState(false);
  const [sellerContactPhone, setSellerContactPhone] = useState("");
  const [sellerContactHandle, setSellerContactHandle] = useState("");
  const [allowInAppP2P, setAllowInAppP2P] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [feePayMethod, setFeePayMethod] = useState<"MANUAL" | "TXSURE">("MANUAL");
  const [feeChannel, setFeeChannel] = useState<"TELEBIRR" | "CBE_TRANSFER">("TELEBIRR");
  const [feeTransactionRef, setFeeTransactionRef] = useState("");
  const [isAutoApproved, setIsAutoApproved] = useState(false);

  React.useEffect(() => {
    if (adminCampusOptions.length > 0 && !selectedCampusId) {
      setSelectedCampusId(adminCampusOptions[0].campusId);
    }
  }, [adminCampusOptions, selectedCampusId]);

  const activeCampusObj =
    adminCampusOptions.find((c) => c.campusId === selectedCampusId) || adminCampusOptions[0];
  const campus = activeCampusObj?.label || "Campus Hub";

  const categoriesQuery = trpc.products.listCategories.useQuery();
  const settingsQuery = trpc.finance.getPlatformSettings.useQuery();
  const submitListingMutation = trpc.products.submitListing.useMutation();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const numericPrice = typeof price === "number" ? price : 0;
  const feeType = settingsQuery.data?.postingFeeType === "FIXED" ? "FIXED" : "PERCENTAGE";
  const feeValue = Number(settingsQuery.data?.postingFeeValue ?? 5);
  const estimatedPostingFee =
    numericPrice > 0
      ? feeType === "FIXED"
        ? Number(feeValue.toFixed(2))
        : Number(((numericPrice * feeValue) / 100).toFixed(2))
      : 0;

  const handleNextStep = () => {
    setErrorMessage(null);
    if (images.length === 0) {
      setErrorMessage("Please upload at least 1 clear photo of your item.");
      return;
    }
    if (!title.trim() || title.trim().length < 3) {
      setErrorMessage("Please enter a descriptive item title (at least 3 characters).");
      return;
    }
    if (!numericPrice || numericPrice < 10) {
      setErrorMessage("Please enter a valid item price (minimum ETB 10).");
      return;
    }
    setStep(2);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!session?.user) {
      setErrorMessage("Please sign in with your student account to list items.");
      return;
    }

    if (!showSellerContact && !allowInAppP2P) {
      setErrorMessage("Please enable at least one option: Direct Contact or Protected Online Checkout.");
      return;
    }

    if (showSellerContact) {
      if (!sellerContactPhone.trim() && !sellerContactHandle.trim()) {
        setErrorMessage("Since you enabled contact visibility, enter your phone number or Telegram/WhatsApp handle.");
        return;
      }
      if (!sellerContactAddress.trim() && !activeCampusObj?.campusId) {
        setErrorMessage("Please select a campus or enter your meetup address for buyers.");
        return;
      }
    }

    if (!termsAccepted) {
      setErrorMessage("Please accept the Terms of Service & Listing Policy before submitting.");
      return;
    }

    if (estimatedPostingFee > 0 && feePayMethod === "MANUAL") {
      if (feeTransactionRef.trim().length < 6) {
        setErrorMessage(
          `Please transfer ETB ${estimatedPostingFee.toFixed(2)} and enter your 6+ character Telebirr/CBE transaction reference code.`
        );
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const activeCatId =
        categoriesQuery.data?.find((c) => c.slug === categoryId || c.id === categoryId)?.id ||
        categoriesQuery.data?.[0]?.id;

      if (!activeCatId) {
        throw new Error("Category not found. Please refresh.");
      }

      const conditionMap: Record<string, "NEW" | "LIKE_NEW" | "GOOD" | "FAIR"> = {
        brand_new: "NEW",
        like_new: "LIKE_NEW",
        good: "GOOD",
        fair: "FAIR",
      };

      const res = await submitListingMutation.mutateAsync({
        title: title.trim(),
        description: description.trim() || `Pre-owned ${title.trim()} on ${campus}.`,
        categoryId: activeCatId,
        condition: conditionMap[condition] || "LIKE_NEW",
        proposedPrice: numericPrice,
        institutionId: activeCampusObj?.institutionId,
        campusId: activeCampusObj?.campusId,
        isExchangeEligible: allowExchange,
        images:
          images.length > 0
            ? images
            : ["https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg"],
        showSellerContact,
        sellerContactPhone: showSellerContact ? sellerContactPhone.trim() || undefined : undefined,
        sellerContactHandle: showSellerContact ? sellerContactHandle.trim() || undefined : undefined,
        sellerContactAddress: sellerContactAddress.trim() || undefined,
        allowInAppP2P,
        termsAccepted: true,
        initiatePayment: true,
        postingFeePaymentMethod: estimatedPostingFee > 0 ? feePayMethod : undefined,
        postingFeeChannel: estimatedPostingFee > 0 && feePayMethod === "MANUAL" ? feeChannel : undefined,
        postingFeeTransactionRef:
          estimatedPostingFee > 0 && feePayMethod === "MANUAL"
            ? feeTransactionRef.trim()
            : undefined,
        webBaseUrl: typeof window !== "undefined" ? window.location.origin : undefined,
      });

      if ((res as any)?.checkoutUrl) {
        window.location.href = (res as any).checkoutUrl;
        return;
      }

      setIsSubmitting(false);
      setIsAutoApproved(Boolean((res as any)?.postingFeeAutoVerified));
      setIsSuccess(true);
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err?.message || "Failed to submit listing. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 transition-colors duration-200">
      <Navbar />

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-10">
        {sessionLoading ? (
          <div className="text-center py-24">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-brand-600 mb-2" />
            <p className="text-xs text-slate-400">Loading student session...</p>
          </div>
        ) : !session?.user ? (
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200/80 shadow-sm text-center max-w-lg mx-auto my-8 space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-500/10 text-brand-600">
              <Lock className="h-8 w-8" />
            </div>

            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Student Sign-In Required to Sell
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed max-w-sm mx-auto">
                Bekise protects campus buyers by ensuring every seller is an authenticated student. Sign in or register to submit your item right away.
              </p>
            </div>

            <div className="pt-2 space-y-3 max-w-xs mx-auto">
              <button
                type="button"
                onClick={() => router.push("/auth?callbackUrl=/sell")}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#F97316] hover:bg-[#EA580C] py-3.5 text-xs font-bold text-white shadow-md shadow-orange-500/25 hover:shadow-lg hover:shadow-orange-500/35 transition-all cursor-pointer"
              >
                <UserCheck className="h-4 w-4" /> Sign In to List Items
              </button>

              <Link
                href="/"
                className="block text-xs font-medium text-slate-500 hover:text-slate-800 transition"
              >
                Return to Marketplace
              </Link>
            </div>
          </div>
        ) : isSuccess ? (
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200/80 shadow-xs text-center max-w-xl mx-auto my-8 animate-in zoom-in-95 space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/20 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                {isAutoApproved ? "Posting Fee Verified & Listing Live!" : "Listing Submitted for Review!"}
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                {isAutoApproved ? (
                  <>
                    Your transfer was verified automatically and <strong className="text-slate-900">"{title}"</strong> is now published live on Bekise!
                  </>
                ) : (
                  <>
                    Your item <strong className="text-slate-900">"{title}"</strong> has been sent to Admin for quick approval before going live.
                  </>
                )}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200/60 text-left text-xs text-slate-600 space-y-2">
              <div className="flex justify-between">
                <span>Buyer Price (0% markup):</span>
                <span className="font-bold text-emerald-600">
                  ETB {numericPrice.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Posting Fee:</span>
                <span className="font-bold text-amber-600">
                  ETB {estimatedPostingFee.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({feeType === "FIXED" ? "Fixed ETB" : `${feeValue}%`})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Campus &amp; Address:</span>
                <span className="font-medium text-slate-900 text-right">
                  {campus}{sellerContactAddress.trim() ? ` · ${sellerContactAddress.trim()}` : ""}
                </span>
              </div>
            </div>

            <div className="flex gap-3 justify-center pt-2">
              <button
                onClick={() => router.push("/activity")}
                className="rounded-xl bg-brand-600 hover:bg-brand-500 px-6 py-3 text-xs font-semibold text-white transition cursor-pointer"
              >
                Track Status in Activity
              </button>
              <button
                onClick={() => {
                  setIsSuccess(false);
                  setStep(1);
                  setTitle("");
                  setPrice("");
                  setDescription("");
                  setImages([]);
                  setSellerContactPhone("");
                  setSellerContactHandle("");
                  setSellerContactAddress("");
                  setTermsAccepted(false);
                }}
                className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                List Another Item
              </button>
            </div>
          </div>
        ) : (
          <div className={`${CLEAN_MODAL_CARD} space-y-6`}>
            {/* Centered Header + Clean Numbered Stepper */}
            <div className="text-center space-y-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                List an Item on Bekise
              </h1>

              <FormStepper
                accent="emerald"
                currentStep={step}
                onStepClick={(s) => {
                  setErrorMessage(null);
                  if (s === 1) setStep(1);
                  else if (s === 2 && step === 1) handleNextStep();
                }}
                steps={[
                  { number: 1, label: "Item Details" },
                  { number: 2, label: "Visibility & Contact" },
                ]}
              />
            </div>

            {errorMessage && (
              <div className="rounded-2xl bg-rose-50/90 border border-rose-200/80 p-3.5 flex items-center gap-2.5 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {step === 1 ? (
                /* STEP 1: ITEM DETAILS ONLY */
                <div className="space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Item Photos *
                      </span>
                      <span className="text-[11px] text-slate-400">1–4 clear photos</span>
                    </div>
                    <ImageUploader value={images} onChange={setImages} maxImages={4} />
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                        Item Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Casio fx-991EX Calculator or Dell Latitude 5420"
                        className={CLEAN_PILL_INPUT}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                          Category *
                        </label>
                        <div className="relative">
                          <select
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className={`${CLEAN_PILL_INPUT} appearance-none pr-10 cursor-pointer`}
                          >
                            {categoriesQuery.data?.map((cat) => (
                              <option key={cat.id} value={cat.slug || cat.id}>
                                {cat.name}
                              </option>
                            )) || (
                              <>
                                <option value="electronics">Electronics &amp; Computing</option>
                                <option value="books">Books &amp; Study Materials</option>
                                <option value="fashion">Campus Fashion &amp; Dorm</option>
                              </>
                            )}
                          </select>
                          <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                          Condition *
                        </label>
                        <div className="relative">
                          <select
                            value={condition}
                            onChange={(e) => setCondition(e.target.value)}
                            className={`${CLEAN_PILL_INPUT} appearance-none pr-10 cursor-pointer`}
                          >
                            <option value="like_new">Used - Like New</option>
                            <option value="brand_new">Brand New / Sealed</option>
                            <option value="good">Used - Good Condition</option>
                            <option value="fair">Used - Fair Condition</option>
                          </select>
                          <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                        Asking Price (ETB) *
                      </label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                          ETB
                        </span>
                        <input
                          type="number"
                          required
                          min={10}
                          step="0.01"
                          value={price}
                          onChange={(e) => setPrice(e.target.value ? Number(e.target.value) : "")}
                          placeholder="e.g. 2500"
                          className={`${CLEAN_PILL_INPUT} pl-14 font-bold`}
                        />
                      </div>
                      {numericPrice > 0 && (
                        <p className="mt-2 px-1 text-xs text-slate-600">
                          Buyer pays <strong className="text-[#059669]">ETB {numericPrice.toLocaleString()}</strong> &bull; Est. Posting Fee <strong className="text-slate-800">ETB {estimatedPostingFee.toFixed(2)}</strong>
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Specs, included accessories, or condition notes..."
                        className={CLEAN_TEXTAREA}
                      />
                    </div>

                    <CleanCircleCheck
                      accent="emerald"
                      checked={allowExchange}
                      label="Open to student item exchange"
                      onChange={() => setAllowExchange((v) => !v)}
                    />
                  </div>

                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className={`${getPrimaryBtnClass("emerald")} w-full sm:w-auto min-w-[220px]`}
                    >
                      Save &amp; Continue <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                /* STEP 2: USER VISIBILITY PREFERENCES, CAMPUS & CONTACT */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                        University / Campus *
                      </label>
                      <div className="relative">
                        <select
                          value={selectedCampusId}
                          onChange={(e) => setSelectedCampusId(e.target.value)}
                          className={`${CLEAN_PILL_INPUT} appearance-none pr-10 cursor-pointer`}
                          disabled={institutionsQuery.isLoading}
                        >
                          {adminCampusOptions.length === 0 ? (
                            <option value="">
                              {institutionsQuery.isLoading ? "Loading campuses..." : "No admin campuses configured"}
                            </option>
                          ) : (
                            adminCampusOptions.map((c) => (
                              <option key={c.campusId} value={c.campusId}>
                                {c.label}
                              </option>
                            ))
                          )}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                        Meetup Point {showSellerContact ? "*" : "(Optional)"}
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={sellerContactAddress}
                          onChange={(e) => setSellerContactAddress(e.target.value)}
                          placeholder="e.g. KIOT Main Gate, Dorm Block 4"
                          className={`${CLEAN_PILL_INPUT} pr-10`}
                        />
                        <MapPin className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Visibility Preferences */}
                  <div className="space-y-3">
                    <CleanCircleCheck
                      accent="emerald"
                      checked={showSellerContact}
                      label="Show my contact info on listing"
                      onChange={() => setShowSellerContact((v) => !v)}
                    />

                    {showSellerContact && (
                      <div className={`${CLEAN_SUBCARD} grid grid-cols-1 sm:grid-cols-2 gap-3.5`}>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                            Phone Number *
                          </label>
                          <div className="relative">
                            <input
                              type="tel"
                              value={sellerContactPhone}
                              onChange={(e) => setSellerContactPhone(e.target.value)}
                              placeholder="+251 911 223 344"
                              className="w-full h-11 rounded-full bg-white border border-slate-200/70 px-4 pr-10 text-xs text-slate-900 focus:outline-none focus:border-[#059669]/60 focus:ring-4 focus:ring-[#059669]/10"
                            />
                            <Phone className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                            Telegram / WhatsApp (Optional)
                          </label>
                          <input
                            type="text"
                            value={sellerContactHandle}
                            onChange={(e) => setSellerContactHandle(e.target.value)}
                            placeholder="@username"
                            className="w-full h-11 rounded-full bg-white border border-slate-200/70 px-4 text-xs text-slate-900 focus:outline-none focus:border-[#059669]/60 focus:ring-4 focus:ring-[#059669]/10"
                          />
                        </div>
                      </div>
                    )}

                    <CleanCircleCheck
                      accent="emerald"
                      checked={allowInAppP2P}
                      label="Allow Protected Online Checkout"
                      onChange={() => setAllowInAppP2P((v) => !v)}
                    />
                  </div>

                  {estimatedPostingFee > 0 && (
                    <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-4 space-y-3 text-xs text-slate-700">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800">
                          Posting Fee ({feeType === "FIXED" ? `ETB ${feeValue.toFixed(2)} flat` : `${feeValue}%`})
                        </span>
                        <strong className="text-[#059669] text-sm">
                          ETB {estimatedPostingFee.toFixed(2)}
                        </strong>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setFeePayMethod("MANUAL")}
                          className={`rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                            feePayMethod === "MANUAL"
                              ? "border-[#059669] bg-white font-bold text-[#059669]"
                              : "border-slate-200 bg-white/60 text-slate-600"
                          }`}
                        >
                          Manual Transfer (Recommended)
                        </button>
                        {settingsQuery.data?.txsureConfigured !== false && (
                          <button
                            type="button"
                            onClick={() => setFeePayMethod("TXSURE")}
                            className={`rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                              feePayMethod === "TXSURE"
                                ? "border-[#059669] bg-white font-bold text-[#059669]"
                                : "border-slate-200 bg-white/60 text-slate-600"
                            }`}
                          >
                            TXSure Online
                          </button>
                        )}
                      </div>

                      {feePayMethod === "MANUAL" && (
                        <div className="space-y-2.5 pt-1">
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setFeeChannel("TELEBIRR")}
                              className={`flex-1 rounded-full py-1.5 text-[11px] font-bold border cursor-pointer ${
                                feeChannel === "TELEBIRR"
                                  ? "bg-[#059669] text-white border-[#059669]"
                                  : "bg-white text-slate-600 border-slate-200"
                              }`}
                            >
                              Telebirr ({settingsQuery.data?.telebirrAccount || "0911 002 233"})
                            </button>
                            <button
                              type="button"
                              onClick={() => setFeeChannel("CBE_TRANSFER")}
                              className={`flex-1 rounded-full py-1.5 text-[11px] font-bold border cursor-pointer ${
                                feeChannel === "CBE_TRANSFER"
                                  ? "bg-[#059669] text-white border-[#059669]"
                                  : "bg-white text-slate-600 border-slate-200"
                              }`}
                            >
                              CBE ({settingsQuery.data?.cbeAccount || "1000 2345 6789 1"})
                            </button>
                          </div>
                          <input
                            type="text"
                            required
                            value={feeTransactionRef}
                            onChange={(e) => setFeeTransactionRef(e.target.value)}
                            placeholder="Enter Telebirr/CBE Transfer Code (e.g. BL72K9M4X1)"
                            className="w-full h-10 rounded-full bg-white border border-slate-200 px-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#059669] focus:outline-none"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Terms Acceptance */}
                  <div className="space-y-1.5">
                    <CleanCircleCheck
                      accent="emerald"
                      checked={termsAccepted}
                      label="Accept Terms of Service & Listing Policy *"
                      onChange={() => setTermsAccepted((v) => !v)}
                    />
                    <p className="text-[11px] text-slate-400 pl-2">
                      <Link href="/terms" className="text-[#059669] font-semibold underline">
                        Terms of Service
                      </Link>{" "}
                      &bull;{" "}
                      <Link href="/privacy" className="text-[#059669] font-semibold underline">
                        Privacy Policy
                      </Link>
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setStep(1);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-xs font-semibold text-slate-600 hover:bg-[#F3F5F9] transition cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" /> Back
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`${getPrimaryBtnClass("emerald")} flex-1 sm:flex-none min-w-[200px]`}
                    >
                      {isSubmitting ? (
                        <span className="flex items-center gap-2">
                          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          Submitting...
                        </span>
                      ) : (
                        <>
                          {estimatedPostingFee > 0
                            ? `Submit & Pay ETB ${estimatedPostingFee.toFixed(2)}`
                            : "Submit Listing"}{" "}
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
