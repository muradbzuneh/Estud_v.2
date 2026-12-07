"use client";

import * as React from "react";
import {
  Settings,
  Save,
  CheckCircle2,
  Percent,
  CreditCard,
  Plus,
  Minus,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/trpc/client";

type FeeType = "PERCENTAGE" | "FIXED";

export default function AdminSettingsPage() {
  const settingsQuery = trpc.finance.getPlatformSettings.useQuery();
  const updateMutation = trpc.finance.updatePlatformSettings.useMutation({
    onSuccess: () => {
      setIsSaved(true);
      setSaveError(null);
      settingsQuery.refetch();
      setTimeout(() => setIsSaved(false), 3500);
    },
    onError: (err) => {
      setSaveError(err.message || "Failed to save settings");
    },
  });

  const [postingFeeType, setPostingFeeType] = React.useState<FeeType>("PERCENTAGE");
  const [postingFeeValue, setPostingFeeValue] = React.useState("5.00");
  const [escrowFeeType, setEscrowFeeType] = React.useState<FeeType>("PERCENTAGE");
  const [escrowFeeValue, setEscrowFeeValue] = React.useState("0.00");
  const [exchangeFeeType, setExchangeFeeType] = React.useState<FeeType>("PERCENTAGE");
  const [exchangeFeeValue, setExchangeFeeValue] = React.useState("5.00");

  const [escrowTimeout, setEscrowTimeout] = React.useState("48");
  const [telebirrAccount, setTelebirrAccount] = React.useState("+251911002233 (Bekise Escrow)");
  const [cbeAccount, setCbeAccount] = React.useState("1000234567891 (Bekise Marketplace)");

  const [autoPublishVerifiedSellers, setAutoPublishVerifiedSellers] = React.useState(false);
  const [requireKycForAutoPublish, setRequireKycForAutoPublish] = React.useState(true);
  const [requireKycForInAppP2P, setRequireKycForInAppP2P] = React.useState(false);
  const [ocrAutoVerifyEnabled, setOcrAutoVerifyEnabled] = React.useState(false);
  const [ocrConfidenceThreshold, setOcrConfidenceThreshold] = React.useState("0.85");
  const [enabledProviders, setEnabledProviders] = React.useState<string[]>(["MANUAL_RECEIPT"]);

  const [isSaved, setIsSaved] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const s = settingsQuery.data;
    if (!s) return;
    setPostingFeeType(s.postingFeeType === "FIXED" ? "FIXED" : "PERCENTAGE");
    setPostingFeeValue(String(s.postingFeeValue ?? "5.00"));
    setEscrowFeeType(s.escrowFeeType === "FIXED" ? "FIXED" : "PERCENTAGE");
    setEscrowFeeValue(String(s.escrowFeeValue ?? "0.00"));
    setExchangeFeeType(s.exchangeFeeType === "FIXED" ? "FIXED" : "PERCENTAGE");
    setExchangeFeeValue(String(s.exchangeFeeValue ?? "5.00"));
    setEscrowTimeout(String(s.escrowTimeoutHours ?? 48));
    setTelebirrAccount(s.telebirrAccount || "+251911002233 (Bekise Escrow)");
    setCbeAccount(s.cbeAccount || "1000234567891 (Bekise Marketplace)");
    setAutoPublishVerifiedSellers(Boolean(s.autoPublishVerifiedSellers));
    setRequireKycForAutoPublish(s.requireKycForAutoPublish ?? true);
    setRequireKycForInAppP2P(Boolean(s.requireKycForInAppP2P));
    setOcrAutoVerifyEnabled(Boolean(s.ocrAutoVerifyEnabled));
    setOcrConfidenceThreshold(String(s.ocrConfidenceThreshold ?? "0.85"));
    setEnabledProviders(
      Array.isArray(s.enabledPaymentProviders) && s.enabledPaymentProviders.length > 0
        ? s.enabledPaymentProviders
        : ["MANUAL_RECEIPT"]
    );
  }, [settingsQuery.data]);

  const adjustValue = (
    current: string,
    setter: (v: string) => void,
    delta: number
  ) => {
    const num = Math.max(0, (parseFloat(current) || 0) + delta);
    setter(num.toFixed(2));
  };

  const toggleProvider = (provider: string) => {
    setEnabledProviders((prev) => {
      if (prev.includes(provider)) {
        const next = prev.filter((p) => p !== provider);
        return next.length > 0 ? next : ["MANUAL_RECEIPT"];
      }
      return [...prev, provider];
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    updateMutation.mutate({
      postingFeeType,
      postingFeeValue: Math.max(0, parseFloat(postingFeeValue) || 0),
      escrowFeeType,
      escrowFeeValue: Math.max(0, parseFloat(escrowFeeValue) || 0),
      exchangeFeeType,
      exchangeFeeValue: Math.max(0, parseFloat(exchangeFeeValue) || 0),
      escrowTimeoutHours: Math.max(1, parseInt(escrowTimeout, 10) || 48),
      telebirrAccount,
      cbeAccount,
      autoPublishVerifiedSellers,
      requireKycForAutoPublish,
      requireKycForInAppP2P,
      ocrAutoVerifyEnabled,
      ocrConfidenceThreshold: Math.min(1, Math.max(0.1, parseFloat(ocrConfidenceThreshold) || 0.85)),
      enabledPaymentProviders: enabledProviders,
    });
  };

  const renderFeeControl = (
    label: string,
    helper: string,
    feeType: FeeType,
    setFeeType: (v: FeeType) => void,
    feeValue: string,
    setFeeValue: (v: string) => void
  ) => {
    const step = feeType === "FIXED" ? 5 : 0.5;
    return (
      <div className="space-y-1.5 p-3 rounded-xl border border-border/70 bg-muted/20">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-semibold text-foreground">{label}</label>
          <select
            value={feeType}
            onChange={(e) => setFeeType(e.target.value as FeeType)}
            className="h-7 px-2 rounded-md border border-input bg-background text-[11px] font-medium"
          >
            <option value="PERCENTAGE">% Percentage</option>
            <option value="FIXED">ETB Fixed (Cents)</option>
          </select>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={() => adjustValue(feeValue, setFeeValue, -step)}
          >
            <Minus className="w-3.5 h-3.5" />
          </Button>
          <div className="relative flex-1">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={feeValue}
              onChange={(e) => setFeeValue(e.target.value)}
              className="pr-12 text-center font-semibold"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-muted-foreground">
              {feeType === "FIXED" ? "ETB" : "%"}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={() => adjustValue(feeValue, setFeeValue, step)}
          >
            <Plus className="w-3.5 h-3.5" />
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">{helper}</p>
      </div>
    );
  };

  return (
    <div className="p-8 space-y-8 max-w-[1200px] mx-auto">
      <div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
          <span>Communication &amp; System</span>
          <span>/</span>
          <span className="text-foreground font-medium">Global Settings</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Settings className="w-7 h-7 text-primary" />
          System, Custom Fee &amp; Scalability Configuration
        </h1>
        <p className="text-sm text-muted-foreground">
          Customize seller posting fees, in-app P2P escrow fees, exchange fees (% or fixed ETB with cents), receiving accounts, and future Beta automation hooks.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {isSaved && (
          <div className="p-4 rounded-xl bg-emerald-500/10 text-emerald-600 border border-emerald-200 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            <span>Platform settings saved to database! Changes take effect immediately.</span>
          </div>
        )}

        {saveError && (
          <div className="p-4 rounded-xl bg-destructive/10 text-destructive border border-destructive/20 text-sm flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            <span>{saveError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border border-border">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Percent className="w-4 h-4 text-primary" /> Customizable Platform Fees
              </CardTitle>
              <CardDescription className="text-xs">
                Switch any fee between % percentage or fixed ETB (with cents) and adjust with +/- controls.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {renderFeeControl(
                "Seller Listing Posting Fee",
                "Charged to the seller after online acceptance before the listing goes live. Buyers pay 0%.",
                postingFeeType,
                setPostingFeeType,
                postingFeeValue,
                setPostingFeeValue
              )}

              {renderFeeControl(
                "In-App P2P Escrow Fee",
                "Optional fee applied only when buyer & seller choose in-app SafeTrade escrow (0 in Beta).",
                escrowFeeType,
                setEscrowFeeType,
                escrowFeeValue,
                setEscrowFeeValue
              )}

              {renderFeeControl(
                "Barter / Exchange Posting Fee",
                "Customizable fee applied to campus exchange/barter posts (can be overridden per exchange).",
                exchangeFeeType,
                setExchangeFeeType,
                exchangeFeeValue,
                setExchangeFeeValue
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="border border-border">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" /> Platform Receiving Accounts &amp; Escrow Window
                </CardTitle>
                <CardDescription className="text-xs">
                  Official accounts displayed for Telebirr &amp; CBE posting fee and SafeTrade transfers
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Telebirr Merchant / Phone</label>
                  <Input
                    value={telebirrAccount}
                    onChange={(e) => setTelebirrAccount(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Commercial Bank of Ethiopia (CBE) Account</label>
                  <Input
                    value={cbeAccount}
                    onChange={(e) => setCbeAccount(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">P2P Handover Escrow Window (Hours)</label>
                  <Input
                    type="number"
                    min="1"
                    value={escrowTimeout}
                    onChange={(e) => setEscrowTimeout(e.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Time window for buyer/seller handover PIN confirmation before escalation.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-border">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" /> Beta &amp; Future Automation Hooks
                </CardTitle>
                <CardDescription className="text-xs">
                  Scalability controls for KYC auto-publish, Chapa/Telebirr gateways, and Google Lens OCR verification
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPublishVerifiedSellers}
                    onChange={(e) => setAutoPublishVerifiedSellers(e.target.checked)}
                    className="mt-0.5 rounded border-border"
                  />
                  <div>
                    <div className="font-semibold text-foreground">Auto-publish Verified KYC Sellers</div>
                    <div className="text-[11px] text-muted-foreground">
                      Allow KYC-verified sellers to publish automatically once posting fee is settled via gateway.
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireKycForInAppP2P}
                    onChange={(e) => setRequireKycForInAppP2P(e.target.checked)}
                    className="mt-0.5 rounded border-border"
                  />
                  <div>
                    <div className="font-semibold text-foreground">Require KYC for In-App P2P SafeTrade</div>
                    <div className="text-[11px] text-muted-foreground">
                      Keep unchecked in Beta so any student can list and trade immediately.
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ocrAutoVerifyEnabled}
                    onChange={(e) => setOcrAutoVerifyEnabled(e.target.checked)}
                    className="mt-0.5 rounded border-border"
                  />
                  <div>
                    <div className="font-semibold text-foreground">Google Lens / Receipt OCR Pre-Extraction</div>
                    <div className="text-[11px] text-muted-foreground">
                      Enable automated reference code detection from Telebirr/CBE receipt screenshots.
                    </div>
                  </div>
                </label>

                <div className="pt-2 border-t border-border/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-muted-foreground">Active Payment Providers</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        (settingsQuery.data as any)?.txsureConfigured
                          ? "bg-emerald-500/10 text-emerald-600"
                          : "bg-amber-500/10 text-amber-600"
                      }`}
                    >
                      {(settingsQuery.data as any)?.txsureConfigured
                        ? "TXSure Key Configured"
                        : "Set TXSURE_SECRET_KEY in .env"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: "TXSURE", label: "TXSure Gateway" },
                      { id: "MANUAL_RECEIPT", label: "Manual Receipt Proof" },
                      { id: "CHAPA", label: "Chapa Gateway" },
                      { id: "TELEBIRR_API", label: "Telebirr API" },
                      { id: "OCR_AUTO", label: "Google Lens OCR" },
                    ].map((prov) => (
                      <label
                        key={prov.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-muted/30 cursor-pointer text-[11px]"
                      >
                        <input
                          type="checkbox"
                          checked={enabledProviders.includes(prov.id)}
                          onChange={() => toggleProvider(prov.id)}
                        />
                        <span>{prov.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={updateMutation.isPending} className="gap-2">
            <Save className="w-4 h-4" />
            <span>{updateMutation.isPending ? "Saving..." : "Save Fee & Platform Settings"}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
