import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  TextInput,
  ActivityIndicator,
} from "react-native";
import * as Animatable from "react-native-animatable";
import {
  User,
  ShieldCheck,
  Star,
  MapPin,
  Heart,
  Globe,
  LogOut,
  LogIn,
  ChevronRight,
  Sparkles,
  Sun,
  Moon,
  RefreshCw,
  Wifi,
  Server,
  Edit3,
  Check,
  Bell,
  ShoppingBag,
  Settings,
  HelpCircle,
  Info,
  PlusCircle,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { showInfoToast, showSuccessToast } from "../utils/toast";
import {
  getApiBaseUrl,
  setCustomApiBaseUrl,
  pingBackendServer,
} from "../utils/api";

export function ProfileScreen() {
  const {
    user,
    isAuthenticated,
    logout,
    setAuthModalVisible,
    setCampusModalVisible,
    products,
    myListings,
    favorites,
    setSelectedProduct,
    setActiveTab,
    toggleTheme,
    colors,
    language,
    setLanguage,
    t,
    appVersion,
    checkForUpdates,
    orders,
    unreadNotificationsCount,
    setNotificationsModalVisible,
    setLostFoundModalVisible,
    isLiveConnected,
  } = useApp();

  const [isTestingPing, setIsTestingPing] = useState(false);
  const [isServerModalOpen, setServerModalOpen] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(getApiBaseUrl());

  const handleTestConnection = async () => {
    setIsTestingPing(true);
    const result = await pingBackendServer();
    setIsTestingPing(false);
    if (result.ok) {
      showSuccessToast(
        language === "am" ? "የሰርቨር ግንኙነት ተሳክቷል!" : "Backend Connected!",
        `Host responded LIVE at ${result.url}`
      );
      checkForUpdates(true);
    } else {
      showInfoToast(
        language === "am" ? "ከሰርቨር ጋር መገናኘት አልተቻለም" : "Backend Offline / Unreachable",
        `${result.statusText} at ${result.url}. Connect to same Wi-Fi / Hotspot.`
      );
    }
  };

  const handleSaveServerUrl = () => {
    const trimmed = serverUrlInput.trim();
    if (!trimmed) return;
    setCustomApiBaseUrl(trimmed);
    const resolved = getApiBaseUrl();
    setServerUrlInput(resolved);
    setServerModalOpen(false);
    showSuccessToast(
      language === "am" ? "ሰርቨር ተዘምኗል" : "Server Endpoint Saved",
      `Connecting to ${resolved}`
    );
    handleTestConnection();
  };

  const handleResetServerUrl = () => {
    setCustomApiBaseUrl(null);
    setServerUrlInput(getApiBaseUrl());
    setServerModalOpen(false);
    showInfoToast("Reset to Default", "Reverted to default IP");
    handleTestConnection();
  };

  const savedProducts = products.filter((p) => favorites[p.id]);
  const activeOrdersCount = orders.filter((o) => o.status !== "completed").length;
  const isDark = colors.mode === "dark";

  const handleHandleText = user
    ? `@${user.email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "").toLowerCase()}`
    : "";

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Centered Premium Student Profile Card (Mockup-aligned layout) */}
      {isAuthenticated && user ? (
        <Animatable.View
          animation="fadeInDown"
          duration={450}
          style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          {/* Top-right Settings Gear Shortcut */}
          <TouchableOpacity
            onPress={() => setShowDiagnostics((prev) => !prev)}
            activeOpacity={0.75}
            style={[styles.settingsGearBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Settings size={17} color={colors.textSecondary} />
          </TouchableOpacity>

          {/* Centered Avatar with Verified Check Ring */}
          <View style={styles.avatarContainer}>
            <View style={[styles.avatarRing, { borderColor: colors.primary }]}>
              <View style={[styles.avatar, { backgroundColor: colors.navy }]}>
                {user.avatarUrl ? (
                  <Image source={{ uri: user.avatarUrl }} style={styles.avatarImg} />
                ) : (
                  <Text style={styles.avatarText}>
                    {user.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </Text>
                )}
              </View>
            </View>
            {user.isVerified && (
              <View style={[styles.verifiedCheckDot, { borderColor: colors.card }]}>
                <ShieldCheck size={12} color="#FFFFFF" />
              </View>
            )}
          </View>

          {/* Centered Identity & Student Pill */}
          <Text style={[styles.studentName, { color: colors.textPrimary }]}>{user.name}</Text>
          <Text style={[styles.studentHandle, { color: colors.textSecondary }]}>
            {handleHandleText} &bull; {user.studentId}
          </Text>

          <TouchableOpacity
            onPress={() => setCampusModalVisible(true)}
            activeOpacity={0.8}
            style={[
              styles.studentPillBadge,
              {
                backgroundColor: colors.cobaltLight,
                borderColor: isDark ? "rgba(96, 165, 250, 0.35)" : "#BFDBFE",
              },
            ]}
          >
            <MapPin size={12} color={colors.cobalt} />
            <Text style={[styles.studentPillText, { color: colors.cobalt }]}>
              Student &bull; {user.campus.split("(")[0].trim()}
            </Text>
          </TouchableOpacity>

          {/* 3-Column Clean Stats Strip */}
          <View style={[styles.statsDividerTop, { borderTopColor: colors.border }]}>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                  {user.tradesCompleted}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                  {t.safeTradesLabel}
                </Text>
              </View>

              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                  {savedProducts.length}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                  {t.savedItemsLabel}
                </Text>
              </View>

              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />

              <View style={styles.statBox}>
                <View style={styles.statTitleRow}>
                  <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                    {user.trustScore}%
                  </Text>
                  <Star size={13} color="#F97316" fill="#F97316" />
                </View>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                  {t.trustScoreLabel}
                </Text>
              </View>
            </View>
          </View>
        </Animatable.View>
      ) : (
        /* Guest Mode Card */
        <Animatable.View
          animation="fadeInDown"
          duration={450}
          style={[styles.guestCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={[styles.guestAvatarCircle, { backgroundColor: colors.cobaltLight }]}>
            <User size={34} color={colors.cobalt} />
          </View>
          <Text style={[styles.guestTitle, { color: colors.textPrimary }]}>
            {language === "am" ? "ወደ ተማሪ መለያዎ ይግቡ" : "Sign in to your Student Account"}
          </Text>
          <Text style={[styles.guestSubtitle, { color: colors.textSecondary }]}>
            {language === "am"
              ? "የ100% ሴፍ ትሬድ ኤስክሮው ጥበቃን ይክፈቱ እና ዕቃዎችን በካምፓስ ይሽጡ።"
              : "Unlock 100% SafeTrade Buyer Protection, create campus listings, and track your secret pickup PINs."}
          </Text>
          <TouchableOpacity
            onPress={() => setAuthModalVisible(true)}
            activeOpacity={0.88}
            style={[styles.signInBtn, { backgroundColor: colors.primary }]}
          >
            <LogIn size={15} color="#FFFFFF" />
            <Text style={styles.signInBtnText}>{t.signIn}</Text>
          </TouchableOpacity>
        </Animatable.View>
      )}

      {/* Primary Profile Navigation List Card (Clean Mockup Layout) */}
      <Animatable.View
        animation="fadeInUp"
        duration={500}
        style={[styles.menuSection, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <TouchableOpacity
          onPress={() => setActiveTab("activity")}
          activeOpacity={0.7}
          style={[styles.menuItem, { borderBottomColor: colors.border }]}
        >
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: colors.primaryLight }]}>
              <ShoppingBag size={16} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.menuItemTitle, { color: colors.textPrimary }]}>
                {language === "am" ? "ትዕዛዞቼ እና ኤስክሮው" : "My Orders & SafeTrade"}
              </Text>
              <Text style={[styles.menuItemSubtitle, { color: colors.textSecondary }]}>
                {language === "am"
                  ? "የካምፓስ መረከቢያ ፒኖችን ይከታተሉ"
                  : "Track escrow protection & pickup PINs"}
              </Text>
            </View>
          </View>
          <View style={styles.menuRightGroup}>
            {activeOrdersCount > 0 && (
              <View style={[styles.countPillBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.countPillText}>{activeOrdersCount}</Text>
              </View>
            )}
            <ChevronRight size={16} color={colors.textMuted} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab("sell")}
          activeOpacity={0.7}
          style={[styles.menuItem, { borderBottomColor: colors.border }]}
        >
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: colors.cobaltLight }]}>
              <PlusCircle size={16} color={colors.cobalt} />
            </View>
            <View>
              <Text style={[styles.menuItemTitle, { color: colors.textPrimary }]}>
                {language === "am" ? "ዕቃ ሽጥ / ለጥፍ" : "Sell an Item (0% Fee)"}
              </Text>
              <Text style={[styles.menuItemSubtitle, { color: colors.textSecondary }]}>
                {language === "am" ? "አዲስ የካምፓስ ማስታወቂያ ይፍጠሩ" : "Create a verified student listing"}
              </Text>
            </View>
          </View>
          <ChevronRight size={16} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab("explore")}
          activeOpacity={0.7}
          style={[styles.menuItem, { borderBottomColor: colors.border }]}
        >
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: isDark ? "rgba(239, 68, 68, 0.16)" : "#FEE2E2" }]}>
              <Heart size={16} color="#EF4444" />
            </View>
            <View>
              <Text style={[styles.menuItemTitle, { color: colors.textPrimary }]}>
                {language === "am" ? "የተቀመጡ ዕቃዎች" : "Saved Wishlist"}
              </Text>
              <Text style={[styles.menuItemSubtitle, { color: colors.textSecondary }]}>
                {savedProducts.length}{" "}
                {language === "am" ? "የተቀመጡ ዕቃዎች" : "items saved for later"}
              </Text>
            </View>
          </View>
          <ChevronRight size={16} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setNotificationsModalVisible(true)}
          activeOpacity={0.7}
          style={[styles.menuItem, { borderBottomColor: colors.border }]}
        >
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: colors.primaryLight }]}>
              <Bell size={16} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.menuItemTitle, { color: colors.textPrimary }]}>
                {language === "am" ? "ማሳወቂያዎች" : "Notifications"}
              </Text>
              <Text style={[styles.menuItemSubtitle, { color: colors.textSecondary }]}>
                {language === "am" ? "የካምፓስ ማንቂያዎች እና የትዕዛዝ ሁኔታ" : "Campus alerts & escrow updates"}
              </Text>
            </View>
          </View>
          <View style={styles.menuRightGroup}>
            {unreadNotificationsCount > 0 && (
              <View style={[styles.countPillBadge, { backgroundColor: "#EF4444" }]}>
                <Text style={styles.countPillText}>{unreadNotificationsCount}</Text>
              </View>
            )}
            <ChevronRight size={16} color={colors.textMuted} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setCampusModalVisible(true)}
          activeOpacity={0.7}
          style={[styles.menuItem, { borderBottomColor: colors.border }]}
        >
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: colors.cobaltLight }]}>
              <MapPin size={16} color={colors.cobalt} />
            </View>
            <View>
              <Text style={[styles.menuItemTitle, { color: colors.textPrimary }]}>{t.campusLabel}</Text>
              <Text style={[styles.menuItemSubtitle, { color: colors.textSecondary }]}>
                {user?.campus || "AAU 4 Kilo (Science)"}
              </Text>
            </View>
          </View>
          <ChevronRight size={16} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setLostFoundModalVisible(true)}
          activeOpacity={0.7}
          style={[styles.menuItem, { borderBottomWidth: 0 }]}
        >
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: isDark ? "rgba(16, 185, 129, 0.16)" : "#ECFDF5" }]}>
              <HelpCircle size={16} color="#10B981" />
            </View>
            <View>
              <Text style={[styles.menuItemTitle, { color: colors.textPrimary }]}>
                {language === "am" ? "የጠፉና የተገኙ ዕቃዎች ማዕከል" : "Lost & Found Campus Desk"}
              </Text>
              <Text style={[styles.menuItemSubtitle, { color: colors.textSecondary }]}>
                {language === "am" ? "የጠፉ ዕቃዎችን ያመልክቱ ወይም ይጠይቁ" : "Report lost gear or claim found items"}
              </Text>
            </View>
          </View>
          <ChevronRight size={16} color={colors.textMuted} />
        </TouchableOpacity>
      </Animatable.View>

      {/* My Submitted Listings (Real-time Admin Activation Status) */}
      {myListings.length > 0 && (
        <Animatable.View
          animation="fadeInUp"
          duration={520}
          style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <PlusCircle size={15} color={colors.cobalt} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                My Listings ({myListings.length})
              </Text>
            </View>
            <TouchableOpacity onPress={() => setActiveTab("sell")}>
              <Text style={[styles.viewMoreText, { color: colors.primary }]}>+ Add Item</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.savedScroll}>
            {myListings.map((p) => {
              const isApproved = p.status === "APPROVED";
              return (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => (isApproved ? setSelectedProduct(p) : undefined)}
                  activeOpacity={0.85}
                  style={styles.savedItemCard}
                >
                  <Image source={{ uri: p.imageUrl }} style={styles.savedItemImg} />
                  <View
                    style={{
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 6,
                      backgroundColor: isApproved ? "rgba(16, 185, 129, 0.14)" : "rgba(249, 115, 22, 0.14)",
                      alignSelf: "flex-start",
                      marginBottom: 3,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 8,
                        fontWeight: "800",
                        color: isApproved ? "#10B981" : "#F97316",
                      }}
                    >
                      {isApproved ? "LIVE" : "PENDING ADMIN"}
                    </Text>
                  </View>
                  <Text numberOfLines={1} style={[styles.savedItemTitle, { color: colors.textPrimary }]}>
                    {p.title}
                  </Text>
                  <Text style={[styles.savedItemPrice, { color: colors.primary }]}>
                    ETB {p.price.toLocaleString()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Animatable.View>
      )}

      {/* Saved Items Horizontal Shelf (Preserved for instant access) */}
      <Animatable.View
        animation="fadeInUp"
        duration={550}
        style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Heart size={15} color="#EF4444" fill="#EF4444" />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              {t.savedListingsTitle} ({savedProducts.length})
            </Text>
          </View>
          <TouchableOpacity onPress={() => setActiveTab("explore")}>
            <Text style={[styles.viewMoreText, { color: colors.primary }]}>{t.viewAll}</Text>
          </TouchableOpacity>
        </View>

        {savedProducts.length === 0 ? (
          <Text style={[styles.emptySavedText, { color: colors.textMuted }]}>
            {language === "am"
              ? "ምንም የተቀመጡ ዕቃዎች የሉም። በዕቃዎች ላይ የልብ ምልክቱን ይጫኑ።"
              : "No saved items yet. Tap the heart icon on any product card."}
          </Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.savedScroll}>
            {savedProducts.map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => setSelectedProduct(p)}
                activeOpacity={0.85}
                style={styles.savedItemCard}
              >
                <Image source={{ uri: p.imageUrl }} style={styles.savedItemImg} />
                <Text numberOfLines={1} style={[styles.savedItemTitle, { color: colors.textPrimary }]}>
                  {p.title}
                </Text>
                <Text style={[styles.savedItemPrice, { color: colors.primary }]}>
                  ETB {p.price.toLocaleString()}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </Animatable.View>

      {/* App Preferences: Theme & Language */}
      <Animatable.View
        animation="fadeInUp"
        duration={600}
        style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <Text style={[styles.sectionHeaderTitle, { color: colors.textPrimary }]}>
          {t.sectionPreferences}
        </Text>

        {/* Theme Mode Toggle */}
        <View style={[styles.preferenceRow, { borderBottomColor: colors.border }]}>
          <View style={styles.preferenceLeft}>
            <View style={[styles.prefIconBox, { backgroundColor: colors.primaryLight }]}>
              {isDark ? <Moon size={16} color={colors.primary} /> : <Sun size={16} color={colors.primary} />}
            </View>
            <View>
              <Text style={[styles.prefTitle, { color: colors.textPrimary }]}>{t.themeSetting}</Text>
              <Text style={[styles.prefSub, { color: colors.textSecondary }]}>
                {isDark ? t.themeDark : t.themeLight}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={toggleTheme}
            activeOpacity={0.8}
            style={[
              styles.singleToggleTrack,
              {
                backgroundColor: isDark ? colors.primary : "#CBD5E1",
              },
            ]}
          >
            <View
              style={[
                styles.singleToggleThumb,
                {
                  transform: [{ translateX: isDark ? 20 : 0 }],
                  backgroundColor: "#FFFFFF",
                },
              ]}
            >
              {isDark ? (
                <Moon size={13} color={colors.primary} />
              ) : (
                <Sun size={13} color={colors.primary} />
              )}
            </View>
          </TouchableOpacity>
        </View>

        {/* Language Switcher (English vs Amharic) */}
        <View style={[styles.preferenceRow, { borderBottomWidth: 0 }]}>
          <View style={styles.preferenceLeft}>
            <View style={[styles.prefIconBox, { backgroundColor: colors.cobaltLight }]}>
              <Globe size={16} color={colors.cobalt} />
            </View>
            <View>
              <Text style={[styles.prefTitle, { color: colors.textPrimary }]}>{t.languageSetting}</Text>
              <Text style={[styles.prefSub, { color: colors.textSecondary }]}>
                {language === "am" ? "አማርኛ (Amharic)" : "English (English)"}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => setLanguage(language === "en" ? "am" : "en")}
            activeOpacity={0.8}
            style={[
              styles.singleToggleTrack,
              {
                backgroundColor: language === "am" ? "#10B981" : colors.cobalt,
              },
            ]}
          >
            <View
              style={[
                styles.singleToggleThumb,
                {
                  transform: [{ translateX: language === "am" ? 20 : 0 }],
                  backgroundColor: "#FFFFFF",
                },
              ]}
            >
              <Text style={{ fontSize: 9, fontWeight: "900", color: language === "am" ? "#10B981" : colors.cobalt }}>
                {language === "am" ? "አማ" : "EN"}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </Animatable.View>

      {/* Support, SafeTrade Guarantee, & Diagnostics */}
      <Animatable.View
        animation="fadeInUp"
        duration={650}
        style={[styles.menuSection, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <TouchableOpacity
          onPress={() =>
            showInfoToast(
              "SafeTrade Guarantee",
              "100% escrow buyer protection with campus intermediary verification."
            )
          }
          activeOpacity={0.7}
          style={[styles.menuItem, { borderBottomColor: colors.border }]}
        >
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: isDark ? "rgba(16, 185, 129, 0.16)" : "#ECFDF5" }]}>
              <ShieldCheck size={16} color="#10B981" />
            </View>
            <View>
              <Text style={[styles.menuItemTitle, { color: colors.textPrimary }]}>
                {t.safeTradeProtectionGuarantee}
              </Text>
              <Text style={[styles.menuItemSubtitle, { color: colors.textSecondary }]}>
                Verified SafeTrade guidelines &bull; 100% Buyer Protection
              </Text>
            </View>
          </View>
          <ChevronRight size={16} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() =>
            showInfoToast(
              "Campus Intermediary Desk",
              "Visit your University Science/Tech Library SafeTrade desk for handovers."
            )
          }
          activeOpacity={0.7}
          style={[styles.menuItem, { borderBottomColor: colors.border }]}
        >
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: colors.primaryLight }]}>
              <Sparkles size={16} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.menuItemTitle, { color: colors.textPrimary }]}>
                {t.campusIntermediarySupport}
              </Text>
              <Text style={[styles.menuItemSubtitle, { color: colors.textSecondary }]}>
                Library Intermediary Desk &bull; Student Runner Handover
              </Text>
            </View>
          </View>
          <ChevronRight size={16} color={colors.textMuted} />
        </TouchableOpacity>

        {/* Direct One-Tap App Update Check */}
        <TouchableOpacity
          onPress={() => checkForUpdates(false)}
          activeOpacity={0.7}
          style={[styles.menuItem, { borderBottomColor: colors.border }]}
        >
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: colors.primaryLight }]}>
              <RefreshCw size={16} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.menuItemTitle, { color: colors.textPrimary }]}>
                {language === "am" ? "የመተግበሪያ ዝመና (Update App)" : `App Updates (${appVersion})`}
              </Text>
              <Text style={[styles.menuItemSubtitle, { color: colors.textSecondary }]}>
                {language === "am"
                  ? "አዲስ UI እና ባህሪያትን በቀጥታ ያዘምኑ"
                  : "Check & apply latest Over-The-Air updates in-app"}
              </Text>
            </View>
          </View>
          <ChevronRight size={16} color={colors.textMuted} />
        </TouchableOpacity>

        {/* Expandable About & LiveSync Diagnostics */}
        <TouchableOpacity
          onPress={() => setShowDiagnostics((prev) => !prev)}
          activeOpacity={0.7}
          style={[
            styles.menuItem,
            { borderBottomColor: colors.border, borderBottomWidth: showDiagnostics || isAuthenticated ? 1 : 0 },
          ]}
        >
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: colors.cobaltLight }]}>
              <Info size={16} color={colors.cobalt} />
            </View>
            <View>
              <Text style={[styles.menuItemTitle, { color: colors.textPrimary }]}>
                About Estud &amp; LiveSync ({appVersion})
              </Text>
              <Text style={[styles.menuItemSubtitle, { color: colors.textSecondary }]}>
                {isLiveConnected ? "Connected to Live Server" : "Local Sync Active"} &bull; Tap for server settings
              </Text>
            </View>
          </View>
          <View style={styles.menuRightGroup}>
            <View
              style={[
                styles.liveDotBadge,
                { backgroundColor: isLiveConnected ? "#10B981" : "#F97316" },
              ]}
            />
            <ChevronRight size={16} color={colors.textMuted} />
          </View>
        </TouchableOpacity>

        {showDiagnostics && (
          <View style={[styles.diagnosticsBox, { backgroundColor: isDark ? "rgba(255,255,255,0.03)" : "#F8FAFC", borderBottomColor: colors.border, borderBottomWidth: isAuthenticated ? 1 : 0 }]}>
            <View style={styles.diagnosticsHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Server size={13} color={colors.cobalt} />
                <Text style={{ fontSize: 10, color: colors.textMuted, fontWeight: "700", textTransform: "uppercase" }}>
                  Backend Server
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setServerUrlInput(getApiBaseUrl());
                  setServerModalOpen(true);
                }}
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <Edit3 size={12} color={colors.cobalt} />
                <Text style={{ fontSize: 11, fontWeight: "700", color: colors.cobalt }}>Edit</Text>
              </TouchableOpacity>
            </View>

            <Text numberOfLines={1} style={[styles.endpointText, { color: colors.textPrimary }]}>
              {getApiBaseUrl()}
            </Text>

            <View style={styles.diagnosticsBtnRow}>
              <TouchableOpacity
                onPress={handleTestConnection}
                disabled={isTestingPing}
                activeOpacity={0.8}
                style={[styles.diagBtn, { backgroundColor: colors.cobaltLight }]}
              >
                {isTestingPing ? (
                  <ActivityIndicator size="small" color={colors.cobalt} />
                ) : (
                  <>
                    <Wifi size={13} color={colors.cobalt} />
                    <Text style={[styles.diagBtnText, { color: colors.cobalt }]}>Test Ping</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => checkForUpdates(false)}
                activeOpacity={0.85}
                style={[styles.diagBtn, { backgroundColor: colors.primary }]}
              >
                <RefreshCw size={13} color="#FFFFFF" />
                <Text style={[styles.diagBtnText, { color: "#FFFFFF" }]}>{t.btnCheckUpdates}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {isAuthenticated && (
          <TouchableOpacity onPress={logout} style={[styles.menuItem, styles.logoutItem]}>
            <View style={styles.menuItemLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: isDark ? "rgba(239, 68, 68, 0.2)" : "#FEE2E2" }]}>
                <LogOut size={16} color="#EF4444" />
              </View>
              <Text style={styles.logoutText}>{t.signOut}</Text>
            </View>
          </TouchableOpacity>
        )}
      </Animatable.View>

      {/* Backend Server Configuration Modal */}
      <Modal
        visible={isServerModalOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setServerModalOpen(false)}
      >
        <View style={styles.serverModalOverlay}>
          <View style={[styles.serverModalContent, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <Server size={18} color={colors.cobalt} />
              <Text style={[styles.serverModalTitle, { color: colors.textPrimary }]}>
                Configure Backend Server
              </Text>
            </View>
            <Text style={[styles.serverModalDesc, { color: colors.textSecondary }]}>
              Enter your backend endpoint. Note that Next.js dev server runs on port :3000. For installed APKs, HTTPS (e.g. ngrok tunnel) is recommended to avoid Android cleartext blocks.
            </Text>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
              <TouchableOpacity
                onPress={() => setServerUrlInput("http://10.172.204.191:3000")}
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 6,
                  backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#E2E8F0",
                }}
              >
                <Text style={{ fontSize: 10, color: colors.cobalt, fontWeight: "600" }}>
                  Wi-Fi: 10.172.204.191:3000
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setServerUrlInput("http://192.168.137.89:3000")}
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 6,
                  backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "#E2E8F0",
                }}
              >
                <Text style={{ fontSize: 10, color: colors.textSecondary, fontWeight: "600" }}>
                  Hotspot: 192.168.137.89:3000
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              value={serverUrlInput}
              onChangeText={setServerUrlInput}
              placeholder="https://your-tunnel.ngrok-free.app or http://10.172.204.191:3000"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.serverModalInput,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            <View style={styles.serverModalBtnRow}>
              <TouchableOpacity
                onPress={handleResetServerUrl}
                style={[styles.serverModalSecondaryBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.serverModalSecondaryBtnText, { color: colors.textSecondary }]}>
                  Reset Default
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveServerUrl}
                style={[styles.serverModalPrimaryBtn, { backgroundColor: colors.primary }]}
              >
                <Check size={14} color="#FFFFFF" />
                <Text style={styles.serverModalPrimaryBtnText}>Save &amp; Ping</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
  },
  profileCard: {
    borderRadius: 24,
    borderWidth: 1,
    paddingTop: 22,
    paddingBottom: 16,
    paddingHorizontal: 16,
    marginBottom: 16,
    alignItems: "center",
    position: "relative",
    shadowColor: "#0A2458",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  settingsGearBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 10,
  },
  avatarRing: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2.5,
    padding: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: "100%",
    height: "100%",
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
  },
  verifiedCheckDot: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#10B981",
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  studentName: {
    fontSize: 19,
    fontWeight: "900",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  studentHandle: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
    textAlign: "center",
  },
  studentPillBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 10,
    marginBottom: 16,
  },
  studentPillText: {
    fontSize: 11,
    fontWeight: "800",
  },
  statsDividerTop: {
    width: "100%",
    borderTopWidth: 1,
    paddingTop: 14,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  statBox: {
    flex: 1,
    alignItems: "center",
  },
  statTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontSize: 17,
    fontWeight: "900",
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
  },
  guestCard: {
    alignItems: "center",
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 16,
  },
  guestAvatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  guestTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginTop: 12,
  },
  guestSubtitle: {
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
    lineHeight: 16,
    marginBottom: 16,
  },
  signInBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: 16,
  },
  signInBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  sectionCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  sectionHeaderTitle: {
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 10,
  },
  preferenceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  preferenceLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  prefIconBox: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  prefTitle: {
    fontSize: 12,
    fontWeight: "700",
  },
  prefSub: {
    fontSize: 10,
    marginTop: 1,
  },
  singleToggleTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  singleToggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
  },
  viewMoreText: {
    fontSize: 11,
    fontWeight: "700",
  },
  emptySavedText: {
    fontSize: 11,
    paddingVertical: 6,
  },
  savedScroll: {
    flexDirection: "row",
  },
  savedItemCard: {
    width: 110,
    marginRight: 10,
  },
  savedItemImg: {
    width: 110,
    height: 90,
    borderRadius: 12,
    marginBottom: 6,
  },
  savedItemTitle: {
    fontSize: 11,
    fontWeight: "700",
  },
  savedItemPrice: {
    fontSize: 12,
    fontWeight: "900",
    marginTop: 2,
  },
  menuSection: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    paddingRight: 8,
  },
  menuIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  menuItemTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  menuItemSubtitle: {
    fontSize: 10,
    marginTop: 1,
  },
  menuRightGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  countPillBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  countPillText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  liveDotBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  diagnosticsBox: {
    padding: 14,
  },
  diagnosticsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  endpointText: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "monospace",
    marginBottom: 10,
  },
  diagnosticsBtnRow: {
    flexDirection: "row",
    gap: 8,
  },
  diagBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  diagBtnText: {
    fontSize: 11,
    fontWeight: "800",
  },
  logoutItem: {
    borderBottomWidth: 0,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#EF4444",
  },
  serverModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  serverModalContent: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  serverModalTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  serverModalDesc: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 14,
  },
  serverModalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 16,
  },
  serverModalBtnRow: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "flex-end",
  },
  serverModalSecondaryBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  serverModalSecondaryBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  serverModalPrimaryBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  serverModalPrimaryBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
});
