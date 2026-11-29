import { Platform } from "react-native";
import Constants from "expo-constants";
import { MobileProductItem } from "../components/MobileProductCard";

export interface MobileCheckoutPayload {
  productId: string;
  deliveryMethod: "hub" | "runner";
  deliveryFee?: number;
  channel: "TELEBIRR" | "CBE_BIRR" | "CBE_TRANSFER" | "OTHER_BANK";
  bankTransactionReference: string;
  screenshotUrl?: string;
  senderAccountOrPhone?: string;
  notes?: string;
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

/**
 * Fast ping to test whether mobile device can reach the backend server
 */
export async function pingBackendServer(): Promise<{ ok: boolean; statusText: string; url: string }> {
  const url = getApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      `${url}/api/trpc/broadcasts.getLatestRelease?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%7D%7D`,
      {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      }
    );
    clearTimeout(timeout);
    if (res.ok) {
      return { ok: true, statusText: "Connected (Live)", url };
    }
    return { ok: false, statusText: `HTTP ${res.status}`, url };
  } catch (err: any) {
    const rawMsg = String(err?.message || "");

    // Cleartext policy block (Android 9+ default for HTTP on standalone APKs)
    if (rawMsg.includes("CLEARTEXT") || rawMsg.includes("network security policy")) {
      return {
        ok: false,
        statusText:
          "Android blocked HTTP (Cleartext). Use an HTTPS URL (e.g. ngrok tunnel) or rebuild APK with cleartext enabled",
        url,
      };
    }

    // Common virtual switch IP mistake
    if (url.includes("192.168.16.1")) {
      return {
        ok: false,
        statusText:
          "192.168.16.1 is a PC internal virtual switch (Hyper-V). Use your PC's Wi-Fi IP (e.g. 10.172.204.191:3000) or an HTTPS tunnel",
        url,
      };
    }

    // Localhost on physical phone
    if (url.includes("localhost") || url.includes("127.0.0.1")) {
      return {
        ok: false,
        statusText:
          "localhost points to your phone itself. Use your PC's Wi-Fi IP or an HTTPS tunnel",
        url,
      };
    }

    if (err?.name === "AbortError" || rawMsg.includes("aborted")) {
      return {
        ok: false,
        statusText: "Connection timed out. Ensure PC & phone are on same Wi-Fi and port 3000 is running",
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
  const baseUrl = getApiBaseUrl();
  const endpoint = `${baseUrl}/api/trpc/orders.checkoutWithEscrow?batch=1`;

  const body = {
    "0": {
      json: {
        productId: payload.productId,
        deliveryMethod: payload.deliveryMethod,
        deliveryFee: payload.deliveryFee || 0,
        channel: payload.channel,
        bankTransactionReference: payload.bankTransactionReference,
        screenshotUrl:
          payload.screenshotUrl ||
          "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205488/estud/products/d0oj33bk0mas5z7m8kws.jpg",
        senderAccountOrPhone: payload.senderAccountOrPhone || "Mobile Student User",
        notes: payload.notes || "Escrow Order submitted from Estud Mobile App",
      },
    },
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err: any) {
    if (err?.name === "AbortError") {
      throw new Error("Upload timed out (25s). Check your internet connection and try a smaller image.");
    }
    throw new Error(err?.message || "Network error contacting Estud server.");
  } finally {
    clearTimeout(timeoutId);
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
    throw new Error(parsedMessage);
  }

  const result = await response.json();
  if (result?.[0]?.error) {
    throw new Error(result[0]?.error?.json?.message || "Server rejected listing submission.");
  }
  const data = result?.[0]?.result?.data?.json;
  return data;
}

/**
 * Submits a new sell listing from the mobile app directly to PostgreSQL.
 * Appears immediately in Admin Marketplace Listings and Mobile feeds!
 */
export async function submitProductMobile(payload: MobileProductSubmissionPayload) {
  const baseUrl = getApiBaseUrl();
  const endpoint = `${baseUrl}/api/trpc/products.submitMobileListing?batch=1`;

  const body = {
    "0": {
      json: {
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
        status: "PENDING_VALUATION",
      },
    },
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err: any) {
    if (err?.name === "AbortError") {
      throw new Error("Upload timed out (25s). Check your internet connection and try a smaller image.");
    }
    throw new Error(err?.message || "Network error contacting Estud server.");
  } finally {
    clearTimeout(timeoutId);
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
    throw new Error(parsedMessage);
  }

  const result = await response.json();
  if (result?.[0]?.error) {
    throw new Error(result[0]?.error?.json?.message || "Server rejected listing submission.");
  }
  const data = result?.[0]?.result?.data?.json;
  return data;
}

/**
 * Fetches real active products from the PostgreSQL database via tRPC.
 */
export async function fetchLiveProductsMobile(): Promise<MobileProductItem[] | null> {
  try {
    const baseUrl = getApiBaseUrl();
    // Valid input object with limit 50 so all live catalog listings load
    const endpoint = `${baseUrl}/api/trpc/products.list?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%22limit%22%3A50%7D%7D%7D`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    const response = await fetch(endpoint, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json", "Cache-Control": "no-cache" },
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn(`[Mobile API] fetchLiveProducts HTTP ${response.status}`);
      return null;
    }

    const data = await response.json();
    const items = data?.[0]?.result?.data?.json?.items;

    if (Array.isArray(items)) {
      return items.map((p: any) => {
        const rawPrice = Number(p.approvedItemValue || p.proposedPrice || 0);
        let img = p.images?.[0]?.imageUrl || p.images?.[0]?.url;
        // If image is a giant raw base64 string (>50KB), replace with high-res Cloudinary fallback
        if (!img || (typeof img === "string" && img.startsWith("data:") && img.length > 50000)) {
          img = "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg";
        }
        let categorySlug = p.category?.slug || "general";
        if (categorySlug === "electronics") {
          categorySlug = "laptops";
        }
        return {
          id: p.id,
          title: p.title,
          category: categorySlug,
          condition: p.condition ? p.condition.replace(/_/g, " ") : "Used • Good",
          price: rawPrice,
          originalPrice: Math.round(rawPrice * 1.25),
          rating: 4.9,
          reviewCount: Math.floor(18 + Math.random() * 80),
          badge: (p.isExchangeEligible ? "Popular" : "New") as "Popular" | "New",
          location: p.campus?.name || p.institution?.name || "Campus Safe Trade Hub",
          imageUrl: img,
          sellerName: "Campus Verified Seller",
          isExchangeEligible: Boolean(p.isExchangeEligible),
          status: p.status || "APPROVED",
        };
      });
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
    const baseUrl = getApiBaseUrl();
    const endpoint = `${baseUrl}/api/trpc/broadcasts.listLive?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%7D%7D%7D`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(endpoint, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json", "Cache-Control": "no-cache" },
    });
    clearTimeout(timeoutId);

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
    const baseUrl = getApiBaseUrl();
    const endpoint = `${baseUrl}/api/trpc/broadcasts.getLatestRelease?batch=1&input=%7B%220%22%3A%7B%22json%22%3A%7B%7D%7D%7D`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(endpoint, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json", "Cache-Control": "no-cache" },
    });
    clearTimeout(timeoutId);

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
    const baseUrl = getApiBaseUrl();
    const inputParam = encodeURIComponent(JSON.stringify({ "0": { json: sellerId ? { sellerId } : {} } }));
    const endpoint = `${baseUrl}/api/trpc/products.listMyMobileListings?batch=1&input=${inputParam}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(endpoint, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json", "Cache-Control": "no-cache" },
    });
    clearTimeout(timeoutId);

    if (!response.ok) return null;
    const data = await response.json();
    const items = data?.[0]?.result?.data?.json;
    if (Array.isArray(items)) {
      return items.map((p: any) => ({
        id: p.id,
        title: p.title,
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
    const baseUrl = getApiBaseUrl();
    const inputParam = encodeURIComponent(JSON.stringify({ "0": { json: buyerId ? { buyerId } : {} } }));
    const endpoint = `${baseUrl}/api/trpc/orders.listMobileOrders?batch=1&input=${inputParam}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(endpoint, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json", "Cache-Control": "no-cache" },
    });
    clearTimeout(timeoutId);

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
  const baseUrl = getApiBaseUrl();
  const endpoint = `${baseUrl}/api/trpc/orders.completeMobileOrder?batch=1`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ "0": { json: { orderId } } }),
  });

  if (!response.ok) {
    throw new Error(`Server returned ${response.status}`);
  }
  const result = await response.json();
  return result?.[0]?.result?.data?.json;
}

/**
 * Submits a barter/exchange proposal from mobile directly to PostgreSQL & Admin Exchanges Queue
 */
export async function proposeExchangeMobile(payload: MobileExchangePayload) {
  const baseUrl = getApiBaseUrl();
  const endpoint = `${baseUrl}/api/trpc/exchanges.proposeMobile?batch=1`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ "0": { json: payload } }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Server returned ${response.status}: ${errorText}`);
  }
  const result = await response.json();
  return result?.[0]?.result?.data?.json;
}

/**
 * Fetches live exchange proposals & Admin-activated swaps from PostgreSQL
 */
export async function fetchLiveExchangesMobile(requesterId?: string): Promise<MobileExchangeRecord[] | null> {
  try {
    const baseUrl = getApiBaseUrl();
    const inputParam = encodeURIComponent(
      JSON.stringify({ "0": { json: requesterId ? { requesterId } : {} } })
    );
    const endpoint = `${baseUrl}/api/trpc/exchanges.listMobileExchanges?batch=1&input=${inputParam}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(endpoint, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json", "Cache-Control": "no-cache" },
    });
    clearTimeout(timeoutId);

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
        campus: ex.requestedProduct?.campus?.name || "Campus SafeTrade Hub",
        createdAt: ex.createdAt
          ? new Date(ex.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          : "Just now",
      }));
    }
  } catch (err) {
    console.warn("[Mobile API] fetchLiveExchangesMobile note:", err);
  }
  return null;
}
