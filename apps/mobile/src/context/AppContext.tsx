import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from "react";
import * as Updates from "expo-updates";
import { MobileProductItem } from "../components/MobileProductCard";
import { ThemeMode, ColorPalette, getThemeColors } from "../theme/theme";
import { Language, Translations, translations } from "../i18n/translations";
import { showSuccessToast, showErrorToast, showInfoToast, showUpdateToast } from "../utils/toast";
import {
  checkoutWithEscrowMobile,
  fetchLiveProductsMobile,
  fetchLiveBroadcastsMobile,
  submitProductMobile,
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
  paymentMethod: "telebirr" | "cbe" | "cash";
  secretPin: string;
  expiresAt: number;
  expiresFormatted: string;
  isExpired?: boolean;
  transactionReference?: string;
  screenshotUrl?: string;
  status: "payment_pending" | "secured" | "at_hub" | "ready_inspection" | "completed" | "disputed";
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
  "AAU 4 Kilo (Science)",
  "AAiT 5 Kilo (Technology)",
  "AAU 6 Kilo (Main)",
  "ASTU Adama",
  "Hawassa University",
  "Jimma University",
  "Bahir Dar University",
  "Mekelle University",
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
    location: "AAU 4 Kilo (Science)",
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
    location: "AAiT 5 Kilo (Technology)",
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
    location: "Hawassa University",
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
    location: "ASTU Adama",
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
    location: "AAU 4 Kilo (Science)",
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
    location: "Jimma University",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205491/estud/products/toucxz480xisroboew86.jpg",
  },
];

const INITIAL_EXPIRATION_TIME = Date.now() + 48 * 60 * 60 * 1000;
const INITIAL_EXPIRATION_FORMATTED = new Date(INITIAL_EXPIRATION_TIME).toLocaleDateString("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export const INITIAL_ORDERS: EscrowOrder[] = [
  {
    id: "ord-1",
    orderNumber: "EST-84920",
    productId: "prod-1",
    productTitle: "Dell Inspiron 15 (i5 11th Gen, 16GB RAM)",
    productPrice: 18500,
    escrowFee: 925,
    totalAmount: 19425,
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg",
    campusHub: "AAU 4 Kilo - Science Faculty Intermediary Desk",
    sellerName: "Alazar T. (AAU CS Senior)",
    collectionMethod: "hub",
    paymentMethod: "telebirr",
    secretPin: "7 2 9 4",
    expiresAt: INITIAL_EXPIRATION_TIME,
    expiresFormatted: `Valid for 48h until ${INITIAL_EXPIRATION_FORMATTED}`,
    isExpired: false,
    status: "ready_inspection",
    createdAt: "Today, 10:15 AM",
  },
];

const DEFAULT_USER: StudentUser = {
  id: "usr-1",
  name: "Murad Bezuneh",
  email: "murad.b@student.aau.edu.et",
  campus: "AAU 4 Kilo (Science)",
  studentId: "UGR/4921/14",
  trustScore: 99,
  tradesCompleted: 16,
  isVerified: true,
};

interface AppContextType {
  // Theme & Language
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  colors: ColorPalette;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;

  // User & Auth
  user: StudentUser | null;
  isAuthenticated: boolean;
  login: (name: string, email: string, campus: string) => void;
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

  // Real-time Products, My Listings, Exchanges & Broadcasts
  products: MobileProductItem[];
  myListings: MobileProductItem[];
  addProduct: (product: Omit<MobileProductItem, "id" | "rating" | "reviewCount">) => Promise<void>;
  exchanges: MobileExchangeRecord[];
  proposeExchange: (payload: MobileExchangePayload) => Promise<void>;
  favorites: Record<string, boolean>;
  toggleFavorite: (id: string) => void;
  broadcasts: CampusBroadcastItem[];
  isLiveConnected: boolean;
  lastSyncedAt: Date | null;
  refreshLiveProducts: () => Promise<void>;
  refreshMyListings: () => Promise<void>;
  refreshLiveOrders: () => Promise<void>;
  refreshLiveExchanges: () => Promise<void>;
  refreshLiveBroadcasts: () => Promise<void>;

  // Product Detail & Checkout Modal
  selectedProduct: MobileProductItem | null;
  setSelectedProduct: (product: MobileProductItem | null) => void;

  // Escrow Orders & Expiration
  orders: EscrowOrder[];
  createOrder: (order: Omit<EscrowOrder, "id" | "orderNumber" | "secretPin" | "expiresAt" | "expiresFormatted" | "status" | "createdAt">) => EscrowOrder;
  completeOrder: (orderId: string) => void;
  approveOrderPayment: (orderId: string) => void;
  regenerateOrderPin: (orderId: string) => string;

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
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [language, setLanguageState] = useState<Language>("en");

  const [user, setUser] = useState<StudentUser | null>(DEFAULT_USER);
  const [activeTab, setActiveTab] = useState<MobileTab>("home");
  const [currentCampus, setCurrentCampusState] = useState<string>("AAU 4 Kilo (Science)");
  const [isCampusModalVisible, setCampusModalVisible] = useState(false);
  const [isAuthModalVisible, setAuthModalVisible] = useState(false);
  const [isUpdateModalVisible, setUpdateModalVisible] = useState(false);
  const [isLostFoundModalVisible, setLostFoundModalVisible] = useState(false);

  // Products, My Listings, Exchanges and real-time connectivity
  const [products, setProducts] = useState<MobileProductItem[]>(INITIAL_PRODUCTS);
  const [myListings, setMyListings] = useState<MobileProductItem[]>([]);
  const [exchanges, setExchanges] = useState<MobileExchangeRecord[]>([]);
  const [broadcasts, setBroadcasts] = useState<CampusBroadcastItem[]>([]);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const [favorites, setFavorites] = useState<Record<string, boolean>>({ "prod-1": true, "prod-2": true });
  const [selectedProduct, setSelectedProduct] = useState<MobileProductItem | null>(null);
  const [orders, setOrders] = useState<EscrowOrder[]>(INITIAL_ORDERS);

  const seenNotifKeysRef = useRef<Set<string>>(new Set());

  // Real-time notifications system
  const [isNotificationsModalVisible, setNotificationsModalVisible] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: "notif-1",
      title: "Protected Payment Under Review",
      message: "Admin desk is verifying transfer proof for order EST-84920.",
      time: "10 mins ago",
      type: "escrow",
      read: false,
      orderNumber: "EST-84920",
    },
    {
      id: "notif-2",
      title: "Campus SafeTrade Desk Active",
      message: "AAU 4 Kilo Intermediary Hub is open for physical inspections today until 6:00 PM.",
      time: "1 hour ago",
      type: "broadcast",
      read: false,
    },
    {
      id: "notif-3",
      title: "Listing Valuation Approved",
      message: "Your Dell Laptop listing was approved by Admin and is now live across AAU campuses.",
      time: "Yesterday",
      type: "admin",
      read: true,
    },
  ]);

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const colors = getThemeColors(theme);
  const t = translations[language];
  const [appVersion, setAppVersion] = useState<string>("v2.5.0");
  const [serverRelease, setServerRelease] = useState<AppReleaseInfo | null>(null);
  const [isUpdateAvailable, setIsUpdateAvailable] = useState<boolean>(false);
  const [isOtaUpdateReady, setIsOtaUpdateReady] = useState<boolean>(false);

  /**
   * Checks BOTH Expo Over-The-Air (OTA) JS updates AND Server Release Registry (APK / Version).
   * Pushes an in-app notification with the direct update action & link when a newer version exists.
   */
  const checkForUpdates = useCallback(async (silent = false) => {
    try {
      let otaAvailable = false;
      try {
        if (Updates.isEnabled) {
          const otaCheck = await Updates.checkForUpdateAsync();
          if (otaCheck.isAvailable) {
            otaAvailable = true;
            setIsOtaUpdateReady(true);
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
        const hasNewerVersion = serverVer !== currentVer || otaAvailable;

        if (hasNewerVersion) {
          setIsUpdateAvailable(true);
          const notifKey = `release-${serverVer}-${otaAvailable ? "ota" : "apk"}`;
          if (!seenNotifKeysRef.current.has(notifKey)) {
            seenNotifKeysRef.current.add(notifKey);
            setNotifications((prev) => [
              {
                id: "notif-upd-" + Date.now(),
                title: `New Estud Update (v${serverVer})`,
                message: `${release.title} — Tap to apply instant update or download latest APK.`,
                time: "Just now",
                type: "update",
                read: false,
                actionUrl: release.downloadUrl,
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
              `Running Estud ${appVersion}`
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
        const check = await Updates.checkForUpdateAsync();
        if (check.isAvailable) {
          await Updates.fetchUpdateAsync();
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
      const live = await fetchLiveProductsMobile();
      if (live) {
        if (live.length > 0) {
          setProducts(live);
        }
        setIsLiveConnected(true);
        setLastSyncedAt(new Date());
      }
    } catch {
      // Offline fallback
    }
  }, []);

  /**
   * Refreshes listings submitted by this student (tracks Pending Admin Activation -> Approved)
   */
  const refreshMyListings = useCallback(async () => {
    try {
      const mine = await fetchMyListingsMobile(user?.id);
      if (mine) {
        setMyListings((prev) => {
          mine.forEach((item) => {
            const old = prev.find((p) => p.id === item.id);
            if (old && old.status !== "APPROVED" && item.status === "APPROVED") {
              const key = `listing-approved-${item.id}`;
              if (!seenNotifKeysRef.current.has(key)) {
                seenNotifKeysRef.current.add(key);
                setNotifications((n) => [
                  {
                    id: "notif-" + Date.now(),
                    title: "Listing Activated by Admin!",
                    message: `"${item.title}" is now live across the student marketplace.`,
                    time: "Just now",
                    type: "admin",
                    read: false,
                  },
                  ...n,
                ]);
                showSuccessToast("Listing Activated!", `"${item.title}" is now live in marketplace`);
              }
            }
          });
          return mine;
        });
      }
    } catch {
      // Offline fallback
    }
  }, [user?.id]);

  /**
   * Refreshes live orders from PostgreSQL (unlocks real Inspection PIN when Admin approves payment)
   */
  const refreshLiveOrders = useCallback(async () => {
    try {
      const dbOrders = await fetchLiveOrdersMobile(user?.id);
      if (!dbOrders) return;

      const mapped: EscrowOrder[] = dbOrders.map((o: any) => {
        const dbStatus = String(o.status || "PAYMENT_SUBMITTED");
        const isCompleted = dbStatus === "COMPLETED" || dbStatus === "DELIVERED";
        const isVerifiedOrDelivery =
          dbStatus === "IN_DELIVERY" || dbStatus === "PAYMENT_VERIFIED";
        const mappedStatus: EscrowOrder["status"] = isCompleted
          ? "completed"
          : isVerifiedOrDelivery
          ? "ready_inspection"
          : "payment_pending";

        const rawPin = String(o.delivery?.recipientHandoverCode || "7294");
        const formattedPin = rawPin.includes(" ") ? rawPin : rawPin.split("").join(" ");
        const payChannel = String(o.payments?.[0]?.channel || "TELEBIRR").toLowerCase();
        const paymentMethod: EscrowOrder["paymentMethod"] = payChannel.includes("cbe")
          ? "cbe"
          : payChannel.includes("other")
          ? "cash"
          : "telebirr";

        const expiresAt = o.createdAt
          ? new Date(o.createdAt).getTime() + 48 * 60 * 60 * 1000
          : Date.now() + 48 * 60 * 60 * 1000;

        return {
          id: o.id,
          orderNumber: o.orderNumber,
          productId: o.productId,
          productTitle: o.product?.title || "Campus SafeTrade Item",
          productPrice: Number(o.itemValue || 0),
          escrowFee: Number(o.commissionAmount || 0),
          totalAmount: Number(o.totalAmount || 0),
          imageUrl:
            o.product?.images?.[0]?.imageUrl ||
            "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg",
          campusHub: o.product?.campus?.name || "Campus SafeTrade Intermediary Hub",
          sellerName: o.seller?.profile?.fullName || o.seller?.name || "Verified Student",
          collectionMethod: Number(o.deliveryFee || 0) > 0 ? "runner" : "hub",
          paymentMethod,
          secretPin: formattedPin,
          expiresAt,
          expiresFormatted: `Valid for 48h until ${new Date(expiresAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}`,
          isExpired: false,
          transactionReference: o.payments?.[0]?.paymentReference,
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

      if (mapped.length > 0) {
        setOrders((prev) => {
          mapped.forEach((liveOrd) => {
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
                setNotifications((n) => [
                  {
                    id: "notif-" + Date.now(),
                    title: "Payment Approved • PIN Unlocked!",
                    message: `Admin verified order ${liveOrd.orderNumber}. Your inspection PIN is ${liveOrd.secretPin}.`,
                    time: "Just now",
                    type: "escrow",
                    read: false,
                    orderNumber: liveOrd.orderNumber,
                  },
                  ...n,
                ]);
                showSuccessToast(
                  "Admin Verified Payment!",
                  `Inspection PIN unlocked for ${liveOrd.orderNumber}: ${liveOrd.secretPin}`
                );
              }
            }
          });
          return mapped;
        });
      }
    } catch {
      // Offline fallback
    }
  }, [user?.id]);

  /**
   * Refreshes real-time Barter/Exchange proposals from PostgreSQL
   */
  const refreshLiveExchanges = useCallback(async () => {
    try {
      const liveEx = await fetchLiveExchangesMobile(user?.id);
      if (liveEx) {
        setExchanges((prev) => {
          liveEx.forEach((ex) => {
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
          return liveEx;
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

  // Live Auto-Sync polling: fetches live products, listings, orders, exchanges, news, and updates every 8s
  useEffect(() => {
    refreshLiveProducts();
    refreshMyListings();
    refreshLiveOrders();
    refreshLiveExchanges();
    refreshLiveBroadcasts();
    checkForUpdates(true);

    const interval = setInterval(() => {
      refreshLiveProducts();
      refreshMyListings();
      refreshLiveOrders();
      refreshLiveExchanges();
      refreshLiveBroadcasts();
      checkForUpdates(true);
    }, 8000);

    return () => clearInterval(interval);
  }, [
    refreshLiveProducts,
    refreshMyListings,
    refreshLiveOrders,
    refreshLiveExchanges,
    refreshLiveBroadcasts,
    checkForUpdates,
  ]);

  const upgradeAppVersion = (newVer?: string) => {
    const updated = newVer || (serverRelease ? `v${serverRelease.version.replace(/^v/i, "")}` : "v2.5.0");
    setAppVersion(updated);
    setIsUpdateAvailable(false);
    setIsOtaUpdateReady(false);
  };

  const toggleTheme = () => {
    const nextTheme: ThemeMode = theme === "light" ? "dark" : "light";
    setThemeState(nextTheme);
  };

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
  };

  const setLanguage = (newLang: Language) => {
    setLanguageState(newLang);
  };

  const setCurrentCampus = (campus: string) => {
    setCurrentCampusState(campus);
  };

  const login = (name: string, email: string, campus: string) => {
    const newUser: StudentUser = {
      id: "usr-" + Date.now(),
      name: name.trim() || "Student Trader",
      email: email.trim() || "student@estud.et",
      campus: campus || "AAU 4 Kilo (Science)",
      studentId: `UGR/${Math.floor(1000 + Math.random() * 9000)}/16`,
      trustScore: 99,
      tradesCompleted: 4,
      isVerified: true,
    };
    setUser(newUser);
    setAuthModalVisible(false);
    showSuccessToast(
      language === "am" ? "እንኳን ደህና መጡ!" : "Welcome to Estud!",
      `Logged in as ${newUser.name}`
    );
  };

  const loginWithGoogle = async () => {
    const googleUser: StudentUser = {
      id: "google-" + Date.now(),
      name: "Murad Bezuneh",
      email: "murad.b@student.aau.edu.et",
      campus: "AAU 4 Kilo (Science)",
      studentId: "UGR/4921/14",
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
    setUser(null);
    showInfoToast(
      language === "am" ? "ከመለያዎ ወጥተዋል" : "Signed Out",
      "You are browsing in guest mode"
    );
  };

  /**
   * Submits student listing for Admin Desk review & approval before going live
   */
  const addProduct = async (newProduct: Omit<MobileProductItem, "id" | "rating" | "reviewCount">) => {
    const tempId = "prod-" + Date.now();
    const item: MobileProductItem = {
      ...newProduct,
      id: tempId,
      rating: 5.0,
      reviewCount: 1,
      badge: "New",
    };

    try {
      const created = await submitProductMobile({
        title: item.title,
        description: `${item.title} (${item.condition}) - Listed from mobile at ${item.location}`,
        category: item.category || "laptops",
        condition: (item.condition?.includes("Brand")
          ? "NEW"
          : item.condition?.includes("Good")
          ? "GOOD"
          : "LIKE_NEW") as any,
        price: item.price,
        campus: item.location,
        imageUrl: item.imageUrl,
        sellerName: user?.name || "Verified Student Seller",
        sellerId: user?.id,
      });

      if (!created?.id) {
        throw new Error("Server did not confirm listing creation.");
      }

      // Refresh live approved products and student's pending listings
      await Promise.all([refreshLiveProducts(), refreshMyListings()]);

      showSuccessToast(
        language === "am" ? "ዕቃዎ ለግምገማ ቀርቧል!" : "Submitted for Review!",
        language === "am"
          ? `"${item.title}" በአድሚን ተገምግሞ ሲፈቀድ በገበያው ላይ ይታያል።`
          : `"${item.title}" is queued for Admin activation and will go live once approved.`
      );
    } catch (err: any) {
      const errMsg = err?.message || "Could not reach the Estud server.";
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

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  /**
   * Creates escrow order with 48-Hour PIN expiration and syncs payment proof to Admin Queue
   */
  const createOrder = (
    orderData: Omit<
      EscrowOrder,
      "id" | "orderNumber" | "secretPin" | "expiresAt" | "expiresFormatted" | "status" | "createdAt"
    >
  ) => {
    const randomPin = `${Math.floor(1 + Math.random() * 9)} ${Math.floor(0 + Math.random() * 9)} ${Math.floor(0 + Math.random() * 9)} ${Math.floor(1 + Math.random() * 9)}`;
    const randomOrderNumber = `EST-${Math.floor(10000 + Math.random() * 89999)}`;
    const expiresAt = Date.now() + 48 * 60 * 60 * 1000; // 48 Hours validity
    const expiresFormatted = new Date(expiresAt).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const newOrder: EscrowOrder = {
      ...orderData,
      id: "ord-" + Date.now(),
      orderNumber: randomOrderNumber,
      secretPin: randomPin,
      expiresAt,
      expiresFormatted: `Valid for 48h until ${expiresFormatted}`,
      isExpired: false,
      status: "payment_pending",
      createdAt: "Just now",
    };

    setOrders((prev) => [newOrder, ...prev]);

    // Push real-time notification
    setNotifications((prev) => [
      {
        id: "notif-" + Date.now(),
        title: language === "am" ? "የክፍያ ማረጋገጫ ተልኳል" : "Protected Payment Under Review",
        message:
          language === "am"
            ? `ለ${orderData.productTitle} የከፈሉት ማስረጃ በአድሚን እየተገመገመ ነው። ሲፈቀድ መፈተሻ ኮዱ ይከፈታል!`
            : `Payment proof for ${orderData.productTitle} submitted to Admin. Inspection PIN will unlock upon verification!`,
        time: "Just now",
        type: "escrow",
        read: false,
        orderNumber: randomOrderNumber,
      },
      ...prev,
    ]);

    showSuccessToast(
      language === "am" ? "የክፍያ ማረጋገጫ ቀርቧል!" : "Payment Proof Submitted!",
      language === "am"
        ? "የአድሚን ማረጋገጫ በመጠባበቅ ላይ። ከተረጋገጠ በኋላ መፈተሻ ኮዱ ይከፈታል።"
        : "Awaiting Admin payment approval. Your inspection PIN will unlock once approved."
    );

    // Live sync order & payment to PostgreSQL and Admin Verification Queue
    const channelMap: Record<string, "TELEBIRR" | "CBE_TRANSFER" | "OTHER_BANK"> = {
      telebirr: "TELEBIRR",
      cbe: "CBE_TRANSFER",
      cash: "OTHER_BANK",
    };

    checkoutWithEscrowMobile({
      productId: orderData.productId,
      deliveryMethod: orderData.collectionMethod,
      deliveryFee: orderData.collectionMethod === "runner" ? 75 : 0,
      channel: channelMap[orderData.paymentMethod] || "TELEBIRR",
      bankTransactionReference: orderData.transactionReference || ("MOB-" + Date.now().toString(36).toUpperCase()),
      screenshotUrl: orderData.screenshotUrl,
      senderAccountOrPhone: user?.name || "Mobile Student User",
      notes: `Mobile order for ${orderData.productTitle} (${orderData.collectionMethod === "runner" ? "Student Runner" : "Campus Hub"})`,
    })
      .then((serverRes) => {
        if (serverRes?.orderNumber) {
          setOrders((current) =>
            current.map((o) =>
              o.id === newOrder.id
                ? {
                    ...o,
                    id: serverRes?.order?.id || o.id,
                    orderNumber: serverRes.orderNumber,
                  }
                : o
            )
          );
          refreshLiveOrders();
        }
        showSuccessToast(
          language === "am" ? "ክፍያዎ ለአስተዳዳሪው ደርሷል!" : "Payment Synced to Campus Admin!",
          language === "am"
            ? `የማረጋገጫ ሰነድ (${orderData.transactionReference}) ለአስተዳዳሪው ተልኳል`
            : `Receipt proof & ref ${orderData.transactionReference} delivered to Admin verification desk`
        );
      })
      .catch((err) => {
        console.warn("[Mobile API] Escrow sync note:", err?.message || err);
      });

    return newOrder;
  };

  /**
   * Regenerates/extends the Secret Inspection PIN if expired or refreshed for security
   */
  const regenerateOrderPin = (orderId: string): string => {
    const freshPin = `${Math.floor(1 + Math.random() * 9)} ${Math.floor(0 + Math.random() * 9)} ${Math.floor(0 + Math.random() * 9)} ${Math.floor(1 + Math.random() * 9)}`;
    const newExpiresAt = Date.now() + 48 * 60 * 60 * 1000;
    const newExpiresFormatted = new Date(newExpiresAt).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              secretPin: freshPin,
              expiresAt: newExpiresAt,
              expiresFormatted: `Valid for 48h until ${newExpiresFormatted}`,
              isExpired: false,
            }
          : o
      )
    );

    showSuccessToast(
      language === "am" ? "አዲስ ሚስጥራዊ ፒን ተፈጥሯል!" : "Fresh Secret PIN Generated!",
      `New PIN: ${freshPin} • Valid for 48 hours`
    );

    return freshPin;
  };

  const completeOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, status: "completed" } : ord))
    );
    completeOrderMobile(orderId)
      .then(() => refreshLiveOrders())
      .catch((err) => console.warn("[Mobile API] completeOrder note:", err?.message || err));
    showSuccessToast(
      language === "am" ? "ግብይቱ ተጠናቋል!" : "Trade Completed!",
      "100% payout released to the student seller"
    );
  };

  const approveOrderPayment = (orderId: string) => {
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id === orderId) {
          return { ...ord, status: "ready_inspection" };
        }
        return ord;
      })
    );
    showSuccessToast(
      language === "am" ? "ክፍያው በአድሚን ጸድቋል!" : "Payment Approved by Admin!",
      language === "am"
        ? "መፈተሻ ፒኑ አሁን ተከፍቷል! ዕቃውን በካምፓስ ዴስክ መፈተሽ ይችላሉ።"
        : "Inspection PIN unlocked! You can now physically inspect at the campus desk."
    );
  };



  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        colors,
        language,
        setLanguage,
        t,
        user,
        isAuthenticated: !!user,
        login,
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
        products,
        myListings,
        addProduct,
        exchanges,
        proposeExchange,
        favorites,
        toggleFavorite,
        broadcasts,
        isLiveConnected,
        lastSyncedAt,
        refreshLiveProducts,
        refreshMyListings,
        refreshLiveOrders,
        refreshLiveExchanges,
        refreshLiveBroadcasts,
        selectedProduct,
        setSelectedProduct,
        orders,
        createOrder,
        completeOrder,
        approveOrderPayment,
        regenerateOrderPin,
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
