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
  Image as ImageIcon,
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
  image?: string;
  images?: string[];
  description?: string;
  condition?: string;
  isEducational?: boolean;
  postingFeePaidAt?: string | null;
  commissionAmount?: number;
  postingFeeType?: string;
  postingFeeValue?: number;
  latestPaymentStatus?: string | null;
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
  const [adminNotes, setAdminNotes] = React.useState<string>("");
  const [feedbackMessage, setFeedbackMessage] = React.useState<string>("");
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = React.useState(0);

  React.useEffect(() => {
    if (product) {
      setAdminNotes("");
      setFeedbackMessage("");
      setActionError(null);
      setActivePhotoIndex(0);
    }
  }, [product]);

  const approveMutation = trpc.products.adminApproveListing.useMutation();
  const updateStatusMutation = trpc.products.adminUpdateStatus.useMutation();

  if (!isOpen || !product) return null;

  const photos =
    product.images && product.images.length > 0
      ? product.images
      : product.image
      ? [product.image]
      : [];

  const postingFeeDue = Number(product.commissionAmount ?? 0);
  const isFeePaid =
    Boolean(product.postingFeePaidAt) ||
    product.latestPaymentStatus === "VERIFIED" ||
    postingFeeDue <= 0;

  const handleApproveAndPublish = async () => {
    try {
      setActionError(null);
      await approveMutation.mutateAsync({
        productId: product.id,
        feedbackMessage: feedbackMessage.trim() || undefined,
        adminNotes: adminNotes.trim() || undefined,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setActionError(err.message || "Failed to approve listing");
    }
  };

  const handleReject = async () => {
    try {
      setActionError(null);
      await updateStatusMutation.mutateAsync({
        productId: product.id,
        status: "REJECTED",
        notes: adminNotes || feedbackMessage || "Listing does not meet marketplace guidelines",
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setActionError(err.message || "Failed to reject listing");
    }
  };

  const isSubmitting = approveMutation.isPending || updateStatusMutation.isPending;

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
                Listing Review &amp; Approval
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
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {actionError && (
            <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 rounded-xl flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Product Uploaded Photos Preview */}
          {photos.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-primary" />
                  Uploaded Item Photos ({photos.length})
                </span>
              </div>
              <div className="rounded-xl border border-border bg-muted/20 overflow-hidden h-56 flex items-center justify-center">
                <img
                  src={photos[activePhotoIndex] || photos[0]}
                  alt={product.title}
                  className="max-h-full w-full object-contain"
                />
              </div>
              {photos.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {photos.map((src, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      className={`h-14 w-14 rounded-lg overflow-hidden border shrink-0 cursor-pointer ${
                        activePhotoIndex === idx ? "border-primary ring-2 ring-primary/40" : "border-border"
                      }`}
                    >
                      <img src={src} alt={`Thumb ${idx + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {/* Product Overview Card */}
          <Card className="border-border/80 bg-background/50">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-foreground">{product.title}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-[10px]">
                      {product.category.name}
                    </Badge>
                    {product.condition && (
                      <Badge variant="outline" className="text-[10px]">
                        {product.condition.replace(/_/g, " ")}
                      </Badge>
                    )}
                    <Badge variant={product.statusVariant} className="text-[10px]">
                      {product.status}
                    </Badge>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] text-muted-foreground block">Asking Price</span>
                  <span className="text-base font-bold text-foreground">{product.price}</span>
                </div>
              </div>

              {product.description && (
                <p className="text-xs text-muted-foreground leading-relaxed pt-1">
                  {product.description}
                </p>
              )}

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

          {/* Global Posting Fee Status (No per-product fee send-back) */}
          <div className="p-4 rounded-xl border border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <DollarSign className="h-4 w-4 text-primary" />
                Global Listing Fee Status
              </div>
              <p className="text-[11px] text-muted-foreground">
                Applied automatically from Global Settings (
                {product.postingFeeType === "FIXED"
                  ? `ETB ${Number(product.postingFeeValue ?? 0).toFixed(2)} flat`
                  : `${Number(product.postingFeeValue ?? 0)}%`}
                ):{" "}
                <strong className="text-foreground">ETB {postingFeeDue.toFixed(2)}</strong>
              </p>
            </div>
            <Badge
              variant="outline"
              className={`text-[11px] font-bold shrink-0 ${
                isFeePaid
                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                  : "bg-amber-500/10 text-amber-600 border-amber-500/30"
              }`}
            >
              {postingFeeDue <= 0
                ? "Free (ETB 0.00)"
                : isFeePaid
                ? "Fee Paid via TXSure ✓"
                : product.latestPaymentStatus === "SUBMITTED"
                ? "TXSure Proof Submitted"
                : "TXSure Payment Pending"}
            </Badge>
          </div>

          {/* Admin Decision Inputs */}
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">
                Internal Admin Note (Optional)
              </label>
              <Input
                placeholder="Notes on item condition or verification..."
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-foreground block mb-1">
                Message for Seller (Optional)
              </label>
              <Input
                placeholder="Reason if rejecting, or confirmation note..."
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
              onClick={handleApproveAndPublish}
              disabled={isSubmitting}
              className="h-8 text-xs gap-1.5 font-semibold"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {isSubmitting
                  ? "Processing..."
                  : isFeePaid
                  ? "Approve & Publish Live"
                  : "Approve (Publish Once Paid)"}
              </span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
