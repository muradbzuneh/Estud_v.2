import { platformSettings, eq, type EstudDatabase } from "@estud/db";

export type FeeType = "PERCENTAGE" | "FIXED";

export interface FeeCalculationResult {
  feeType: FeeType;
  feeValue: number;
  effectiveRate: number;
  feeAmount: number;
}

export interface PlatformSettingsRecord {
  id: string;
  postingFeeType: FeeType;
  postingFeeValue: string;
  escrowFeeType: FeeType;
  escrowFeeValue: string;
  exchangeFeeType: FeeType;
  exchangeFeeValue: string;
  escrowTimeoutHours: number;
  telebirrAccount: string;
  cbeAccount: string;
  autoPublishVerifiedSellers: boolean;
  requireKycForAutoPublish: boolean;
  requireKycForInAppP2P: boolean;
  ocrAutoVerifyEnabled: boolean;
  ocrConfidenceThreshold: string;
  enabledPaymentProviders: string[];
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettingsRecord = {
  id: "default",
  postingFeeType: "PERCENTAGE",
  postingFeeValue: "5.00",
  escrowFeeType: "PERCENTAGE",
  escrowFeeValue: "0.00",
  exchangeFeeType: "PERCENTAGE",
  exchangeFeeValue: "0.00",
  escrowTimeoutHours: 48,
  telebirrAccount: "0911 234 567 (Bekise Merchant)",
  cbeAccount: "1000 4589 1234 5 (Bekise Escrow)",
  autoPublishVerifiedSellers: false,
  requireKycForAutoPublish: true,
  requireKycForInAppP2P: false,
  ocrAutoVerifyEnabled: false,
  ocrConfidenceThreshold: "0.8500",
  enabledPaymentProviders: ["TXSURE", "MANUAL_RECEIPT"],
};

/**
 * Calculates an Admin-customizable fee supporting both percentage rates (e.g. 5%, 2.5%)
 * and fixed ETB amounts with cents (e.g. 50.00, 12.75).
 */
export function calculateCustomFee(
  baseAmount: number,
  feeType: FeeType,
  feeValue: number
): FeeCalculationResult {
  const safeBase = Math.max(0, Number.isFinite(baseAmount) ? baseAmount : 0);
  const safeValue = Math.max(0, Number.isFinite(feeValue) ? feeValue : 0);

  if (feeType === "FIXED") {
    const feeAmount = Number(safeValue.toFixed(2));
    const effectiveRate =
      safeBase > 0 ? Number(Math.min(9.9999, feeAmount / safeBase).toFixed(4)) : 0;
    return {
      feeType: "FIXED",
      feeValue: feeAmount,
      effectiveRate,
      feeAmount,
    };
  }

  const rateFraction = safeValue / 100;
  const feeAmount = Number((safeBase * rateFraction).toFixed(2));
  return {
    feeType: "PERCENTAGE",
    feeValue: Number(safeValue.toFixed(2)),
    effectiveRate: Number(Math.min(9.9999, rateFraction).toFixed(4)),
    feeAmount,
  };
}

/**
 * Loads singleton platform settings from DB with graceful fallback if unseeded.
 */
export async function getPlatformSettings(
  db: EstudDatabase
): Promise<PlatformSettingsRecord> {
  try {
    const existing = await db.query.platformSettings.findFirst({
      where: eq(platformSettings.id, "default"),
    });
    if (existing) {
      return {
        ...DEFAULT_PLATFORM_SETTINGS,
        ...existing,
        enabledPaymentProviders: Array.isArray(existing.enabledPaymentProviders)
          ? existing.enabledPaymentProviders
          : DEFAULT_PLATFORM_SETTINGS.enabledPaymentProviders,
      };
    }

    const [inserted] = await db
      .insert(platformSettings)
      .values({ id: "default" })
      .onConflictDoNothing()
      .returning();

    if (inserted) {
      return {
        ...DEFAULT_PLATFORM_SETTINGS,
        ...inserted,
      };
    }
  } catch (err) {
    console.warn("[FeeEngine] Falling back to default platform settings:", err);
  }

  return DEFAULT_PLATFORM_SETTINGS;
}

/**
 * Scalable future hook: determines whether a listing qualifies for automatic publishing
 * (e.g., when autoPublishVerifiedSellers is enabled and seller KYC + automated gateway/OCR pass).
 * Always returns false in Beta while autoPublishVerifiedSellers is disabled.
 */
export function canAutoPublishListing(params: {
  settings: PlatformSettingsRecord;
  sellerKycStatus?: string | null;
  feePaidAndVerified: boolean;
}): boolean {
  if (!params.settings.autoPublishVerifiedSellers) {
    return false;
  }
  if (
    params.settings.requireKycForAutoPublish &&
    params.sellerKycStatus !== "VERIFIED"
  ) {
    return false;
  }
  return params.feePaidAndVerified;
}

/**
 * Pluggable Receipt OCR / Gateway Verification hook interface for future Chapa / Telebirr / Google-Lens OCR.
 */
export interface ReceiptOcrExtraction {
  extractedReference?: string;
  extractedAmount?: number;
  confidence?: number;
  provider?: string;
  rawPayload?: Record<string, unknown>;
}
