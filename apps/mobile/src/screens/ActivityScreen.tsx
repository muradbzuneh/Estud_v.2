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
  Modal,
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
  Trash2,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { showSuccessToast, showInfoToast, showErrorToast } from "../utils/toast";
import { pickImageFromDevice } from "../utils/imagePicker";
import { raiseDisputeMobile, listTradeMessagesMobile, sendTradeMessageMobile } from "../utils/api";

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
    deleteMyListing,
    clearNonPendingListings,
    deleteMyOrder,
    clearNonPendingOrders,
    refreshLiveOrders,
    deleteMyExchange,
    clearNonPendingExchanges,
    setActiveTab,
    colors,
    t,
    language,
  } = useApp();
  const [filter, setFilter] = useState<"active" | "listings" | "exchanges" | "completed">("active");
  const [showAllOrders, setShowAllOrders] = useState(false);
  const [showAllListings, setShowAllListings] = useState(false);
  const [showAllExchanges, setShowAllExchanges] = useState(false);
  const [showAllSellerOrders, setShowAllSellerOrders] = useState(false);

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

  // Preserve full customer history (never auto-hide rejected, pending, or completed items)
  const visibleListings = myListings;
  const visibleExchanges = exchanges;
  const activeOrders = orders.filter((o) => o.status !== "completed" && o.status !== "rejected");
  const completedOrders = orders.filter((o) => o.status === "completed" || o.status === "rejected");
  const displayOrders = filter === "active" ? activeOrders : completedOrders;

  const displayedListings = showAllListings ? visibleListings : visibleListings.slice(0, 3);
  const displayedExchanges = showAllExchanges ? visibleExchanges : visibleExchanges.slice(0, 3);
  const displayedOrdersList = showAllOrders ? displayOrders : displayOrders.slice(0, 3);
  const displayedSellerOrders = showAllSellerOrders ? sellerOrders : sellerOrders.slice(0, 3);

  const isListingDeletable = (status?: string) =>
    !["DRAFT", "PENDING_VALUATION", "VALUED", "ACCEPTED_AWAITING_FEE", "FEE_SUBMITTED"].includes(
      status || ""
    );
  const isExchangeDeletable = (status?: string) =>
    ["REJECTED", "CANCELLED", "COMPLETED", "HANDOVER_COMPLETED"].includes(status || "");
  const isSellerOrderDeletable = (so: any) =>
    ["COMPLETED", "DELIVERED", "SELLER_REJECTED", "CANCELLED", "REFUNDED"].includes(so?.status) ||
    so?.payments?.[0]?.status === "REJECTED";

  const deletableListingsCount = visibleListings.filter((l) => isListingDeletable(l.status)).length;
  const deletableExchangesCount = visibleExchanges.filter((e) => isExchangeDeletable(e.status)).length;
  const deletableOrdersCount = displayOrders.filter(
    (o) => o.status === "completed" || o.status === "rejected"
  ).length;
  const deletableSellerOrdersCount = sellerOrders.filter(isSellerOrderDeletable).length;

  const handleConfirmInspection = (orderId: string, _orderNumber: string, handoverPin?: string) => {
    completeOrder(orderId, handoverPin);
  };

  const [disputeTarget, setDisputeTarget] = useState<{ orderId: string; orderNumber: string } | null>(null);
  const [disputeReason, setDisputeReason] = useState<"DAMAGED_ITEM" | "WRONG_ITEM" | "UNDELIVERED" | "FRAUD_SUSPECTED" | "OTHER">("DAMAGED_ITEM");
  const [disputeDescription, setDisputeDescription] = useState("");
  const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);

  const [chatTarget, setChatTarget] = useState<{ orderId?: string; exchangeId?: string; label: string } | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isSendingChat, setIsSendingChat] = useState(false);

  const openMeetupChat = async (target: { orderId?: string; exchangeId?: string; label: string }) => {
    setChatTarget(target);
    const msgs = await listTradeMessagesMobile({ orderId: target.orderId, exchangeId: target.exchangeId });
    setChatMessages(msgs);
  };

  const handleSendChat = async () => {
    if (!chatTarget || !chatInput.trim()) return;
    setIsSendingChat(true);
    try {
      await sendTradeMessageMobile({
        orderId: chatTarget.orderId,
        exchangeId: chatTarget.exchangeId,
        body: chatInput.trim(),
      });
      setChatInput("");
      const msgs = await listTradeMessagesMobile({ orderId: chatTarget.orderId, exchangeId: chatTarget.exchangeId });
      setChatMessages(msgs);
    } catch (err: any) {
      showErrorToast("Chat Error", err?.message || "Could not send message.");
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleDispute = (orderId: string, orderNumber: string) => {
    setDisputeTarget({ orderId, orderNumber });
    setDisputeDescription("");
  };

  const handleSubmitDispute = async () => {
    if (!disputeTarget || disputeDescription.trim().length < 10) {
      showErrorToast("Details Required", "Please describe the issue (at least 10 characters).");
      return;
    }
    setIsSubmittingDispute(true);
    try {
      await raiseDisputeMobile({
        orderId: disputeTarget.orderId,
        reason: disputeReason,
        description: disputeDescription.trim(),
      });
      showSuccessToast("Dispute Opened", `Dispute submitted for ${disputeTarget.orderNumber}. Escrow is paused.`);
      setDisputeTarget(null);
      setDisputeDescription("");
      await refreshLiveOrders();
    } catch (err: any) {
      showErrorToast("Dispute Failed", err?.message || "Could not open dispute.");
    } finally {
      setIsSubmittingDispute(false);
    }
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
          <>
            {deletableListingsCount > 0 && (
              <View style={styles.clearBarRow}>
                <Text style={[styles.clearBarHint, { color: colors.textMuted }]}>
                  {visibleListings.length} total &bull; {deletableListingsCount} removable
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    clearNonPendingListings().catch((err: any) =>
                      showErrorToast("Clear Failed", err?.message || "Could not clear listings.")
                    )
                  }
                  style={styles.clearAllBtn}
                >
                  <Trash2 size={12} color="#EF4444" />
                  <Text style={styles.clearAllBtnText}>
                    {language === "am"
                      ? `ያልተጠበቁትን አጥፋ (${deletableListingsCount})`
                      : `Clear History (${deletableListingsCount})`}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
            {displayedListings.map((item, idx) => {
              const isApproved = item.status === "APPROVED";
              const isRejected = item.status === "REJECTED" || item.status === "ARCHIVED";
              const isAwaitingFee = item.status === "ACCEPTED_AWAITING_FEE";
              const isFeeSubmitted = item.status === "FEE_SUBMITTED";
              const feeDue = Number(item.postingFeeAmount ?? 0);
              const isPayOpen = payingListingId === item.id;
              const isPaidViaTxsure = Boolean(item.postingFeePaid);
              const needsTxsurePayment =
                (item.status === "PENDING_VALUATION" || isFeeSubmitted) &&
                !isPaidViaTxsure &&
                feeDue > 0 &&
                Boolean(item.gatewayCheckoutUrl || item.gatewayPaymentId);
              const shortCampus = (item.location || "KIOT Campus").split("(")[0].trim();
              const isGenericAcceptedNote =
                isAwaitingFee &&
                Boolean(item.adminFeedback?.toLowerCase().includes("accepted online"));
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
                          : isFeeSubmitted || isPaidViaTxsure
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
                              : isFeeSubmitted || isPaidViaTxsure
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
                          ? "Awaiting Fee"
                          : isPaidViaTxsure
                          ? "Fee Paid • In Review"
                          : isFeeSubmitted
                          ? "Confirming Payment"
                          : t.pendingAdminLabel}
                      </Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Text numberOfLines={1} style={[styles.orderTime, { color: colors.textMuted }]}>
                        {shortCampus}
                      </Text>
                      {isListingDeletable(item.status) && (
                        <TouchableOpacity
                          onPress={() =>
                            deleteMyListing(item.id).catch((err: any) =>
                              showErrorToast("Delete Failed", err?.message || "Could not delete listing.")
                            )
                          }
                          style={styles.singleDeleteBtn}
                        >
                          <Trash2 size={13} color="#EF4444" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>

                  <View style={styles.productRow}>
                    <Image source={{ uri: item.imageUrl }} style={styles.productThumb} />
                    <View style={styles.productInfo}>
                      <Text numberOfLines={1} style={[styles.productTitle, { color: colors.textPrimary }]}>
                        {item.title}
                      </Text>
                      <Text style={[styles.priceTag, { color: colors.primary }]}>
                        ETB {item.price.toLocaleString()}
                      </Text>
                    </View>
                  </View>

                  {needsTxsurePayment && (
                    <View style={styles.dividerSection}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 17, marginBottom: 8 }}>
                        <Text style={{ fontWeight: "800", color: "#059669" }}>
                          One-Time Listing Fee (ETB {feeDue.toFixed(2)}):{" "}
                        </Text>
                        Complete your payment via TXSure so Admin can publish your item right after review.
                      </Text>
                      <View style={{ flexDirection: "row", gap: 8 }}>
                        {item.gatewayCheckoutUrl && (
                          <TouchableOpacity
                            onPress={() => Linking.openURL(item.gatewayCheckoutUrl!)}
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
                              Pay on TXSure
                            </Text>
                          </TouchableOpacity>
                        )}
                        {item.gatewayPaymentId && (
                          <TouchableOpacity
                            onPress={async () => {
                              try {
                                const res = await syncTxsurePayment({ paymentId: item.gatewayPaymentId! });
                                showInfoToast("Payment Status", `Status: ${res?.txsureStatus || res?.localStatus}`);
                              } catch (err: any) {
                                showErrorToast("Sync Failed", err?.message || "Could not check payment status.");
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
                    </View>
                  )}

                {isAwaitingFee && (
                  <View style={styles.dividerSection}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                      <Text style={{ fontSize: 12, fontWeight: "800", color: colors.textPrimary }}>
                        Posting Fee: <Text style={{ color: "#059669" }}>ETB {feeDue.toFixed(2)}</Text>
                      </Text>
                      <Text style={{ fontSize: 10.5, color: colors.textMuted }}>
                        Required to publish live
                      </Text>
                    </View>

                    <View style={{ flexDirection: "row", gap: 8 }}>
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
                          flex: 1.25,
                          backgroundColor: "#059669",
                          paddingHorizontal: 10,
                          paddingVertical: 9,
                          borderRadius: 999,
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 5,
                        }}
                      >
                        <ShieldCheck size={13} color="#FFFFFF" />
                        <Text style={{ fontSize: 11, fontWeight: "800", color: "#FFFFFF" }}>
                          {isSubmittingFee ? "Opening..." : "TXSure (Recommended)"}
                        </Text>
                      </TouchableOpacity>

                      {(platformSettings?.enabledPaymentProviders?.includes("MANUAL_RECEIPT") ?? true) && (
                        <TouchableOpacity
                          onPress={() => {
                            setPayingListingId(isPayOpen ? null : item.id);
                            setFeeRef("");
                            setFeeScreenshot(null);
                          }}
                          style={{
                            flex: 1,
                            backgroundColor: isPayOpen ? "#FFF7ED" : "#F3F5F9",
                            borderWidth: 1,
                            borderColor: isPayOpen ? colors.primary : colors.border,
                            paddingHorizontal: 10,
                            paddingVertical: 9,
                            borderRadius: 999,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: "700", color: isPayOpen ? colors.primary : colors.textPrimary }}>
                            {isPayOpen ? "Close Manual" : "Manual Transfer"}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>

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

                        <Text style={{ fontSize: 11, color: colors.textSecondary, paddingHorizontal: 4 }}>
                          Transfer to{" "}
                          <Text style={{ fontWeight: "800", color: colors.textPrimary }}>
                            {feeChannel === "TELEBIRR"
                              ? platformSettings?.telebirrAccount || "+251911002233"
                              : platformSettings?.cbeAccount || "1000234567891"}
                          </Text>
                        </Text>

                        <TextInput
                          value={feeRef}
                          onChangeText={setFeeRef}
                          placeholder="Transfer Reference Code (e.g. 7GA829104)"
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
                                showErrorToast("Reference Required", "Enter transfer reference code.");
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

                {item.adminFeedback && !isGenericAcceptedNote ? (
                  <View style={styles.dividerSection}>
                    <Text style={{ fontSize: 11.5, lineHeight: 16, color: colors.textSecondary }}>
                      <Text style={{ fontWeight: "800", color: isRejected ? "#EF4444" : "#059669" }}>
                        {language === "am" ? "የአድሚን መልስ: " : "Note: "}
                      </Text>
                      {item.adminFeedback}
                    </Text>
                  </View>
                ) : null}
              </Animatable.View>
              );
            })}
            {visibleListings.length > 3 && (
              <TouchableOpacity
                onPress={() => setShowAllListings((prev) => !prev)}
                style={[styles.viewMoreBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Text style={[styles.viewMoreBtnText, { color: colors.primary }]}>
                  {showAllListings
                    ? language === "am"
                      ? "ትንሽ አሳይ"
                      : "View Less"
                    : language === "am"
                    ? `ተጨማሪ አሳይ (${visibleListings.length - 3})`
                    : `View More (${visibleListings.length - 3} older)`}
                </Text>
              </TouchableOpacity>
            )}
          </>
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
          <>
            {deletableExchangesCount > 0 && (
              <TouchableOpacity
                onPress={() =>
                  clearNonPendingExchanges().catch((err: any) =>
                    showErrorToast("Clear Failed", err?.message || "Could not clear swaps.")
                  )
                }
                style={styles.clearAllBtn}
              >
                <Trash2 size={13} color="#EF4444" />
                <Text style={styles.clearAllBtnText}>
                  {language === "am"
                    ? `የተጠናቀቁ እና የተመለሱትን አጥፋ (${deletableExchangesCount})`
                    : `Clear Done & Rejected (${deletableExchangesCount})`}
                </Text>
              </TouchableOpacity>
            )}
            {displayedExchanges.map((ex, idx) => {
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
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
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
                    {isExchangeDeletable(ex.status) && (
                      <TouchableOpacity
                        onPress={() =>
                          deleteMyExchange(ex.id).catch((err: any) =>
                            showErrorToast("Delete Failed", err?.message || "Could not delete swap.")
                          )
                        }
                        style={styles.singleDeleteBtn}
                      >
                        <Trash2 size={13} color="#EF4444" />
                      </TouchableOpacity>
                    )}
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
                    <Text style={{ fontSize: 11.5, fontWeight: "800", color: colors.textPrimary, marginBottom: 8 }}>
                      Exchange Fee Payment
                    </Text>
                    <View style={{ flexDirection: "row", gap: 8 }}>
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
                          flex: 1.25,
                          backgroundColor: "#2563EB",
                          paddingHorizontal: 10,
                          paddingVertical: 9,
                          borderRadius: 999,
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 5,
                        }}
                      >
                        <ShieldCheck size={12} color="#FFFFFF" />
                        <Text style={{ fontSize: 10.5, fontWeight: "800", color: "#FFFFFF" }}>
                          {isSubmittingExFee ? "Opening..." : "TXSure (Recommended)"}
                        </Text>
                      </TouchableOpacity>
                      {(platformSettings?.enabledPaymentProviders?.includes("MANUAL_RECEIPT") ?? true) && (
                        <TouchableOpacity
                          onPress={() => setPayingExchangeId(payingExchangeId === ex.id ? null : ex.id)}
                          style={{
                            flex: 1,
                            backgroundColor: payingExchangeId === ex.id ? "#EFF6FF" : "#F3F5F9",
                            borderWidth: 1,
                            borderColor: payingExchangeId === ex.id ? "#2563EB" : colors.border,
                            paddingHorizontal: 10,
                            paddingVertical: 9,
                            borderRadius: 999,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Text style={{ fontSize: 10.5, fontWeight: "700", color: payingExchangeId === ex.id ? "#2563EB" : colors.textPrimary }}>
                            {payingExchangeId === ex.id ? "Close Manual" : "Manual Transfer"}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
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
            })}
            {visibleExchanges.length > 3 && (
              <TouchableOpacity
                onPress={() => setShowAllExchanges((prev) => !prev)}
                style={[styles.viewMoreBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Text style={[styles.viewMoreBtnText, { color: "#2563EB" }]}>
                  {showAllExchanges
                    ? language === "am"
                      ? "ትንሽ አሳይ"
                      : "View Less"
                    : language === "am"
                    ? `ተጨማሪ አሳይ (${visibleExchanges.length - 3})`
                    : `View More (${visibleExchanges.length - 3} older)`}
                </Text>
              </TouchableOpacity>
            )}
          </>
        )
      ) : (
        /* Orders List + Incoming Seller Orders */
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
                  ? "በካምፓስ ዕቃዎችን በገዢ ጥበቃ ለመግዛት መነሻ ወይም አስስ ገጽን ይመልከቱ።"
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
            <>
              {deletableOrdersCount > 0 && (
                <TouchableOpacity
                  onPress={() =>
                    clearNonPendingOrders("BUYER").catch((err: any) =>
                      showErrorToast("Clear Failed", err?.message || "Could not clear orders.")
                    )
                  }
                  style={styles.clearAllBtn}
                >
                  <Trash2 size={13} color="#EF4444" />
                  <Text style={styles.clearAllBtnText}>
                    {language === "am"
                      ? `የተጠናቀቁ እና የተመለሱትን አጥፋ (${deletableOrdersCount})`
                      : `Clear Done & Rejected (${deletableOrdersCount})`}
                  </Text>
                </TouchableOpacity>
              )}
              {displayedOrdersList.map((order, idx) => {
            const isCompleted = order.status === "completed";
            const isRejected = order.status === "rejected";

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
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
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
                    {(isCompleted || isRejected) && (
                      <TouchableOpacity
                        onPress={() =>
                          deleteMyOrder(order.id, "BUYER").catch((err: any) =>
                            showErrorToast("Delete Failed", err?.message || "Could not delete order.")
                          )
                        }
                        style={styles.singleDeleteBtn}
                      >
                        <Trash2 size={13} color="#EF4444" />
                      </TouchableOpacity>
                    )}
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
                      onPress={() => handleConfirmInspection(order.id, order.orderNumber, order.secretPin)}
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
                    onPress={() => handleDispute(order.id, order.orderNumber)}
                    style={styles.disputeBtn}
                  >
                    <AlertTriangle size={13} color="#EF4444" />
                    <Text style={styles.disputeBtnText}>{t.btnReportIssue}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openMeetupChat({ orderId: order.id, label: order.orderNumber })}
                    style={[styles.disputeBtn, { borderColor: "#BFDBFE", backgroundColor: "#EFF6FF" }]}
                  >
                    <Text style={[styles.disputeBtnText, { color: "#1D4ED8" }]}>Chat</Text>
                  </TouchableOpacity>
                </View>
              )}
              </Animatable.View>
              );
            })}
              {displayOrders.length > 3 && (
                <TouchableOpacity
                  onPress={() => setShowAllOrders((prev) => !prev)}
                  style={[styles.viewMoreBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Text style={[styles.viewMoreBtnText, { color: colors.primary }]}>
                    {showAllOrders
                      ? language === "am"
                        ? "ትንሽ አሳይ"
                        : "View Less"
                      : language === "am"
                      ? `ተጨማሪ አሳይ (${displayOrders.length - 3})`
                      : `View More (${displayOrders.length - 3} older)`}
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}

          {filter === "active" && sellerOrders.length > 0 && (
            <View style={{ marginTop: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: "800", color: colors.textSecondary }}>
                  INCOMING SALES ({sellerOrders.length})
                </Text>
                {deletableSellerOrdersCount > 0 && (
                  <TouchableOpacity
                    onPress={() =>
                      clearNonPendingOrders("SELLER").catch((err: any) =>
                        showErrorToast("Clear Failed", err?.message || "Could not clear sales.")
                      )
                    }
                    style={[styles.clearAllBtn, { marginBottom: 0, paddingVertical: 5, paddingHorizontal: 10 }]}
                  >
                    <Trash2 size={12} color="#EF4444" />
                    <Text style={[styles.clearAllBtnText, { fontSize: 10 }]}>
                      Clear ({deletableSellerOrdersCount})
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
              {displayedSellerOrders.map((so: any) => (
                <View
                  key={so.id}
                  style={[styles.orderCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={styles.orderTopRow}>
                    <Text style={[styles.orderNumber, { color: colors.textPrimary }]}>{so.orderNumber}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: "800", color: "#059669" }}>{so.status}</Text>
                      {isSellerOrderDeletable(so) && (
                        <TouchableOpacity
                          onPress={() =>
                            deleteMyOrder(so.id, "SELLER").catch((err: any) =>
                              showErrorToast("Delete Failed", err?.message || "Could not delete sale.")
                            )
                          }
                          style={styles.singleDeleteBtn}
                        >
                          <Trash2 size={13} color="#EF4444" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                  <Text style={[styles.productTitle, { color: colors.textPrimary }]}>
                    {so.product?.title || "Item"} — ETB {Number(so.itemValue || 0).toLocaleString()}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                    <Text style={{ fontWeight: "700" }}>Buyer: </Text>
                    {so.buyer?.profile?.fullName || so.buyer?.name || "Student Buyer"}
                  </Text>
                  {!so.sellerHandoverConfirmed &&
                    (so.status === "PAYMENT_VERIFIED" ||
                      so.status === "IN_DELIVERY" ||
                      so.status === "DELIVERED") && (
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
              {sellerOrders.length > 3 && (
                <TouchableOpacity
                  onPress={() => setShowAllSellerOrders((prev) => !prev)}
                  style={[styles.viewMoreBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Text style={[styles.viewMoreBtnText, { color: colors.primary }]}>
                    {showAllSellerOrders
                      ? language === "am"
                        ? "ትንሽ አሳይ"
                        : "View Less"
                      : language === "am"
                      ? `ተጨማሪ አሳይ (${sellerOrders.length - 3})`
                      : `View More (${sellerOrders.length - 3} older)`}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </>
      )}

      <Modal
        visible={Boolean(disputeTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setDisputeTarget(null)}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(15,23,42,0.55)", justifyContent: "center", padding: 20 }}>
          <View style={{ backgroundColor: colors.card, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: colors.textPrimary, marginBottom: 4 }}>
              {language === "am" ? "ችግር ሪፖርት ያድርጉ" : "Report Order Issue"}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 12 }}>
              Order {disputeTarget?.orderNumber} • Escrow payout will be paused during review.
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
              {(["DAMAGED_ITEM", "WRONG_ITEM", "UNDELIVERED", "FRAUD_SUSPECTED", "OTHER"] as const).map((r) => (
                <TouchableOpacity
                  key={r}
                  onPress={() => setDisputeReason(r)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: disputeReason === r ? colors.primary : colors.background,
                    borderWidth: 1,
                    borderColor: disputeReason === r ? colors.primary : colors.border,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: "700", color: disputeReason === r ? "#FFF" : colors.textSecondary }}>
                    {r.replace("_", " ")}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              value={disputeDescription}
              onChangeText={setDisputeDescription}
              placeholder="Describe what happened (min 10 chars)..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={3}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 12,
                padding: 10,
                color: colors.textPrimary,
                minHeight: 80,
                textAlignVertical: "top",
                marginBottom: 14,
              }}
            />
            <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10 }}>
              <TouchableOpacity
                onPress={() => setDisputeTarget(null)}
                style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: colors.background }}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: colors.textSecondary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSubmitDispute}
                disabled={isSubmittingDispute}
                style={{ paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: "#EF4444", opacity: isSubmittingDispute ? 0.6 : 1 }}
              >
                <Text style={{ fontSize: 12, fontWeight: "800", color: "#FFF" }}>
                  {isSubmittingDispute ? "Submitting..." : "Submit Dispute"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(chatTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setChatTarget(null)}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(15,23,42,0.55)", justifyContent: "center", padding: 20 }}>
          <View style={{ backgroundColor: colors.card, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: colors.border, maxHeight: "75%" }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <Text style={{ fontSize: 15, fontWeight: "800", color: colors.textPrimary }}>
                Meetup Chat ({chatTarget?.label})
              </Text>
              <TouchableOpacity onPress={() => setChatTarget(null)}>
                <Text style={{ fontSize: 12, fontWeight: "700", color: colors.primary }}>Close</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 240, marginBottom: 12 }}>
              {chatMessages.length === 0 ? (
                <Text style={{ fontSize: 12, color: colors.textMuted, textAlign: "center", paddingVertical: 20 }}>
                  No messages yet. Coordinate a campus meetup spot!
                </Text>
              ) : (
                chatMessages.map((m: any) => (
                  <View
                    key={m.id}
                    style={{
                      alignSelf: m.isMe ? "flex-end" : "flex-start",
                      backgroundColor: m.isMe ? colors.primary : colors.background,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 14,
                      marginBottom: 6,
                      maxWidth: "85%",
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: "700", color: m.isMe ? "#FFFFFFCC" : colors.textMuted }}>
                      {m.isMe ? "You" : m.senderName}
                    </Text>
                    <Text style={{ fontSize: 12, color: m.isMe ? "#FFFFFF" : colors.textPrimary }}>
                      {m.body}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TextInput
                value={chatInput}
                onChangeText={setChatInput}
                placeholder="Suggest campus gate or library..."
                placeholderTextColor={colors.textMuted}
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 999,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  color: colors.textPrimary,
                  fontSize: 12,
                }}
              />
              <TouchableOpacity
                onPress={handleSendChat}
                disabled={isSendingChat}
                style={{ backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 16, justifyContent: "center" }}
              >
                <Text style={{ color: "#FFF", fontSize: 12, fontWeight: "800" }}>Send</Text>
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
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1.5,
  },
  orderTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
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
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
  productThumb: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: "#F3F5F9",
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
  viewMoreBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    marginBottom: 14,
  },
  viewMoreBtnText: {
    fontSize: 12,
    fontWeight: "800",
  },
  clearBarRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  clearBarHint: {
    fontSize: 11,
    fontWeight: "600",
  },
  clearAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    gap: 6,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearAllBtnText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#EF4444",
  },
  singleDeleteBtn: {
    padding: 5,
    borderRadius: 999,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
});
