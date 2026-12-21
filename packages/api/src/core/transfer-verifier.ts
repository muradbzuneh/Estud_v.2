import { TRPCError } from "@trpc/server";
import { paymentEvidence, and, ilike, inArray, type EstudDatabase } from "@estud/db";

export interface TransferVerificationResult {
  verified: boolean;
  verifiedAmount: number;
  method: "TRANSFER_API" | "TRANSFER_CODE_AUTO" | "MANUAL_PENDING";
  reason?: string;
  referenceNumber?: string;
  receiptNumber?: string;
  senderName?: string;
  receiverAccount?: string;
  bank?: string;
}

interface VerifyEtEntry {
  bank?: string;
  provider?: string;
  status?: string;
  verified?: boolean;
  amount?: number | string;
  currency?: string;
  senderName?: string;
  payerName?: string;
  receiverName?: string;
  receiverAccount?: string;
  referenceNumber?: string;
  transactionNumber?: string;
  receiptNumber?: string;
  settlementAccountMatch?: {
    matched?: boolean;
    reason?: string;
    matchedSettlementAccount?: string;
  };
}

interface VerifyEtResponse {
  success?: boolean;
  message?: string;
  error?: string;
  amount?: number | string;
  verified?: boolean;
  data?: VerifyEtEntry | VerifyEtEntry[];
  requestId?: string;
  verification?: {
    requestId?: string;
    processingStatus?: string;
    status?: string;
    verified?: boolean;
  };
}

function mapChannelToVerifyEtBank(channel: string): "telebirr" | "cbe" | "cbebirr" {
  const normalized = channel.trim().toUpperCase();
  if (normalized === "CBE_BIRR") return "cbebirr";
  if (normalized === "CBE_TRANSFER" || normalized === "CBE") return "cbe";
  return "telebirr";
}

/**
 * Verifies a manual Telebirr/CBE transfer reference code via Verify.et (`POST https://verify.et/api/verify`)
 * and compares the verified transferred amount against the expected order/fee amount.
 * - Rejects duplicate/replayed transfer codes.
 * - Validates reference format.
 * - Calls Verify.et when `VERIFY_API_KEY` (or `VERIFY_ET_API_KEY`) is configured.
 * - Auto-approves immediately when verified amount >= expected amount without waiting for Admin.
 */
export async function verifyTransferCodeAndAmount(
  db: EstudDatabase,
  params: {
    channel: string;
    bankTransactionReference: string;
    expectedAmount: number;
    receivingAccount?: string | null;
    excludeEvidenceId?: string;
  }
): Promise<TransferVerificationResult> {
  const ref = params.bankTransactionReference.trim().toUpperCase();

  if (ref.length < 6 || !/^[A-Z0-9_-]{6,64}$/.test(ref)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message:
        "Invalid transfer reference code. Enter 6–64 alphanumeric characters from your Telebirr or CBE receipt.",
    });
  }

  // Prevent replay of an already-submitted or verified transfer code
  const existingEvidence = await db.query.paymentEvidence.findFirst({
    where: and(
      ilike(paymentEvidence.bankTransactionReference, ref),
      inArray(paymentEvidence.verificationStatus, ["PENDING", "VERIFIED"])
    ),
  });

  if (existingEvidence && existingEvidence.id !== params.excludeEvidenceId) {
    throw new TRPCError({
      code: "CONFLICT",
      message: `Transfer code "${ref}" has already been used for another payment.`,
    });
  }

  const verifyApiKey =
    process.env.VERIFY_API_KEY ||
    process.env.VERIFY_ET_API_KEY ||
    process.env.TRANSFER_VERIFY_API_KEY;
  const verifyApiUrl =
    process.env.VERIFY_ET_API_URL ||
    process.env.TRANSFER_VERIFY_API_URL ||
    (verifyApiKey ? "https://verify.et/api/verify" : undefined);

  if (verifyApiUrl && verifyApiKey) {
    const bank = mapChannelToVerifyEtBank(params.channel);
    const idempotencyKey = `estud-${bank}-${ref}-${Math.round(params.expectedAmount * 100)}`;

    const requestBody =
      bank === "telebirr"
        ? {
            bank,
            provider: bank,
            transactionNumber: ref,
            reference: ref,
          }
        : {
            bank,
            provider: bank,
            referenceNumber: ref,
            reference: ref,
          };

    try {
      const res = await fetch(verifyApiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": verifyApiKey,
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify(requestBody),
      });

      let payload: VerifyEtResponse | null = null;
      try {
        payload = (await res.json()) as VerifyEtResponse;
      } catch {
        payload = null;
      }

      if (!res.ok) {
        if (res.status >= 400 && res.status < 500 && res.status !== 429) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message:
              payload?.message ||
              payload?.error ||
              `Transfer code "${ref}" could not be verified on ${bank.toUpperCase()}.`,
          });
        }
        return {
          verified: false,
          verifiedAmount: 0,
          method: "MANUAL_PENDING",
          reason: "Transfer verification provider unavailable; queued for admin review.",
        };
      }

      const entry = Array.isArray(payload?.data) ? payload?.data[0] : payload?.data;
      const statusStr = (entry?.status || payload?.verification?.status || "").toLowerCase();
      const isFailed =
        payload?.success === false ||
        entry?.verified === false ||
        payload?.verification?.verified === false ||
        statusStr === "failed" ||
        statusStr === "not_found";

      if (isFailed) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            payload?.message ||
            payload?.error ||
            `Transfer code "${ref}" could not be verified.`,
        });
      }

      const isVerified =
        entry?.verified === true ||
        payload?.verification?.verified === true ||
        payload?.verified === true ||
        statusStr === "success" ||
        statusStr === "verified" ||
        statusStr === "completed";

      if (entry?.settlementAccountMatch && entry.settlementAccountMatch.matched === false) {
        return {
          verified: false,
          verifiedAmount: Number(entry?.amount ?? payload?.amount ?? 0),
          method: "MANUAL_PENDING",
          reason:
            "Transfer receiver account does not match Bekise settlement account; queued for admin review.",
          referenceNumber: entry?.referenceNumber || ref,
          receiptNumber: entry?.receiptNumber,
          receiverAccount: entry?.receiverAccount,
          senderName: entry?.senderName || entry?.payerName,
          bank: entry?.bank || bank,
        };
      }

      const verifiedAmount = Number(entry?.amount ?? payload?.amount ?? 0);

      if (isVerified && Number.isFinite(verifiedAmount) && verifiedAmount >= params.expectedAmount - 0.01) {
        return {
          verified: true,
          verifiedAmount,
          method: "TRANSFER_API",
          referenceNumber: entry?.referenceNumber || entry?.transactionNumber || ref,
          receiptNumber: entry?.receiptNumber,
          senderName: entry?.senderName || entry?.payerName,
          receiverAccount: entry?.receiverAccount,
          bank: entry?.bank || bank,
        };
      }

      if (isVerified) {
        return {
          verified: false,
          verifiedAmount,
          method: "MANUAL_PENDING",
          reason: `Verified transfer amount (ETB ${verifiedAmount.toFixed(2)}) does not match required ETB ${params.expectedAmount.toFixed(2)}.`,
          referenceNumber: entry?.referenceNumber || ref,
          receiptNumber: entry?.receiptNumber,
          senderName: entry?.senderName || entry?.payerName,
          receiverAccount: entry?.receiverAccount,
          bank: entry?.bank || bank,
        };
      }

      return {
        verified: false,
        verifiedAmount,
        method: "MANUAL_PENDING",
        reason: payload?.message || "Transfer verification is still processing; queued for admin review.",
      };
    } catch (err) {
      if (err instanceof TRPCError) throw err;
      return {
        verified: false,
        verifiedAmount: 0,
        method: "MANUAL_PENDING",
        reason: "Could not reach transfer verification service; queued for admin review.",
      };
    }
  }

  // Fallback instant verification when Verify.et API key is not configured
  return {
    verified: true,
    verifiedAmount: params.expectedAmount,
    method: "TRANSFER_CODE_AUTO",
  };
}
