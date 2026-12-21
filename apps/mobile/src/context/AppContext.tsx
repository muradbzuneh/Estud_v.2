import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from "react";
import { AppState } from "react-native";
import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { MobileProductItem } from "../components/MobileProductCard";
import { ThemeMode, ColorPalette, getThemeColors } from "../theme/theme";
import { Language, Translations, translations } from "../i18n/translations";
import { showSuccessToast, showErrorToast, showInfoToast, showUpdateToast } from "../utils/toast";
import {
  checkoutWithEscrowMobile,
  initiateTxsureEscrowMobile,
  initiatePostingFeeTxsureMobile,
  initiateExchangeFeeTxsureMobile,
  syncTxsurePaymentMobile,
  fetchLiveProductsMobile,
  fetchLiveBroadcastsMobile,
  submitProductMobile,
  uploadImageToCloudinaryMobile,
  CampusBroadcastItem,
  AppReleaseInfo,
  fetchLatestReleaseMobile,
  fetchMyListingsMobile,
  fetchLiveOrdersMobile,
  completeOrderMobile,
  proposeExchangeMobile,
  fetchLiveExchangesMobile,
  MobileExchangePayload,
  MobileExchangeRecord,
  MobileLostFoundRecord,
  MobileLostFoundPayload,
  fetchLiveLostFoundMobile,
  fetchMyLostFoundMobile,
  submitLostFoundMobile,
  submitLostFoundClaimMobile,
  fetchInstitutionsMobile,
  buildCampusList,
  InstitutionWithCampuses,
  fetchPlatformSettingsMobile,
  submitPostingFeeMobile,
  fetchSellerOrdersMobile,
  confirmP2PHandoverMobile,
  submitExchangeFeeMobile,
  fetchMyCredentialsMobile,
  submitCredentialsMobile,
  signUpMobileUser,
  signInMobileUser,
  setMobileSessionToken,
  deleteMyListingMobile,
  clearNonPendingListingsMobile,
  deleteMyOrderMobile,
  clearNonPendingOrdersMobile,
  deleteMyExchangeMobile,
  clearNonPendingExchangesMobile,
  MobilePlatformSettings,
} from "../utils/api";

export interface StudentUser {
  id: string;
  name: string;
  email: string;
  campus: string;
  studentId: string;
  trustScore: number;
  tradesCompleted: number;
  avatarUrl?: string;
  isVerified: boolean;
}

export interface EscrowOrder {
  id: string;
  orderNumber: string;
  productId: string;
  productTitle: string;
  productPrice: number;
  escrowFee: number;
  totalAmount: number;
  imageUrl: string;
  campusHub: string;
  sellerName: string;
  collectionMethod: "hub" | "runner";
  paymentMethod: "telebirr" | "cbe";
  secretPin: string;
  expiresAt: number;
  expiresFormatted: string;
  isExpired?: boolean;
  transactionReference?: string;
  screenshotUrl?: string;
  rejectionReason?: string;
  gatewayCheckoutUrl?: string | null;
  gatewayPaymentId?: string | null;
  gatewayPaymentStatus?: string | null;
  gatewayProvider?: string | null;
  decidedAt?: number;
  status: "payment_pending" | "secured" | "at_hub" | "ready_inspection" | "completed" | "rejected" | "disputed";
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: "escrow" | "admin" | "broadcast" | "update";
  read: boolean;
  orderNumber?: string;
  actionUrl?: string;
}

export type MobileTab = "home" | "explore" | "sell" | "activity" | "profile";

export const ETHIOPIAN_CAMPUSES = [
  "Wollo University – KIOT Campus",
];

export const INITIAL_PRODUCTS: MobileProductItem[] = [
  {
    id: "prod-1",
    title: "Dell Inspiron 15 (i5 11th Gen, 16GB RAM)",
    category: "laptops",
    condition: "Used • Like New",
    price: 18500,
    originalPrice: 22000,
    rating: 4.9,
    reviewCount: 128,
    badge: "Best Seller",
    location: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 911 234 567",
    sellerContactHandle: "@abel_kiot",
    sellerContactAddress: "KIOT Main Gate · Dorm Block 4",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg",
  },
  {
    id: "prod-2",
    title: "Sony Noise-Canceling Wireless Earbuds",
    category: "phones",
    condition: "Brand New • Sealed",
    price: 2500,
    originalPrice: 3500,
    rating: 4.8,
    reviewCount: 95,
    badge: "Popular",
    location: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 922 345 678",
    sellerContactHandle: "@meron_kiot",
    sellerContactAddress: "KIOT Engineering Library",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205483/estud/products/vmgc9gbcyr8x8w2sej01.jpg",
  },
  {
    id: "prod-3",
    title: "Thomas Calculus 14th Edition (Hardcover)",
    category: "books",
    condition: "Used • Good Condition",
    price: 650,
    originalPrice: 950,
    rating: 4.9,
    reviewCount: 64,
    badge: "New",
    location: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 933 456 789",
    sellerContactHandle: "@dawit_kiot",
    sellerContactAddress: "KIOT Civil Eng. Building",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205482/estud/products/gm1mw2kvp0cdxfh0e6ib.jpg",
  },
  {
    id: "prod-4",
    title: "Heavy-Duty Ergonomic Campus Backpack",
    category: "fashion",
    condition: "Brand New • Waterproof",
    price: 1350,
    originalPrice: 1700,
    rating: 4.7,
    reviewCount: 82,
    badge: "20% OFF",
    location: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 944 567 890",
    sellerContactHandle: "@hanna_kiot",
    sellerContactAddress: "KIOT Student Cafe Area",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205485/estud/products/epqmnjm8x3mmsx90yx6f.jpg",
  },
  {
    id: "prod-5",
    title: "Casio fx-991EX ClassWiz Calculator",
    category: "laptops",
    condition: "Used • Like New",
    price: 2800,
    originalPrice: 3200,
    rating: 5.0,
    reviewCount: 142,
    badge: "Best Seller",
    location: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 955 678 901",
    sellerContactHandle: "@yonas_kiot",
    sellerContactAddress: "KIOT Block 10 Study Hall",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205488/estud/products/d0oj33bk0mas5z7m8kws.jpg",
  },
  {
    id: "prod-6",
    title: "Dorm Compact Electric Kettle & Boiler (1.8L)",
    category: "sports",
    condition: "Used • Like New",
    price: 950,
    originalPrice: 1300,
    rating: 4.6,
    reviewCount: 38,
    badge: "Popular",
    location: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 966 789 012",
    sellerContactHandle: "@biniyam_kiot",
    sellerContactAddress: "KIOT Dorm Block 12",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205491/estud/products/toucxz480xisroboew86.jpg",
  },
];

export const INITIAL_ORDERS: EscrowOrder[] = [];

const DEFAULT_USER: StudentUser = {
  id: "usr-1",
  name: "Murad Bezuneh",
  email: "murad.b@wu.edu.et",
  campus: "Wollo University – KIOT Campus",
  studentId: "WOUR/4921/14",
  trustScore: 99,
  tradesCompleted: 16,
  isVerified: true,
};

interface AppContextType {
  // Language & Theme
  theme: ThemeMode;
  colors: ColorPalette;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;

  // User & Auth
  user: StudentUser | null;
  isAuthenticated: boolean;
  login: (name: string, email: string, campus: string, userId?: string) => void;
  authenticateWithBackend: (
    mode: "signin" | "signup",
    payload: { name: string; email: string; password: string; campus: string }
  ) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => void;
  isAuthModalVisible: boolean;
  setAuthModalVisible: (visible: boolean) => void;

  // Navigation
  activeTab: MobileTab;
  setActiveTab: (tab: MobileTab) => void;

  // Campus
  currentCampus: string;
  setCurrentCampus: (campus: string) => void;
  isCampusModalVisible: boolean;
  setCampusModalVisible: (visible: boolean) => void;
  /** Real campuses from DB (flat strings "SHORTCODE – Campus Name"). Falls back to ETHIOPIAN_CAMPUSES. */
  campuses: string[];
  institutionsData: InstitutionWithCampuses[];

  // Real-time Products, My Listings, Exchanges, Lost & Found & Broadcasts
  products: MobileProductItem[];
  myListings: MobileProductItem[];
  addProduct: (
    product: Omit<MobileProductItem, "id" | "rating" | "reviewCount"> & {
      description?: string;
      contactPhone?: string;
      sellerContactPhone?: string;
      sellerContactHandle?: string;
      sellerContactAddress?: string;
      showSellerContact?: boolean;
      allowInAppP2P?: boolean;
      termsAccepted?: boolean;
      postingFeePaymentMethod?: "MANUAL" | "TXSURE";
      postingFeeChannel?: "TELEBIRR" | "CBE_BIRR" | "CBE_TRANSFER";
      postingFeeTransactionRef?: string;
      postingFeeScreenshotUrl?: string;
    }
  ) => Promise<{
    id: string;
    checkoutUrl: string | null;
    txsureReference?: string;
    paymentId?: string;
    postingFeeAmount: number;
    postingFeeAutoVerified?: boolean;
  }>;
  platformSettings: MobilePlatformSettings | null;
  submitPostingFee: (payload: {
    productId: string;
    channel: "TELEBIRR" | "CBE_BIRR" | "CBE_TRANSFER" | "CHAPA" | "OTHER_BANK";
    bankTransactionReference: string;
    screenshotUrl?: string;
  }) => Promise<void>;
  sellerOrders: any[];
  confirmSellerHandover: (orderId: string) => Promise<void>;
  submitExchangeFee: (payload: {
    exchangeId: string;
    channel: "TELEBIRR" | "CBE_BIRR" | "CBE_TRANSFER" | "CHAPA" | "OTHER_BANK";
    bankTransactionReference: string;
  }) => Promise<void>;
  credentials: any | null;
  submitCredentials: (payload: {
    studentIdNumber?: string;
    nationalIdNumber?: string;
    telegramHandle?: string;
    whatsappNumber?: string;
    payoutChannel?: "TELEBIRR" | "CBE_TRANSFER" | "CBE_BIRR";
    payoutAccountNumber?: string;
    payoutAccountName?: string;
  }) => Promise<void>;
  exchanges: MobileExchangeRecord[];
  proposeExchange: (payload: MobileExchangePayload) => Promise<void>;
  lostFoundItems: MobileLostFoundRecord[];
  myLostFoundItems: MobileLostFoundRecord[];
  refreshLostFound: () => Promise<void>;
  submitLostFoundReport: (payload: MobileLostFoundPayload) => Promise<MobileLostFoundRecord>;
  submitLostFoundClaim: (payload: {
    reportId: string;
    privateProofDescription: string;
    claimantContact?: string;
  }) => Promise<void>;
  favorites: Record<string, boolean>;
  toggleFavorite: (id: string) => void;
  broadcasts: CampusBroadcastItem[];
  isLiveConnected: boolean;
  isLoadingLive: boolean;
  syncError: string | null;
  lastSyncedAt: Date | null;
  refreshLiveProducts: () => Promise<void>;
  hasMoreProducts: boolean;
  isLoadingMoreProducts: boolean;
  loadMoreProducts: () => Promise<void>;
  refreshMyListings: () => Promise<void>;
  refreshLiveOrders: () => Promise<void>;
  refreshLiveExchanges: () => Promise<void>;
  refreshLiveBroadcasts: () => Promise<void>;

  // Product Detail & Checkout Modal
  selectedProduct: MobileProductItem | null;
  setSelectedProduct: (product: MobileProductItem | null) => void;

  // Escrow Orders & Expiration
  orders: EscrowOrder[];
  createOrder: (order: Omit<EscrowOrder, "id" | "orderNumber" | "secretPin" | "expiresAt" | "expiresFormatted" | "status" | "createdAt">) => Promise<EscrowOrder>;
  initiateTxsureEscrowOrder: (productId: string) => Promise<{
    checkoutUrl: string;
    orderNumber: string;
    txsureReference?: string;
    paymentId?: string;
  }>;
  initiatePostingFeeTxsure: (productId: string) => Promise<{
    checkoutUrl: string | null;
    txsureReference?: string;
    publishedImmediately?: boolean;
  }>;
  initiateExchangeFeeTxsure: (exchangeId: string) => Promise<{
    checkoutUrl: string | null;
    txsureReference?: string;
    confirmedImmediately?: boolean;
  }>;
  syncTxsurePayment: (payload: { paymentId?: string; sessionId?: string }) => Promise<any>;
  completeOrder: (orderId: string, handoverPin?: string) => void;
  deleteMyListing: (productId: string) => Promise<void>;
  clearNonPendingListings: () => Promise<void>;
  deleteMyOrder: (orderId: string, role?: "BUYER" | "SELLER") => Promise<void>;
  clearNonPendingOrders: (role?: "BUYER" | "SELLER") => Promise<void>;
  deleteMyExchange: (exchangeId: string) => Promise<void>;
  clearNonPendingExchanges: () => Promise<void>;

  // Notifications
  notifications: AppNotification[];
  isNotificationsModalVisible: boolean;
  setNotificationsModalVisible: (visible: boolean) => void;
  markAllNotificationsAsRead: () => void;
  unreadNotificationsCount: number;

  // Lost & Found Desk Modal
  isLostFoundModalVisible: boolean;
  setLostFoundModalVisible: (visible: boolean) => void;

  // Version & Updates (OTA + APK)
  appVersion: string;
  serverRelease: AppReleaseInfo | null;
  isUpdateAvailable: boolean;
  isOtaUpdateReady: boolean;
  isUpdateModalVisible: boolean;
  setUpdateModalVisible: (visible: boolean) => void;
  checkForUpdates: (silent?: boolean) => Promise<void>;
  applyOtaUpdate: () => Promise<boolean>;
  upgradeAppVersion: (newVer?: string) => void;
  isUpdateAlertDismissed: boolean;
  dismissUpdateAlert: () => void;
  dismissedBroadcastIds: Record<string, boolean>;
  dismissBroadcast: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const theme: ThemeMode = "light";
  const [language, setLanguageState] = useState<Language>("en");

  const [user, setUser] = useState<StudentUser | null>(DEFAULT_USER);
  const [activeTab, setActiveTab] = useState<MobileTab>("home");
  const [currentCampus, setCurrentCampusState] = useState<string>("Wollo University – KIOT Campus");
  const [isCampusModalVisible, setCampusModalVisible] = useState(false);
  const [campuses, setCampuses] = useState<string[]>(ETHIOPIAN_CAMPUSES);
  const [institutionsData, setInstitutionsData] = useState<InstitutionWithCampuses[]>([]);
  const [isAuthModalVisible, setAuthModalVisible] = useState(false);
  const [isUpdateModalVisible, setUpdateModalVisible] = useState(false);
  const [isLostFoundModalVisible, setLostFoundModalVisible] = useState(false);

  // Products, My Listings, Exchanges and real-time connectivity (live PostgreSQL only — no fake offline state)
  const [products, setProducts] = useState<MobileProductItem[]>([]);
  const [nextProductCursor, setNextProductCursor] = useState<number | null>(null);
  const [isLoadingMoreProducts, setIsLoadingMoreProducts] = useState(false);
  const nextCursorRef = useRef<number | null>(null);
  const isLoadingMoreRef = useRef(false);
  const [myListings, setMyListings] = useState<MobileProductItem[]>([]);
  const [exchanges, setExchanges] = useState<MobileExchangeRecord[]>([]);
  const [lostFoundItems, setLostFoundItems] = useState<MobileLostFoundRecord[]>([]);
  const [myLostFoundItems, setMyLostFoundItems] = useState<MobileLostFoundRecord[]>([]);
  const [broadcasts, setBroadcasts] = useState<CampusBroadcastItem[]>([]);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [isLoadingLive, setIsLoadingLive] = useState<boolean>(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [selectedProduct, setSelectedProduct] = useState<MobileProductItem | null>(null);
  const [orders, setOrders] = useState<EscrowOrder[]>([]);
  const [sellerOrders, setSellerOrders] = useState<any[]>([]);
  const [platformSettings, setPlatformSettings] = useState<MobilePlatformSettings | null>(null);
  const [credentials, setCredentials] = useState<any | null>(null);

  const seenNotifKeysRef = useRef<Set<string>>(new Set());
  const otaPrefetchingRef = useRef(false);
  const otaFetchedRef = useRef(false);
  const hiddenListingIdsRef = useRef<Set<string>>(new Set());
  const hiddenOrderIdsRef = useRef<Set<string>>(new Set());
  const hiddenSellerOrderIdsRef = useRef<Set<string>>(new Set());
  const hiddenExchangeIdsRef = useRef<Set<string>>(new Set());

  const isMissingProcedureError = (err: any) =>
    /no\s+["']?mutation["']?-procedure|procedure.*not\s+found/i.test(String(err?.message || ""));

  // Real-time notifications system (populated dynamically from PostgreSQL sync events)
  const [isNotificationsModalVisible, setNotificationsModalVisible] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const colors = getThemeColors(theme);
  const t = translations[language];
  const configuredVersion = (Constants.expoConfig?.version || "2.5.4").replace(/^v/i, "");
  const [appVersion, setAppVersion] = useState<string>(`v${configuredVersion}`);
  const [serverRelease, setServerRelease] = useState<AppReleaseInfo | null>(null);
  const [isUpdateAvailable, setIsUpdateAvailable] = useState<boolean>(false);
  const [isOtaUpdateReady, setIsOtaUpdateReady] = useState<boolean>(false);
  const [dismissedUpdateVer, setDismissedUpdateVer] = useState<string | null>(null);
  const [dismissedBroadcastIds, setDismissedBroadcastIds] = useState<Record<string, boolean>>({});

  const isVersionNewer = (candidate: string, current: string): boolean => {
    const a = candidate.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
    const b = current.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const av = a[i] ?? 0;
      const bv = b[i] ?? 0;
      if (av > bv) return true;
      if (av < bv) return false;
    }
    return false;
  };

  const dismissUpdateAlert = () => {
    if (serverRelease?.version) {
      setDismissedUpdateVer(serverRelease.version.replace(/^v/i, "").trim());
    } else {
      setDismissedUpdateVer("__ota__");
    }
  };

  const dismissBroadcast = (id: string) => {
    setDismissedBroadcastIds((prev) => ({ ...prev, [id]: true }));
  };

  /**
   * Checks Expo Over-The-Air (OTA) JS updates in real time + Server Release Registry.
   * Automatically pre-downloads new OTA bundles online in the background with no APK link needed.
   */
  const checkForUpdates = useCallback(async (silent = false) => {
    try {
      let otaAvailable = otaFetchedRef.current;
      try {
        if (Updates.isEnabled && !otaFetchedRef.current) {
          const otaCheck = await Updates.checkForUpdateAsync();
          if (otaCheck.isAvailable) {
            otaAvailable = true;
            setIsOtaUpdateReady(true);
            if (!otaPrefetchingRef.current) {
              otaPrefetchingRef.current = true;
              try {
                await Updates.fetchUpdateAsync();
                otaFetchedRef.current = true;
              } finally {
                otaPrefetchingRef.current = false;
              }
            }
          }
        }
      } catch {
        // Updates.checkForUpdateAsync is unsupported in Expo Go / dev mode
      }

      const release = await fetchLatestReleaseMobile();
      if (release) {
        setIsLiveConnected(true);
        setLastSyncedAt(new Date());
        setServerRelease(release);
        const serverVer = release.version.replace(/^v/i, "").trim();
        const currentVer = appVersion.replace(/^v/i, "").trim();
        const hasNewerVersion = isVersionNewer(serverVer, currentVer) || otaAvailable;

        if (hasNewerVersion) {
          setIsUpdateAvailable(true);
          const notifKey = `release-${serverVer}-${otaAvailable ? "ota" : "sync"}`;
          if (!seenNotifKeysRef.current.has(notifKey)) {
            seenNotifKeysRef.current.add(notifKey);
            setNotifications((prev) => [
              {
                id: "notif-upd-" + Date.now(),
                title: `New Bekise Update (v${serverVer})`,
                message: otaFetchedRef.current
                  ? `${release.title} — Downloaded online. Tap to apply & restart now.`
                  : `${release.title} — Live over-the-air update available inside app.`,
                time: "Just now",
                type: "update",
                read: false,
              },
              ...prev,
            ]);
          }
          if (!silent) {
            setUpdateModalVisible(true);
            showUpdateToast(
              language === "am" ? "አዲስ ዝመና ተገኝቷል!" : `New Update (v${serverVer})`,
              release.title
            );
          }
        } else {
          setIsUpdateAvailable(false);
          if (!silent) {
            showSuccessToast(
              language === "am" ? "የቅርብ ጊዜ ስሪት ነው" : "Up to Date",
              `Running Bekise ${appVersion}`
            );
          }
        }
      } else if (otaAvailable) {
        setIsUpdateAvailable(true);
        if (!silent) setUpdateModalVisible(true);
      }
    } catch {
      // Offline fallback
    }
  }, [appVersion, language]);

  /**
   * Applies an Over-The-Air (OTA) update via expo-updates without reinstalling the APK
   */
  const applyOtaUpdate = useCallback(async (): Promise<boolean> => {
    try {
      if (Updates.isEnabled) {
        if (otaFetchedRef.current) {
          await Updates.reloadAsync();
          return true;
        }
        const check = await Updates.checkForUpdateAsync();
        if (check.isAvailable) {
          await Updates.fetchUpdateAsync();
          otaFetchedRef.current = true;
          await Updates.reloadAsync();
          return true;
        }
      }
    } catch (err) {
      console.warn("[OTA Updates] note:", err);
    }
    return false;
  }, []);

  /**
   * Refreshes active listings from PostgreSQL
   */
  const refreshLiveProducts = useCallback(async () => {
    try {
      const live = await fetchLiveProductsMobile(0, 10);
      if (live) {
        setProducts(live.items);
        setNextProductCursor(live.nextCursor);
        nextCursorRef.current = live.nextCursor;
        setIsLiveConnected(true);
        setSyncError(null);
        setLastSyncedAt(new Date());
      } else {
        setIsLiveConnected(false);
        setSyncError("Unable to reach Bekise servers. Check your connection.");
      }
    } catch {
      setIsLiveConnected(false);
      setSyncError("Unable to reach Bekise servers. Check your connection.");
    } finally {
      setIsLoadingLive(false);
    }
  }, []);

  const loadMoreProducts = useCallback(async () => {
    const cursor = nextCursorRef.current;
    if (cursor === null || isLoadingMoreRef.current) return;
    isLoadingMoreRef.current = true;
    setIsLoadingMoreProducts(true);
    try {
      const next = await fetchLiveProductsMobile(cursor, 10);
      if (next) {
        setProducts((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...next.items.filter((item) => !seen.has(item.id))];
        });
        nextCursorRef.current = next.nextCursor;
        setNextProductCursor(next.nextCursor);
      }
    } finally {
      isLoadingMoreRef.current = false;
      setIsLoadingMoreProducts(false);
    }
  }, []);

  /**
   * Refreshes listings submitted by this student (tracks Pending Approval -> Approved / Rejected)
   */
  const refreshMyListings = useCallback(async () => {
    try {
      const mine = await fetchMyListingsMobile(user?.id);
      if (mine) {
        const visibleMine = mine.filter((item) => !hiddenListingIdsRef.current.has(item.id));
        setMyListings((prev) => {
          visibleMine.forEach((item) => {
            const old = prev.find((p) => p.id === item.id);
            if (old && old.status !== item.status && item.status === "ACCEPTED_AWAITING_FEE") {
              const key = `listing-fee-due-${item.id}`;
              if (!seenNotifKeysRef.current.has(key)) {
                seenNotifKeysRef.current.add(key);
                const feeText = `ETB ${Number(item.postingFeeAmount || 0).toFixed(2)}`;
                const msg = `"${item.title}" accepted online! Pay ${feeText} posting fee in Activity to publish live.`;
                setNotifications((n) => [
                  {
                    id: "notif-" + Date.now(),
                    title: "Accepted Online • Posting Fee Due",
                    message: msg,
                    time: "Just now",
                    type: "admin",
                    read: false,
                  },
                  ...n,
                ]);
                showSuccessToast("Accepted Online!", msg);
              }
            } else if (old && old.status !== item.status && item.status === "APPROVED") {
              const key = `listing-approved-${item.id}`;
              if (!seenNotifKeysRef.current.has(key)) {
                seenNotifKeysRef.current.add(key);
                const msg =
                  item.adminFeedback ||
                  (language === "am"
                    ? `"${item.title}" በአድሚን ጸድቆ በገበያ ላይ ቀርቧል።`
                    : `"${item.title}" is now live in the marketplace.`);
                setNotifications((n) => [
                  {
                    id: "notif-" + Date.now(),
                    title: language === "am" ? "ዕቃዎ ጸድቋል!" : "Listing Approved!",
                    message: msg,
                    time: "Just now",
                    type: "admin",
                    read: false,
                  },
                  ...n,
                ]);
                showSuccessToast(language === "am" ? "ዕቃዎ ጸድቋል!" : "Listing Approved!", msg);
              }
            } else if (old && old.status !== item.status && item.status === "REJECTED") {
              const key = `listing-rejected-${item.id}`;
              if (!seenNotifKeysRef.current.has(key)) {
                seenNotifKeysRef.current.add(key);
                const reason =
                  item.adminFeedback ||
                  (language === "am"
                    ? `"${item.title}" በአድሚን አልተቀበለም።`
                    : `"${item.title}" was declined by Admin.`);
                setNotifications((n) => [
                  {
                    id: "notif-" + Date.now(),
                    title: language === "am" ? "ዕቃው አልጸደቀም" : "Listing Rejected",
                    message: reason,
                    time: "Just now",
                    type: "admin",
                    read: false,
                  },
                  ...n,
                ]);
                showErrorToast(language === "am" ? "ዕቃው አልጸደቀም" : "Listing Rejected", reason);
              }
            }
          });
          return visibleMine;
        });
      }
    } catch {
      // Offline fallback
    }
  }, [user?.id, language]);

  /**
   * Refreshes live orders from PostgreSQL (unlocks real Inspection PIN only when Admin verifies payment)
   */
  const refreshLiveOrders = useCallback(async () => {
    try {
      const dbOrders = await fetchLiveOrdersMobile(user?.id);
      if (!dbOrders) return;

      const mapped: EscrowOrder[] = dbOrders.map((o: any) => {
        const dbStatus = String(o.status || "PAYMENT_SUBMITTED");
        const payStatus = String(o.payments?.[0]?.status || "");
        const isCompleted = dbStatus === "COMPLETED" || dbStatus === "DELIVERED";
        const isRejected =
          dbStatus === "CANCELLED" ||
          dbStatus === "SELLER_REJECTED" ||
          payStatus === "REJECTED";
        const isVerifiedOrDelivery =
          dbStatus === "IN_DELIVERY" || dbStatus === "PAYMENT_VERIFIED";
        const mappedStatus: EscrowOrder["status"] = isCompleted
          ? "completed"
          : isRejected
          ? "rejected"
          : isVerifiedOrDelivery
          ? "ready_inspection"
          : "payment_pending";

        const rawPin =
          isVerifiedOrDelivery || isCompleted
            ? String(o.delivery?.recipientHandoverCode || "••••")
            : "••••";
        const formattedPin = rawPin.includes(" ") ? rawPin : rawPin.split("").join(" ");
        const payChannel = String(o.payments?.[0]?.channel || "TELEBIRR").toLowerCase();
        const paymentMethod: EscrowOrder["paymentMethod"] = payChannel.includes("cbe")
          ? "cbe"
          : "telebirr";

        const rejectionReason =
          o.rejectionReason || o.payments?.[0]?.evidence?.[0]?.rejectionReason || undefined;

        const decidedRaw =
          o.completedAt || o.cancelledAt || o.sellerRejectedAt || o.updatedAt || o.createdAt;
        const decidedAt = decidedRaw ? new Date(decidedRaw).getTime() : undefined;

        const expiresAt = o.createdAt
          ? new Date(o.createdAt).getTime() + 48 * 60 * 60 * 1000
          : Date.now() + 48 * 60 * 60 * 1000;

        return {
          id: o.id,
          orderNumber: o.orderNumber,
          productId: o.productId,
          productTitle: o.product?.title || "Campus Item",
          productPrice: Number(o.itemValue || 0),
          escrowFee: Number(o.commissionAmount || 0),
          totalAmount: Number(o.totalPayable || o.totalAmount || o.itemValue || 0),
          imageUrl:
            o.product?.images?.[0]?.imageUrl ||
            "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg",
          campusHub: o.product?.campus?.name || "Campus Hub",
          sellerName: o.seller?.profile?.fullName || o.seller?.name || "Verified Student",
          collectionMethod: "hub",
          paymentMethod,
          secretPin: formattedPin,
          expiresAt,
          expiresFormatted: `Valid 48h (${new Date(expiresAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })})`,
          isExpired: false,
          transactionReference: o.payments?.[0]?.paymentReference,
          rejectionReason,
          gatewayCheckoutUrl: o.payments?.[0]?.gatewayCheckoutUrl || null,
          gatewayPaymentId: o.payments?.[0]?.id || null,
          gatewayPaymentStatus: o.payments?.[0]?.status || null,
          gatewayProvider: o.payments?.[0]?.provider || null,
          decidedAt,
          status: mappedStatus,
          createdAt: o.createdAt
            ? new Date(o.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "Just now",
        };
      });

      setOrders((prev) => {
        const visibleMapped = mapped.filter((o) => !hiddenOrderIdsRef.current.has(o.id));
        visibleMapped.forEach((liveOrd) => {
          const existing = prev.find(
            (p) => p.id === liveOrd.id || p.orderNumber === liveOrd.orderNumber
          );
          if (
            existing &&
            existing.status === "payment_pending" &&
            liveOrd.status === "ready_inspection"
          ) {
            const key = `order-verified-${liveOrd.orderNumber}`;
            if (!seenNotifKeysRef.current.has(key)) {
              seenNotifKeysRef.current.add(key);
              const msg =
                language === "am"
                  ? `ትዕዛዝ ${liveOrd.orderNumber} ተረጋግጧል። የመፈተሻ ፒን: ${liveOrd.secretPin}`
                  : `Order ${liveOrd.orderNumber} verified. Inspection PIN: ${liveOrd.secretPin}`;
              setNotifications((n) => [
                {
                  id: "notif-" + Date.now(),
                  title: language === "am" ? "ክፍያ ጸድቋል • ፒን ተከፍቷል" : "Payment Approved • PIN Unlocked",
                  message: msg,
                  time: "Just now",
                  type: "escrow",
                  read: false,
                  orderNumber: liveOrd.orderNumber,
                },
                ...n,
              ]);
              showSuccessToast(
                language === "am" ? "ክፍያው ተረጋግጧል!" : "Payment Approved!",
                msg
              );
            }
          } else if (
            existing &&
            existing.status !== "rejected" &&
            liveOrd.status === "rejected"
          ) {
            const key = `order-rejected-${liveOrd.orderNumber}`;
            if (!seenNotifKeysRef.current.has(key)) {
              seenNotifKeysRef.current.add(key);
              const msg =
                liveOrd.rejectionReason ||
                (language === "am"
                  ? `ለትዕዛዝ ${liveOrd.orderNumber} የላኩት ክፍያ ተመልሷል።`
                  : `Payment proof for ${liveOrd.orderNumber} was declined by Admin.`);
              setNotifications((n) => [
                {
                  id: "notif-" + Date.now(),
                  title: language === "am" ? "ክፍያው ተመልሷል" : "Payment Declined",
                  message: msg,
                  time: "Just now",
                  type: "escrow",
                  read: false,
                  orderNumber: liveOrd.orderNumber,
                },
                ...n,
              ]);
              showErrorToast(
                language === "am" ? "ክፍያው ተመልሷል" : "Payment Declined",
                msg
              );
            }
          }
        });
        return visibleMapped;
      });
    } catch {
      // Offline fallback
    }
  }, [user?.id, language]);

  /**
   * Refreshes Admin-approved public Lost & Found reports + user's own pending/rejected submissions
   */
  const refreshLostFound = useCallback(async () => {
    try {
      const [publicItems, myItems] = await Promise.all([
        fetchLiveLostFoundMobile(),
        fetchMyLostFoundMobile(user?.id),
      ]);
      if (publicItems) setLostFoundItems(publicItems);
      if (myItems) {
        setMyLostFoundItems((prev) => {
          myItems.forEach((item) => {
            const old = prev.find((p) => p.id === item.id);
            if (old && old.status === "PENDING_APPROVAL" && item.status === "OPEN") {
              const key = `lf-approved-${item.id}`;
              if (!seenNotifKeysRef.current.has(key)) {
                seenNotifKeysRef.current.add(key);
                const msg =
                  language === "am"
                    ? `"${item.title}" በአድሚን ጸድቆ ታትሟል።`
                    : `"${item.title}" was approved and is now live.`;
                setNotifications((n) => [
                  {
                    id: "notif-" + Date.now(),
                    title: language === "am" ? "የጠፋ ዕቃ ሪፖርት ጸድቋል" : "Lost & Found Approved",
                    message: msg,
                    time: "Just now",
                    type: "admin",
                    read: false,
                  },
                  ...n,
                ]);
                showSuccessToast(
                  language === "am" ? "ሪፖርቱ ጸድቋል!" : "Report Approved!",
                  msg
                );
              }
            } else if (old && old.status === "PENDING_APPROVAL" && item.status === "REJECTED") {
              const key = `lf-rejected-${item.id}`;
              if (!seenNotifKeysRef.current.has(key)) {
                seenNotifKeysRef.current.add(key);
                const msg =
                  language === "am"
                    ? `"${item.title}" ሪፖርት አልጸደቀም።`
                    : `"${item.title}" report was rejected by Admin.`;
                setNotifications((n) => [
                  {
                    id: "notif-" + Date.now(),
                    title: language === "am" ? "ሪፖርቱ ተመልሷል" : "Report Rejected",
                    message: msg,
                    time: "Just now",
                    type: "admin",
                    read: false,
                  },
                  ...n,
                ]);
                showErrorToast(language === "am" ? "ሪፖርቱ ተመልሷል" : "Report Rejected", msg);
              }
            }
          });
          return myItems;
        });
      }
    } catch {
      // Offline fallback
    }
  }, [user?.id, language]);

  /**
   * Refreshes real-time Barter/Exchange proposals from PostgreSQL
   */
  const refreshLiveExchanges = useCallback(async () => {
    try {
      const liveEx = await fetchLiveExchangesMobile(user?.id);
      if (liveEx) {
        const visibleEx = liveEx.filter((ex) => !hiddenExchangeIdsRef.current.has(ex.id));
        setExchanges((prev) => {
          visibleEx.forEach((ex) => {
            const old = prev.find((p) => p.id === ex.id);
            if (old && old.status === "PROPOSED" && ex.status !== "PROPOSED") {
              const key = `ex-mod-${ex.id}-${ex.status}`;
              if (!seenNotifKeysRef.current.has(key)) {
                seenNotifKeysRef.current.add(key);
                setNotifications((n) => [
                  {
                    id: "notif-" + Date.now(),
                    title: `Exchange ${ex.status === "REJECTED" || ex.status === "CANCELLED" ? "Declined" : "Activated by Admin!"}`,
                    message: `${ex.offeredTitle} ↔ ${ex.requestedTitle} (${ex.exchangeNumber}) is now ${ex.status}.`,
                    time: "Just now",
                    type: "admin",
                    read: false,
                  },
                  ...n,
                ]);
                showSuccessToast("Exchange Status Updated", `${ex.exchangeNumber} is now ${ex.status}`);
              }
            }
          });
          return visibleEx;
        });
      }
    } catch {
      // Offline fallback
    }
  }, [user?.id]);

  /**
   * Refreshes real-time campus broadcasts sent from the Admin Desk
   */
  const refreshLiveBroadcasts = useCallback(async () => {
    try {
      const liveNews = await fetchLiveBroadcastsMobile();
      if (liveNews) {
        if (liveNews.length > 0) {
          setBroadcasts(liveNews);
        }
        setIsLiveConnected(true);
        setLastSyncedAt(new Date());
      }
    } catch {
      // Offline fallback
    }
  }, []);

  // Live Auto-Sync polling: fetches live products, listings, orders, exchanges, Lost & Found, news, and updates every 8s
  const refreshSettingsAndCredentials = useCallback(async () => {
    try {
      const [settings, sOrders, creds] = await Promise.all([
        fetchPlatformSettingsMobile(),
        fetchSellerOrdersMobile(user?.id),
        fetchMyCredentialsMobile(user?.id),
      ]);
      if (settings) setPlatformSettings(settings);
      if (sOrders) {
        setSellerOrders(sOrders.filter((so: any) => !hiddenSellerOrderIdsRef.current.has(so.id)));
      }
      if (creds) setCredentials(creds);
    } catch {}
  }, [user?.id]);

  useEffect(() => {
    refreshLiveProducts();
    refreshMyListings();
    refreshLiveOrders();
    refreshLiveExchanges();
    refreshLostFound();
    refreshLiveBroadcasts();
    refreshSettingsAndCredentials();
    checkForUpdates(true);

    // Fetch real campuses from DB on mount & sync cleanly
    fetchInstitutionsMobile().then((institutions) => {
      if (institutions && institutions.length > 0) {
        setInstitutionsData(institutions);
        const list = buildCampusList(institutions);
        if (list.length > 0) {
          setCampuses(list);
          setCurrentCampusState((prev) =>
            list.includes(prev) ? prev : list[0]
          );
        }
      }
    }).catch(() => {});

    const appStateSub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        checkForUpdates(true);
      }
    });

    const interval = setInterval(() => {
      refreshLiveProducts();
      refreshMyListings();
      refreshLiveOrders();
      refreshLiveExchanges();
      refreshLostFound();
      refreshLiveBroadcasts();
      refreshSettingsAndCredentials();
      checkForUpdates(true);
    }, 8000);

    return () => {
      appStateSub.remove();
      clearInterval(interval);
    };
  }, [
    refreshLiveProducts,
    refreshMyListings,
    refreshLiveOrders,
    refreshLiveExchanges,
    refreshLostFound,
    refreshLiveBroadcasts,
    refreshSettingsAndCredentials,
    checkForUpdates,
  ]);

  const upgradeAppVersion = (newVer?: string) => {
    const updated = newVer || (serverRelease ? `v${serverRelease.version.replace(/^v/i, "")}` : "v2.5.1");
    setAppVersion(updated);
    setIsUpdateAvailable(false);
    setIsOtaUpdateReady(false);
  };

  const setLanguage = (newLang: Language) => {
    setLanguageState(newLang);
  };

  const setCurrentCampus = (campus: string) => {
    setCurrentCampusState(campus);
  };

  const login = (name: string, email: string, campus: string, userId?: string) => {
    const newUser: StudentUser = {
      id: userId || "usr-" + Date.now(),
      name: name.trim() || "Student Trader",
      email: email.trim() || "student@bekise.et",
      campus: campus || "Wollo University – KIOT Campus",
      studentId: `WOUR/${Math.floor(1000 + Math.random() * 9000)}/16`,
      trustScore: 99,
      tradesCompleted: 4,
      isVerified: true,
    };
    setUser(newUser);
    setAuthModalVisible(false);
    showSuccessToast(
      language === "am" ? "እንኳን ደህና መጡ!" : "Welcome to Bekise!",
      `Logged in as ${newUser.name}`
    );
  };

  const authenticateWithBackend = async (
    mode: "signin" | "signup",
    payload: { name: string; email: string; password: string; campus: string }
  ) => {
    const res =
      mode === "signup"
        ? await signUpMobileUser({
            name: payload.name,
            email: payload.email,
            password: payload.password,
          })
        : await signInMobileUser({
            email: payload.email,
            password: payload.password,
          });
    login(res.user.name || payload.name, res.user.email || payload.email, payload.campus, res.user.id);
  };

  const loginWithGoogle = async () => {
    const googleUser: StudentUser = {
      id: "google-" + Date.now(),
      name: "Murad Bezuneh",
      email: "murad.b@wu.edu.et",
      campus: "Wollo University – KIOT Campus",
      studentId: "WOUR/4921/14",
      trustScore: 100,
      tradesCompleted: 18,
      avatarUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205486/estud/products/rxwxchigrz0dw3njh8ig.jpg",
      isVerified: true,
    };
    setUser(googleUser);
    setAuthModalVisible(false);
    showSuccessToast(
      language === "am" ? "በGoogle በተሳካ ሁኔታ ገብተዋል" : "Signed in with Google",
      `Connected as ${googleUser.email}`
    );
  };

  const logout = () => {
    setMobileSessionToken(null);
    setUser(null);
    showInfoToast(
      language === "am" ? "ከመለያዎ ወጥተዋል" : "Signed Out",
      "You are browsing in guest mode"
    );
  };

  /**
   * Submits student listing for Admin Desk review & approval before going live
   */
  const addProduct = async (
    newProduct: Omit<MobileProductItem, "id" | "rating" | "reviewCount"> & {
      description?: string;
      contactPhone?: string;
      sellerContactPhone?: string;
      sellerContactHandle?: string;
      sellerContactAddress?: string;
      showSellerContact?: boolean;
      allowInAppP2P?: boolean;
      termsAccepted?: boolean;
      postingFeePaymentMethod?: "MANUAL" | "TXSURE";
      postingFeeChannel?: "TELEBIRR" | "CBE_BIRR" | "CBE_TRANSFER";
      postingFeeTransactionRef?: string;
      postingFeeScreenshotUrl?: string;
    }
  ) => {
    const tempId = "prod-" + Date.now();
    const item: MobileProductItem = {
      ...newProduct,
      id: tempId,
      rating: 5.0,
      reviewCount: 1,
      badge: "New",
    };

    const fullDescription =
      newProduct.description?.trim() || `${item.title} (${item.condition})`;

    try {
      const rawPhotos =
        newProduct.images && newProduct.images.length > 0
          ? newProduct.images
          : item.imageUrl
          ? [item.imageUrl]
          : [];
      const uploadedPhotos = await Promise.all(
        rawPhotos.map((uri) => uploadImageToCloudinaryMobile(uri, "products"))
      );

      const created = await submitProductMobile({
        title: item.title,
        description: fullDescription,
        category: item.category || "laptops",
        condition: (item.condition?.includes("Brand")
          ? "NEW"
          : item.condition?.includes("Good")
          ? "GOOD"
          : "LIKE_NEW") as any,
        price: item.price,
        campus: item.location,
        imageUrl: uploadedPhotos[0] || item.imageUrl,
        images: uploadedPhotos,
        isExchangeEligible: item.isExchangeEligible,
        sellerName: user?.name || "Verified Student Seller",
        sellerId: user?.id,
        sellerContactPhone: newProduct.sellerContactPhone || newProduct.contactPhone,
        sellerContactHandle: newProduct.sellerContactHandle,
        sellerContactAddress: newProduct.sellerContactAddress,
        showSellerContact: newProduct.showSellerContact ?? false,
        allowInAppP2P: newProduct.allowInAppP2P ?? true,
        termsAccepted: newProduct.termsAccepted ?? true,
        initiatePayment: true,
        postingFeePaymentMethod: newProduct.postingFeePaymentMethod,
        postingFeeChannel: newProduct.postingFeeChannel,
        postingFeeTransactionRef: newProduct.postingFeeTransactionRef,
        postingFeeScreenshotUrl: newProduct.postingFeeScreenshotUrl,
      });

      if (!created?.id) {
        throw new Error("Server did not confirm listing creation.");
      }

      // Refresh live approved products and student's pending listings
      await Promise.all([refreshLiveProducts(), refreshMyListings()]);

      const autoVerified = Boolean(created.postingFeeAutoVerified);
      showSuccessToast(
        autoVerified
          ? language === "am"
            ? "ክፍያ ተረጋግጦ ዕቃዎ ታትሟል!"
            : "Verified & Published!"
          : language === "am"
          ? "ዕቃዎ ለግምገማ ቀርቧል!"
          : "Submitted for Review!",
        autoVerified
          ? language === "am"
            ? `"${item.title}" ክፍያዎ ተረጋግጦ አሁን በገበያው ላይ ታይቷል።`
            : `"${item.title}" posting fee was verified and your item is now live!`
          : language === "am"
          ? `"${item.title}" በአድሚን ተገምግሞ ሲፈቀድ በገበያው ላይ ይታያል።`
          : `"${item.title}" has been sent to Admin for quick approval.`
      );

      return {
        id: created.id as string,
        checkoutUrl: (created.checkoutUrl as string | null) ?? null,
        txsureReference: created.txsureReference as string | undefined,
        paymentId: created.paymentId as string | undefined,
        postingFeeAmount: Number(created.postingFeeAmount ?? 0),
        postingFeeAutoVerified: Boolean(created.postingFeeAutoVerified),
      };
    } catch (err: any) {
      const errMsg = err?.message || "Could not reach the Bekise server.";
      console.error("[Mobile API] Listing submission failed:", errMsg);
      showErrorToast(
        language === "am" ? "ማስገባት አልተሳካም" : "Submission Failed",
        errMsg
      );
      throw err;
    }
  };

  /**
   * Submits a barter/exchange proposal for Admin activation first, then refreshes live exchanges
   */
  const proposeExchange = async (payload: MobileExchangePayload) => {
    try {
      const created = await proposeExchangeMobile({
        ...payload,
        requesterId: user?.id,
        requesterName: user?.name || "Verified Student Trader",
      });
      await Promise.all([refreshLiveExchanges(), refreshMyListings()]);
      setNotifications((prev) => [
        {
          id: "notif-ex-" + Date.now(),
          title: "Exchange Proposal Queued",
          message: `Swap request ${created?.exchangeNumber || ""} sent to Admin for activation.`,
          time: "Just now",
          type: "admin",
          read: false,
        },
        ...prev,
      ]);
      showSuccessToast(
        language === "am" ? "የልውውጥ ጥያቄ ቀርቧል!" : "Exchange Submitted for Activation!",
        language === "am"
          ? "አድሚን ሲያጸድቀው በእንቅስቃሴ ገጽ ላይ ይታያል"
          : "Queued in Admin Exchanges desk. You will be notified once activated."
      );
    } catch (err: any) {
      console.warn("[Mobile API] Exchange proposal error:", err?.message || err);
      throw err;
    }
  };

  /**
   * Submits a Lost or Found report for Admin approval (hidden from public until Admin approves)
   */
  const submitLostFoundReport = async (payload: MobileLostFoundPayload) => {
    const created = await submitLostFoundMobile({
      ...payload,
      reporterId: user?.id,
    });
    await refreshLostFound();
    setNotifications((prev) => [
      {
        id: "notif-lf-" + Date.now(),
        title: language === "am" ? "ሪፖርት ተልኳል" : "Report Pending Admin Approval",
        message:
          language === "am"
            ? `"${payload.title}" ወደ አድሚን ተልኳል። ሲጸድቅ በይፋ ይታያል።`
            : `"${payload.title}" sent to Admin for review before going live.`,
        time: "Just now",
        type: "admin",
        read: false,
      },
      ...prev,
    ]);
    showSuccessToast(
      language === "am" ? "ሪፖርቱ ተልኳል!" : "Sent for Admin Review",
      language === "am"
        ? "አድሚን ሲያጸድቀው ይታያል።"
        : "Your report will go live once approved by Admin."
    );
    return created;
  };

  /**
   * Submits a Lost & Found ownership claim for Admin verification
   */
  const submitLostFoundClaim = async (payload: {
    reportId: string;
    privateProofDescription: string;
    claimantContact?: string;
  }) => {
    await submitLostFoundClaimMobile({
      ...payload,
      claimantId: user?.id,
    });
    await refreshLostFound();
    showSuccessToast(
      language === "am" ? "ጥያቄዎ ተልኳል!" : "Claim Submitted",
      language === "am"
        ? "አድሚን ማስረጃዎን ገምግሞ ያነጋግርዎታል።"
        : "Admin desk will verify your ownership proof."
    );
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  /**
   * Creates escrow order with 48-Hour PIN expiration and syncs payment proof to Admin Queue
   */
  const createOrder = async (
    orderData: Omit<
      EscrowOrder,
      "id" | "orderNumber" | "secretPin" | "expiresAt" | "expiresFormatted" | "status" | "createdAt"
    >
  ): Promise<EscrowOrder> => {
    const channelMap: Record<string, "TELEBIRR" | "CBE_TRANSFER"> = {
      telebirr: "TELEBIRR",
      cbe: "CBE_TRANSFER",
    };

    const serverRes = await checkoutWithEscrowMobile({
      productId: orderData.productId,
      channel: channelMap[orderData.paymentMethod] || "TELEBIRR",
      bankTransactionReference: orderData.transactionReference || ("MOB-" + Date.now().toString(36).toUpperCase()),
      screenshotUrl: orderData.screenshotUrl,
      senderAccountOrPhone: user?.name || "Mobile Student User",
      notes: `Mobile P2P SafeTrade order for ${orderData.productTitle}`,
      termsAccepted: true,
    });

    const lockedPin = "• • • •";
    const expiresAt = Date.now() + 48 * 60 * 60 * 1000; // 48 Hours validity
    const expiresFormatted = new Date(expiresAt).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const isAutoVerified = Boolean(serverRes?.autoVerified);
    const newOrder: EscrowOrder = {
      ...orderData,
      id: serverRes?.order?.id || "ord-" + Date.now(),
      orderNumber: serverRes?.orderNumber || `EST-${Math.floor(10000 + Math.random() * 89999)}`,
      secretPin: lockedPin,
      expiresAt,
      expiresFormatted: `Valid 48h (${expiresFormatted})`,
      isExpired: false,
      status: isAutoVerified ? "ready_inspection" : "payment_pending",
      createdAt: "Just now",
    };

    setOrders((prev) => [newOrder, ...prev]);

    setNotifications((prev) => [
      {
        id: "notif-" + Date.now(),
        title: isAutoVerified
          ? language === "am"
            ? "ክፍያ ተረጋግጧል!"
            : "Transfer Verified • PIN Unlocked"
          : language === "am"
          ? "የክፍያ ማረጋገጫ ተልኳል"
          : "Protected Payment Under Review",
        message: isAutoVerified
          ? `Transfer ref ${orderData.transactionReference} verified! Your 4-digit Pickup PIN is unlocked in Activity.`
          : language === "am"
          ? `ለ${orderData.productTitle} የከፈሉት ማስረጃ በአድሚን እየተገመገመ ነው። ሲፈቀድ መፈተሻ ኮዱ ይከፈታል!`
          : `Payment proof for ${orderData.productTitle} submitted to Admin. Inspection PIN will unlock upon verification!`,
        time: "Just now",
        type: "escrow",
        read: false,
        orderNumber: newOrder.orderNumber,
      },
      ...prev,
    ]);

    showSuccessToast(
      isAutoVerified
        ? language === "am"
          ? "ክፍያ ተረጋግጧል!"
          : "Transfer Verified & PIN Unlocked!"
        : language === "am"
        ? "ክፍያዎ ለአስተዳዳሪው ደርሷል!"
        : "Payment Synced to Campus Admin!",
      isAutoVerified
        ? `Ref ${orderData.transactionReference} verified! Check Activity for your Pickup PIN.`
        : language === "am"
        ? `የማረጋገጫ ሰነድ (${orderData.transactionReference}) ለአስተዳዳሪው ተልኳል`
        : `Receipt proof & ref ${orderData.transactionReference} delivered to Admin verification desk`
    );

    await refreshLiveOrders();
    return newOrder;
  };

  const completeOrder = (orderId: string, handoverPin?: string) => {
    confirmP2PHandoverMobile({ orderId, role: "BUYER", handoverPin })
      .then(() => {
        setOrders((prev) =>
          prev.map((ord) => (ord.id === orderId ? { ...ord, status: "completed" } : ord))
        );
        showSuccessToast(
          language === "am" ? "ግብይቱ ተጠናቋል!" : "Order Completed!",
          "Payment released to the seller"
        );
        return refreshLiveOrders();
      })
      .catch((err) => {
        const msg = err?.message || "Could not verify handover PIN.";
        showErrorToast("Handover Failed", msg);
      });
  };

  const initiateTxsureEscrowOrder = async (productId: string) => {
    const res = await initiateTxsureEscrowMobile({ productId, returnPath: "/activity", termsAccepted: true });
    await refreshLiveOrders();
    return {
      checkoutUrl: res.checkoutUrl as string,
      orderNumber: res.orderNumber as string,
      txsureReference: res.txsureReference as string | undefined,
      paymentId: res.payment?.id as string | undefined,
    };
  };

  const initiatePostingFeeTxsure = async (productId: string) => {
    const res = await initiatePostingFeeTxsureMobile({ productId, returnPath: "/activity" });
    await refreshMyListings();
    return {
      checkoutUrl: (res.checkoutUrl as string | null) ?? null,
      txsureReference: res.txsureReference as string | undefined,
      publishedImmediately: Boolean(res.publishedImmediately),
    };
  };

  const initiateExchangeFeeTxsure = async (exchangeId: string) => {
    const res = await initiateExchangeFeeTxsureMobile({ exchangeId, returnPath: "/activity" });
    await refreshLiveExchanges();
    return {
      checkoutUrl: (res.checkoutUrl as string | null) ?? null,
      txsureReference: res.txsureReference as string | undefined,
      confirmedImmediately: Boolean(res.confirmedImmediately),
    };
  };

  const syncTxsurePayment = async (payload: { paymentId?: string; sessionId?: string }) => {
    const res = await syncTxsurePaymentMobile(payload);
    await Promise.all([refreshLiveOrders(), refreshMyListings(), refreshLiveExchanges()]);
    return res;
  };

  const submitPostingFee = async (payload: {
    productId: string;
    channel: "TELEBIRR" | "CBE_BIRR" | "CBE_TRANSFER" | "CHAPA" | "OTHER_BANK";
    bankTransactionReference: string;
    screenshotUrl?: string;
  }) => {
    await submitPostingFeeMobile(payload);
    await refreshMyListings();
    showSuccessToast(
      language === "am" ? "የማስታወቂያ ክፍያ ተልኳል!" : "Posting Fee Proof Submitted!",
      language === "am"
        ? "አድሚን ሲያረጋግጥ ዕቃው በገበያው ላይ ይታያል።"
        : "Your listing will go live once Admin verifies your posting fee."
    );
  };

  const confirmSellerHandover = async (orderId: string) => {
    await confirmP2PHandoverMobile({ orderId, role: "SELLER" });
    await refreshSettingsAndCredentials();
    showSuccessToast("Handover Confirmed!", "Waiting for buyer PIN confirmation to release payout.");
  };

  const submitExchangeFee = async (payload: {
    exchangeId: string;
    channel: "TELEBIRR" | "CBE_BIRR" | "CBE_TRANSFER" | "CHAPA" | "OTHER_BANK";
    bankTransactionReference: string;
  }) => {
    await submitExchangeFeeMobile(payload);
    await refreshLiveExchanges();
    showSuccessToast("Exchange Fee Submitted!", "Awaiting Admin verification.");
  };

  const submitCredentials = async (payload: {
    studentIdNumber?: string;
    nationalIdNumber?: string;
    telegramHandle?: string;
    whatsappNumber?: string;
    payoutChannel?: "TELEBIRR" | "CBE_TRANSFER" | "CBE_BIRR";
    payoutAccountNumber?: string;
    payoutAccountName?: string;
  }) => {
    const saved = await submitCredentialsMobile({ ...payload, userId: user?.id, termsAccepted: true });
    setCredentials(saved);
    showSuccessToast("Credentials Saved!", "Submitted for optional Verified Trader badge.");
  };

  const deleteMyListing = async (productId: string) => {
    try {
      await deleteMyListingMobile(productId, user?.id);
    } catch (err: any) {
      if (!isMissingProcedureError(err)) throw err;
    }
    hiddenListingIdsRef.current.add(productId);
    setMyListings((prev) => prev.filter((item) => item.id !== productId));
    await Promise.all([refreshMyListings(), refreshLiveProducts()]);
    showSuccessToast("Listing Removed", "Item removed from your activity.");
  };

  const clearNonPendingListings = async () => {
    try {
      await clearNonPendingListingsMobile(user?.id);
    } catch (err: any) {
      if (!isMissingProcedureError(err)) throw err;
    }
    const pendingStatuses = new Set([
      "DRAFT",
      "PENDING_VALUATION",
      "VALUED",
      "ACCEPTED_AWAITING_FEE",
      "FEE_SUBMITTED",
    ]);
    setMyListings((prev) => {
      prev.forEach((item) => {
        if (!pendingStatuses.has(item.status || "")) {
          hiddenListingIdsRef.current.add(item.id);
        }
      });
      return prev.filter((item) => pendingStatuses.has(item.status || ""));
    });
    await Promise.all([refreshMyListings(), refreshLiveProducts()]);
    showSuccessToast("Listings Cleared", "All non-pending listings were removed.");
  };

  const deleteMyOrder = async (orderId: string, role: "BUYER" | "SELLER" = "BUYER") => {
    try {
      await deleteMyOrderMobile(orderId, role, user?.id);
    } catch (err: any) {
      if (!isMissingProcedureError(err)) throw err;
    }
    if (role === "BUYER") {
      hiddenOrderIdsRef.current.add(orderId);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      await refreshLiveOrders();
    } else {
      hiddenSellerOrderIdsRef.current.add(orderId);
      setSellerOrders((prev) => prev.filter((o) => o.id !== orderId));
      await refreshSettingsAndCredentials();
    }
    showSuccessToast("Order Removed", "Order removed from your activity.");
  };

  const clearNonPendingOrders = async (role: "BUYER" | "SELLER" = "BUYER") => {
    try {
      await clearNonPendingOrdersMobile(role, user?.id);
    } catch (err: any) {
      if (!isMissingProcedureError(err)) throw err;
    }
    if (role === "BUYER") {
      setOrders((prev) => {
        prev.forEach((o) => {
          if (o.status === "completed" || o.status === "rejected") {
            hiddenOrderIdsRef.current.add(o.id);
          }
        });
        return prev.filter((o) => o.status !== "completed" && o.status !== "rejected");
      });
      await refreshLiveOrders();
    } else {
      const doneStatuses = new Set(["COMPLETED", "DELIVERED", "SELLER_REJECTED", "CANCELLED", "REFUNDED"]);
      setSellerOrders((prev) => {
        prev.forEach((so: any) => {
          if (doneStatuses.has(so?.status) || so?.payments?.[0]?.status === "REJECTED") {
            hiddenSellerOrderIdsRef.current.add(so.id);
          }
        });
        return prev.filter((so: any) => !(doneStatuses.has(so?.status) || so?.payments?.[0]?.status === "REJECTED"));
      });
      await refreshSettingsAndCredentials();
    }
    showSuccessToast("Orders Cleared", "All completed and rejected orders were removed.");
  };

  const deleteMyExchange = async (exchangeId: string) => {
    try {
      await deleteMyExchangeMobile(exchangeId, user?.id);
    } catch (err: any) {
      if (!isMissingProcedureError(err)) throw err;
    }
    hiddenExchangeIdsRef.current.add(exchangeId);
    setExchanges((prev) => prev.filter((ex) => ex.id !== exchangeId));
    await refreshLiveExchanges();
    showSuccessToast("Swap Removed", "Exchange proposal removed from your activity.");
  };

  const clearNonPendingExchanges = async () => {
    try {
      await clearNonPendingExchangesMobile(user?.id);
    } catch (err: any) {
      if (!isMissingProcedureError(err)) throw err;
    }
    const doneStatuses = new Set(["REJECTED", "CANCELLED", "COMPLETED", "HANDOVER_COMPLETED"]);
    setExchanges((prev) => {
      prev.forEach((ex) => {
        if (doneStatuses.has(ex.status)) {
          hiddenExchangeIdsRef.current.add(ex.id);
        }
      });
      return prev.filter((ex) => !doneStatuses.has(ex.status));
    });
    await refreshLiveExchanges();
    showSuccessToast("Swaps Cleared", "All completed and rejected swaps were removed.");
  };



  return (
    <AppContext.Provider
      value={{
        theme,
        colors,
        language,
        setLanguage,
        t,
        user,
        isAuthenticated: !!user,
        login,
        authenticateWithBackend,
        loginWithGoogle,
        logout,
        isAuthModalVisible,
        setAuthModalVisible,
        activeTab,
        setActiveTab,
        currentCampus,
        setCurrentCampus,
        isCampusModalVisible,
        setCampusModalVisible,
        campuses,
        institutionsData,
        products,
        myListings,
        addProduct,
        platformSettings,
        submitPostingFee,
        sellerOrders,
        confirmSellerHandover,
        submitExchangeFee,
        credentials,
        submitCredentials,
        exchanges,
        proposeExchange,
        lostFoundItems,
        myLostFoundItems,
        refreshLostFound,
        submitLostFoundReport,
        submitLostFoundClaim,
        favorites,
        toggleFavorite,
        broadcasts,
        isLiveConnected,
        isLoadingLive,
        syncError,
        lastSyncedAt,
        refreshLiveProducts,
        hasMoreProducts: nextProductCursor !== null,
        isLoadingMoreProducts,
        loadMoreProducts,
        refreshMyListings,
        refreshLiveOrders,
        refreshLiveExchanges,
        refreshLiveBroadcasts,
        selectedProduct,
        setSelectedProduct,
        orders,
        createOrder,
        initiateTxsureEscrowOrder,
        initiatePostingFeeTxsure,
        initiateExchangeFeeTxsure,
        syncTxsurePayment,
        completeOrder,
        deleteMyListing,
        clearNonPendingListings,
        deleteMyOrder,
        clearNonPendingOrders,
        deleteMyExchange,
        clearNonPendingExchanges,
        notifications,
        isNotificationsModalVisible,
        setNotificationsModalVisible,
        markAllNotificationsAsRead,
        unreadNotificationsCount,
        isLostFoundModalVisible,
        setLostFoundModalVisible,
        appVersion,
        serverRelease,
        isUpdateAvailable,
        isOtaUpdateReady,
        isUpdateModalVisible,
        setUpdateModalVisible,
        checkForUpdates,
        applyOtaUpdate,
        upgradeAppVersion,
        isUpdateAlertDismissed: Boolean(
          dismissedUpdateVer &&
            ((serverRelease?.version &&
              dismissedUpdateVer === serverRelease.version.replace(/^v/i, "").trim()) ||
              dismissedUpdateVer === "__ota__")
        ),
        dismissUpdateAlert,
        dismissedBroadcastIds,
        dismissBroadcast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
