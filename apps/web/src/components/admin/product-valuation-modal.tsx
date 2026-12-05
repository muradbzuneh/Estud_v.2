"use client";

import * as React from "react";
import {
  X,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Calendar,
  Tag,
  DollarSign,
  User,
  Plus,
  Minus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { trpc } from "@/trpc/client";

export interface ValuationModalProduct {
  id: string;
  title: string;
  code: string;
  category: { name: string; color?: string };
  seller: { name: string; handle: string };
  price: string;
  proposedPriceNum: number;
  status: string;
  statusVariant: "success" | "warning" | "neutral";
  posted: string;
  description?: string;
  condition?: string;
  isEducational?: boolean;
}

interface ProductValuationModalProps {
  product: ValuationModalProduct | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ProductValuationModal({
  product,
  isOpen,
  onClose,
  onSuccess,
}: ProductValuationModalProps) {
  const settingsQuery = trpc.finance.getPlatformSettings.useQuery(undefined, {
    enabled: isOpen,
  });

  const [approvedValue, setApprovedValue] = React.useState<number>(0);
  const [feeType, setFeeType] = React.useState<"PERCENTAGE" | "FIXED">("PERCENTAGE");
  const [feeValue, setFeeValue] = React.useState<number>(5);
  const [adminNotes, setAdminNotes] = React.useState<string>("");
  const [feedbackMessage, setFeedbackMessage] = React.useState<string>("");
  const [actionError, setActionError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (product) {
      setApprovedValue(product.proposedPriceNum || 0);
      setAdminNotes("");
      setFeedbackMessage("");
      setActionError(null);
    }
  }, [product]);

  React.useEffect(() => {
    if (settingsQuery.data) {
      setFeeType(settingsQuery.data.postingFeeType === "FIXED" ? "FIXED" : "PERCENTAGE");
      setFeeValue(Number(settingsQuery.data.postingFeeValue ?? 5));
    }
  }, [settingsQuery.data, product?.id]);

  const safeApprovedValue = Number.isFinite(approvedValue) ? Math.max(0, approvedValue) : 0;
  const safeFeeValue = Number.isFinite(feeValue) ? Math.max(0, feeValue) : 0;

  const postingFeeAmount =
    feeType === "FIXED"
      ? Number(safeFeeValue.toFixed(2))
      : Number(((safeApprovedValue * safeFeeValue) / 100).toFixed(2));
  const publishedBuyerPrice = Number(safeApprovedValue.toFixed(2));
  const isZeroFee = postingFeeAmount <= 0;

  const adjustFee = (delta: number) => {
    setFeeValue((prev) => Number(Math.max(0, (Number(prev) || 0) + delta).toFixed(2)));
  };

  // tRPC Mutations
  const valuateMutation = trpc.products.adminValuate.useMutation();
  const approveMutation = trpc.products.adminApproveListing.useMutation();
  const updateStatusMutation = trpc.products.adminUpdateStatus.useMutation();

  if (!isOpen || !product) return null;

  const handleValuateAndAccept = async () => {
    try {
      setActionError(null);
      await valuateMutation.mutateAsync({
        productId: product.id,
        approvedValue: safeApprovedValue,
        feeType,
        feeValue: safeFeeValue,
        publishImmediatelyIfZeroFee: isZeroFee,
        adminNotes: adminNotes || undefined,
      });

      await approveMutation.mutateAsync({
        productId: product.id,
        feedbackMessage:
          feedbackMessage ||
          (isZeroFee
            ? "Accepted online with ETB 0.00 posting fee and published live."
            : `Accepted online! Pay the ETB ${postingFeeAmount.toFixed(2)} posting fee to publish live.`),
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setActionError(err.message || "Failed to review and accept product");
    }
  };

  const handleReject = async () => {
    try {
      setActionError(null);
      await updateStatusMutation.mutateAsync({
        productId: product.id,
        status: "REJECTED",
        notes: adminNotes || "Listing does not comply with marketplace policy",
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setActionError(err.message || "Failed to reject listing");
    }
  };

  const isSubmitting =
    valuateMutation.isPending ||
    approveMutation.isPending ||
    updateStatusMutation.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in-0">
      <div className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-border bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                Online Acceptance &amp; Posting Fee Review
              </h2>
              <p className="text-xs text-muted-foreground">{product.code}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-lg"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {actionError && (
            <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 rounded-xl flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Product Overview Card */}
          <Card className="border-border/80 bg-background/50">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    {product.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-[10px]">
                      {product.category.name}
                    </Badge>
                    <Badge variant={product.statusVariant} className="text-[10px]">
                      {product.status}
                    </Badge>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-muted-foreground block">
                    Seller Asking Price
                  </span>
                  <span className="text-base font-bold text-foreground">
                    {product.price}
                  </span>
                </div>
              </div>

              {/* Seller details */}
              <div className="pt-2 border-t border-border flex items-center justify-between text-muted-foreground text-[11px]">
                <div className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-primary" />
                  <span>
                    Seller: <strong className="text-foreground">{product.seller.name}</strong> ({product.seller.handle})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{product.posted}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Posting Fee & Price Breakdown Card */}
          <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-4">
            <h4 className="font-semibold text-foreground text-xs flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-primary" />
              Custom Seller Posting Fee &amp; Buyer Price (ETB)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                  Approved Item Value (ETB)
                </label>
                <Input
                  type="number"
                  min="1"
                  step="0.01"
                  value={approvedValue}
                  onChange={(e) => setApprovedValue(Number(e.target.value))}
                  className="h-9 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                  Seller Posting Fee Type &amp; Value
                </label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={feeType}
                    onChange={(e) => setFeeType(e.target.value as "PERCENTAGE" | "FIXED")}
                    className="h-9 px-2 rounded-lg border border-input bg-background text-xs font-medium shrink-0"
                  >
                    <option value="PERCENTAGE">% Percent</option>
                    <option value="FIXED">ETB Fixed</option>
                  </select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => adjustFee(feeType === "FIXED" ? -10 : -0.5)}
                    className="h-9 w-8 shrink-0"
                    title="Decrease fee"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </Button>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={feeValue}
                    onChange={(e) => setFeeValue(Number(e.target.value))}
                    className="h-9 text-xs font-semibold text-center"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => adjustFee(feeType === "FIXED" ? 10 : 0.5)}
                    className="h-9 w-8 shrink-0"
                    title="Increase fee"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                  Seller Posting Fee Due
                </label>
                <div className="h-9 px-3 rounded-lg border border-amber-500/30 bg-amber-500/10 flex items-center justify-between font-bold text-amber-700">
                  <span>ETB {postingFeeAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  <span className="text-[10px] font-medium">
                    {feeType === "PERCENTAGE" ? `${safeFeeValue}%` : "Flat ETB"}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                  Buyer Pays (Market Price — 0% Markup)
                </label>
                <div className="h-9 px-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 flex items-center font-bold text-emerald-700">
                  ETB {publishedBuyerPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground leading-relaxed">
              * Buyers pay the exact item price with <strong>0% marketplace markup</strong>. Sellers pay the{" "}
              <strong>ETB {postingFeeAmount.toFixed(2)}</strong> posting fee after online acceptance before the listing goes live.
            </p>
          </div>

          {/* Admin Decision Inputs */}
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">
                Admin Audit Notes (Internal Only)
              </label>
              <Input
                placeholder="Reason for fee adjustment, item condition check, etc."
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-foreground block mb-1">
                Feedback for Student Seller (Optional)
              </label>
              <Input
                placeholder="Message sent to student regarding acceptance & posting fee..."
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleReject}
            disabled={isSubmitting}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 text-xs gap-1.5"
          >
            <XCircle className="h-4 w-4" />
            <span>Reject Listing</span>
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-8 text-xs"
            >
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleValuateAndAccept}
              disabled={isSubmitting || safeApprovedValue <= 0}
              className="h-8 text-xs gap-1.5 font-semibold"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {isSubmitting
                  ? "Processing..."
                  : isZeroFee
                  ? "Accept & Publish Now"
                  : "Accept Online (Await Fee)"}
              </span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
