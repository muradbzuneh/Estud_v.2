import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Platform,
  RefreshControl,
  TouchableOpacity,
  Image,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Animatable from "react-native-animatable";
import { ShieldCheck, PlusCircle, Download, ArrowUpRight, WifiOff, RefreshCw, X, ShoppingBag, Repeat, SearchCheck, Heart, MapPin, Phone, Sparkles } from "lucide-react-native";
import Toast from "react-native-toast-message";
import { toastConfig } from "../components/ToastConfig";

import { useApp } from "../context/AppContext";
import { MobileHeader } from "../components/MobileHeader";
import { MobileSearchBar } from "../components/MobileSearchBar";
import { MobileCategoryList } from "../components/MobileCategoryList";
import { MobileProductGrid } from "../components/MobileProductGrid";
import { MobileBottomNav } from "../components/MobileBottomNav";
import { MobileProductDetailModal } from "../components/MobileProductDetailModal";
import { MobileAuthModal } from "../components/MobileAuthModal";
import { MobileCampusModal } from "../components/MobileCampusModal";
import { MobileUpdateModal } from "../components/MobileUpdateModal";
import { MobileNotificationsModal } from "../components/MobileNotificationsModal";
import { MobileSidebarDrawer } from "../components/MobileSidebarDrawer";
import { MobileLostFoundModal } from "../components/MobileLostFoundModal";

import { ExploreScreen } from "./ExploreScreen";
import { SellScreen } from "./SellScreen";
import { ActivityScreen } from "./ActivityScreen";
import { ProfileScreen } from "./ProfileScreen";

export function HomeScreen() {
  const {
    user,
    isAuthenticated,
    activeTab,
    setActiveTab,
    currentCampus,
    setCurrentCampus,
    isCampusModalVisible,
    setCampusModalVisible,
    setAuthModalVisible,
    isLostFoundModalVisible,
    setLostFoundModalVisible,
    products,
    favorites,
    toggleFavorite,
    setSelectedProduct,
    orders,
    colors,
    t,
    broadcasts,
    refreshLiveProducts,
    refreshLiveBroadcasts,
    isLiveConnected,
    isLoadingLive,
    syncError,
    language,
    isUpdateAvailable,
    isUpdateAlertDismissed,
    dismissUpdateAlert,
    dismissedBroadcastIds,
    dismissBroadcast,
    serverRelease,
    setUpdateModalVisible,
    unreadNotificationsCount,
    setNotificationsModalVisible,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSidebarVisible, setSidebarVisible] = useState(false);

  const latestItems = products.slice(0, 6);
  const latestMarqueeItems =
    latestItems.length > 1 ? [...latestItems, ...latestItems] : latestItems;
  const latestScrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const latestOffsetRef = useRef(0);
  const isLatestInteractingRef = useRef(false);
  const latestResumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pauseLatestAutoScroll = () => {
    isLatestInteractingRef.current = true;
    if (latestResumeTimerRef.current) {
      clearTimeout(latestResumeTimerRef.current);
      latestResumeTimerRef.current = null;
    }
  };

  const scheduleLatestResume = () => {
    if (latestResumeTimerRef.current) clearTimeout(latestResumeTimerRef.current);
    latestResumeTimerRef.current = setTimeout(() => {
      isLatestInteractingRef.current = false;
    }, 2400);
  };

  useEffect(() => {
    if (activeTab !== "home" || latestItems.length <= 1) return;
    const singleLoopWidth = latestItems.length * 208; // 196 card width + 12 gap
    const timer = setInterval(() => {
      if (isLatestInteractingRef.current || !latestScrollRef.current) return;
      let nextX = latestOffsetRef.current + 0.9;
      if (nextX >= singleLoopWidth) {
        nextX -= singleLoopWidth;
      }
      latestOffsetRef.current = nextX;
      latestScrollRef.current.scrollTo({ x: nextX, animated: false });
    }, 32);

    return () => {
      clearInterval(timer);
      if (latestResumeTimerRef.current) clearTimeout(latestResumeTimerRef.current);
    };
  }, [activeTab, latestItems.length]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refreshLiveProducts(), refreshLiveBroadcasts()]);
    setIsRefreshing(false);
  };

  // Filter products for the home tab (including active campus)
  const campusToken = (currentCampus || "")
    .split(/–|-/)
    .pop()
    ?.replace(/\(.*\)/, "")
    .trim()
    .toLowerCase();

  const filteredProducts = products.filter((item) => {
    const matchesCategory =
      selectedCategory === "all" ||
      selectedCategory === "more" ||
      item.category === selectedCategory;

    const matchesCampus =
      !campusToken ||
      campusToken === "all campuses" ||
      item.location.toLowerCase().includes(campusToken) ||
      (item.sellerContactAddress || "").toLowerCase().includes(campusToken);

    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesCampus && matchesSearch;
  });

  const activeOrdersCount = orders.filter((o) => o.status !== "completed").length;

  // Official update alerts only surface when the app is NOT up to date and not dismissed by the user
  const activeBroadcast = (broadcasts || []).find((b) => {
    if (dismissedBroadcastIds[b.id]) return false;
    const isUpdateNotice =
      b.priority === "UPDATE" || b.id.startsWith("bc-update-");
    if (isUpdateNotice && !isUpdateAvailable) return false;
    return true;
  });

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.headerBg }]}>
      <StatusBar style="dark" />

      {/* Persistent Top Mobile Header */}
      <MobileHeader
        campusName={currentCampus.split("(")[0].trim()}
        unreadCount={unreadNotificationsCount}
        isAuthenticated={isAuthenticated}
        avatarUrl={user?.avatarUrl}
        onCampusPress={() => setCampusModalVisible(true)}
        onNotificationsPress={() => setNotificationsModalVisible(true)}
        onProfilePress={() => setActiveTab("profile")}
        onAuthPress={() => setAuthModalVisible(true)}
        onMenuPress={() => setSidebarVisible(true)}
      />

      {/* Screen Body depending on active tab */}
      <View style={[styles.screenBody, { backgroundColor: colors.background }]}>
        {activeTab === "home" && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={onRefresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          >
            {/* Official Update Alert Banner (appears only when app is out of date, and user can dismiss it) */}
            {isUpdateAvailable && !isUpdateAlertDismissed && serverRelease && (
              <Animatable.View
                animation="bounceIn"
                duration={500}
                style={[
                  styles.updateAlertBanner,
                  {
                    backgroundColor: "#EFF6FF",
                    borderColor: colors.primary,
                  },
                ]}
              >
                <View style={styles.updateAlertLeft}>
                  <View style={[styles.updateAlertIcon, { backgroundColor: colors.primary }]}>
                    <Download size={14} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.updateAlertTitle, { color: colors.textPrimary }]}>
                      {language === "am"
                        ? `አዲስ ስሪት ተገኝቷል (${serverRelease.version})`
                        : `New Update Available (${serverRelease.version})`}
                    </Text>
                    <Text style={[styles.updateAlertSub, { color: colors.textSecondary }]} numberOfLines={1}>
                      {serverRelease.title || "New features & improvements ready"}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <TouchableOpacity
                    onPress={() => setUpdateModalVisible(true)}
                    style={[styles.updateAlertBtn, { backgroundColor: colors.primary }]}
                  >
                    <Text style={styles.updateAlertBtnText}>
                      {language === "am" ? "አዘምን" : "Update"}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={dismissUpdateAlert}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityLabel="Dismiss update alert"
                    style={{ padding: 4 }}
                  >
                    <X size={15} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </Animatable.View>
            )}

            {/* Live Campus Breaking News & Admin Announcements (dismissible) */}
            {activeBroadcast && (
              <Animatable.View
                animation="fadeInDown"
                duration={400}
                style={[
                  styles.newsCard,
                  {
                    backgroundColor: "#F0FDF4",
                    borderColor: "#BBF7D0",
                  },
                ]}
              >
                <View style={styles.newsCardHeader}>
                  <View style={styles.newsLiveBadge}>
                    <View style={styles.pulseLiveDot} />
                    <Text style={styles.newsLiveBadgeText}>
                      {language === "am" ? "የካምፓስ ዜና" : "Campus Alert"}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <View
                      style={[
                        styles.priorityPill,
                        {
                          backgroundColor:
                            activeBroadcast.priority === "URGENT"
                              ? "rgba(239, 68, 68, 0.15)"
                              : "rgba(16, 185, 129, 0.15)",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.priorityPillText,
                          {
                            color:
                              activeBroadcast.priority === "URGENT"
                                ? "#EF4444"
                                : "#10B981",
                          },
                        ]}
                      >
                        {activeBroadcast.priority}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => dismissBroadcast(activeBroadcast.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityLabel="Dismiss alert"
                    >
                      <X size={14} color={colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={[styles.newsCardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {activeBroadcast.title}
                </Text>
                <Text style={[styles.newsCardMessage, { color: colors.textSecondary }]} numberOfLines={2}>
                  {activeBroadcast.message}
                </Text>
              </Animatable.View>
            )}

            {/* Offline / Server Unreachable Banner */}
            {!isLiveConnected && !isLoadingLive && (
              <View
                style={[
                  styles.updateAlertBanner,
                  {
                    backgroundColor: "#FEF2F2",
                    borderColor: "#FECACA",
                    marginTop: 10,
                    marginBottom: 0,
                  },
                ]}
              >
                <View style={styles.updateAlertLeft}>
                  <View style={[styles.updateAlertIcon, { backgroundColor: "#EF4444" }]}>
                    <WifiOff size={14} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.updateAlertTitle, { color: colors.textPrimary }]}>
                      {language === "am" ? "ሰርቨር አልተገኘም" : "Live Server Offline"}
                    </Text>
                    <Text style={[styles.updateAlertSub, { color: colors.textSecondary }]} numberOfLines={1}>
                      {syncError || "Could not connect to Bekise API"}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={onRefresh}
                  style={[styles.updateAlertBtn, { backgroundColor: "#EF4444", flexDirection: "row", alignItems: "center", gap: 4 }]}
                >
                  <RefreshCw size={11} color="#FFFFFF" />
                  <Text style={styles.updateAlertBtnText}>
                    {language === "am" ? "ሞክር" : "Retry"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Top Live Search Bar (Direct-to-Marketplace Home Layout — Zero Hero Bloat) */}
            <View style={{ paddingTop: 12 }}>
              <MobileSearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                onFilterPress={() => setCampusModalVisible(true)}
              />
            </View>

            {/* Latest Products Smooth Auto-Scrolling Horizontal Showcase */}
            {latestItems.length > 0 && (
              <View style={styles.latestSection}>
                <View style={styles.latestHeader}>
                  <View style={styles.latestTitleRow}>
                    <View style={styles.latestBadgePill}>
                      <Sparkles size={10} color="#F97316" />
                    </View>
                    <Text style={[styles.latestTitle, { color: colors.textPrimary }]}>
                      {language === "am" ? "አዳዲስ ምርቶች" : "Latest Products"}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setActiveTab("explore")}>
                    <Text style={styles.latestViewAll}>
                      {language === "am" ? "ሁሉንም እይ" : "Browse all"}
                    </Text>
                  </TouchableOpacity>
                </View>

                <ScrollView
                  ref={latestScrollRef}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  scrollEventThrottle={16}
                  onTouchStart={pauseLatestAutoScroll}
                  onTouchEnd={scheduleLatestResume}
                  onScrollBeginDrag={pauseLatestAutoScroll}
                  onScrollEndDrag={scheduleLatestResume}
                  onMomentumScrollEnd={scheduleLatestResume}
                  onScroll={(e) => {
                    latestOffsetRef.current = e.nativeEvent.contentOffset.x;
                  }}
                  contentContainerStyle={styles.latestScroll}
                >
                  {latestMarqueeItems.map((item, idx) => (
                    <TouchableOpacity
                      key={`latest-${item.id}-${idx}`}
                      activeOpacity={0.9}
                      onPress={() => setSelectedProduct(item)}
                      style={[
                        styles.latestShowcaseCard,
                        { backgroundColor: colors.card, borderColor: colors.border },
                      ]}
                    >
                      <View style={styles.latestThumbWrap}>
                        <Image source={{ uri: item.imageUrl }} style={styles.latestThumb} resizeMode="cover" />
                        <View style={styles.latestNewPill}>
                          <View style={styles.latestNewDot} />
                          <Text style={styles.latestNewPillText}>NEW</Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => toggleFavorite(item.id)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          style={styles.latestHeartBtn}
                        >
                          <Heart
                            size={13}
                            color={favorites[item.id] ? "#F97316" : "#64748B"}
                            fill={favorites[item.id] ? "#F97316" : "transparent"}
                          />
                        </TouchableOpacity>
                        <View style={styles.latestPriceOverlay}>
                          <Text style={styles.latestPriceOverlayText}>
                            ETB {item.price.toLocaleString()}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.latestCardBody}>
                        <Text numberOfLines={1} style={[styles.latestItemTitle, { color: colors.textPrimary }]}>
                          {item.title}
                        </Text>
                        <View style={styles.latestMetaRow}>
                          <MapPin size={10} color={colors.textMuted} />
                          <Text numberOfLines={1} style={[styles.latestMetaText, { color: colors.textMuted }]}>
                            {item.sellerContactAddress || item.location}
                          </Text>
                        </View>
                        {item.sellerContactPhone ? (
                          <View style={styles.latestPhoneRow}>
                            <Phone size={9.5} color="#059669" />
                            <Text numberOfLines={1} style={styles.latestPhoneText}>
                              {item.sellerContactPhone}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Compact Category Filter Strip */}
            <MobileCategoryList
              selectedId={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />

            {/* Sleek 50px Campus Quick Actions Strip (replaces tall hero card) */}
            <View style={styles.quickActionRow}>
              <TouchableOpacity
                onPress={() => setActiveTab("sell")}
                activeOpacity={0.86}
                style={[
                  styles.quickActionCard,
                  {
                    backgroundColor: "#ECFDF5",
                    borderColor: "#A7F3D0",
                  },
                ]}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: "#059669" }]}>
                  <PlusCircle size={15} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[styles.quickActionTitle, { color: colors.textPrimary }]}>
                    {language === "am" ? "ዕቃ ሽጥ" : "Sell Item"}
                  </Text>
                  <Text numberOfLines={1} style={[styles.quickActionSub, { color: "#059669" }]}>
                    {language === "am" ? "ዕቃ ይለጥፉ" : "Post & Trade"}
                  </Text>
                </View>
                <ArrowUpRight size={14} color="#059669" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setLostFoundModalVisible(true)}
                activeOpacity={0.86}
                style={[
                  styles.quickActionCard,
                  {
                    backgroundColor: "#0A2458",
                    borderColor: "#153D8A",
                  },
                ]}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: "rgba(249, 115, 22, 0.2)" }]}>
                  <ShieldCheck size={15} color="#FB923C" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[styles.quickActionTitle, { color: "#FFFFFF" }]}>
                    {language === "am" ? "የጠፉ ዕቃዎች" : "Lost & Found"}
                  </Text>
                  <Text numberOfLines={1} style={[styles.quickActionSub, { color: "#93C5FD" }]}>
                    {language === "am" ? "ካምፓስ ማዕከል" : "Campus Hubs"}
                  </Text>
                </View>
                <ArrowUpRight size={14} color="#FB923C" />
              </TouchableOpacity>
            </View>

            {/* 2-Column Responsive Product Grid Immediately Above the Fold */}
            <MobileProductGrid
              products={filteredProducts}
              favorites={favorites}
              isLoading={isLoadingLive && products.length === 0}
              onProductPress={(id) => {
                const found = products.find((p) => p.id === id);
                if (found) setSelectedProduct(found);
              }}
              onFavoritePress={toggleFavorite}
              onViewAllPress={() => setActiveTab("explore")}
              title={t.featuredTitle}
            />

            {/* Compact SafeTrade Trust Footer Pill */}
            <View
              style={[
                styles.trustStrip,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.trustItem}>
                <ShieldCheck size={16} color="#10B981" />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.trustTitle, { color: colors.textPrimary }]}>
                    {language === "am" ? "100% የገዢ ጥበቃ" : "100% Buyer Protection"}
                  </Text>
                  <Text style={[styles.trustSub, { color: colors.textSecondary }]}>
                    {language === "am"
                      ? "ገንዘብ የሚለቀቀው እቃውን አይተው ሲረከቡ ብቻ ነው"
                      : "Your money stays safe until you check the item and confirm pickup"}
                  </Text>
                </View>
              </View>
            </View>

            {/* Bekise Services Section (Sell, Exchange, Lost & Found) */}
            <View
              style={[
                styles.servicesCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.servicesHeading, { color: colors.textPrimary }]}>
                {language === "am" ? "የቤኪሴ አገልግሎቶች" : "Bekise Services"}
              </Text>
              <Text style={[styles.servicesSub, { color: colors.textSecondary }]}>
                {language === "am"
                  ? "ለዩኒቨርሲቲ ተማሪዎች ዕቃ መሸጥ፣ መለዋወጥ እና የጠፉ ንብረቶችን ማግኘት"
                  : "Sell campus items, swap gear with peers, or recover lost essentials"}
              </Text>

              <TouchableOpacity
                onPress={() => setActiveTab("sell")}
                activeOpacity={0.82}
                style={[styles.serviceRow, { backgroundColor: "#F3F5F9" }]}
              >
                <View style={[styles.serviceIconBox, { backgroundColor: "#059669" }]}>
                  <ShoppingBag size={15} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.serviceTitle, { color: colors.textPrimary }]}>
                    {language === "am" ? "ዕቃ መሸጥ" : "Sell Items"}
                  </Text>
                  <Text style={[styles.serviceDesc, { color: colors.textSecondary }]}>
                    {language === "am"
                      ? "መጽሐፍት፣ ላፕቶፖች እና የዶርም ዕቃዎችን ለጥፈው በቀላል ክፍያ ይሽጡ።"
                      : "Post books, tech, and dorm gear in minutes with 0% buyer markup."}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveTab("explore")}
                activeOpacity={0.82}
                style={[styles.serviceRow, { backgroundColor: "#F3F5F9" }]}
              >
                <View style={[styles.serviceIconBox, { backgroundColor: "#2563EB" }]}>
                  <Repeat size={15} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.serviceTitle, { color: colors.textPrimary }]}>
                    {language === "am" ? "የዕቃ ልውውጥ" : "Item Exchange"}
                  </Text>
                  <Text style={[styles.serviceDesc, { color: colors.textSecondary }]}>
                    {language === "am"
                      ? "ከተማሪዎች ጋር ዕቃ ይለዋወጡ ወይም ልዩነት ካለ በብር ያካክሱ።"
                      : "Trade study gear or gadgets with fellow students and balance with cash."}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setLostFoundModalVisible(true)}
                activeOpacity={0.82}
                style={[styles.serviceRow, { backgroundColor: "#F3F5F9", marginBottom: 0 }]}
              >
                <View style={[styles.serviceIconBox, { backgroundColor: "#07152B" }]}>
                  <SearchCheck size={15} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.serviceTitle, { color: colors.textPrimary }]}>
                    {language === "am" ? "የጠፉና የተገኙ" : "Lost & Found"}
                  </Text>
                  <Text style={[styles.serviceDesc, { color: colors.textSecondary }]}>
                    {language === "am"
                      ? "የጠፉ ዕቃዎችን ያመልክቱ ወይም የተገኙትን በካምፓስ ማዕከል ይመልሱ።"
                      : "Report lost IDs or devices and verify claims at campus hubs."}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}

        {activeTab === "explore" && <ExploreScreen />}
        {activeTab === "sell" && <SellScreen />}
        {activeTab === "activity" && <ActivityScreen />}
        {activeTab === "profile" && <ProfileScreen />}
      </View>

      {/* Bottom 5-Tab Navigation Bar */}
      <MobileBottomNav
        currentTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* Global Modals */}
      <MobileSidebarDrawer
        visible={isSidebarVisible}
        onClose={() => setSidebarVisible(false)}
      />
      <MobileProductDetailModal />
      <MobileAuthModal />
      <MobileUpdateModal />
      <MobileNotificationsModal />
      <MobileLostFoundModal
        visible={isLostFoundModalVisible}
        onClose={() => setLostFoundModalVisible(false)}
      />
      <MobileCampusModal
        visible={isCampusModalVisible}
        selectedCampus={currentCampus}
        onSelectCampus={setCurrentCampus}
        onClose={() => setCampusModalVisible(false)}
      />

      {/* Modern Open-Source Toast Notification Layer */}
      <Toast config={toastConfig} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === "android" ? 30 : 0,
  },
  screenBody: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  quickActionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 14,
    marginBottom: 16,
    gap: 10,
  },
  quickActionCard: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  quickActionIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  quickActionTitle: {
    fontSize: 12,
    fontWeight: "800",
  },
  quickActionSub: {
    fontSize: 10,
    fontWeight: "600",
  },
  trustStrip: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  trustItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  trustTitle: {
    fontSize: 11,
    fontWeight: "800",
  },
  trustSub: {
    fontSize: 9,
    marginTop: 1,
  },
  trustDivider: {
    width: 1,
    height: 28,
  },
  newsCard: {
    marginHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  newsCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  newsLiveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  pulseLiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#10B981",
  },
  newsLiveBadgeText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#059669",
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  priorityPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  priorityPillText: {
    fontSize: 9,
    fontWeight: "900",
  },
  newsCardTitle: {
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 2,
  },
  newsCardMessage: {
    fontSize: 11,
    lineHeight: 15,
  },
  updateAlertBanner: {
    marginHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  updateAlertLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  updateAlertIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateAlertTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  updateAlertSub: {
    fontSize: 10,
    marginTop: 1,
  },
  updateAlertBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  updateAlertBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  lostFoundBanner: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 16,
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    shadowColor: "#0A2458",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 4,
  },
  lostFoundLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  lostFoundIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(249, 115, 22, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(249, 115, 22, 0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  lostFoundTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  lostFoundSub: {
    fontSize: 11,
    color: "#CBD5E1",
    marginTop: 2,
  },
  lostFoundBtn: {
    backgroundColor: "#F97316",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  lostFoundBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  servicesCard: {
    marginHorizontal: 14,
    marginTop: 12,
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
  },
  servicesHeading: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  servicesSub: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
    marginBottom: 12,
  },
  serviceRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
  },
  serviceIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  serviceTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  serviceDesc: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  latestSection: {
    marginTop: 14,
    marginBottom: 6,
  },
  latestHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  latestTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  latestBadgePill: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#FFF7ED",
    borderWidth: 1,
    borderColor: "#FED7AA",
    alignItems: "center",
    justifyContent: "center",
  },
  latestTitle: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  latestViewAll: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#F97316",
  },
  latestScroll: {
    paddingHorizontal: 14,
    gap: 12,
  },
  latestShowcaseCard: {
    width: 196,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
  },
  latestThumbWrap: {
    position: "relative",
    width: "100%",
    height: 114,
    backgroundColor: "#F3F5F9",
  },
  latestThumb: {
    width: "100%",
    height: "100%",
  },
  latestNewPill: {
    position: "absolute",
    left: 8,
    top: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(7, 21, 43, 0.86)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  latestNewDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#F97316",
  },
  latestNewPillText: {
    color: "#FFFFFF",
    fontSize: 8.5,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  latestHeartBtn: {
    position: "absolute",
    right: 8,
    top: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  latestPriceOverlay: {
    position: "absolute",
    left: 8,
    bottom: 8,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 9,
  },
  latestPriceOverlayText: {
    color: "#0F172A",
    fontSize: 11.5,
    fontWeight: "900",
  },
  latestCardBody: {
    padding: 10,
    gap: 4,
  },
  latestItemTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    letterSpacing: -0.1,
  },
  latestMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  latestMetaText: {
    fontSize: 10,
    flex: 1,
  },
  latestPhoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 1,
  },
  latestPhoneText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#059669",
    flex: 1,
  },
});
