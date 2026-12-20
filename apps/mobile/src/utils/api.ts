import { Platform } from "react-native";
import Constants from "expo-constants";
import { MobileProductItem } from "../components/MobileProductCard";

export interface MobileCheckoutPayload {
  productId: string;
  channel: "TELEBIRR" | "CBE_BIRR" | "CBE_TRANSFER" | "CHAPA" | "OTHER_BANK";
  bankTransactionReference: string;
  screenshotUrl?: string;
  senderAccountOrPhone?: string;
  notes?: string;
  termsAccepted?: boolean;
}

export interface MobileProductSubmissionPayload {
  title: string;
  description?: string;
  category: string;
  condition: "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";
  price: number;
  campus?: string;
  imageUrl?: string;
  images?: string[];
  isExchangeEligible?: boolean;
  sellerName?: string;
  sellerId?: string;
  sellerContactPhone?: string;
  sellerContactHandle?: string;
  sellerContactAddress?: string;
  showSellerContact?: boolean;
  allowInAppP2P?: boolean;
  termsAccepted?: boolean;
  initiatePayment?: boolean;
}

export interface MobilePlatformSettings {
  postingFeeType: "PERCENTAGE" | "FIXED";
  postingFeeValue: string | number;
  escrowFeeType: "PERCENTAGE" | "FIXED";
  escrowFeeValue: string | number;
  exchangeFeeType: "PERCENTAGE" | "FIXED";
  exchangeFeeValue: string | number;
  telebirrAccount: string;
  cbeAccount: string;
  escrowTimeoutHours?: number;
  enabledPaymentProviders?: string[];
  txsureConfigured?: boolean;
  txsureUrl?: string;
}

export interface MobileExchangePayload {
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

export interface MobileExchangeRecord {
  id: string;
  exchangeNumber: string;
  status: string;
  offeredTitle: string;
  offeredValue: number;
  offeredImageUrl: string;
  requestedTitle: string;
  requestedValue: number;
  requestedImageUrl: string;
  cashDifference: number;
  campus: string;
  createdAt: string;
  decidedAt?: number;
}

export interface CampusBroadcastItem {
  id: string;
  title: string;
  message: string;
  targetAudience: string;
  priority: "URGENT" | "NORMAL" | "UPDATE";
  createdAt: string;
  authorName: string;
}

export interface MobileLostFoundRecord {
  id: string;
  reportNumber: string;
  type: "LOST" | "FOUND";
  title: string;
  category: string;
  campus: string;
  locationDetail?: string;
  description: string;
  status: "PENDING_APPROVAL" | "OPEN" | "CLAIM_SUBMITTED" | "VERIFIED_RECOVERED" | "REJECTED" | "CLOSED";
  date: string;
  imageUrl?: string;
}

export interface MobileLostFoundPayload {
  type: "LOST" | "FOUND";
  title: string;
  description: string;
  category: string;
  campusName?: string;
  locationDetail?: string;
  contactPhone?: string;
  privateOwnershipMark?: string;
  reporterId?: string;
  imageUrls?: string[];
}

export interface AppReleaseInfo {
  version: string;
  versionCode: number;
  releaseDate: string;
  title: string;
  releaseNotes: string[];
  downloadUrl?: string;
  forceUpdate: boolean;
}

export const PRODUCTION_API_URL = "https://estud-5857bef5aaa0.herokuapp.com";
let customApiBaseUrl: string | null = null;
let mobileSessionToken: string | null = null;

export function setMobileSessionToken(token: string | null) {
  mobileSessionToken = token && token.trim().length > 0 ? token.trim() : null;
}

export function getMobileSessionToken(): string | null {
  return mobileSessionToken;
}

/**
 * Normalizes input URL: ensures protocol (http/https), appends default port 3000 for local IPs if omitted,
 * and removes trailing slashes.
 */
export function normalizeApiUrl(rawUrl: string): string {
  let url = rawUrl.trim();
  if (!url) return url;

  // Add protocol if missing
  if (!/^https?:\/\//i.test(url)) {
    if (/^(localhost|\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/i.test(url)) {
      url = `http://${url}`;
    } else {
      url = `https://${url}`;
    }
  }

  // If it's an IP address or localhost without a port, append :3000
  const ipOrLocalhostMatch = url.match(/^(https?:\/\/(?:localhost|\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}))(\/.*)?$/i);
  if (ipOrLocalhostMatch) {
    const origin = ipOrLocalhostMatch[1];
    const pathAndQuery = ipOrLocalhostMatch[2] || "";
    // If no port specified in origin
    if (!/:\d+$/.test(origin)) {
      url = `${origin}:3000${pathAndQuery}`;
    }
  }

  return url.replace(/\/+$/, "");
}

export function setCustomApiBaseUrl(url: string | null) {
  customApiBaseUrl = url ? normalizeApiUrl(url) : null;
}

export function getCustomApiBaseUrl(): string | null {
  return customApiBaseUrl;
}

/**
 * Smart API Base URL resolver for Expo (Web, Android Emulator, LAN Mobile Device)
 */
export function getApiBaseUrl(): string {
  if (customApiBaseUrl && customApiBaseUrl.trim().length > 0) {
    return normalizeApiUrl(customApiBaseUrl);
  }

  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.location?.hostname) {
      const protocol = window.location.protocol || "http:";
      const hostname = window.location.hostname;
      return `${protocol}//${hostname}:3000`;
    }
    return "http://localhost:3000";
  }

  // 1. In local Expo Go / Metro dev mode, auto-detect LAN bundler host on port 3000
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    const hostUri =
      Constants.expoConfig?.hostUri ||
      (Constants as any).manifest2?.extra?.expoClient?.hostUri ||
      (Constants as any).manifest?.debuggerHost;
    if (hostUri) {
      const host = hostUri.split(":")[0];
      if (host && host !== "localhost" && host !== "127.0.0.1") {
        return `http://${host}:3000`;
      }
    }
  }

  // 2. Use configured public API URL (from eas.json / .env)
  if (process.env.EXPO_PUBLIC_API_URL && !process.env.EXPO_PUBLIC_API_URL.includes("localhost")) {
    return normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL);
  }

  // 3. Always default standalone APKs to the live Heroku API (never a dead local LAN IP)
  return PRODUCTION_API_URL;
}

function isLocalOrigin(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(url);
}

/**
 * Network-resilient fetch wrapper for Ethiopian mobile cellular (Ethio Telecom / Safaricom) & varied Wi-Fi networks.
 * - Uses generous timeout (default 22s) for cellular latency and backend cold starts.
 * - Automatically falls back from unreachable local LAN IPs to PRODUCTION_API_URL when switching Wi-Fi/cellular.
 * - Retries once on transient network/timeout errors.
 */
async function resilientFetch(
  pathAndQuery: string,
  init: RequestInit = {},
  timeoutMs = 22000
): Promise<Response> {
  const primaryBase = getApiBaseUrl();
  const candidates: string[] = [primaryBase];
  if (
    Platform.OS !== "web" &&
    isLocalOrigin(primaryBase) &&
    primaryBase !== PRODUCTION_API_URL
  ) {
    candidates.push(PRODUCTION_API_URL);
  } else {
    candidates.push(primaryBase); // single retry on transient cellular drop
  }

  let lastError: unknown;
  for (let i = 0; i < candidates.length; i++) {
    const base = candidates[i];
    const url = `${base}${pathAndQuery}`;
    const attemptTimeout = i === 0 && isLocalOrigin(base) && candidates.length > 1 ? 4500 : timeoutMs;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), attemptTimeout);

    try {
      const response = await fetch(url, {
        ...init,
        credentials: "include",
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "Cache-Control": "no-cache",
          ...(mobileSessionToken ? { Authorization: `Bearer ${mobileSessionToken}` } : {}),
          ...(init.headers || {}),
        },
      });
      clearTimeout(timer);
      return response;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (i < candidates.length - 1) {
        await new Promise((r) => setTimeout(r, 400));
      }
    }
  }
  throw lastError;
}

async function postTrpcMutation<T = any>(
  procedure: string,
  jsonInput: unknown,
  fallbackError = "Request failed"
): Promise<T> {
  let response: Response;
  try {
    response = await resilientFetch(
      `/api/trpc/${procedure}?batch=1`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "0": { json: jsonInput } }),
      },
      25000
    );
  } catch (err: any) {
    if (err?.name === "AbortError") {
      throw new Error("Request timed out (25s). Check your mobile data or Wi-Fi connection.");
    }
    throw new Error(err?.message || "Network error contacting Bekise server.");
  }

  if (!response.ok) {
    const errorText = await response.text();
    let parsedMessage = `Server returned ${response.status}`;
    try {
      const parsed = JSON.parse(errorText);
      const trpcMsg = parsed?.[0]?.error?.json?.message || parsed?.error?.json?.message;
      if (trpcMsg) parsedMessage = trpcMsg;
    } catch {
      if (errorText) parsedMessage = `Server returned ${response.status}: ${errorText.slice(0, 140)}`;
    }
    throw new Error(parsedMessage || fallbackError);
  }

  const result = await response.json();
  if (result?.[0]?.error) {
    throw new Error(result[0]?.error?.json?.message || fallbackError);
  }
  return result?.[0]?.result?.data?.json as T;
}

/**
 * Fast ping to test whether mobile device can reach the backend server
 */
export async function pingBackendServer(): Promise<{ ok: boolean; statusText: string; url: string }> {
  const url = getApiBaseUrl();
  try {
    const res = await resilientFetch(
      `/api/trpc/broadcasts.getLatestRelease?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%7D%7D`,
      {},
      15000
    );
    if (res.ok) {
      return { ok: true, statusText: "Connected (Live)", url };
    }
    return { ok: false, statusText: `HTTP ${res.status}`, url };
  } catch (err: any) {
    const rawMsg = String(err?.message || "");

    if (rawMsg.includes("CLEARTEXT") || rawMsg.includes("network security policy")) {
      return {
        ok: false,
        statusText:
          "Android blocked HTTP (Cleartext). Use an HTTPS URL or rebuild APK with cleartext enabled",
        url,
      };
    }

    if (err?.name === "AbortError" || rawMsg.includes("aborted")) {
      return {
        ok: false,
        statusText: "Connection timed out. Check your mobile data or Wi-Fi internet connection",
        url,
      };
    }

    return { ok: false, statusText: rawMsg || "Unreachable", url };
  }
}

/**
 * Submits an order & payment evidence (screenshot + ref code) directly to backend PostgreSQL.
 * Automatically queues into the Admin Payments verification desk and orders registry.
 */
export async function checkoutWithEscrowMobile(payload: MobileCheckoutPayload) {
  return postTrpcMutation(
    "orders.checkoutWithEscrow",
    {
      productId: payload.productId,
      channel: payload.channel,
      bankTransactionReference: payload.bankTransactionReference,
      screenshotUrl:
        payload.screenshotUrl ||
        "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205488/estud/products/d0oj33bk0mas5z7m8kws.jpg",
      senderAccountOrPhone: payload.senderAccountOrPhone || "Mobile Student User",
      notes: payload.notes || "In-App P2P SafeTrade Order submitted from Bekise Mobile App",
      termsAccepted: payload.termsAccepted ?? true,
    },
    "Server rejected checkout submission."
  );
}

export async function initiateTxsureEscrowMobile(payload: {
  productId: string;
  returnPath?: string;
  termsAccepted?: boolean;
}) {
  return postTrpcMutation(
    "orders.initiateTxsureEscrowCheckout",
    {
      productId: payload.productId,
      returnPath: payload.returnPath || "/activity",
      termsAccepted: payload.termsAccepted ?? true,
    },
    "Failed to start TXSure checkout session."
  );
}

export async function initiatePostingFeeTxsureMobile(payload: {
  productId: string;
  returnPath?: string;
}) {
  return postTrpcMutation(
    "products.initiatePostingFeeCheckout",
    {
      productId: payload.productId,
      returnPath: payload.returnPath || "/activity",
    },
    "Failed to start TXSure posting fee checkout."
  );
}

export async function initiateExchangeFeeTxsureMobile(payload: {
  exchangeId: string;
  returnPath?: string;
}) {
  return postTrpcMutation(
    "exchanges.initiateExchangeFeeCheckout",
    {
      exchangeId: payload.exchangeId,
      returnPath: payload.returnPath || "/activity",
    },
    "Failed to start TXSure exchange fee checkout."
  );
}

export async function syncTxsurePaymentMobile(payload: {
  paymentId?: string;
  sessionId?: string;
}) {
  return postTrpcMutation(
    "finance.syncTxsurePayment",
    payload,
    "Failed to sync TXSure payment status."
  );
}

/**
 * Uploads an image (data URL or local file URI) directly to Cloudinary using a server-signed ticket.
 * Falls back gracefully to the original URI/base64 if direct upload fails.
 */
export async function uploadImageToCloudinaryMobile(
  imageUriOrDataUrl: string,
  folder: "products" | "evidence" | "avatars" | "lost-found" = "products"
): Promise<string> {
  if (!imageUriOrDataUrl || imageUriOrDataUrl.startsWith("http://") || imageUriOrDataUrl.startsWith("https://")) {
    return imageUriOrDataUrl;
  }

  try {
    const sig = await postTrpcMutation<{
      timestamp: number;
      signature: string;
      apiKey: string;
      cloudName: string;
      folder: string;
    }>("upload.getSignature", { folder }, "Could not get upload signature.");

    if (sig && sig.apiKey && sig.cloudName && sig.cloudName !== "estud-cdn") {
      const formData = new FormData();
      if (imageUriOrDataUrl.startsWith("data:")) {
        formData.append("file", imageUriOrDataUrl as any);
      } else {
        formData.append("file", {
          uri: imageUriOrDataUrl,
          type: "image/jpeg",
          name: `upload_${Date.now()}.jpg`,
        } as any);
      }
      formData.append("api_key", sig.apiKey);
      formData.append("timestamp", String(sig.timestamp));
      formData.append("signature", sig.signature);
      formData.append("folder", sig.folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (uploadRes.ok) {
        const json = await uploadRes.json();
        if (json?.secure_url) {
          return json.secure_url as string;
        }
      }
    }
  } catch (err) {
    console.warn("[Mobile API] Direct Cloudinary upload fallback:", err);
  }

  return imageUriOrDataUrl;
}

/**
 * Submits a new sell listing from the mobile app directly to PostgreSQL.
 * Appears immediately in Admin Marketplace Listings and Mobile feeds!
 */
export async function submitProductMobile(
  payload: MobileProductSubmissionPayload & {
    postingFeePaymentMethod?: "MANUAL" | "TXSURE";
    postingFeeChannel?: "TELEBIRR" | "CBE_BIRR" | "CBE_TRANSFER";
    postingFeeTransactionRef?: string;
    postingFeeScreenshotUrl?: string;
  }
) {
  return postTrpcMutation(
    "products.submitMobileListing",
    {
      title: payload.title,
      description: payload.description,
      category: payload.category,
      condition: payload.condition,
      price: payload.price,
      campus: payload.campus,
      imageUrl: payload.imageUrl,
      images: payload.images || (payload.imageUrl ? [payload.imageUrl] : []),
      isExchangeEligible: payload.isExchangeEligible ?? false,
      sellerName: payload.sellerName,
      sellerId: payload.sellerId,
      sellerContactPhone: payload.sellerContactPhone,
      sellerContactHandle: payload.sellerContactHandle,
      sellerContactAddress: payload.sellerContactAddress,
      showSellerContact: payload.showSellerContact ?? false,
      allowInAppP2P: payload.allowInAppP2P ?? true,
      termsAccepted: payload.termsAccepted ?? true,
      initiatePayment: payload.initiatePayment ?? true,
      postingFeePaymentMethod: payload.postingFeePaymentMethod,
      postingFeeChannel: payload.postingFeeChannel,
      postingFeeTransactionRef: payload.postingFeeTransactionRef,
      postingFeeScreenshotUrl: payload.postingFeeScreenshotUrl,
      status: "PENDING_VALUATION",
    },
    "Server rejected listing submission."
  );
}

/**
 * Fetches active products from PostgreSQL 10 at a time (paginated).
 */
export async function fetchLiveProductsMobile(
  cursor = 0,
  limit = 10,
  search?: string
): Promise<{ items: MobileProductItem[]; nextCursor: number | null } | null> {
  try {
    const payload: Record<string, unknown> = { limit, cursor };
    if (search && search.trim().length > 0) {
      payload.search = search.trim();
    }
    const inputParam = encodeURIComponent(JSON.stringify({ "0": { json: payload } }));
    const response = await resilientFetch(
      `/api/trpc/products.list?batch=1&input=${inputParam}`,
      { cache: "no-store" },
      22000
    );

    if (!response.ok) {
      console.warn(`[Mobile API] fetchLiveProducts HTTP ${response.status}`);
      return null;
    }

    const data = await response.json();
    const resData = data?.[0]?.result?.data?.json;
    const items = resData?.items;
    const nextCursor: number | null =
      typeof resData?.nextCursor === "number" ? resData.nextCursor : null;

    if (Array.isArray(items)) {
      const mapped = items.map((p: any) => {
        const rawPrice = Number(p.publishedPrice || p.approvedItemValue || p.proposedPrice || 0);
        let img = p.images?.[0]?.imageUrl || p.images?.[0]?.url;
        if (!img) {
          img = "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg";
        }
        let categorySlug = p.category?.slug || "general";
        if (categorySlug === "electronics") {
          categorySlug = "laptops";
        }
        return {
          id: p.id,
          title: p.title,
          description: p.description || "",
          category: categorySlug,
          condition: p.condition ? p.condition.replace(/_/g, " ") : "Used • Good",
          price: rawPrice,
          rating: 4.9,
          reviewCount: 0,
          badge: undefined,
          location: p.campus?.name || p.institution?.name || "Wollo University (KIOT Campus)",
          imageUrl: img,
          sellerName: p.seller?.profile?.fullName || p.seller?.name || "Campus Verified Seller",
          isExchangeEligible: Boolean(p.isExchangeEligible),
          status: p.status || "APPROVED",
          showSellerContact: p.showSellerContact === true,
          sellerContactPhone:
            p.showSellerContact === true ? p.sellerContactPhone || p.seller?.phoneNumber || null : null,
          sellerContactHandle:
            p.showSellerContact === true
              ? p.sellerContactHandle ||
                p.seller?.credentials?.telegramHandle ||
                p.seller?.credentials?.whatsappNumber ||
                null
              : null,
          sellerContactAddress:
            p.sellerContactAddress || p.campus?.name || "Wollo University (KIOT Campus)",
          allowInAppP2P: p.allowInAppP2P !== false,
          availabilityState: (p.availabilityState || (p.status === "SOLD" ? "SOLD" : "AVAILABLE")) as
            | "AVAILABLE"
            | "PENDING"
            | "SOLD",
          sellerVerified: Boolean(
            p.sellerVerified ||
              p.seller?.credentials?.kycStatus === "VERIFIED" ||
              p.seller?.emailVerified
          ),
        };
      });
      return { items: mapped, nextCursor };
    }
  } catch (err: any) {
    console.warn("[Mobile API] fetchLiveProducts note:", err?.message || err);
  }
  return null;
}

/**
 * Fetches real-time campus broadcasts & announcements sent from Admin page
 */
export async function fetchLiveBroadcastsMobile(): Promise<CampusBroadcastItem[] | null> {
  try {
    const response = await resilientFetch(
      `/api/trpc/broadcasts.listLive?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%7D%7D%7D`,
      { cache: "no-store" },
      18000
    );

    if (!response.ok) return null;

    const data = await response.json();
    const items = data?.[0]?.result?.data?.json;
    if (Array.isArray(items)) {
      return items;
    }
  } catch (err) {
    console.warn("[Mobile API] fetchLiveBroadcasts note:", err);
  }
  return null;
}

/**
 * Fetches the latest published release and update alert info from server
 */
export async function fetchLatestReleaseMobile(): Promise<AppReleaseInfo | null> {
  try {
    const response = await resilientFetch(
      `/api/trpc/broadcasts.getLatestRelease?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%7D%7D%7D`,
      { cache: "no-store" },
      18000
    );

    if (!response.ok) return null;

    const data = await response.json();
    return data?.[0]?.result?.data?.json || null;
  } catch (err) {
    console.warn("[Mobile API] fetchLatestRelease note:", err);
  }
  return null;
}

/**
 * Fetches listings submitted by the mobile student (including PENDING_VALUATION awaiting Admin activation)
 */
export async function fetchMyListingsMobile(sellerId?: string): Promise<MobileProductItem[] | null> {
  try {
    const inputParam = encodeURIComponent(JSON.stringify({ "0": { json: sellerId ? { sellerId } : {} } }));
    const response = await resilientFetch(
      `/api/trpc/products.listMyMobileListings?batch=1&input=${inputParam}`,
      { cache: "no-store" },
      20000
    );

    if (!response.ok) return null;
    const data = await response.json();
    const items = data?.[0]?.result?.data?.json;
    if (Array.isArray(items)) {
      return items.map((p: any) => ({
        id: p.id,
        title: p.title,
        description: p.description || "",
        category: p.category?.slug || "general",
        condition: p.condition ? p.condition.replace(/_/g, " ") : "Used • Good",
        price: Number(p.approvedItemValue || p.proposedPrice || 0),
        originalPrice: Math.round(Number(p.approvedItemValue || p.proposedPrice || 0) * 1.2),
        rating: 4.9,
        reviewCount: 1,
        badge: p.status === "APPROVED" ? "New" : "Popular",
        location: p.campus?.name || "Campus Hub",
        imageUrl:
          p.images?.[0]?.imageUrl ||
          "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg",
        isExchangeEligible: Boolean(p.isExchangeEligible),
        status: p.status || "PENDING_VALUATION",
        postingFeeAmount: Number(p.commissionAmount || 0),
        postingFeePaid: Boolean(
          p.postingFeePaidAt ||
            (Array.isArray(p.payments) &&
              p.payments.some((pay: any) => pay.purpose === "LISTING_POST_FEE" && pay.status === "VERIFIED"))
        ),
        gatewayCheckoutUrl: p.payments?.[0]?.gatewayCheckoutUrl || null,
        gatewayPaymentId: p.payments?.[0]?.id || null,
        gatewayPaymentStatus: p.payments?.[0]?.status || null,
        adminFeedback:
          p.approvals?.[0]?.feedbackMessage ||
          p.valuations?.[0]?.adminNotes ||
          undefined,
        decidedAt: (() => {
          const raw = p.approvals?.[0]?.approvedAt || p.updatedAt || p.createdAt;
          return raw ? new Date(raw).getTime() : undefined;
        })(),
      }));
    }
  } catch (err) {
    console.warn("[Mobile API] fetchMyListingsMobile note:", err);
  }
  return null;
}

/**
 * Fetches live escrow orders for the mobile student from PostgreSQL (including real Admin-verified PINs)
 */
export async function fetchLiveOrdersMobile(buyerId?: string): Promise<any[] | null> {
  try {
    const inputParam = encodeURIComponent(JSON.stringify({ "0": { json: buyerId ? { buyerId } : {} } }));
    const response = await resilientFetch(
      `/api/trpc/orders.listMobileOrders?batch=1&input=${inputParam}`,
      { cache: "no-store" },
      20000
    );

    if (!response.ok) return null;
    const data = await response.json();
    const items = data?.[0]?.result?.data?.json;
    return Array.isArray(items) ? items : null;
  } catch (err) {
    console.warn("[Mobile API] fetchLiveOrdersMobile note:", err);
  }
  return null;
}

/**
 * Marks an order as completed in PostgreSQL when buyer confirms inspection on mobile
 */
export async function completeOrderMobile(orderId: string) {
  return postTrpcMutation("orders.completeMobileOrder", { orderId }, "Failed to complete order.");
}

/**
 * Submits a barter/exchange proposal from mobile directly to PostgreSQL & Admin Exchanges Queue
 */
export async function proposeExchangeMobile(payload: MobileExchangePayload) {
  return postTrpcMutation("exchanges.proposeMobile", payload, "Failed to submit exchange proposal.");
}

/**
 * Fetches live exchange proposals & Admin-activated swaps from PostgreSQL
 */
export async function fetchLiveExchangesMobile(requesterId?: string): Promise<MobileExchangeRecord[] | null> {
  try {
    const inputParam = encodeURIComponent(
      JSON.stringify({ "0": { json: requesterId ? { requesterId } : {} } })
    );
    const response = await resilientFetch(
      `/api/trpc/exchanges.listMobileExchanges?batch=1&input=${inputParam}`,
      { cache: "no-store" },
      20000
    );

    if (!response.ok) return null;
    const data = await response.json();
    const items = data?.[0]?.result?.data?.json;
    if (Array.isArray(items)) {
      return items.map((ex: any) => ({
        id: ex.id,
        exchangeNumber: ex.exchangeNumber,
        status: ex.status,
        offeredTitle: ex.offeredProduct?.title || "Offered Item",
        offeredValue: Number(ex.offeredItemApprovedValue || ex.offeredProduct?.proposedPrice || 0),
        offeredImageUrl:
          ex.offeredProduct?.images?.[0]?.imageUrl ||
          "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205485/estud/products/epqmnjm8x3mmsx90yx6f.jpg",
        requestedTitle: ex.requestedProduct?.title || "Requested Item",
        requestedValue: Number(ex.requestedItemApprovedValue || ex.requestedProduct?.proposedPrice || 0),
        requestedImageUrl:
          ex.requestedProduct?.images?.[0]?.imageUrl ||
          "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg",
        cashDifference: Number(ex.cashDifference || 0),
        campus: ex.requestedProduct?.campus?.name || "Campus Pickup Hub",
        createdAt: ex.createdAt
          ? new Date(ex.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          : "Just now",
        decidedAt: (() => {
          const raw = ex.updatedAt || ex.createdAt;
          return raw ? new Date(raw).getTime() : undefined;
        })(),
      }));
    }
  } catch (err) {
    console.warn("[Mobile API] fetchLiveExchangesMobile note:", err);
  }
  return null;
}

function mapLostFoundRecord(r: any): MobileLostFoundRecord {
  return {
    id: r.id,
    reportNumber: r.reportNumber || "EST-LF",
    type: r.type === "LOST" ? "LOST" : "FOUND",
    title: r.title,
    category: r.category || "General",
    campus: r.campus?.name || "Campus Hub",
    locationDetail: r.locationDetail || "Campus Desk",
    description: r.description || "",
    status: r.status || "PENDING_APPROVAL",
    date: r.createdAt
      ? new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })
      : "Recent",
    imageUrl: r.images?.[0]?.imageUrl,
  };
}

/**
 * Fetches Admin-approved public Lost & Found notices from PostgreSQL
 */
export async function fetchLiveLostFoundMobile(): Promise<MobileLostFoundRecord[] | null> {
  try {
    const response = await resilientFetch(
      `/api/trpc/lostFound.list?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22limit%22%3A30%7D%7D%7D`,
      { cache: "no-store" },
      20000
    );
    if (!response.ok) return null;
    const data = await response.json();
    const items = data?.[0]?.result?.data?.json;
    return Array.isArray(items) ? items.map(mapLostFoundRecord) : null;
  } catch (err) {
    console.warn("[Mobile API] fetchLiveLostFoundMobile note:", err);
  }
  return null;
}

/**
 * Fetches student's own submitted Lost & Found notices (tracks Pending Approval -> Open / Rejected)
 */
export async function fetchMyLostFoundMobile(reporterId?: string): Promise<MobileLostFoundRecord[] | null> {
  try {
    const inputParam = encodeURIComponent(
      JSON.stringify({ "0": { json: reporterId ? { reporterId } : {} } })
    );
    const response = await resilientFetch(
      `/api/trpc/lostFound.listMyReports?batch=1&input=${inputParam}`,
      { cache: "no-store" },
      20000
    );
    if (!response.ok) return null;
    const data = await response.json();
    const items = data?.[0]?.result?.data?.json;
    return Array.isArray(items) ? items.map(mapLostFoundRecord) : null;
  } catch (err) {
    console.warn("[Mobile API] fetchMyLostFoundMobile note:", err);
  }
  return null;
}

/**
 * Submits a Lost/Found report to PostgreSQL in PENDING_APPROVAL state (requires Admin approval before public display)
 */
export async function submitLostFoundMobile(payload: MobileLostFoundPayload): Promise<MobileLostFoundRecord> {
  const data = await postTrpcMutation(
    "lostFound.createReport",
    {
      ...payload,
      approximateDate: new Date().toISOString().slice(0, 10),
    },
    "Server rejected Lost & Found report."
  );
  return mapLostFoundRecord(data || {});
}

/**
 * Fetches real institutions (universities) with their campuses from PostgreSQL.
 * Used to populate campus pickers in SellScreen and CampusModal.
 * Returns a flat list of "Institution – Campus" strings, e.g. "WU – KIOT Campus"
 */
export interface InstitutionWithCampuses {
  id: string;
  name: string;
  shortCode: string;
  city: string;
  campuses: Array<{ id: string; name: string; details?: string | null }>;
}

export async function fetchInstitutionsMobile(): Promise<InstitutionWithCampuses[] | null> {
  try {
    const response = await resilientFetch(
      `/api/trpc/auth.listInstitutions?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%2C%22meta%22%3A%7B%22values%22%3A%5B%22undefined%22%5D%7D%7D%7D`,
      { cache: "no-store" },
      18000
    );

    if (!response.ok) return null;

    const data = await response.json();
    const result = data?.[0]?.result?.data?.json;
    if (!Array.isArray(result)) return null;
    return result as InstitutionWithCampuses[];
  } catch (err) {
    console.warn("[Mobile API] fetchInstitutions note:", err);
  }
  return null;
}

/**
 * Builds a flat list of campus display strings from institutions.
 * Format: "ShortCode – Campus Name" e.g. "WU – KIOT Campus"
 */
export function buildCampusList(institutions: InstitutionWithCampuses[]): string[] {
  const list: string[] = [];
  for (const inst of institutions) {
    if (!inst.campuses || inst.campuses.length === 0) {
      list.push(`${inst.shortCode} – Main Campus`);
    } else {
      for (const c of inst.campuses) {
        list.push(`${inst.shortCode} – ${c.name}`);
      }
    }
  }
  return list;
}

/**
 * Submits an ownership claim proof to PostgreSQL for Admin verification
 */
export async function submitLostFoundClaimMobile(payload: {
  reportId: string;
  privateProofDescription: string;
  claimantContact?: string;
  claimantId?: string;
}) {
  return postTrpcMutation("lostFound.submitClaim", payload, "Server rejected claim.");
}

/**
 * Fetches active fee & receiving account settings from PostgreSQL
 */
export async function fetchPlatformSettingsMobile(): Promise<MobilePlatformSettings | null> {
  try {
    const response = await resilientFetch(
      `/api/trpc/finance.getPlatformSettings?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%7D%7D`,
      { cache: "no-store" },
      18000
    );
    if (!response.ok) return null;
    const data = await response.json();
    return data?.[0]?.result?.data?.json || null;
  } catch {
    return null;
  }
}

/**
 * Seller submits posting fee payment proof (Telebirr / CBE) for an ACCEPTED_AWAITING_FEE listing
 */
export async function submitPostingFeeMobile(payload: {
  productId: string;
  channel: "TELEBIRR" | "CBE_BIRR" | "CBE_TRANSFER" | "CHAPA" | "OTHER_BANK";
  bankTransactionReference: string;
  screenshotUrl?: string;
  senderAccountOrPhone?: string;
}) {
  return postTrpcMutation("products.submitPostingFeePayment", payload, "Server rejected posting fee proof.");
}

/**
 * Fetches incoming P2P SafeTrade orders where the student is the seller
 */
export async function fetchSellerOrdersMobile(sellerId?: string): Promise<any[] | null> {
  try {
    const inputParam = encodeURIComponent(JSON.stringify({ "0": { json: sellerId ? { sellerId } : {} } }));
    const response = await resilientFetch(
      `/api/trpc/orders.listSellerMobileOrders?batch=1&input=${inputParam}`,
      { cache: "no-store" },
      18000
    );
    if (!response.ok) return null;
    const data = await response.json();
    const items = data?.[0]?.result?.data?.json;
    return Array.isArray(items) ? items : null;
  } catch {
    return null;
  }
}

/**
 * Confirms P2P handover (BUYER with PIN or SELLER confirmation)
 */
export async function confirmP2PHandoverMobile(payload: {
  orderId: string;
  role: "BUYER" | "SELLER";
  handoverPin?: string;
}) {
  return postTrpcMutation("orders.confirmP2PHandover", payload, "Failed to confirm handover.");
}

/**
 * Submits exchange fee proof when exchange status is PAYMENT_PENDING
 */
export async function submitExchangeFeeMobile(payload: {
  exchangeId: string;
  channel: "TELEBIRR" | "CBE_BIRR" | "CBE_TRANSFER" | "CHAPA" | "OTHER_BANK";
  bankTransactionReference: string;
  screenshotUrl?: string;
}) {
  return postTrpcMutation("exchanges.submitExchangeFeeProof", payload, "Failed to submit exchange fee.");
}

/**
 * Fetches optional user credentials / KYC status
 */
export async function fetchMyCredentialsMobile(userId?: string): Promise<any | null> {
  try {
    const inputParam = encodeURIComponent(JSON.stringify({ "0": { json: userId ? { userId } : {} } }));
    const response = await resilientFetch(
      `/api/trpc/auth.getMyCredentials?batch=1&input=${inputParam}`,
      { cache: "no-store" },
      18000
    );
    if (!response.ok) return null;
    const data = await response.json();
    return data?.[0]?.result?.data?.json || null;
  } catch {
    return null;
  }
}

/**
 * Submits optional user credentials / KYC (non-blocking in Beta)
 */
export async function submitCredentialsMobile(payload: {
  userId?: string;
  studentIdNumber?: string;
  nationalIdNumber?: string;
  telegramHandle?: string;
  whatsappNumber?: string;
  payoutChannel?: "TELEBIRR" | "CBE_TRANSFER" | "CBE_BIRR";
  payoutAccountNumber?: string;
  payoutAccountName?: string;
  termsAccepted?: boolean;
}) {
  return postTrpcMutation("auth.submitCredentials", payload, "Failed to save credentials.");
}

export async function signUpMobileUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: { id: string; name: string; email: string } }> {
  const response = await resilientFetch(
    "/api/auth/sign-up/email",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
      }),
    },
    22000
  );
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.user) {
    throw new Error(data?.message || data?.error?.message || "Could not create account.");
  }
  const token = data?.token || response.headers.get("set-auth-token");
  if (token) setMobileSessionToken(token);
  return data;
}

export async function signInMobileUser(payload: {
  email: string;
  password: string;
}): Promise<{ user: { id: string; name: string; email: string } }> {
  const response = await resilientFetch(
    "/api/auth/sign-in/email",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
      }),
    },
    22000
  );
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.user) {
    throw new Error(data?.message || data?.error?.message || "Invalid email or password.");
  }
  const token = data?.token || response.headers.get("set-auth-token");
  if (token) setMobileSessionToken(token);
  return data;
}

export async function deleteMyListingMobile(productId: string, sellerId?: string) {
  return postTrpcMutation(
    "products.deleteMyListing",
    { productId, sellerId },
    "Failed to delete listing."
  );
}

export async function clearNonPendingListingsMobile(sellerId?: string) {
  return postTrpcMutation(
    "products.clearNonPendingListings",
    sellerId ? { sellerId } : {},
    "Failed to clear listings."
  );
}

export async function deleteMyOrderMobile(
  orderId: string,
  role: "BUYER" | "SELLER" = "BUYER",
  userId?: string
) {
  return postTrpcMutation(
    "orders.deleteMyOrder",
    { orderId, role, userId },
    "Failed to delete order."
  );
}

export async function clearNonPendingOrdersMobile(
  role: "BUYER" | "SELLER" = "BUYER",
  userId?: string
) {
  return postTrpcMutation(
    "orders.clearNonPendingOrders",
    { role, userId },
    "Failed to clear orders."
  );
}

export async function deleteMyExchangeMobile(exchangeId: string, userId?: string) {
  return postTrpcMutation(
    "exchanges.deleteMyExchange",
    { exchangeId, userId },
    "Failed to delete exchange."
  );
}

export async function clearNonPendingExchangesMobile(userId?: string) {
  return postTrpcMutation(
    "exchanges.clearNonPendingExchanges",
    userId ? { userId } : {},
    "Failed to clear exchanges."
  );
}

export async function respondExchangeMobile(payload: {
  exchangeId: string;
  accept: boolean;
}) {
  return postTrpcMutation(
    "exchanges.respond",
    payload,
    "Failed to respond to exchange proposal."
  );
}

export async function raiseDisputeMobile(payload: {
  orderId?: string;
  exchangeId?: string;
  reason: "DAMAGED_ITEM" | "WRONG_ITEM" | "MISSING_ITEM" | "UNDELIVERED" | "FRAUD_SUSPECTED" | "OTHER";
  description: string;
}) {
  return postTrpcMutation(
    "disputes.raiseDispute",
    payload,
    "Failed to submit dispute."
  );
}

export async function listTradeMessagesMobile(payload: {
  orderId?: string;
  exchangeId?: string;
}) {
  const inputParam = encodeURIComponent(JSON.stringify({ "0": { json: payload } }));
  const data = await resilientFetch(
    `/api/trpc/messages.list?batch=1&input=${inputParam}`,
    { cache: "no-store" },
    15000
  );
  if (!data.ok) return [];
  const json = await data.json();
  return json?.[0]?.result?.data?.json || [];
}

export async function sendTradeMessageMobile(payload: {
  orderId?: string;
  exchangeId?: string;
  body: string;
}) {
  return postTrpcMutation(
    "messages.send",
    payload,
    "Failed to send message."
  );
}

export async function closeMyLostFoundReportMobile(reportId: string) {
  return postTrpcMutation(
    "lostFound.closeMyReport",
    { reportId },
    "Failed to close Lost & Found report."
  );
}
