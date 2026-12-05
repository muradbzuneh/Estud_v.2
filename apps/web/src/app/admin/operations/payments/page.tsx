"use client";

import * as React from "react";
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  FileCheck,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StatusBadge, SectionTypeTag } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { trpc } from "@/trpc/client";
import { AdminPageWrapper } from "@/components/admin/page-wrapper";

export default function AdminPaymentsPage() {
  const [activeTab, setActiveTab] = React.useState<"ALL" | "SUBMITTED" | "VERIFIED" | "REJECTED">("ALL");
  const [purposeTab, setPurposeTab] = React.useState<"ALL" | "LISTING_POST_FEE" | "ORDER_ESCROW" | "EXCHANGE_FEE">("ALL");
  const [page, setPage] = React.useState(1);
  const pageSize = 10;

  // Selected verification state
  const [selectedPayment, setSelectedPayment] = React.useState<any | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");

  // Queries & Mutations
  const summaryQuery = trpc.finance.getFinancialSummary.useQuery();
  const paymentsQuery = trpc.finance.adminListPayments.useQuery({
    status: activeTab,
    purpose: purposeTab,
    page,
    pageSize,
  });

  const verifyMutation = trpc.finance.adminVerify.useMutation({
    onSuccess: () => {
      setSelectedPayment(null);
      setRejectReason("");
      paymentsQuery.refetch();
      summaryQuery.refetch();
    },
  });

  const isLoaded = !paymentsQuery.isLoading && !!paymentsQuery.data;
  const items = paymentsQuery.data?.items ?? [];

  const getPurposeLabel = (purpose: string) => {
    switch (purpose) {
      case "LISTING_POST_FEE":
        return "Posting Fee";
      case "EXCHANGE_FEE":
        return "Exchange Fee";
      default:
        return "In-App P2P Escrow";
    }
  };

  const displayList = isLoaded
    ? items.map((p: any) => {
        const payerName =
          p.payer?.profile?.fullName ||
          p.payer?.name ||
          p.product?.seller?.profile?.fullName ||
          p.product?.seller?.name ||
          p.order?.buyer?.profile?.fullName ||
          p.order?.buyer?.name ||
          "Student User";
        const payerHandle = `@${(p.payer?.email || p.order?.buyer?.email || "student").split("@")[0]}`;
        const subjectTitle =
          p.purpose === "LISTING_POST_FEE"
            ? p.product?.title || "Seller Listing Posting Fee"
            : p.purpose === "EXCHANGE_FEE"
            ? `Exchange ${p.exchange?.exchangeNumber || ""}`.trim()
            : p.order?.product?.title || "In-App SafeTrade Order";

        return {
          id: p.id,
          purpose: p.purpose || "ORDER_ESCROW",
          paymentReference: p.paymentReference,
          amount: Number(p.amount).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
          channel: p.channel,
          status: p.status,
          receivingAccount: p.receivingAccountNumber,
          createdAt: new Date(p.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          buyer: {
            name: payerName,
            handle: payerHandle,
          },
          bankRef: p.evidence?.[0]?.bankTransactionReference || "N/A",
          screenshotUrl: p.evidence?.[0]?.screenshotUrl || "",
          itemTitle: subjectTitle,
        };
      })
    : [];

  return (
    <AdminPageWrapper
      title="Payment Verification Queue"
      subtitle="Verify seller posting fees (to publish live), exchange fees, and optional in-app P2P escrow receipts"
      icon={CreditCard}
      badge="Verification Queue"
      breadcrumbs={[
        { label: "Operations", href: "/admin/operations/payments" },
        { label: "Payments" },
      ]}
    >
      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-border/80 bg-gradient-to-br from-card to-amber-500/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <Clock className="h-4 w-4" />
                </div>
                <span className="text-2xl font-bold tracking-tight">
                  {summaryQuery.data?.pendingPayments?.length ?? 0}
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-medium pl-10">
                Pending Verification
              </p>
            </div>
            <span className="text-xs font-semibold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-full">
              Action Needed
            </span>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-gradient-to-br from-card to-emerald-500/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <span className="text-2xl font-bold tracking-tight">
                  ETB {(summaryQuery.data?.revenue?.postingEarned ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-medium pl-10">
                Posting Fee Revenue
              </p>
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              <TrendingUp className="h-3 w-3" />
              <span>Seller Fees</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-gradient-to-br from-card to-primary/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <CreditCard className="h-4 w-4" />
                </div>
                <span className="text-2xl font-bold tracking-tight">
                  ETB {(summaryQuery.data?.revenue?.totalEarned ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-medium pl-10">
                Total Platform Fee Revenue
              </p>
            </div>
            <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
              Verified Ledger
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Filters Row: Status & Purpose */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border/60 w-fit">
          {(["ALL", "SUBMITTED", "VERIFIED", "REJECTED"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeTab === tab
                  ? "bg-card text-foreground shadow-sm font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab === "ALL"
                ? "All Statuses"
                : tab === "SUBMITTED"
                ? "Pending Review"
                : tab === "VERIFIED"
                ? "Verified"
                : "Rejected"}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border/60 w-fit">
          {([
            { key: "ALL", label: "All Types" },
            { key: "LISTING_POST_FEE", label: "Posting Fees" },
            { key: "ORDER_ESCROW", label: "P2P Escrow" },
            { key: "EXCHANGE_FEE", label: "Exchange Fees" },
          ] as const).map((p) => (
            <button
              key={p.key}
              onClick={() => {
                setPurposeTab(p.key);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                purposeTab === p.key
                  ? "bg-card text-foreground shadow-sm font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Payments Table */}
      <Card className="border-border/80 overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="text-xs font-semibold">Payment Ref</TableHead>
              <TableHead className="text-xs font-semibold">Purpose</TableHead>
              <TableHead className="text-xs font-semibold">Payer / Item</TableHead>
              <TableHead className="text-xs font-semibold">Channel</TableHead>
              <TableHead className="text-xs font-semibold">Bank Txn Ref</TableHead>
              <TableHead className="text-xs font-semibold">Amount</TableHead>
              <TableHead className="text-xs font-semibold">Status</TableHead>
              <TableHead className="text-xs font-semibold">Date</TableHead>
              <TableHead className="text-xs font-semibold text-right pr-6">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paymentsQuery.isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-10 text-muted-foreground text-xs">
                  Loading payments...
                </TableCell>
              </TableRow>
            ) : displayList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-10 text-muted-foreground text-xs">
                  No payment records found in this view.
                </TableCell>
              </TableRow>
            ) : (
              displayList.map((payment) => (
                <TableRow key={payment.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs font-semibold text-foreground">
                    {payment.paymentReference}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-semibold ${
                        payment.purpose === "LISTING_POST_FEE"
                          ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                          : payment.purpose === "EXCHANGE_FEE"
                          ? "bg-purple-500/10 text-purple-600 border-purple-500/20"
                          : "bg-blue-500/10 text-blue-600 border-blue-500/20"
                      }`}
                    >
                      {getPurposeLabel(payment.purpose)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="text-xs font-semibold leading-tight">{payment.buyer.name}</p>
                      <p className="text-[11px] text-muted-foreground">{payment.itemTitle}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <SectionTypeTag>{payment.channel.replace("_", " ")}</SectionTypeTag>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {payment.bankRef}
                  </TableCell>
                  <TableCell className="text-xs font-bold text-foreground">
                    ETB {payment.amount}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={payment.status} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{payment.createdAt}</TableCell>
                  <TableCell className="text-right pr-6">
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => setSelectedPayment(payment)}
                      className="h-7 text-xs gap-1.5 font-semibold"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Verify Receipt</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Verification Dialog Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in-0">
          <div className="relative w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-border bg-muted/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <FileCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    Review {getPurposeLabel(selectedPayment.purpose)} Proof
                  </h3>
                  <p className="text-xs text-muted-foreground">{selectedPayment.paymentReference}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedPayment(null)}
                className="h-8 w-8 text-muted-foreground"
              >
                ✕
              </Button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {/* Receipt Preview */}
              <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Type:</span>
                  <strong className="text-foreground">{getPurposeLabel(selectedPayment.purpose)}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Channel:</span>
                  <strong className="text-foreground">{selectedPayment.channel}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Bank Reference:</span>
                  <strong className="font-mono text-primary text-xs">{selectedPayment.bankRef}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Amount:</span>
                  <strong className="text-sm font-bold text-foreground">
                    ETB {selectedPayment.amount}
                  </strong>
                </div>
              </div>

              {/* Screenshot display */}
              {selectedPayment.screenshotUrl && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-muted-foreground block">
                    Uploaded Transaction Screenshot:
                  </span>
                  <div className="relative rounded-xl border border-border overflow-hidden bg-background h-48 flex items-center justify-center">
                    <img
                      src={selectedPayment.screenshotUrl}
                      alt="Bank Proof"
                      className="max-h-full object-contain"
                    />
                  </div>
                </div>
              )}

              {/* Rejection reason input */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-muted-foreground block">
                  Rejection Reason (if invalid):
                </label>
                <Input
                  placeholder="e.g. Reference code not found on statement..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  verifyMutation.mutate({
                    paymentId: selectedPayment.id,
                    verified: false,
                    rejectionReason: rejectReason || "Unverified bank receipt",
                  });
                }}
                disabled={verifyMutation.isPending}
                className="text-destructive hover:bg-destructive/10 h-8 text-xs gap-1.5"
              >
                <XCircle className="h-4 w-4" />
                <span>Reject</span>
              </Button>

              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  verifyMutation.mutate({
                    paymentId: selectedPayment.id,
                    verified: true,
                  });
                }}
                disabled={verifyMutation.isPending}
                className="h-8 text-xs gap-1.5 font-semibold"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {selectedPayment.purpose === "LISTING_POST_FEE"
                    ? "Verify Fee & Publish Listing"
                    : selectedPayment.purpose === "EXCHANGE_FEE"
                    ? "Verify Fee & Confirm Exchange"
                    : "Verify Escrow & Unlock Handover PIN"}
                </span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </AdminPageWrapper>
  );
}
