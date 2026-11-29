import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Platform,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Animatable from "react-native-animatable";
import { ShieldCheck, PlusCircle, Download, ArrowUpRight, WifiOff, RefreshCw } from "lucide-react-native";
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
    serverRelease,
    setUpdateModalVisible,
    unreadNotificationsCount,
    setNotificationsModalVisible,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSidebarVisible, setSidebarVisible] = useState(false);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refreshLiveProducts(), refreshLiveBroadcasts()]);
    setIsRefreshing(false);
  };

  // Filter products for the home tab
  const filteredProducts = products.filter((item) => {
    const matchesCategory =
      selectedCategory === "all" ||
      selectedCategory === "more" ||
      item.category === selectedCategory;

    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const activeOrdersCount = orders.filter((o) => o.status !== "completed").length;
  const isDark = colors.mode === "dark";

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.headerBg }]}>
      <StatusBar style={isDark ? "light" : "dark"} />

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
            {/* In-App Update Alert Notification Banner */}
            {isUpdateAvailable && serverRelease && (
              <Animatable.View
                animation="bounceIn"
                duration={500}
                style={[
                  styles.updateAlertBanner,
                  {
                    backgroundColor: isDark ? "#1E293B" : "#EFF6FF",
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
                      {serverRelease.title || "LiveSync & Device Photo Upload"}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setUpdateModalVisible(true)}
                  style={[styles.updateAlertBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={styles.updateAlertBtnText}>
                    {language === "am" ? "አዘምን" : "Update"}
                  </Text>
                </TouchableOpacity>
              </Animatable.View>
            )}

            {/* Live Campus Breaking News & Admin Announcements */}
            {broadcasts && broadcasts.length > 0 && (
              <Animatable.View
                animation="fadeInDown"
                duration={400}
                style={[
                  styles.newsCard,
                  {
                    backgroundColor: isDark ? colors.cardElevated : "#F0FDF4",
                    borderColor: isDark ? colors.border : "#BBF7D0",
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
                  <View
                    style={[
                      styles.priorityPill,
                      {
                        backgroundColor:
                          broadcasts[0].priority === "URGENT"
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
                            broadcasts[0].priority === "URGENT"
                              ? "#EF4444"
                              : "#10B981",
                        },
                      ]}
                    >
                      {broadcasts[0].priority}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.newsCardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                  {broadcasts[0].title}
                </Text>
                <Text style={[styles.newsCardMessage, { color: colors.textSecondary }]} numberOfLines={2}>
                  {broadcasts[0].message}
                </Text>
              </Animatable.View>
            )}

            {/* Offline / Server Unreachable Banner */}
            {!isLiveConnected && !isLoadingLive && (
              <View
                style={[
                  styles.updateAlertBanner,
                  {
                    backgroundColor: isDark ? "rgba(239, 68, 68, 0.14)" : "#FEF2F2",
                    borderColor: isDark ? "rgba(239, 68, 68, 0.35)" : "#FECACA",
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
                      {syncError || "Could not connect to Estud API"}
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
                    backgroundColor: isDark ? "rgba(249, 115, 22, 0.14)" : "#FFF7ED",
                    borderColor: isDark ? "rgba(249, 115, 22, 0.35)" : "#FED7AA",
                  },
                ]}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: "#F97316" }]}>
                  <PlusCircle size={15} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[styles.quickActionTitle, { color: colors.textPrimary }]}>
                    {language === "am" ? "ዕቃ ሽጥ" : "Sell Item"}
                  </Text>
                  <Text numberOfLines={1} style={[styles.quickActionSub, { color: "#EA580C" }]}>
                    {language === "am" ? "0% ኮሚሽን" : "0% Seller Fee"}
                  </Text>
                </View>
                <ArrowUpRight size={14} color="#F97316" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setLostFoundModalVisible(true)}
                activeOpacity={0.86}
                style={[
                  styles.quickActionCard,
                  {
                    backgroundColor: isDark ? "#0F2958" : "#0A2458",
                    borderColor: isDark ? "rgba(96, 165, 250, 0.25)" : "#153D8A",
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
                    {language === "am" ? "ካምፓስ ማዕከል" : "SafeTrade Hubs"}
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
                    {language === "am" ? "100% የኤስክሮው ጥበቃ" : "100% SafeTrade Escrow"}
                  </Text>
                  <Text style={[styles.trustSub, { color: colors.textSecondary }]}>
                    {language === "am"
                      ? "ገንዘብ የሚለቀቀው እቃውን አይተው ሲረከቡ ብቻ ነው"
                      : "Funds held securely until in-person campus handover PIN verification"}
                  </Text>
                </View>
              </View>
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
    marginHorizontal: 8,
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
});
