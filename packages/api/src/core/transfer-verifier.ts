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

/**
 * Validates a manual Telebirr/CBE transfer reference code and settles immediately
 * when the reference code is validly formatted and has not been used before.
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

  return {
    verified: true,
    verifiedAmount: params.expectedAmount,
    method: "TRANSFER_CODE_AUTO",
    referenceNumber: ref,
  };
}
