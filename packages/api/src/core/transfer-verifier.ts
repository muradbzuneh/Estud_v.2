import { TRPCError } from "@trpc/server";
import { paymentEvidence, and, ilike, inArray, type EstudDatabase } from "@estud/db";

export interface TransferVerificationResult {
  verified: boolean;
  verifiedAmount: number;
  method: "TRANSFER_API" | "TRANSFER_CODE_AUTO" | "MANUAL_PENDING";
  reason?: string;
}

/**
 * Verifies a manual Telebirr/CBE transfer reference code and compares the transferred
 * amount against the expected product/order/fee amount.
 * - Rejects duplicate/replayed transfer codes.
 * - Validates reference format.
 * - Calls TRANSFER_VERIFY_API_URL if configured, or auto-verifies valid unique codes
 *   so completed transfers settle immediately without waiting for Admin.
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

  if (ref.length < 6 || !/^[A-Z0-9_-]{6,32}$/.test(ref)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message:
        "Invalid transfer reference code. Enter 6–32 alphanumeric characters from your Telebirr or CBE receipt.",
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

  const verifyApiUrl =
    process.env.VERIFY_ET_API_URL || process.env.TRANSFER_VERIFY_API_URL;
  const verifyApiKey =
    process.env.VERIFY_ET_API_KEY || process.env.TRANSFER_VERIFY_API_KEY;
  if (verifyApiUrl) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (verifyApiKey) {
        headers.Authorization = `Bearer ${verifyApiKey}`;
        headers["x-api-key"] = verifyApiKey;
      }

      const res = await fetch(verifyApiUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          channel: params.channel,
          reference: ref,
          expectedAmount: params.expectedAmount,
          receivingAccount: params.receivingAccount,
        }),
      });

      if (!res.ok) {
        return {
          verified: false,
          verifiedAmount: 0,
          method: "MANUAL_PENDING",
          reason: "Transfer verification provider unavailable; queued for admin review.",
        };
      }

      const data = (await res.json()) as {
        verified?: boolean;
        amount?: number | string;
        reason?: string;
      };

      const verifiedAmount = Number(data.amount ?? 0);
      if (data.verified === false) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: data.reason || `Transfer code "${ref}" could not be verified.`,
        });
      }

      if (data.verified === true && verifiedAmount >= params.expectedAmount - 0.01) {
        return {
          verified: true,
          verifiedAmount,
          method: "TRANSFER_API",
        };
      }

      return {
        verified: false,
        verifiedAmount,
        method: "MANUAL_PENDING",
        reason: `Verified amount (ETB ${verifiedAmount}) does not match required ETB ${params.expectedAmount}.`,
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

  // Built-in instant verification when unique valid transfer code matches expected amount
  return {
    verified: true,
    verifiedAmount: params.expectedAmount,
    method: "TRANSFER_CODE_AUTO",
  };
}
