import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  Linking,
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
  CreditCard,
  Upload,
  Send,
  ExternalLink,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { showSuccessToast, showInfoToast, showErrorToast } from "../utils/toast";
import { pickImageFromDevice } from "../utils/imagePicker";

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function formatDaysRemaining(decidedAt?: number, language: "en" | "am" = "en"): string | null {
  if (!decidedAt) return null;
  const remainingMs = ONE_WEEK_MS - (Date.now() - decidedAt);
  if (remainingMs <= 0) return null;
  const days = Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
  return language === "am" ? `ከ${days} ቀን በኋላ ይሰረዛል (Backup)` : `Auto-archives in ${days}d`;
}

export function ActivityScreen() {
  const {
    orders,
    sellerOrders,
    myListings,
    exchanges,
    platformSettings,
    completeOrder,
    submitPostingFee,
    initiatePostingFeeTxsure,
    confirmSellerHandover,
    submitExchangeFee,
    initiateExchangeFeeTxsure,
    syncTxsurePayment,
    setActiveTab,
    colors,
    t,
    language,
  } = useApp();
  const [filter, setFilter] = useState<"active" | "listings" | "exchanges" | "completed">("active");

  // Posting fee submission state
  const [payingListingId, setPayingListingId] = useState<string | null>(null);
  const [feeChannel, setFeeChannel] = useState<"TELEBIRR" | "CBE_TRANSFER">("TELEBIRR");
  const [feeRef, setFeeRef] = useState("");
  const [feeScreenshot, setFeeScreenshot] = useState<string | null>(null);
  const [isSubmittingFee, setIsSubmittingFee] = useState(false);

  // Exchange fee submission state
  const [payingExchangeId, setPayingExchangeId] = useState<string | null>(null);
  const [exFeeChannel, setExFeeChannel] = useState<"TELEBIRR" | "CBE_TRANSFER">("TELEBIRR");
  const [exFeeRef, setExFeeRef] = useState("");
  const [isSubmittingExFee, setIsSubmittingExFee] = useState(false);

  const now = Date.now();
  const isWithinOneWeek = (decidedAt?: number) =>
    !decidedAt || now - decidedAt <= ONE_WEEK_MS;

  const visibleListings = myListings.filter(
    (item) =>
      (item.status !== "APPROVED" && item.status !== "REJECTED" && item.status !== "ARCHIVED") ||
      isWithinOneWeek(item.decidedAt)
  );
  const visibleExchanges = exchanges.filter(
    (ex) =>
      (ex.status !== "COMPLETED" &&
        ex.status !== "HANDOVER_COMPLETED" &&
        ex.status !== "REJECTED" &&
        ex.status !== "CANCELLED") ||
      isWithinOneWeek(ex.decidedAt)
  );
  const activeOrders = orders.filter((o) => o.status !== "completed" && o.status !== "rejected");
  const completedOrders = orders.filter(
    (o) => (o.status === "completed" || o.status === "rejected") && isWithinOneWeek(o.decidedAt)
  );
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

      {/* Tabs: Orders | My Listings | Swaps | Done */}
      <View style={[styles.tabToggle, { backgroundColor: "#F3F5F9" }]}>
        <TouchableOpacity
          onPress={() => setFilter("active")}
          style={[
            styles.toggleBtn,
            filter === "active" && [styles.toggleBtnActive, { backgroundColor: colors.card }],
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              styles.toggleBtnText,
              { color: filter === "active" ? "#F97316" : colors.textSecondary },
              filter === "active" && { fontWeight: "800" },
            ]}
          >
            {t.tabActiveEscrow} ({activeOrders.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setFilter("listings")}
          style={[
            styles.toggleBtn,
            filter === "listings" && [styles.toggleBtnActive, { backgroundColor: colors.card }],
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              styles.toggleBtnText,
              { color: filter === "listings" ? "#059669" : colors.textSecondary },
              filter === "listings" && { fontWeight: "800" },
            ]}
          >
            {t.tabListings} ({visibleListings.length})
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
            numberOfLines={1}
            style={[
              styles.toggleBtnText,
              { color: filter === "exchanges" ? "#2563EB" : colors.textSecondary },
              filter === "exchanges" && { fontWeight: "800" },
            ]}
          >
            {t.tabSwaps} ({visibleExchanges.length})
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
            numberOfLines={1}
            style={[
              styles.toggleBtnText,
              { color: filter === "completed" ? "#07152B" : colors.textSecondary },
              filter === "completed" && { fontWeight: "800" },
            ]}
          >
            {t.tabCompletedEscrow} ({completedOrders.length})
          </Text>
        </TouchableOpacity>
      </View>

      {filter === "listings" ? (
        visibleListings.length === 0 ? (
          <Animatable.View
            animation="fadeInUp"
            duration={500}
            style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <FileCheck size={42} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              {language === "am" ? "ምንም የለጠፉት ዕቃ የለም" : "No listings yet"}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {language === "am"
                ? "የለጠፉት ዕቃ የአድሚን ማረጋገጫ ሲያልፍ ወዲያውኑ እዚህ ይታያል።"
                : "Items you submit appear here with live Admin review updates."}
            </Text>
            <TouchableOpacity
              onPress={() => setActiveTab("sell")}
              style={[styles.browseBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.browseBtnText}>{t.heroSellBtn}</Text>
            </TouchableOpacity>
          </Animatable.View>
        ) : (
          visibleListings.map((item, idx) => {
            const isApproved = item.status === "APPROVED";
            const isRejected = item.status === "REJECTED";
            const isAwaitingFee = item.status === "ACCEPTED_AWAITING_FEE";
            const isFeeSubmitted = item.status === "FEE_SUBMITTED";
            const feeDue = Number(item.postingFeeAmount ?? 0);
            const isPayOpen = payingListingId === item.id;
            const retentionLabel =
              isApproved || isRejected ? formatDaysRemaining(item.decidedAt, language) : null;
            return (
              <Animatable.View
                key={item.id}
                animation="fadeInUp"
                duration={380}
                delay={idx * 70}
                style={[styles.orderCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.orderTopRow}>
                  <View
                    style={[
                      styles.statusBadge,
                      isApproved
                        ? { backgroundColor: "#ECFDF5", borderColor: "#10B981" }
                        : isRejected
                        ? { backgroundColor: "#FEF2F2", borderColor: "#EF4444" }
                        : isFeeSubmitted
                        ? { backgroundColor: colors.cobaltLight, borderColor: colors.cobalt }
                        : { backgroundColor: "#FEF3C7", borderColor: "#F59E0B" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        {
                          color: isApproved
                            ? "#10B981"
                            : isRejected
                            ? "#EF4444"
                            : isFeeSubmitted
                            ? colors.cobalt
                            : "#D97706",
                        },
                      ]}
                    >
                      {isApproved
                        ? t.approvedLiveLabel
                        : isRejected
                        ? t.rejectedLabel
                        : isAwaitingFee
                        ? `Pay Fee: ETB ${feeDue.toFixed(2)}`
                        : isFeeSubmitted
                        ? "Fee Submitted • Verifying"
                        : t.pendingAdminLabel}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={[styles.orderTime, { color: colors.textMuted }]}>{item.location}</Text>
                    {retentionLabel ? (
                      <Text style={{ fontSize: 9, color: colors.textMuted, marginTop: 2 }}>
                        {retentionLabel}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.productRow}>
                  <Image source={{ uri: item.imageUrl }} style={styles.productThumb} />
                  <View style={styles.productInfo}>
                    <Text style={[styles.productTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                    <Text style={[styles.priceTag, { color: colors.primary }]}>
                      ETB {item.price.toLocaleString()}
                    </Text>
                  </View>
                </View>

                {isAwaitingFee && (
                  <View style={styles.dividerSection}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 17 }}>
                          <Text style={{ fontWeight: "800", color: "#059669" }}>
                            Posting Fee Due (ETB {feeDue.toFixed(2)}):{" "}
                          </Text>
                          Pay via TXSure (Telebirr / CBE / Awash) to publish live.
                        </Text>
                      </View>
                      <TouchableOpacity
                        disabled={isSubmittingFee}
                        onPress={async () => {
                          setIsSubmittingFee(true);
                          try {
                            const res = await initiatePostingFeeTxsure(item.id);
                            if (res.checkoutUrl) {
                              await Linking.openURL(res.checkoutUrl);
                            } else if (res.publishedImmediately) {
                              showSuccessToast("Published!", "Listing is now live.");
                            }
                          } catch (err: any) {
                            showErrorToast("TXSure Error", err?.message || "Failed to launch TXSure checkout.");
                          } finally {
                            setIsSubmittingFee(false);
                          }
                        }}
                        style={{
                          backgroundColor: "#059669",
                          paddingHorizontal: 12,
                          paddingVertical: 7,
                          borderRadius: 999,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <ExternalLink size={12} color="#FFFFFF" />
                        <Text style={{ fontSize: 11, fontWeight: "800", color: "#FFFFFF" }}>
                          {isSubmittingFee ? "Opening..." : "Pay via TXSure"}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {(platformSettings?.enabledPaymentProviders?.includes("MANUAL_RECEIPT") ?? true) && (
                      <TouchableOpacity
                        onPress={() => {
                          setPayingListingId(isPayOpen ? null : item.id);
                          setFeeRef("");
                          setFeeScreenshot(null);
                        }}
                        style={{ marginTop: 6, alignSelf: "flex-start" }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: "700", color: colors.textSecondary }}>
                          {isPayOpen ? "Hide manual receipt form" : "Or submit manual SMS receipt"}
                        </Text>
                      </TouchableOpacity>
                    )}

                    {isPayOpen && (
                      <View style={{ marginTop: 10, gap: 8 }}>
                        <View style={{ flexDirection: "row", gap: 6 }}>
                          {(["TELEBIRR", "CBE_TRANSFER"] as const).map((ch) => (
                            <TouchableOpacity
                              key={ch}
                              onPress={() => setFeeChannel(ch)}
                              style={{
                                flex: 1,
                                paddingVertical: 8,
                                borderRadius: 999,
                                alignItems: "center",
                                backgroundColor: feeChannel === ch ? "#ECFDF5" : "#F3F5F9",
                              }}
                            >
                              <Text style={{ fontSize: 11, fontWeight: "700", color: feeChannel === ch ? "#059669" : colors.textSecondary }}>
                                {ch === "TELEBIRR" ? "Telebirr" : "CBE / Bank"}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>

                        <TextInput
                          value={feeRef}
                          onChangeText={setFeeRef}
                          placeholder="SMS Transaction Reference (e.g. 7GA829104)"
                          placeholderTextColor={colors.textMuted}
                          style={{
                            backgroundColor: "#F3F5F9",
                            color: colors.textPrimary,
                            borderRadius: 999,
                            paddingHorizontal: 14,
                            paddingVertical: 9,
                            fontSize: 12,
                          }}
                        />

                        <View style={{ flexDirection: "row", gap: 8 }}>
                          <TouchableOpacity
                            onPress={async () => {
                              const uri = await pickImageFromDevice();
                              if (uri) setFeeScreenshot(uri);
                            }}
                            style={{
                              flex: 1,
                              backgroundColor: "#F3F5F9",
                              borderRadius: 999,
                              paddingVertical: 9,
                              alignItems: "center",
                              flexDirection: "row",
                              justifyContent: "center",
                              gap: 4,
                            }}
                          >
                            <Upload size={12} color={colors.textPrimary} />
                            <Text style={{ fontSize: 11, fontWeight: "700", color: colors.textPrimary }}>
                              {feeScreenshot ? "Receipt Attached ✓" : "Attach Receipt"}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            disabled={isSubmittingFee}
                            onPress={async () => {
                              if (!feeRef.trim() || feeRef.trim().length < 2) {
                                showErrorToast("Reference Required", "Enter SMS transaction reference code.");
                                return;
                              }
                              setIsSubmittingFee(true);
                              try {
                                await submitPostingFee({
                                  productId: item.id,
                                  channel: feeChannel,
                                  bankTransactionReference: feeRef.trim(),
                                  screenshotUrl: feeScreenshot || undefined,
                                });
                                setPayingListingId(null);
                                setFeeRef("");
                                setFeeScreenshot(null);
                              } catch (err: any) {
                                showErrorToast("Submission Error", err?.message || "Failed to send fee proof.");
                              } finally {
                                setIsSubmittingFee(false);
                              }
                            }}
                            style={{
                              flex: 1,
                              backgroundColor: "#059669",
                              borderRadius: 999,
                              paddingVertical: 9,
                              alignItems: "center",
                              flexDirection: "row",
                              justifyContent: "center",
                              gap: 4,
                            }}
                          >
                            {isSubmittingFee ? (
                              <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                              <>
                                <Send size={12} color="#FFFFFF" />
                                <Text style={{ fontSize: 11, fontWeight: "800", color: "#FFFFFF" }}>
                                  Submit Proof
                                </Text>
                              </>
                            )}
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                )}

                {item.adminFeedback ? (
                  <View style={styles.dividerSection}>
                    <Text style={{ fontSize: 12, lineHeight: 17, color: colors.textSecondary }}>
                      <Text style={{ fontWeight: "800", color: isRejected ? "#EF4444" : "#059669" }}>
                        {language === "am" ? "የአድሚን መልስ: " : "Admin Feedback: "}
                      </Text>
                      {item.adminFeedback}
                    </Text>
                  </View>
                ) : null}
              </Animatable.View>
            );
          })
        )
      ) : filter === "exchanges" ? (
        visibleExchanges.length === 0 ? (
          <Animatable.View
            animation="fadeInUp"
            duration={500}
            style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Repeat size={44} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              {language === "am" ? "ምንም የልውውጥ ጥያቄ የለም" : "No swaps yet"}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {language === "am"
                ? "ማንኛውንም ዕቃ ከፍተው \"ልውውጥ\" ይንኩ።"
                : "Open any item and tap Exchange to propose a swap."}
            </Text>
            <TouchableOpacity
              onPress={() => setActiveTab("explore")}
              style={[styles.browseBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.browseBtnText}>{t.heroExploreBtn}</Text>
            </TouchableOpacity>
          </Animatable.View>
        ) : (
          visibleExchanges.map((ex, idx) => {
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
                        ? t.pendingAdminLabel
                        : isDone
                        ? (language === "am" ? "ልውውጥ ተጠናቋል" : "Swap Completed")
                        : isRejected
                        ? t.rejectedLabel
                        : `${t.approvedLiveLabel} (${ex.status})`}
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

                <View style={styles.dividerSection}>
                  <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                    <Text style={{ fontWeight: "700", color: colors.textPrimary }}>Swap Details: </Text>
                    Diff ETB {ex.cashDifference.toLocaleString()} &bull; {ex.campus}
                  </Text>
                </View>

                {ex.status === "PAYMENT_PENDING" && (
                  <View style={styles.dividerSection}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <Text style={{ fontSize: 12, fontWeight: "800", color: "#2563EB", flex: 1 }}>
                        Exchange Fee Due (TXSure)
                      </Text>
                      <TouchableOpacity
                        disabled={isSubmittingExFee}
                        onPress={async () => {
                          setIsSubmittingExFee(true);
                          try {
                            const res = await initiateExchangeFeeTxsure(ex.id);
                            if (res.checkoutUrl) {
                              await Linking.openURL(res.checkoutUrl);
                            }
                          } catch (err: any) {
                            showErrorToast("TXSure Error", err?.message || "Failed to launch TXSure checkout.");
                          } finally {
                            setIsSubmittingExFee(false);
                          }
                        }}
                        style={{
                          backgroundColor: "#2563EB",
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 999,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <ExternalLink size={11} color="#FFFFFF" />
                        <Text style={{ fontSize: 10, fontWeight: "800", color: "#FFFFFF" }}>
                          {isSubmittingExFee ? "Opening..." : "Pay via TXSure"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    {(platformSettings?.enabledPaymentProviders?.includes("MANUAL_RECEIPT") ?? true) && (
                      <TouchableOpacity
                        onPress={() => setPayingExchangeId(payingExchangeId === ex.id ? null : ex.id)}
                        style={{ marginTop: 6, alignSelf: "flex-start" }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: "700", color: colors.textSecondary }}>
                          {payingExchangeId === ex.id ? "Hide manual receipt form" : "Or submit manual SMS receipt"}
                        </Text>
                      </TouchableOpacity>
                    )}
                    {payingExchangeId === ex.id && (
                      <View style={{ marginTop: 8, gap: 6 }}>
                        <View style={{ flexDirection: "row", gap: 6 }}>
                          {(["TELEBIRR", "CBE_TRANSFER"] as const).map((ch) => (
                            <TouchableOpacity
                              key={ch}
                              onPress={() => setExFeeChannel(ch)}
                              style={{
                                flex: 1,
                                paddingVertical: 7,
                                borderRadius: 999,
                                alignItems: "center",
                                backgroundColor: exFeeChannel === ch ? "#EFF6FF" : "#F3F5F9",
                              }}
                            >
                              <Text style={{ fontSize: 10, fontWeight: "700", color: exFeeChannel === ch ? "#2563EB" : colors.textSecondary }}>
                                {ch === "TELEBIRR" ? "Telebirr" : "CBE"}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                        <TextInput
                          value={exFeeRef}
                          onChangeText={setExFeeRef}
                          placeholder="SMS Transaction Reference"
                          placeholderTextColor={colors.textMuted}
                          style={{
                            backgroundColor: "#F3F5F9",
                            color: colors.textPrimary,
                            borderRadius: 999,
                            paddingHorizontal: 14,
                            paddingVertical: 8,
                            fontSize: 11,
                          }}
                        />
                        <TouchableOpacity
                          disabled={isSubmittingExFee}
                          onPress={async () => {
                            if (!exFeeRef.trim()) return;
                            setIsSubmittingExFee(true);
                            try {
                              await submitExchangeFee({
                                exchangeId: ex.id,
                                channel: exFeeChannel,
                                bankTransactionReference: exFeeRef.trim(),
                              });
                              setPayingExchangeId(null);
                              setExFeeRef("");
                            } finally {
                              setIsSubmittingExFee(false);
                            }
                          }}
                          style={{ backgroundColor: "#2563EB", borderRadius: 999, paddingVertical: 9, alignItems: "center" }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: "800", color: "#FFFFFF" }}>
                            {isSubmittingExFee ? "Submitting..." : "Submit Exchange Fee Proof"}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}
              </Animatable.View>
            );
          })
        )
      ) : (
        /* Orders List + Incoming Seller P2P Orders */
        <>
          {displayOrders.length === 0 ? (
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
            displayOrders.map((order, idx) => {
          const isCompleted = order.status === "completed";
          const isRejected = order.status === "rejected";
          const orderRetentionLabel =
            isCompleted || isRejected ? formatDaysRemaining(order.decidedAt, language) : null;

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
                  <Text style={[styles.orderTime, { color: colors.textMuted }]}>
                    {order.createdAt}
                    {orderRetentionLabel ? ` • ${orderRetentionLabel}` : ""}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    isCompleted
                      ? { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" }
                      : isRejected
                      ? { backgroundColor: "#FEF2F2", borderColor: "#EF4444" }
                      : order.status === "payment_pending"
                      ? { backgroundColor: "#FEF3C7", borderColor: "#F59E0B" }
                      : { backgroundColor: colors.primaryLight, borderColor: colors.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      {
                        color: isCompleted
                          ? "#10B981"
                          : isRejected
                          ? "#EF4444"
                          : order.status === "payment_pending"
                          ? "#D97706"
                          : colors.primary,
                      },
                    ]}
                  >
                    {isCompleted
                      ? (language === "am" ? "ተጠናቋል" : "Completed")
                      : isRejected
                      ? t.rejectedLabel
                      : order.status === "payment_pending"
                      ? t.pendingAdminLabel
                      : (language === "am" ? "ለመፈተሽ ዝግጁ" : "Ready for Pickup")}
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
                  <Text style={[styles.sellerName, { color: colors.textSecondary }]}>
                    <Text style={{ fontWeight: "700" }}>{language === "am" ? "ሻጭ: " : "Seller: "}</Text>
                    {order.sellerName} &bull; {order.campusHub}
                  </Text>
                  <Text style={[styles.priceTag, { color: "#F97316" }]}>
                    ETB {order.totalAmount.toLocaleString()}
                  </Text>
                </View>
              </View>

              {/* Clean Paragraph / Bold Text Status & PIN Row (No nested subcards) */}
              {isCompleted ? (
                <View style={styles.dividerSection}>
                  <Text style={{ fontSize: 12, lineHeight: 17, color: colors.textSecondary }}>
                    <Text style={{ fontWeight: "800", color: "#059669" }}>
                      {language === "am" ? "ተጠናቋል: " : "Completed: "}
                    </Text>
                    {language === "am"
                      ? "ክፍያው ለሻጩ ተለቋል።"
                      : "Handover verified and payout released."}
                  </Text>
                </View>
              ) : isRejected ? (
                <View style={styles.dividerSection}>
                  <Text style={{ fontSize: 12, lineHeight: 17, color: colors.textSecondary }}>
                    <Text style={{ fontWeight: "800", color: "#EF4444" }}>
                      {t.paymentRejectedTitle}:{" "}
                    </Text>
                    {order.rejectionReason ||
                      (language === "am"
                        ? "የክፍያ ማስረጃዎ በአድሚን አልተቀበለም።"
                        : "Admin declined the submitted payment receipt.")}
                  </Text>
                </View>
              ) : order.status === "payment_pending" ? (
                <View style={styles.dividerSection}>
                  <Text style={{ fontSize: 12, lineHeight: 17, color: colors.textSecondary }}>
                    <Text style={{ fontWeight: "800", color: "#D97706" }}>
                      {t.pinLockedTitle}:{" "}
                    </Text>
                    {t.pinLockedDesc}
                  </Text>
                  {order.gatewayProvider === "TXSURE" && order.gatewayCheckoutUrl && (
                    <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                      {order.gatewayPaymentStatus === "PENDING" && (
                        <TouchableOpacity
                          onPress={() => Linking.openURL(order.gatewayCheckoutUrl!)}
                          style={{
                            flex: 1,
                            backgroundColor: "#059669",
                            borderRadius: 999,
                            paddingVertical: 8,
                            alignItems: "center",
                            flexDirection: "row",
                            justifyContent: "center",
                            gap: 4,
                          }}
                        >
                          <ExternalLink size={12} color="#FFFFFF" />
                          <Text style={{ fontSize: 11, fontWeight: "800", color: "#FFFFFF" }}>
                            Open TXSure
                          </Text>
                        </TouchableOpacity>
                      )}
                      {order.gatewayPaymentId && (
                        <TouchableOpacity
                          onPress={async () => {
                            try {
                              const res = await syncTxsurePayment({
                                paymentId: order.gatewayPaymentId!,
                              });
                              showInfoToast("TXSure Status", `Status: ${res?.txsureStatus || res?.localStatus}`);
                            } catch (err: any) {
                              showErrorToast("Sync Failed", err?.message || "Could not sync TXSure status.");
                            }
                          }}
                          style={{
                            flex: 1,
                            backgroundColor: "#F3F5F9",
                            borderRadius: 999,
                            paddingVertical: 8,
                            alignItems: "center",
                            flexDirection: "row",
                            justifyContent: "center",
                            gap: 4,
                          }}
                        >
                          <RefreshCw size={12} color={colors.textPrimary} />
                          <Text style={{ fontSize: 11, fontWeight: "700", color: colors.textPrimary }}>
                            Sync Status
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              ) : (
                <View style={styles.dividerSection}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                    <Text style={{ fontSize: 12, fontWeight: "800", color: "#F97316" }}>
                      {t.secretPinTitle}:{" "}
                      <Text style={{ fontSize: 18, fontWeight: "900", color: colors.textPrimary, letterSpacing: 4 }}>
                        {order.secretPin}
                      </Text>
                    </Text>
                    <Text style={{ fontSize: 10, fontWeight: "700", color: "#059669" }}>
                      {language === "am" ? "የተረጋገጠ" : "Active • 48h"}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11, lineHeight: 16, color: colors.textSecondary }}>
                    {t.secretPinNotice}
                  </Text>
                </View>
              )}

              {/* Action Buttons: Only active when not Completed/Rejected */}
              {!isCompleted && !isRejected && (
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
                        { backgroundColor: "#E2E8F0", opacity: 0.7 },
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

          {filter === "active" && sellerOrders.length > 0 && (
            <View style={{ marginTop: 12 }}>
              <Text style={{ fontSize: 12, fontWeight: "800", color: colors.textSecondary, marginBottom: 8 }}>
                INCOMING P2P SALES ({sellerOrders.length})
              </Text>
              {sellerOrders.map((so: any) => (
                <View
                  key={so.id}
                  style={[styles.orderCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={styles.orderTopRow}>
                    <Text style={[styles.orderNumber, { color: colors.textPrimary }]}>{so.orderNumber}</Text>
                    <Text style={{ fontSize: 11, fontWeight: "800", color: "#059669" }}>{so.status}</Text>
                  </View>
                  <Text style={[styles.productTitle, { color: colors.textPrimary }]}>
                    {so.product?.title || "Item"} — ETB {Number(so.itemValue || 0).toLocaleString()}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                    <Text style={{ fontWeight: "700" }}>Buyer: </Text>
                    {so.buyer?.profile?.fullName || so.buyer?.name || "Student Buyer"}
                  </Text>
                  {!so.sellerHandoverConfirmed && so.status === "PAYMENT_VERIFIED" && (
                    <TouchableOpacity
                      onPress={() => confirmSellerHandover(so.id)}
                      style={{
                        marginTop: 10,
                        backgroundColor: "#059669",
                        borderRadius: 999,
                        paddingVertical: 10,
                        alignItems: "center",
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "800", color: "#FFFFFF" }}>
                        Confirm Item Handover
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          )}
        </>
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
    borderRadius: 999,
    padding: 4,
    marginBottom: 16,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: "center",
    borderRadius: 999,
  },
  dividerSection: {
    borderTopWidth: 1,
    borderTopColor: "#EEF1F6",
    paddingTop: 10,
    marginTop: 10,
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
    borderRadius: 999,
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
