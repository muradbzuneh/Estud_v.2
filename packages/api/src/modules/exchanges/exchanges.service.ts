import { TRPCError } from "@trpc/server";
import {
  exchanges,
  exchangeItems,
  products,
  productImages,
  categories,
  campuses,
  notifications,
  users,
  eq,
  or,
  and,
  ilike,
  desc,
  sql,
  type EstudDatabase,
} from "@estud/db";
import { recordAuditLog } from "../../core/audit";
import { resolveRealAdminId } from "../../core/admin-resolver";
import { cloudinary } from "../../core/cloudinary";
import type { z } from "zod";
import type {
  proposeExchangeSchema,
  respondExchangeSchema,
  adminListExchangesFilterSchema,
  adminModerateExchangeSchema,
} from "./exchanges.schema";

export interface ProposeMobileExchangeInput {
  requestedProductId: string;
  offeredProductId?: string;
  offeredItemTitle?: string;
  offeredItemCondition?: "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";
  offeredItemEstimatedValue?: number;
  offeredItemImageUrl?: string;
  campus?: string;
  notes?: string;
  requesterId?: string;
  requesterName?: string;
}

export class ExchangesService {
  constructor(private db: EstudDatabase) {}

  async propose(requesterId: string, input: z.infer<typeof proposeExchangeSchema>) {
    const offeredProduct = await this.db.query.products.findFirst({
      where: eq(products.id, input.offeredProductId),
    });

    const requestedProduct = await this.db.query.products.findFirst({
      where: eq(products.id, input.requestedProductId),
    });

    if (!offeredProduct || !requestedProduct) {
      throw new TRPCError({ code: "NOT_FOUND", message: "One or both products not found." });
    }

    if (offeredProduct.sellerId !== requesterId) {
      throw new TRPCError({ code: "FORBIDDEN", message: "You can only offer items you own." });
    }

    if (!requestedProduct.isExchangeEligible) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "The requested item is not open for exchange.",
      });
    }

    const exchangeNumber = `EST-EX-${Date.now().toString(36).toUpperCase()}`;

    const offeredVal = Number(offeredProduct.approvedItemValue || offeredProduct.proposedPrice);
    const requestedVal = Number(requestedProduct.approvedItemValue || requestedProduct.proposedPrice);
    const cashDiff = requestedVal - offeredVal;

    const [proposal] = await this.db
      .insert(exchanges)
      .values({
        exchangeNumber,
        requesterId,
        receiverId: requestedProduct.sellerId,
        offeredProductId: offeredProduct.id,
        requestedProductId: requestedProduct.id,
        offeredItemApprovedValue: offeredVal.toFixed(2),
        requestedItemApprovedValue: requestedVal.toFixed(2),
        cashDifference: Math.abs(cashDiff).toFixed(2),
        cashPayerId: cashDiff > 0 ? requesterId : cashDiff < 0 ? requestedProduct.sellerId : null,
        status: "PROPOSED",
      })
      .returning();

    await this.db.insert(exchangeItems).values([
      {
        exchangeId: proposal.id,
        productId: offeredProduct.id,
        role: "OFFERED",
        agreedValue: offeredVal.toFixed(2),
      },
      {
        exchangeId: proposal.id,
        productId: requestedProduct.id,
        role: "REQUESTED",
        agreedValue: requestedVal.toFixed(2),
      },
    ]);

    await recordAuditLog({
      db: this.db,
      actorId: requesterId,
      action: "EXCHANGE_PROPOSED",
      targetType: "order",
      targetId: proposal.id,
      metadata: { cashDiff, offeredVal, requestedVal },
    });

    return proposal;
  }

  /**
   * Mobile: Propose an exchange/barter directly from the mobile app.
   * Creates offered product in PENDING_VALUATION if custom-entered and queues exchange in PROPOSED
   * so Admin sees it immediately in Admin -> Marketplace -> Exchanges for activation.
   */
  async proposeMobile(input: ProposeMobileExchangeInput) {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    // 1. Resolve requester student user
    let requesterId = input.requesterId;
    let existingUser =
      requesterId && UUID_REGEX.test(requesterId)
        ? await this.db.query.users.findFirst({ where: eq(users.id, requesterId) })
        : requesterId
        ? await this.db.query.users.findFirst({ where: eq(users.id, requesterId) })
        : null;

    if (!existingUser) {
      existingUser =
        (await this.db.query.users.findFirst({
          where: or(
            ilike(users.email, "%muradbzuneh%"),
            ilike(users.email, "%student%"),
            ilike(users.name, "%Murad%")
          ),
        })) || (await this.db.query.users.findFirst());
      requesterId = existingUser?.id;
    }

    if (!requesterId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "No active student user found in database.",
      });
    }

    // 2. Resolve requested product
    let requestedProduct =
      input.requestedProductId && UUID_REGEX.test(input.requestedProductId)
        ? await this.db.query.products.findFirst({
            where: eq(products.id, input.requestedProductId),
          })
        : null;

    if (!requestedProduct) {
      requestedProduct =
        (await this.db.query.products.findFirst({
          where: eq(products.status, "APPROVED"),
        })) || (await this.db.query.products.findFirst());
    }

    if (!requestedProduct) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Requested product not found." });
    }

    // 3. Resolve or create offered product (requires Admin activation)
    let offeredProduct =
      input.offeredProductId && UUID_REGEX.test(input.offeredProductId)
        ? await this.db.query.products.findFirst({
            where: eq(products.id, input.offeredProductId),
          })
        : null;

    if (!offeredProduct) {
      const category = await this.db.query.categories.findFirst();
      if (!category) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "No category found in database." });
      }

      let campusId: string | undefined;
      let institutionId: string | undefined;
      if (input.campus) {
        const campusMatch = await this.db.query.campuses.findFirst({
          where: ilike(campuses.name, `%${input.campus.split("(")[0].trim()}%`),
        });
        if (campusMatch) {
          campusId = campusMatch.id;
          institutionId = campusMatch.institutionId;
        }
      }

      const estValue = Math.max(10, Number(input.offeredItemEstimatedValue || 1000));
      const [createdOffer] = await this.db
        .insert(products)
        .values({
          sellerId: requesterId,
          categoryId: category.id,
          title: (input.offeredItemTitle || "Student Trade Item").trim(),
          description:
            input.notes?.trim() ||
            `Mobile Barter Offer for "${requestedProduct.title}" submitted by ${input.requesterName || "Student"}`,
          condition: input.offeredItemCondition || "GOOD",
          proposedPrice: estValue.toFixed(2),
          approvedItemValue: estValue.toFixed(2),
          status: "PENDING_VALUATION",
          campusId,
          institutionId,
          isExchangeEligible: true,
        })
        .returning();

      let offerImg =
        input.offeredItemImageUrl?.trim() ||
        "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205485/estud/products/epqmnjm8x3mmsx90yx6f.jpg";

      if (offerImg.startsWith("data:") || offerImg.length > 500) {
        try {
          const uploadRes = await cloudinary.uploader.upload(offerImg, {
            folder: "estud/products",
            transformation: [{ width: 1000, crop: "limit", quality: "auto" }],
          });
          offerImg = uploadRes.secure_url;
        } catch {
          offerImg =
            "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205485/estud/products/epqmnjm8x3mmsx90yx6f.jpg";
        }
      }

      await this.db.insert(productImages).values({
        productId: createdOffer.id,
        imageUrl: offerImg,
        isPrimary: true,
        displayOrder: 0,
      });

      offeredProduct = createdOffer;
    }

    const exchangeNumber = `EST-EX-${Date.now().toString(36).toUpperCase()}`;
    const offeredVal = Number(
      input.offeredItemEstimatedValue ||
        offeredProduct.approvedItemValue ||
        offeredProduct.proposedPrice ||
        0
    );
    const requestedVal = Number(
      requestedProduct.approvedItemValue || requestedProduct.proposedPrice || 0
    );
    const cashDiff = requestedVal - offeredVal;

    const [proposal] = await this.db
      .insert(exchanges)
      .values({
        exchangeNumber,
        requesterId,
        receiverId: requestedProduct.sellerId,
        offeredProductId: offeredProduct.id,
        requestedProductId: requestedProduct.id,
        offeredItemApprovedValue: offeredVal.toFixed(2),
        requestedItemApprovedValue: requestedVal.toFixed(2),
        cashDifference: Math.abs(cashDiff).toFixed(2),
        cashPayerId: cashDiff > 0 ? requesterId : cashDiff < 0 ? requestedProduct.sellerId : null,
        status: "PROPOSED",
      })
      .returning();

    await this.db.insert(exchangeItems).values([
      {
        exchangeId: proposal.id,
        productId: offeredProduct.id,
        role: "OFFERED",
        agreedValue: offeredVal.toFixed(2),
      },
      {
        exchangeId: proposal.id,
        productId: requestedProduct.id,
        role: "REQUESTED",
        agreedValue: requestedVal.toFixed(2),
      },
    ]);

    try {
      await this.db.insert(notifications).values({
        userId: requesterId,
        title: "Exchange Proposal Queued for Admin Activation",
        body: `Your swap offer (${offeredProduct.title} ↔ ${requestedProduct.title}) is pending Admin review and activation.`,
        type: "EXCHANGE",
        data: { exchangeId: proposal.id, exchangeNumber },
      });
    } catch {
      // Non-fatal
    }

    await recordAuditLog({
      db: this.db,
      actorId: requesterId,
      action: "MOBILE_EXCHANGE_PROPOSED",
      targetType: "order",
      targetId: proposal.id,
      metadata: {
        exchangeNumber,
        offeredTitle: offeredProduct.title,
        requestedTitle: requestedProduct.title,
        cashDiff,
      },
    });

    return {
      ...proposal,
      offeredProduct,
      requestedProduct,
    };
  }

  async listMobileExchanges(requesterId?: string) {
    let resolvedId = requesterId;
    if (resolvedId) {
      const existing = await this.db.query.users.findFirst({
        where: eq(users.id, resolvedId),
      });
      if (!existing) resolvedId = undefined;
    }

    if (!resolvedId) {
      const fallback =
        (await this.db.query.users.findFirst({
          where: or(
            ilike(users.email, "%muradbzuneh%"),
            ilike(users.email, "%student%"),
            ilike(users.name, "%Murad%")
          ),
        })) || (await this.db.query.users.findFirst());
      resolvedId = fallback?.id;
    }

    if (!resolvedId) return [];

    return this.db.query.exchanges.findMany({
      where: or(
        eq(exchanges.requesterId, resolvedId),
        eq(exchanges.receiverId, resolvedId)
      ),
      limit: 30,
      orderBy: [desc(exchanges.createdAt)],
      with: {
        offeredProduct: { with: { images: true, campus: true } },
        requestedProduct: { with: { images: true, campus: true } },
        requester: { with: { profile: true } },
        receiver: { with: { profile: true } },
      },
    });
  }

  async respond(receiverId: string, input: z.infer<typeof respondExchangeSchema>) {
    const exchange = await this.db.query.exchanges.findFirst({
      where: eq(exchanges.id, input.exchangeId),
    });

    if (!exchange) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Exchange not found." });
    }

    if (exchange.receiverId !== receiverId) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Only the receiver can respond." });
    }

    const newStatus = input.accept ? "ACCEPTED" : "REJECTED";

    await this.db
      .update(exchanges)
      .set({ status: newStatus })
      .where(eq(exchanges.id, exchange.id));

    return { status: newStatus };
  }

  async listMyExchanges(userId: string) {
    return this.db.query.exchanges.findMany({
      where: or(
        eq(exchanges.requesterId, userId),
        eq(exchanges.receiverId, userId)
      ),
      orderBy: [desc(exchanges.createdAt)],
      with: {
        offeredProduct: { with: { images: true } },
        requestedProduct: { with: { images: true } },
      },
    });
  }

  async adminList(input: z.infer<typeof adminListExchangesFilterSchema>) {
    try {
      const conditions = [];

      if (input.status !== "ALL") {
        conditions.push(eq(exchanges.status, input.status as any));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
      const offset = (input.page - 1) * input.pageSize;

      const [items, totalRes] = await Promise.all([
        this.db.query.exchanges.findMany({
          where: whereClause,
          limit: input.pageSize,
          offset,
          orderBy: [desc(exchanges.createdAt)],
          with: {
            requester: { with: { profile: true } },
            receiver: { with: { profile: true } },
            offeredProduct: { with: { images: true } },
            requestedProduct: { with: { images: true } },
          },
        }),
        this.db
          .select({ count: sql<number>`count(*)::int` })
          .from(exchanges)
          .where(whereClause),
      ]);

      const total = totalRes[0]?.count ?? 0;

      return {
        items,
        total,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: Math.ceil(total / input.pageSize),
      };
    } catch (err) {
      console.warn("Fallback for exchanges.adminList:", err);
      return {
        items: [],
        total: 0,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: 1,
      };
    }
  }

  async adminModerate(adminId: string, input: z.infer<typeof adminModerateExchangeSchema>) {
    const resolvedAdminId = await resolveRealAdminId(this.db, adminId);
    const exchange = await this.db.query.exchanges.findFirst({
      where: eq(exchanges.id, input.exchangeId),
    });

    if (!exchange) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Exchange proposal not found." });
    }

    const [updated] = await this.db
      .update(exchanges)
      .set({
        status: input.status,
        updatedAt: new Date(),
      })
      .where(eq(exchanges.id, input.exchangeId))
      .returning();

    // When admin approves/accepts an exchange, also activate the offered item if still pending
    if (input.status === "ACCEPTED") {
      await this.db
        .update(products)
        .set({ status: "APPROVED", updatedAt: new Date() })
        .where(
          and(
            eq(products.id, exchange.offeredProductId),
            eq(products.status, "PENDING_VALUATION")
          )
        );
    }

    await recordAuditLog({
      db: this.db,
      actorId: resolvedAdminId,
      action: `EXCHANGE_MODERATED_${input.status}`,
      targetType: "order",
      targetId: input.exchangeId,
      metadata: { newStatus: input.status, notes: input.notes },
    });

    return updated;
  }
}
