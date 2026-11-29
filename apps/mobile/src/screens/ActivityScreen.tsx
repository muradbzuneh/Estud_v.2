import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from "react-native";
import * as Animatable from "react-native-animatable";
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  Clock,
  Building2,
  AlertTriangle,
  ChevronRight,
  Sparkles,
  RefreshCw,
  FileCheck,
  Repeat,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { showSuccessToast, showInfoToast } from "../utils/toast";

export function ActivityScreen() {
  const { orders, exchanges, completeOrder, approveOrderPayment, setActiveTab, colors, t, language } = useApp();
  const [filter, setFilter] = useState<"active" | "exchanges" | "completed">("active");

  const activeOrders = orders.filter((o) => o.status !== "completed");
  const completedOrders = orders.filter((o) => o.status === "completed");
  const displayOrders = filter === "active" ? activeOrders : completedOrders;

  const handleConfirmInspection = (orderId: string, orderNumber: string) => {
    completeOrder(orderId);
  };

  const handleDispute = (orderNumber: string) => {
    showInfoToast(
      language === "am" ? "የሴፍ ትሬድ የገዢ ዋስትና" : "SafeTrade Buyer Protection",
      `Order ${orderNumber} is under buyer protection. Contact campus desk.`
    );
  };

  const isDark = colors.mode === "dark";

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Top Banner with Animation */}
      <Animatable.View animation="fadeInDown" duration={450} style={styles.header}>
        <View style={styles.headerLeft}>
          <ShieldCheck size={26} color={colors.primary} />
          <View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t.activityTitle}</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t.activitySubtitle}</Text>
          </View>
        </View>
      </Animatable.View>

      {/* Tabs: Active Orders vs Exchanges vs Completed */}
      <View style={[styles.tabToggle, { backgroundColor: isDark ? colors.cardElevated : "#F1F5F9" }]}>
        <TouchableOpacity
          onPress={() => setFilter("active")}
          style={[
            styles.toggleBtn,
            filter === "active" && [styles.toggleBtnActive, { backgroundColor: colors.card }],
          ]}
        >
          <Text
            style={[
              styles.toggleBtnText,
              { color: filter === "active" ? colors.primary : colors.textSecondary },
              filter === "active" && { fontWeight: "800" },
            ]}
          >
            {t.tabActiveEscrow} ({activeOrders.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setFilter("exchanges")}
          style={[
            styles.toggleBtn,
            filter === "exchanges" && [styles.toggleBtnActive, { backgroundColor: colors.card }],
          ]}
        >
          <Text
            style={[
              styles.toggleBtnText,
              { color: filter === "exchanges" ? colors.primary : colors.textSecondary },
              filter === "exchanges" && { fontWeight: "800" },
            ]}
          >
            Exchanges ({exchanges.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setFilter("completed")}
          style={[
            styles.toggleBtn,
            filter === "completed" && [styles.toggleBtnActive, { backgroundColor: colors.card }],
          ]}
        >
          <Text
            style={[
              styles.toggleBtnText,
              { color: filter === "completed" ? colors.primary : colors.textSecondary },
              filter === "completed" && { fontWeight: "800" },
            ]}
          >
            {t.tabCompletedEscrow} ({completedOrders.length})
          </Text>
        </TouchableOpacity>
      </View>

      {filter === "exchanges" ? (
        exchanges.length === 0 ? (
          <Animatable.View
            animation="fadeInUp"
            duration={500}
            style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Repeat size={44} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No exchange proposals yet
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Open any item and tap &ldquo;Exchange&rdquo; to propose a student barter swap. All proposals require Admin activation first.
            </Text>
            <TouchableOpacity
              onPress={() => setActiveTab("explore")}
              style={[styles.browseBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.browseBtnText}>{t.heroExploreBtn}</Text>
            </TouchableOpacity>
          </Animatable.View>
        ) : (
          exchanges.map((ex, idx) => {
            const isPending = ex.status === "PROPOSED";
            const isRejected = ex.status === "REJECTED" || ex.status === "CANCELLED";
            const isDone = ex.status === "COMPLETED" || ex.status === "HANDOVER_COMPLETED";
            return (
              <Animatable.View
                key={ex.id}
                animation="fadeInUp"
                duration={400}
                delay={idx * 80}
                style={[styles.orderCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.orderTopRow}>
                  <View>
                    <Text style={[styles.orderNumber, { color: colors.textPrimary }]}>
                      {ex.exchangeNumber}
                    </Text>
                    <Text style={[styles.orderTime, { color: colors.textMuted }]}>{ex.createdAt}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      isDone
                        ? { backgroundColor: "rgba(16, 185, 129, 0.15)", borderColor: "#10B981" }
                        : isRejected
                        ? { backgroundColor: "rgba(239, 68, 68, 0.15)", borderColor: "#EF4444" }
                        : isPending
                        ? { backgroundColor: "rgba(249, 115, 22, 0.15)", borderColor: "#F97316" }
                        : { backgroundColor: colors.cobaltLight, borderColor: colors.cobalt },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        {
                          color: isDone
                            ? "#10B981"
                            : isRejected
                            ? "#EF4444"
                            : isPending
                            ? "#F97316"
                            : colors.cobalt,
                        },
                      ]}
                    >
                      {isPending
                        ? "Awaiting Admin Activation"
                        : isDone
                        ? "Swap Completed"
                        : isRejected
                        ? "Declined"
                        : `Activated (${ex.status})`}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <Image source={{ uri: ex.offeredImageUrl }} style={styles.productThumb} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, color: colors.textMuted, fontWeight: "700" }}>YOUR OFFER</Text>
                    <Text numberOfLines={1} style={[styles.productTitle, { color: colors.textPrimary }]}>
                      {ex.offeredTitle}
                    </Text>
                    <Text style={{ fontSize: 11, fontWeight: "800", color: colors.primary }}>
                      ETB {ex.offeredValue.toLocaleString()}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <Image source={{ uri: ex.requestedImageUrl }} style={styles.productThumb} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, color: colors.textMuted, fontWeight: "700" }}>REQUESTED ITEM</Text>
                    <Text numberOfLines={1} style={[styles.productTitle, { color: colors.textPrimary }]}>
                      {ex.requestedTitle}
                    </Text>
                    <Text style={{ fontSize: 11, fontWeight: "800", color: colors.cobalt }}>
                      ETB {ex.requestedValue.toLocaleString()}
                    </Text>
                  </View>
                </View>

                <View style={[styles.locationBox, { backgroundColor: isDark ? "#132B59" : "#F8FAFC", borderColor: colors.border }]}>
                  <Repeat size={13} color={colors.cobalt} />
                  <Text style={[styles.locationText, { color: colors.textSecondary }]}>
                    Difference: ETB {ex.cashDifference.toLocaleString()} &bull; {ex.campus}
                  </Text>
                </View>
              </Animatable.View>
            );
          })
        )
      ) : displayOrders.length === 0 ? (
        <Animatable.View
          animation="fadeInUp"
          duration={500}
          style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Clock size={44} color={colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
            {language === "am"
              ? `ምንም ${filter === "active" ? "በሂደት ላይ ያለ" : "የተጠናቀቀ"} ግብይት የለም`
              : `No ${filter === "active" ? "active" : "completed"} orders yet`}
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            {language === "am"
              ? "በካምፓስ ዕቃዎችን በሴፍ ትሬድ ጥበቃ ለመግዛት መነሻ ወይም አስስ ገጽን ይመልከቱ።"
              : "Browse student listings on the Home or Explore tab to buy with buyer protection."}
          </Text>
          <TouchableOpacity
            onPress={() => setActiveTab("home")}
            style={[styles.browseBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.browseBtnText}>{t.heroExploreBtn}</Text>
          </TouchableOpacity>
        </Animatable.View>
      ) : (
        /* Orders List */
        displayOrders.map((order, idx) => {
          const isCompleted = order.status === "completed";

          return (
            <Animatable.View
              key={order.id}
              animation="fadeInUp"
              duration={450}
              delay={idx * 100}
              style={[styles.orderCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              {/* Card Header */}
              <View style={styles.orderTopRow}>
                <View>
                  <Text style={[styles.orderNumber, { color: colors.textPrimary }]}>{order.orderNumber}</Text>
                  <Text style={[styles.orderTime, { color: colors.textMuted }]}>{order.createdAt}</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    isCompleted
                      ? { backgroundColor: isDark ? "rgba(16, 185, 129, 0.2)" : "#ECFDF5", borderColor: "#A7F3D0" }
                      : order.status === "payment_pending"
                      ? { backgroundColor: isDark ? "rgba(245, 158, 11, 0.15)" : "#FEF3C7", borderColor: "#F59E0B" }
                      : { backgroundColor: colors.primaryLight, borderColor: colors.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      {
                        color: isCompleted
                          ? "#10B981"
                          : order.status === "payment_pending"
                          ? "#D97706"
                          : colors.primary,
                      },
                    ]}
                  >
                    {isCompleted
                      ? (language === "am" ? "መረከብ ተጠናቋል" : "Handover Completed")
                      : order.status === "payment_pending"
                      ? (language === "am" ? "የአድሚን ማረጋገጫ በመጠባበቅ ላይ" : "Admin Review Pending")
                      : (language === "am" ? "ለመፈተሽ ዝግጁ ነው" : "Ready for Inspection")}
                  </Text>
                </View>
              </View>

              {/* Product Info */}
              <View style={styles.productRow}>
                <Image source={{ uri: order.imageUrl }} style={styles.productThumb} />
                <View style={styles.productInfo}>
                  <Text style={[styles.productTitle, { color: colors.textPrimary }]}>
                    {order.productTitle}
                  </Text>
                  <Text style={[styles.sellerName, { color: colors.textSecondary }]}>Seller: {order.sellerName}</Text>
                  <Text style={[styles.priceTag, { color: colors.primary }]}>
                    ETB {order.totalAmount.toLocaleString()} Securely Held
                  </Text>
                </View>
              </View>

              {/* Campus Desk Location */}
              <View style={[styles.locationBox, { backgroundColor: isDark ? "#293548" : "#F8FAFC", borderColor: colors.border }]}>
                <Building2 size={13} color={colors.primary} />
                <Text style={[styles.locationText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {order.campusHub}
                </Text>
              </View>

              {/* PIN Box: Locked when awaiting Admin, Unlocked when Ready for Inspection */}
              {isCompleted ? (
                <View style={styles.completedNoticeBox}>
                  <CheckCircle2 size={16} color="#10B981" />
                  <Text style={styles.completedNoticeText}>
                    {language === "am"
                      ? "ክፍያው ለሻጩ ተለቋል። በደህንነት ስለነገዱ እናመሰግናለን!"
                      : "Payout released to seller. Thank you for trading safely!"}
                  </Text>
                </View>
              ) : order.status === "payment_pending" ? (
                <View
                  style={[
                    styles.pinCard,
                    {
                      backgroundColor: isDark ? "rgba(245, 158, 11, 0.1)" : "#FFFBEB",
                      borderColor: "#F59E0B",
                    },
                  ]}
                >
                  <View style={styles.pinHeader}>
                    <View style={styles.pinHeaderLeft}>
                      <Lock size={15} color="#F59E0B" />
                      <Text style={[styles.pinHeaderTitle, { color: "#D97706" }]}>
                        {language === "am" ? "መፈተሻ ፒን ተቆልፏል" : "Inspection PIN Locked"}
                      </Text>
                    </View>
                    <View style={[styles.immutableBadge, { backgroundColor: "rgba(245, 158, 11, 0.15)", borderColor: "#F59E0B" }]}>
                      <Clock size={11} color="#D97706" />
                      <Text style={[styles.immutableBadgeText, { color: "#D97706" }]}>
                        {language === "am" ? "በግምገማ ላይ" : "Verifying Slip"}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.pinNotice, { color: colors.textSecondary, marginTop: 4 }]}>
                    {language === "am"
                      ? `የካምፓስ አድሚኑ የ${order.paymentMethod?.toUpperCase() || "ክፍያ"} ማስረጃዎን እያረጋገጠ ነው። ክፍያው እንደተረጋገጠ ሚስጥራዊ ፒኑ ወዲያውኑ ይከፈታል።`
                      : `Campus Admin is confirming your ${order.paymentMethod?.toUpperCase() || "payment"} transfer receipt. PIN will unlock once approved.`}
                  </Text>

                  {/* Fast Admin Approval Simulation for Testing */}
                  <TouchableOpacity
                    onPress={() => approveOrderPayment(order.id)}
                    style={{
                      marginTop: 10,
                      alignSelf: "flex-start",
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 8,
                      backgroundColor: isDark ? "rgba(245, 158, 11, 0.2)" : "#FEF3C7",
                      borderWidth: 1,
                      borderColor: "#F59E0B",
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: "800", color: "#D97706" }}>
                      ⚡ {language === "am" ? "አድሚን ክፍያውን አጽድቅ (ሙከራ)" : "Simulate Admin Approval"}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Animatable.View
                  animation="pulse"
                  iterationCount="infinite"
                  duration={3000}
                  style={[
                    styles.pinCard,
                    {
                      backgroundColor: colors.cobaltLight,
                      borderColor: colors.cobalt,
                    },
                  ]}
                >
                  <View style={styles.pinHeader}>
                    <View style={styles.pinHeaderLeft}>
                      <Lock size={14} color={colors.cobalt} />
                      <Text style={[styles.pinHeaderTitle, { color: colors.cobalt }]}>
                        {t.secretPinTitle}
                      </Text>
                    </View>
                    <View style={styles.immutableBadge}>
                      <ShieldCheck size={11} color="#10B981" />
                      <Text style={styles.immutableBadgeText}>
                        {language === "am" ? "የማይለወጥ ማስረጃ" : "Verified & Active"}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.pinCode, { color: colors.textPrimary }]}>{order.secretPin}</Text>

                  {/* Expiration badge */}
                  <View style={styles.pinExpirationRow}>
                    <Clock size={11} color="#D97706" />
                    <Text style={styles.pinExpirationText}>
                      {order.expiresFormatted || "Valid for 48 Hours"}
                    </Text>
                  </View>

                  <Text style={[styles.pinNotice, { color: colors.textSecondary }]}>
                    {t.secretPinNotice}
                  </Text>
                </Animatable.View>
              )}

              {/* Action Buttons: Only active when Ready for Inspection */}
              {!isCompleted && (
                <View style={styles.actionBtnRow}>
                  {order.status === "ready_inspection" ? (
                    <TouchableOpacity
                      onPress={() => handleConfirmInspection(order.id, order.orderNumber)}
                      activeOpacity={0.88}
                      style={[styles.confirmInspectBtn, { backgroundColor: colors.primary }]}
                    >
                      <CheckCircle2 size={15} color="#FFFFFF" />
                      <Text style={styles.confirmInspectBtnText}>{t.btnConfirmInspection}</Text>
                    </TouchableOpacity>
                  ) : (
                    <View
                      style={[
                        styles.confirmInspectBtn,
                        { backgroundColor: isDark ? colors.cardElevated : "#E2E8F0", opacity: 0.7 },
                      ]}
                    >
                      <Clock size={14} color={colors.textMuted} />
                      <Text style={[styles.confirmInspectBtnText, { color: colors.textMuted }]}>
                        {language === "am" ? "ክፍያ እስኪረጋገጥ መጠበቅ" : "Awaiting Admin Verification"}
                      </Text>
                    </View>
                  )}

                  <TouchableOpacity
                    onPress={() => handleDispute(order.orderNumber)}
                    style={styles.disputeBtn}
                  >
                    <AlertTriangle size={13} color="#EF4444" />
                    <Text style={styles.disputeBtnText}>{t.btnReportIssue}</Text>
                  </TouchableOpacity>
                </View>
              )}
            </Animatable.View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
  },
  header: {
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  tabToggle: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: "center",
    borderRadius: 10,
  },
  toggleBtnActive: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: "600",
  },
  orderCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  orderTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  orderNumber: {
    fontSize: 14,
    fontWeight: "800",
  },
  orderTime: {
    fontSize: 10,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  productRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  productThumb: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  productInfo: {
    flex: 1,
  },
  productTitle: {
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 17,
  },
  sellerName: {
    fontSize: 10,
    marginTop: 2,
  },
  priceTag: {
    fontSize: 13,
    fontWeight: "900",
    marginTop: 4,
  },
  locationBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 12,
  },
  locationText: {
    fontSize: 10,
    fontWeight: "600",
    flex: 1,
  },
  pinCard: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  pinHeader: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  pinHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  immutableBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  immutableBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#10B981",
  },
  pinExpirationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
    marginVertical: 4,
  },
  pinExpirationText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#D97706",
  },
  pinHeaderTitle: {
    fontSize: 11,
    fontWeight: "800",
  },
  pinCode: {
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: 6,
    marginVertical: 2,
  },
  pinNotice: {
    fontSize: 9,
    textAlign: "center",
    marginTop: 2,
  },
  completedNoticeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#ECFDF5",
    padding: 10,
    borderRadius: 12,
    marginBottom: 8,
  },
  completedNoticeText: {
    fontSize: 11,
    color: "#059669",
    fontWeight: "700",
    flex: 1,
  },
  actionBtnRow: {
    gap: 8,
  },
  confirmInspectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  confirmInspectBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  disputeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 8,
  },
  disputeBtnText: {
    color: "#EF4444",
    fontSize: 11,
    fontWeight: "700",
  },
  emptyCard: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: "center",
    marginTop: 4,
    lineHeight: 18,
    marginBottom: 16,
  },
  browseBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
  },
  browseBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
});
