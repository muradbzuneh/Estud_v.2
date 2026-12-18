import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  ScrollView,
  TextInput,
  Linking,
  ActivityIndicator,
  Switch,
  Platform,
  Share,
} from "react-native";
import * as Animatable from "react-native-animatable";
import { uploadImageToCloudinaryMobile } from "../utils/api";
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Building2,
  Bike,
  Star,
  MapPin,
  Clock,
  ArrowRight,
  ArrowLeft,
  Copy,
  Check,
  Navigation,
  Upload,
  Camera,
  Heart,
  ChevronRight,
  Info,
  Repeat,
  Phone,
  MessageCircle,
  ExternalLink,
  RefreshCw,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { showErrorToast, showSuccessToast, showInfoToast } from "../utils/toast";
import { pickImageFromDevice, takePhotoWithCamera } from "../utils/imagePicker";
import { TelebirrLogo, CbeLogo } from "./PaymentLogos";
import { InAppCampusMap } from "./InAppCampusMap";

export function MobileProductDetailModal() {
  const {
    selectedProduct,
    setSelectedProduct,
    products,
    createOrder,
    initiateTxsureEscrowOrder,
    syncTxsurePayment,
    proposeExchange,
    myListings,
    currentCampus,
    platformSettings,
    setActiveTab,
    colors,
    language,
    isAuthenticated,
    setAuthModalVisible,
    favorites,
    toggleFavorite,
  } = useApp();

  const [viewMode, setViewMode] = useState<"detail" | "checkout" | "exchange">("detail");
  const [paymentMethod, setPaymentMethod] = useState<"txsure" | "telebirr" | "cbe">("telebirr");
  const isManualTransfer = paymentMethod === "telebirr" || paymentMethod === "cbe";
  const [isInitiatingTxsure, setIsInitiatingTxsure] = useState(false);
  const [isSyncingTxsure, setIsSyncingTxsure] = useState(false);
  const [txsureSessionInfo, setTxsureSessionInfo] = useState<{
    checkoutUrl: string;
    orderNumber: string;
    txsureReference?: string;
    paymentId?: string;
  } | null>(null);
  const [transactionRef, setTransactionRef] = useState("");
  const [screenshotProof, setScreenshotProof] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);
  const [confirmedScreenshot, setConfirmedScreenshot] = useState<string | null>(null);
  const [isCheckoutSubmitted, setIsCheckoutSubmitted] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [showInAppMap, setShowInAppMap] = useState(false);

  // Barter Exchange Proposal state
  const [selectedOfferedListingId, setSelectedOfferedListingId] = useState<string | null>(null);
  const [offerTitle, setOfferTitle] = useState("");
  const [offerValue, setOfferValue] = useState("");
  const [offerCondition, setOfferCondition] = useState<"NEW" | "LIKE_NEW" | "GOOD" | "FAIR">("GOOD");
  const [offerImage, setOfferImage] = useState<string | null>(null);
  const [offerNotes, setOfferNotes] = useState("");
  const [isSubmittingExchange, setIsSubmittingExchange] = useState(false);
  const [exchangeSubmittedDone, setExchangeSubmittedDone] = useState(false);

  if (!selectedProduct) return null;

  const itemPrice = selectedProduct.price;
  const escrowFeeType = platformSettings?.escrowFeeType === "FIXED" ? "FIXED" : "PERCENTAGE";
  const escrowFeeVal = Number(platformSettings?.escrowFeeValue ?? 0);
  const escrowFee =
    escrowFeeType === "FIXED"
      ? Number(escrowFeeVal.toFixed(2))
      : Number(((itemPrice * escrowFeeVal) / 100).toFixed(2));
  const totalAmount = Number((itemPrice + escrowFee).toFixed(2));
  const isFav = !!favorites[selectedProduct.id];

  const suggestedProducts = (products || [])
    .filter((p) => p.id !== selectedProduct.id)
    .sort((a, b) => {
      const aMatch = a.category === selectedProduct.category ? 1 : 0;
      const bMatch = b.category === selectedProduct.category ? 1 : 0;
      return bMatch - aMatch;
    })
    .slice(0, 6);

  const handleClose = () => {
    setIsCheckoutSubmitted(false);
    setConfirmedRef(null);
    setConfirmedScreenshot(null);
    setTxsureSessionInfo(null);
    setPaymentMethod("telebirr");
    setScreenshotProof(null);
    setTransactionRef("");
    setSelectedOfferedListingId(null);
    setOfferTitle("");
    setOfferValue("");
    setOfferImage(null);
    setOfferNotes("");
    setExchangeSubmittedDone(false);
    setViewMode("detail");
    setSelectedProduct(null);
  };

  const handleOpenExchange = () => {
    if (!isAuthenticated) {
      showErrorToast(
        language === "am" ? "መግባት ያስፈልጋል" : "Sign In Required",
        "Please sign in to propose an item swap."
      );
      setAuthModalVisible(true);
      return;
    }
    setExchangeSubmittedDone(false);
    setViewMode("exchange");
  };

  const handleSubmitExchange = async () => {
    if (!selectedOfferedListingId && (!offerTitle.trim() || Number(offerValue) <= 0)) {
      showErrorToast(
        language === "am" ? "የልውውጥ መረጃ ይጎድላል" : "Exchange Item Required",
        "Select one of your listings or enter your trade item title and estimated ETB value."
      );
      return;
    }

    setIsSubmittingExchange(true);
    try {
      let uploadedOfferImage = offerImage || undefined;
      if (uploadedOfferImage && (uploadedOfferImage.startsWith("file:") || uploadedOfferImage.startsWith("content:") || uploadedOfferImage.startsWith("data:"))) {
        uploadedOfferImage = await uploadImageToCloudinaryMobile(uploadedOfferImage, "products");
      }

      await proposeExchange({
        requestedProductId: selectedProduct.id,
        offeredProductId: selectedOfferedListingId || undefined,
        offeredItemTitle: selectedOfferedListingId ? undefined : offerTitle.trim(),
        offeredItemCondition: offerCondition,
        offeredItemEstimatedValue: selectedOfferedListingId
          ? undefined
          : Number(offerValue) || 1000,
        offeredItemImageUrl: uploadedOfferImage,
        campus: currentCampus,
        notes: offerNotes.trim() || undefined,
      });
      setExchangeSubmittedDone(true);
    } catch (err: any) {
      showErrorToast("Exchange Error", err?.message || "Could not submit exchange proposal.");
    } finally {
      setIsSubmittingExchange(false);
    }
  };

  const handleProceedToCheckout = () => {
    if (!isAuthenticated) {
      showErrorToast(
        language === "am" ? "መግባት ያስፈልጋል" : "Sign In Required",
        language === "am"
          ? "ዕቃ በገዢ ጥበቃ ለመግዛት እባክዎ አስቀድመው ይግቡ"
          : "Please sign in with your verified student account to purchase with buyer protection."
      );
      setAuthModalVisible(true);
      return;
    }
    setViewMode("checkout");
  };

  const handlePickProofFromDevice = async () => {
    const uri = await pickImageFromDevice();
    if (uri) {
      setScreenshotProof(uri);
      showSuccessToast(
        language === "am" ? "የክፍያ ማረጋገጫ ተያይዟል" : "Payment Proof Attached",
        "Screenshot ready for admin verification"
      );
    }
  };

  const handleCameraSnapProof = async () => {
    const uri = await takePhotoWithCamera();
    if (uri) {
      setScreenshotProof(uri);
      showSuccessToast(
        language === "am" ? "የደረሰኝ ፎቶ ተነስቷል" : "Receipt Photo Captured",
        "Ready for payment verification"
      );
    }
  };

  const handleCopyAccount = async (acc: string) => {
    try {
      if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(acc);
      } else {
        await Share.share({ message: acc });
      }
      setCopiedAccount(true);
      showSuccessToast(
        language === "am" ? "የሂሳብ ቁጥር ተቀድቷል" : "Account Number Copied",
        "Transfer ETB " + totalAmount.toLocaleString()
      );
      setTimeout(() => setCopiedAccount(false), 2500);
    } catch {
      showErrorToast("Copy Failed", `Account: ${acc}`);
    }
  };

  const handleToggleInAppMap = () => {
    setShowInAppMap((prev) => !prev);
  };

  const handleConfirmEscrow = async () => {
    if (!isAuthenticated) {
      setAuthModalVisible(true);
      return;
    }

    if (paymentMethod === "txsure") {
      setIsInitiatingTxsure(true);
      try {
        const res = await initiateTxsureEscrowOrder(selectedProduct.id);
        setTxsureSessionInfo(res);
        setConfirmedRef(res.txsureReference || res.orderNumber);
        setIsCheckoutSubmitted(true);
        if (res.checkoutUrl) {
          await Linking.openURL(res.checkoutUrl);
        }
      } catch (err: any) {
        showErrorToast("TXSure Checkout Error", err?.message || "Failed to launch TXSure payment gateway.");
      } finally {
        setIsInitiatingTxsure(false);
      }
      return;
    }

    const cleanRef = transactionRef.trim();
    if (!cleanRef || cleanRef.length < 3) {
      showErrorToast(
        language === "am" ? "የግብይት ቁጥር ያስፈልጋል" : "Transaction Reference Required",
        language === "am"
          ? "እባክዎ ከቴሌብር ወይም ንግድ ባንክ የደረሰዎትን የማረጋገጫ ቁጥር ያስገቡ"
          : "Please enter your SMS transaction reference code"
      );
      return;
    }

    if (!screenshotProof) {
      showErrorToast(
        language === "am" ? "የደረሰኝ ስክሪንሽት ያስፈልጋል" : "Screenshot Proof Required",
        language === "am"
          ? "እባክዎ የክፍያዎን ደረሰኝ ስክሪንሽት ወይም ፎቶ ያያይዙ"
          : "Please upload or snap a photo of your transfer confirmation receipt."
      );
      return;
    }

    const finalRef = cleanRef;
    setIsInitiatingTxsure(true);
    try {
      let finalProof = screenshotProof || undefined;
      if (finalProof && (finalProof.startsWith("file:") || finalProof.startsWith("content:") || finalProof.startsWith("data:"))) {
        finalProof = await uploadImageToCloudinaryMobile(finalProof, "evidence");
      }

      await createOrder({
        productId: selectedProduct.id,
        productTitle: selectedProduct.title,
        productPrice: selectedProduct.price,
        escrowFee,
        totalAmount,
        imageUrl: selectedProduct.imageUrl,
        campusHub: selectedProduct.location,
        sellerName: selectedProduct.sellerName || "Verified Campus Senior",
        collectionMethod: "hub",
        paymentMethod: paymentMethod === "cbe" ? "cbe" : "telebirr",
        transactionReference: finalRef,
        screenshotUrl: finalProof,
      });

      setConfirmedRef(finalRef);
      setConfirmedScreenshot(finalProof || null);
      setIsCheckoutSubmitted(true);
    } catch (err: any) {
      showErrorToast("Order Failed", err?.message || "Could not submit escrow order.");
    } finally {
      setIsInitiatingTxsure(false);
    }
  };

  const handleGoToActivity = () => {
    handleClose();
    setActiveTab("activity");
  };

  const currentAccountNumber =
    paymentMethod === "telebirr"
      ? platformSettings?.telebirrAccount || "+251911002233"
      : platformSettings?.cbeAccount || "1000234567891";
  const currentAccountName =
    paymentMethod === "telebirr"
      ? "BEKISE ACCOUNT (Telebirr)"
      : "BEKISE MARKETPLACE (CBE)";

  return (
    <Modal
      visible={!!selectedProduct}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Animatable.View
          animation="fadeInUp"
          duration={300}
          style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          {/* Header Row */}
          <View style={styles.headerBar}>
            {(viewMode === "checkout" || viewMode === "exchange") && !isCheckoutSubmitted && !exchangeSubmittedDone ? (
              <TouchableOpacity
                onPress={() => setViewMode("detail")}
                style={[styles.backBtn, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
              >
                <ArrowLeft size={16} color={colors.textPrimary} />
                <Text style={[styles.backBtnText, { color: colors.textPrimary }]}>
                  {language === "am" ? "ተመለስ" : "Back"}
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={{ flex: 1 }} />
            )}

            <TouchableOpacity
              onPress={handleClose}
              style={[styles.closeBtn, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {isCheckoutSubmitted ? (
            /* Order Placed & Verification Pending View */
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.successScroll}>
              <Animatable.View animation="zoomIn" duration={450} style={styles.successIconCircle}>
                <CheckCircle2 size={46} color="#10B981" />
              </Animatable.View>

              <Text style={[styles.successTitle, { color: colors.textPrimary }]}>
                {language === "am" ? "ክፍያዎ ለግምገማ ተልኳል!" : "Payment Submitted for Review!"}
              </Text>
              <Text style={[styles.successSubtitle, { color: colors.textSecondary }]}>
                {language === "am"
                  ? `የ ETB ${totalAmount.toLocaleString()} ክፍያ ማስረጃዎ (${confirmedRef}) ወደ አድሚን ተልኳል። አድሚን ሲያጸድቀው የመፈተሻ ፒንዎ ይከፈታል።`
                  : `Your ETB ${totalAmount.toLocaleString()} payment proof (${confirmedRef}) was sent to Admin. Your PIN unlocks once approved.`}
              </Text>

              {/* Verified Reference Banner */}
              <View style={[styles.refBanner, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
                <Text style={[styles.refLabel, { color: colors.textSecondary }]}>
                  {language === "am" ? "የግብይት ማረጋገጫ ቁጥር" : "Transaction Reference"}
                </Text>
                <Text style={[styles.refCodeText, { color: colors.primary }]}>{confirmedRef}</Text>
                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingBadgeText}>
                    {language === "am" ? "የአድሚን ማረጋገጫ ይጠብቃል" : "Pending Admin Verification"}
                  </Text>
                </View>
              </View>

              {/* Locked Inspection PIN Box until Admin approves */}
              <View style={[styles.pinBox, { backgroundColor: "rgba(245, 158, 11, 0.12)", borderColor: "#F59E0B" }]}>
                <View style={styles.pinHeader}>
                  <Lock size={15} color="#F59E0B" />
                  <Text style={[styles.pinHeaderTitle, { color: "#D97706" }]}>
                    {language === "am" ? "የመፈተሻ ፒን ተቆልፏል" : "Inspection PIN Locked"}
                  </Text>
                </View>
                <Text style={[styles.pinCode, { color: colors.textPrimary }]}>• • • •</Text>

                <Text style={[styles.pinWarning, { color: colors.textSecondary }]}>
                  {language === "am"
                    ? "አድሚን ክፍያዎን ሲያረጋግጥ ፒኑ በእንቅስቃሴ ገጽ ላይ ይከፈታል።"
                    : "Your 4-digit pickup PIN will unlock in Activity once Admin approves your payment."}
                </Text>
              </View>

              {/* Screenshot Delivered Proof Summary */}
              {confirmedScreenshot && (
                <View style={[styles.confirmedScreenshotCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
                  <View style={styles.confirmedScreenshotHeader}>
                    <ShieldCheck size={14} color="#10B981" />
                    <Text style={[styles.confirmedScreenshotTitle, { color: colors.textPrimary }]}>
                      {language === "am" ? "የክፍያ ማረጋገጫ ሰነድ" : "Payment Proof Uploaded"}
                    </Text>
                  </View>
                  <Image source={{ uri: confirmedScreenshot }} style={styles.confirmedScreenshotImage} resizeMode="cover" />
                </View>
              )}

              {/* Action Buttons */}
              {txsureSessionInfo?.checkoutUrl && (
                <View style={{ width: "100%", gap: 8, marginBottom: 10 }}>
                  <TouchableOpacity
                    onPress={() => Linking.openURL(txsureSessionInfo.checkoutUrl)}
                    activeOpacity={0.88}
                    style={[styles.activityButton, { backgroundColor: "#059669", marginTop: 0 }]}
                  >
                    <ExternalLink size={15} color="#FFFFFF" />
                    <Text style={styles.activityButtonText}>
                      {language === "am" ? "TXSure ክፍያን ክፈት" : "Open TXSure Payment Page"}
                    </Text>
                  </TouchableOpacity>

                  {txsureSessionInfo.paymentId && (
                    <TouchableOpacity
                      disabled={isSyncingTxsure}
                      onPress={async () => {
                        setIsSyncingTxsure(true);
                        try {
                          const res = await syncTxsurePayment({
                            paymentId: txsureSessionInfo.paymentId,
                          });
                          showInfoToast("TXSure Status", `Current status: ${res?.txsureStatus || res?.localStatus}`);
                        } catch (err: any) {
                          showErrorToast("Sync Error", err?.message || "Could not check TXSure status.");
                        } finally {
                          setIsSyncingTxsure(false);
                        }
                      }}
                      activeOpacity={0.88}
                      style={[
                        styles.activityButton,
                        { backgroundColor: colors.cardElevated, borderWidth: 1, borderColor: colors.border, marginTop: 0 },
                      ]}
                    >
                      {isSyncingTxsure ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : (
                        <RefreshCw size={14} color={colors.primary} />
                      )}
                      <Text style={[styles.activityButtonText, { color: colors.primary }]}>
                        {language === "am" ? "ሁኔታውን አረጋግጥ" : "Sync TXSure Payment Status"}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              <TouchableOpacity
                onPress={handleGoToActivity}
                activeOpacity={0.88}
                style={[styles.activityButton, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.activityButtonText}>
                  {language === "am" ? "በእንቅስቃሴ ገጽ ውስጥ ተከታተል" : "Track Order in Activity Tab"}
                </Text>
                <ArrowRight size={15} color="#FFFFFF" />
              </TouchableOpacity>
            </ScrollView>
          ) : viewMode === "detail" ? (
            /* VIEW 1: Formal Product Detail Overview */
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              {/* Product Header Image */}
              <View style={styles.imageWrapper}>
                <Image
                  source={{ uri: selectedProduct.imageUrl }}
                  style={styles.productImage}
                  resizeMode="cover"
                />
                <View style={styles.escrowBadgeTop}>
                  <ShieldCheck size={12} color="#FFFFFF" />
                  <Text style={styles.escrowBadgeTopText}>100% Buyer Protection</Text>
                </View>
              </View>

              {/* Title & Price Section */}
              <View style={styles.titleSection}>
                <View style={styles.tagsRow}>
                  <View style={[styles.tagPill, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}>
                    <Text style={[styles.tagPillText, { color: colors.primary }]}>
                      {selectedProduct.condition}
                    </Text>
                  </View>
                  {selectedProduct.category && (
                    <View style={[styles.tagPill, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
                      <Text style={[styles.tagPillText, { color: colors.textSecondary }]}>
                        {selectedProduct.category.toUpperCase()}
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={[styles.productTitle, { color: colors.textPrimary }]}>
                  {selectedProduct.title}
                </Text>

                <View style={styles.priceRow}>
                  <Text style={[styles.priceText, { color: colors.primary }]}>
                    ETB {selectedProduct.price.toLocaleString()}
                  </Text>
                  {selectedProduct.originalPrice && (
                    <Text style={[styles.origPriceText, { color: colors.textMuted }]}>
                      ETB {selectedProduct.originalPrice.toLocaleString()}
                    </Text>
                  )}
                </View>
              </View>

              {/* Verified Seller Profile Card */}
              <View style={[styles.sellerCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
                <View style={styles.sellerLeft}>
                  <View style={[styles.sellerAvatar, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}>
                    <Text style={[styles.sellerAvatarText, { color: colors.primary }]}>
                      {(selectedProduct.sellerName || "ST").slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                      <Text style={[styles.sellerName, { color: colors.textPrimary }]}>
                        {selectedProduct.sellerName || "Campus Seller"}
                      </Text>
                      {selectedProduct.sellerVerified && <ShieldCheck size={13} color="#10B981" />}
                    </View>
                    <TouchableOpacity
                      onPress={handleToggleInAppMap}
                      style={styles.locationMeta}
                      activeOpacity={0.7}
                    >
                      <MapPin size={11} color={colors.primary} />
                      <Text style={[styles.locationMetaText, { color: colors.primary }]}>
                        {selectedProduct.location} · {showInAppMap ? "Hide Map" : "View Map"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.trustScorePill}>
                  <Star size={11} color="#F59E0B" fill="#F59E0B" />
                  <Text style={styles.trustScoreText}>
                    {selectedProduct.sellerTrust || 99}% Trust
                  </Text>
                </View>
              </View>

              {showInAppMap && (
                <View style={{ marginBottom: 14 }}>
                  <InAppCampusMap locationName={selectedProduct.location} height={190} />
                </View>
              )}

              {/* Full Description Card */}
              {!!selectedProduct.description?.trim() && (
                <View style={[styles.specsCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
                  <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
                    {language === "am" ? "ሙሉ መግለጫ" : "Description"}
                  </Text>
                  <Text style={{ fontSize: 13, lineHeight: 19, color: colors.textSecondary }}>
                    {selectedProduct.description.trim()}
                  </Text>
                </View>
              )}

              {/* Item Specifications & Overview Card */}
              <View style={[styles.specsCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
                <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
                  {language === "am" ? "የዕቃው መግለጫና ሁኔታ" : "Item Specifications"}
                </Text>
                <View style={styles.specRow}>
                  <Text style={[styles.specLabel, { color: colors.textSecondary }]}>
                    {language === "am" ? "ሁኔታ:" : "Condition:"}
                  </Text>
                  <Text style={[styles.specValue, { color: colors.textPrimary }]}>{selectedProduct.condition}</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={[styles.specLabel, { color: colors.textSecondary }]}>
                    {language === "am" ? "ካምፓስ:" : "Campus:"}
                  </Text>
                  <Text style={[styles.specValue, { color: colors.textPrimary }]}>{selectedProduct.location}</Text>
                </View>
                <View style={styles.specRow}>
                  <Text style={[styles.specLabel, { color: colors.textSecondary }]}>
                    {language === "am" ? "መረከቢያ:" : "Pickup Desk:"}
                  </Text>
                  <Text style={[styles.specValue, { color: "#10B981" }]}>
                    {language === "am" ? "የካምፓስ መረከቢያ ማዕከል" : "Campus Pickup Hub"}
                  </Text>
                </View>
              </View>

              {/* Seller Address & Contact */}
              {(selectedProduct.sellerContactPhone ||
                selectedProduct.sellerContactHandle ||
                selectedProduct.sellerContactAddress) && (
                <View
                  style={[
                    styles.specsCard,
                    {
                      backgroundColor: colors.cardElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
                    {language === "am" ? "የሻጭ አድራሻ እና መገናኛ" : "Seller Contact & Address"}
                  </Text>
                  {selectedProduct.sellerContactAddress && (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <MapPin size={14} color={colors.primary} />
                      <Text style={{ fontSize: 12, fontWeight: "700", color: colors.textSecondary, flex: 1 }}>
                        {selectedProduct.sellerContactAddress}
                      </Text>
                    </View>
                  )}
                  {selectedProduct.sellerContactPhone && (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(`tel:${selectedProduct.sellerContactPhone}`)}
                      style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 }}
                    >
                      <Phone size={14} color="#059669" />
                      <Text style={{ fontSize: 13, fontWeight: "800", color: colors.textPrimary }}>
                        {selectedProduct.sellerContactPhone}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {selectedProduct.sellerContactHandle && (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <MessageCircle size={14} color="#2563EB" />
                      <Text style={{ fontSize: 12, fontWeight: "700", color: colors.textSecondary }}>
                        {selectedProduct.sellerContactHandle}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Availability Notice (SOLD / Payment Pending) */}
              {selectedProduct.availabilityState === "SOLD" && (
                <View style={[styles.cashNoticeBox, { backgroundColor: "#FEF2F2", borderColor: "#FECACA", marginBottom: 12 }]}>
                  <Text style={[styles.cashNoticeText, { color: "#B91C1C", fontWeight: "700" }]}>
                    SOLD • This item has already been purchased and will be removed after 3 days.
                  </Text>
                </View>
              )}
              {selectedProduct.availabilityState === "PENDING" && (
                <View style={[styles.cashNoticeBox, { backgroundColor: "#FFFBEB", borderColor: "#FDE68A", marginBottom: 12 }]}>
                  <Text style={[styles.cashNoticeText, { color: "#B45309", fontWeight: "700" }]}>
                    Payment Pending • Another student has an active pending payment for this item.
                  </Text>
                </View>
              )}

              {/* Primary Action Buttons: Buy Now + Swap */}
              <View style={styles.bottomBar}>
                <TouchableOpacity
                  onPress={() => toggleFavorite(selectedProduct.id)}
                  style={[styles.favBtn, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}
                >
                  <Heart
                    size={20}
                    color={isFav ? "#EF4444" : colors.textMuted}
                    fill={isFav ? "#EF4444" : "transparent"}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={
                    selectedProduct.availabilityState === "SOLD" ||
                    selectedProduct.availabilityState === "PENDING"
                  }
                  onPress={handleOpenExchange}
                  activeOpacity={0.85}
                  style={[
                    styles.exchangeBtn,
                    {
                      backgroundColor: "#EFF6FF",
                      borderColor: "#2563EB",
                      opacity:
                        selectedProduct.availabilityState === "SOLD" ||
                        selectedProduct.availabilityState === "PENDING"
                          ? 0.45
                          : 1,
                    },
                  ]}
                >
                  <Repeat size={16} color="#2563EB" />
                  <Text style={[styles.exchangeBtnText, { color: "#2563EB" }]}>
                    {language === "am" ? "ልውውጥ" : "Swap"}
                  </Text>
                </TouchableOpacity>

                {selectedProduct.allowInAppP2P !== false && (
                  <TouchableOpacity
                    disabled={
                      selectedProduct.availabilityState === "SOLD" ||
                      selectedProduct.availabilityState === "PENDING"
                    }
                    onPress={handleProceedToCheckout}
                    activeOpacity={0.88}
                    style={[
                      styles.buyBtn,
                      {
                        backgroundColor: colors.primary,
                        opacity:
                          selectedProduct.availabilityState === "SOLD" ||
                          selectedProduct.availabilityState === "PENDING"
                            ? 0.45
                            : 1,
                      },
                    ]}
                  >
                    <Text style={styles.buyBtnText} numberOfLines={1}>
                      {selectedProduct.availabilityState === "SOLD"
                        ? "Sold Out"
                        : selectedProduct.availabilityState === "PENDING"
                        ? "Pending"
                        : language === "am"
                        ? "አሁን ግዛ"
                        : "Buy Now"}
                    </Text>
                    <ArrowRight size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Formal E-Commerce Suggested Products Strip */}
              {suggestedProducts.length > 0 && (
                <View style={styles.suggestSection}>
                  <Text style={[styles.suggestTitle, { color: colors.textPrimary }]}>
                    {language === "am" ? "ተመሳሳይ ዕቃዎች" : "You May Also Like"}
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.suggestScroll}
                  >
                    {suggestedProducts.map((item) => (
                      <TouchableOpacity
                        key={item.id}
                        activeOpacity={0.85}
                        onPress={() => setSelectedProduct(item)}
                        style={[
                          styles.suggestCard,
                          { backgroundColor: colors.cardElevated, borderColor: colors.border },
                        ]}
                      >
                        <Image source={{ uri: item.imageUrl }} style={styles.suggestImg} resizeMode="cover" />
                        <View style={styles.suggestBody}>
                          <Text numberOfLines={1} style={[styles.suggestItemTitle, { color: colors.textPrimary }]}>
                            {item.title}
                          </Text>
                          <Text style={[styles.suggestPrice, { color: colors.primary }]}>
                            ETB {item.price.toLocaleString()}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </ScrollView>
          ) : viewMode === "exchange" ? (
            /* VIEW 3: Propose Item Swap */
            exchangeSubmittedDone ? (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.successScroll}>
                <Animatable.View animation="zoomIn" duration={450} style={styles.successIconCircle}>
                  <Repeat size={42} color="#10B981" />
                </Animatable.View>
                <Text style={[styles.successTitle, { color: colors.textPrimary }]}>
                  {language === "am" ? "የልውውጥ ጥያቄ ቀርቧል!" : "Swap Request Submitted!"}
                </Text>
                <Text style={[styles.successSubtitle, { color: colors.textSecondary }]}>
                  {language === "am"
                    ? "የልውውጥ ጥያቄዎ ወደ አድሚን ተልኳል። አድሚኑ ሲያጸድቀው በእንቅስቃሴ ገጽ ውስጥ ወዲያውኑ ይከፈታል።"
                    : `Your swap offer for "${selectedProduct.title}" is now waiting for Admin approval before campus meetup.`}
                </Text>
                <TouchableOpacity
                  onPress={handleGoToActivity}
                  activeOpacity={0.88}
                  style={[styles.activityButton, { backgroundColor: "#2563EB", marginTop: 18 }]}
                >
                  <Text style={styles.activityButtonText}>
                    {language === "am" ? "በእንቅስቃሴ ገጽ ይከታተሉ" : "Track Swap in Activity"}
                  </Text>
                  <ArrowRight size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </ScrollView>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                <View style={styles.checkoutHeader}>
                  <Text style={[styles.checkoutTitle, { color: colors.textPrimary }]}>
                    {language === "am" ? "የልውውጥ ጥያቄ ያቅርቡ" : "Propose Item Swap"}
                  </Text>
                  <Text style={[styles.checkoutSub, { color: colors.textSecondary }]}>
                    {language === "am" ? "ለመለወጥ:" : "Trading for:"} {selectedProduct.title} (ETB {itemPrice.toLocaleString()})
                  </Text>
                </View>

                {myListings.length > 0 && (
                  <View style={{ marginBottom: 14 }}>
                    <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
                      {language === "am" ? "ከዝርዝርዎ ይምረጡ (አማራጭ)" : "Pick From Your Listings (Optional)"}
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
                      {myListings.slice(0, 8).map((item) => {
                        const isPicked = selectedOfferedListingId === item.id;
                        return (
                          <TouchableOpacity
                            key={item.id}
                            onPress={() =>
                              setSelectedOfferedListingId(isPicked ? null : item.id)
                            }
                            style={{
                              width: 120,
                              marginRight: 10,
                              padding: 8,
                              borderRadius: 14,
                              borderWidth: 1.5,
                              borderColor: isPicked ? "#2563EB" : colors.border,
                              backgroundColor: isPicked ? "#EFF6FF" : colors.cardElevated,
                            }}
                          >
                            <Image
                              source={{ uri: item.imageUrl }}
                              style={{ width: "100%", height: 64, borderRadius: 10, marginBottom: 6 }}
                            />
                            <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: "700", color: colors.textPrimary }}>
                              {item.title}
                            </Text>
                            <Text style={{ fontSize: 11, fontWeight: "800", color: "#2563EB" }}>
                              ETB {item.price.toLocaleString()}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}

                {!selectedOfferedListingId && (
                  <View style={{ gap: 10, marginBottom: 14 }}>
                    <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
                      Or Describe Item You Are Offering
                    </Text>
                    <TextInput
                      value={offerTitle}
                      onChangeText={setOfferTitle}
                      placeholder="e.g. HP EliteBook 840 G6 or TI-84 Calculator"
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.refTextInput,
                        {
                          backgroundColor: colors.inputBg,
                          borderColor: colors.border,
                          color: colors.textPrimary,
                          fontFamily: undefined,
                        },
                      ]}
                    />

                    <TextInput
                      value={offerValue}
                      onChangeText={setOfferValue}
                      keyboardType="numeric"
                      placeholder="Estimated Item Value (ETB) e.g. 15000"
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.refTextInput,
                        {
                          backgroundColor: colors.inputBg,
                          borderColor: colors.border,
                          color: colors.textPrimary,
                          fontFamily: undefined,
                        },
                      ]}
                    />

                    <View style={{ flexDirection: "row", gap: 6 }}>
                      {(["NEW", "LIKE_NEW", "GOOD", "FAIR"] as const).map((cond) => (
                        <TouchableOpacity
                          key={cond}
                          onPress={() => setOfferCondition(cond)}
                          style={{
                            flex: 1,
                            paddingVertical: 7,
                            borderRadius: 10,
                            borderWidth: 1,
                            alignItems: "center",
                            backgroundColor: offerCondition === cond ? "#EFF6FF" : colors.cardElevated,
                            borderColor: offerCondition === cond ? "#2563EB" : colors.border,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 9,
                              fontWeight: "800",
                              color: offerCondition === cond ? "#2563EB" : colors.textSecondary,
                            }}
                          >
                            {cond.replace("_", " ")}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <TouchableOpacity
                        onPress={async () => {
                          const uri = await pickImageFromDevice();
                          if (uri) setOfferImage(uri);
                        }}
                        style={[
                          styles.proofBtnPrimary,
                          { backgroundColor: colors.cobaltLight, borderColor: colors.cobalt },
                        ]}
                      >
                        <Upload size={13} color={colors.cobalt} />
                        <Text style={[styles.proofBtnPrimaryText, { color: colors.cobalt }]}>
                          {offerImage ? "Photo Attached ✓" : "Attach Photo"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                <TextInput
                  value={offerNotes}
                  onChangeText={setOfferNotes}
                  placeholder="Optional swap note (e.g. willing to add ETB difference at campus hub)"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.refTextInput,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                      fontFamily: undefined,
                      marginBottom: 12,
                    },
                  ]}
                />

                <View style={[styles.guaranteeBox, { backgroundColor: colors.cobaltLight, borderColor: colors.cobalt }]}>
                  <ShieldCheck size={18} color={colors.cobalt} />
                  <Text style={[styles.guaranteeSub, { color: colors.textPrimary, flex: 1 }]}>
                    {language === "am"
                      ? "ሁሉም የልውውጥ ጥያቄዎች መጀመሪያ በአድሚን ይገመገማሉ።"
                      : "Admin reviews & activates swaps before campus handover."}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={handleSubmitExchange}
                  disabled={isSubmittingExchange}
                  activeOpacity={0.88}
                  style={[styles.checkoutBtn, { backgroundColor: "#2563EB" }]}
                >
                  {isSubmittingExchange ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Repeat size={17} color="#FFFFFF" />
                      <Text style={styles.checkoutBtnText}>
                        {language === "am" ? "የልውውጥ ጥያቄ ላክ" : "Submit Swap Request"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </ScrollView>
            )
          ) : (
            /* VIEW 2: Protected Checkout */
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              <View style={styles.checkoutHeader}>
                <Text style={[styles.checkoutTitle, { color: colors.textPrimary }]}>
                  {language === "am" ? "የተጠበቀ ክፍያ ማረጋገጫ" : "Protected Checkout"}
                </Text>
                <Text style={[styles.checkoutSub, { color: colors.textSecondary }]}>
                  {selectedProduct.title} &bull; ETB {itemPrice.toLocaleString()}
                </Text>
              </View>

              {/* Buyer Protection Info */}
              <View style={[styles.cashNoticeBox, { backgroundColor: colors.cardElevated, borderColor: colors.border, marginBottom: 14 }]}>
                <ShieldCheck size={16} color="#10B981" />
                <Text style={[styles.cashNoticeText, { color: colors.textSecondary }]}>
                  {language === "am"
                    ? "የገዢ ጥበቃ፡ ክፍያዎ በBekise ተጠብቆ ይቆያል፤ ዕቃውን ፈትሸው ኮድ ሲያረጋግጡ ለሻጩ ይለቀቃል።"
                    : "Buyer Protection: Your money stays safe with Bekise until you inspect the item and confirm pickup."}
                </Text>
              </View>

              {/* Professional Payment Method Selector */}
              <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Select Payment Method</Text>
              <View style={styles.payOptionsCol}>
                {/* Recommended Option 1: Manual Transfer (Telebirr / CBE with instant code verify) */}
                {(platformSettings?.enabledPaymentProviders?.includes("MANUAL_RECEIPT") ?? true) && (
                  <TouchableOpacity
                    onPress={() => {
                      if (!isManualTransfer) setPaymentMethod("telebirr");
                    }}
                    activeOpacity={0.8}
                    style={[
                      styles.payOptionCard,
                      {
                        backgroundColor: isManualTransfer ? "rgba(249, 115, 22, 0.08)" : colors.cardElevated,
                        borderColor: isManualTransfer ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <View style={styles.payOptionLeft}>
                      <View style={[styles.radioCircle, isManualTransfer && { borderColor: colors.primary }]}>
                        {isManualTransfer && <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />}
                      </View>
                      <Building2 size={22} color={colors.primary} />
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <Text style={[styles.payOptionTitle, { color: colors.textPrimary }]}>Manual Transfer</Text>
                          <View style={styles.recommendedPill}>
                            <Text style={styles.recommendedPillText}>Recommended</Text>
                          </View>
                        </View>
                        <Text style={[styles.payOptionSub, { color: colors.textSecondary }]}>
                          Telebirr / CBE with instant transfer code verification
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Option 2: TXSure Payment (only shown when configured on server) */}
                {(platformSettings as any)?.txsureConfigured !== false && (
                  <TouchableOpacity
                    onPress={() => setPaymentMethod("txsure")}
                    activeOpacity={0.8}
                    style={[
                      styles.payOptionCard,
                      {
                        backgroundColor: paymentMethod === "txsure" ? "rgba(5, 150, 105, 0.08)" : colors.cardElevated,
                        borderColor: paymentMethod === "txsure" ? "#059669" : colors.border,
                      },
                    ]}
                  >
                    <View style={styles.payOptionLeft}>
                      <View style={[styles.radioCircle, paymentMethod === "txsure" && { borderColor: "#059669" }]}>
                        {paymentMethod === "txsure" && <View style={[styles.radioDot, { backgroundColor: "#059669" }]} />}
                      </View>
                      <ShieldCheck size={22} color="#059669" />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.payOptionTitle, { color: colors.textPrimary }]}>TXSure Payment</Text>
                        <Text style={[styles.payOptionSub, { color: colors.textSecondary }]}>
                          Instant online payment via Telebirr, CBE, or Awash
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                )}
              </View>

              {/* Transfer Details Card */}
              {paymentMethod === "txsure" ? (
                <View style={[styles.cashNoticeBox, { backgroundColor: "rgba(5, 150, 105, 0.08)", borderColor: "rgba(5, 150, 105, 0.30)" }]}>
                  <ShieldCheck size={16} color="#059669" />
                  <Text style={[styles.cashNoticeText, { color: colors.textSecondary }]}>
                    {language === "am"
                      ? "በTXSure ኦንላይን ክፍያውን ያጠናቅቁ። ክፍያው ሲረጋገጥ የ4-አሃዝ መረከቢያ ፒን በቀጥታ ይከፈታል።"
                      : "Complete payment securely via TXSure online checkout. Your 4-digit pickup PIN is unlocked automatically right after transfer verification."}
                  </Text>
                </View>
              ) : (
                <View style={[styles.accountCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
                  {/* Choose Telebirr vs CBE inside Manual Transfer */}
                  <View style={styles.manualWalletTabs}>
                    <TouchableOpacity
                      onPress={() => setPaymentMethod("telebirr")}
                      style={[
                        styles.manualWalletTab,
                        paymentMethod === "telebirr" && styles.manualWalletTabActiveBlue,
                      ]}
                    >
                      <TelebirrLogo size={18} showText={false} />
                      <Text
                        style={[
                          styles.manualWalletTabText,
                          { color: paymentMethod === "telebirr" ? "#0078D4" : colors.textSecondary },
                        ]}
                      >
                        Telebirr
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setPaymentMethod("cbe")}
                      style={[
                        styles.manualWalletTab,
                        paymentMethod === "cbe" && styles.manualWalletTabActivePurple,
                      ]}
                    >
                      <CbeLogo size={18} showText={false} />
                      <Text
                        style={[
                          styles.manualWalletTabText,
                          { color: paymentMethod === "cbe" ? "#8B2F9E" : colors.textSecondary },
                        ]}
                      >
                        CBE / Bank
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.accountCardHeader}>
                    <Text style={[styles.accountLabel, { color: colors.textSecondary }]}>
                      {paymentMethod === "telebirr" ? "Telebirr Account" : "CBE Account"}:
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleCopyAccount(currentAccountNumber)}
                      style={[styles.copyBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                    >
                      {copiedAccount ? <Check size={11} color="#10B981" /> : <Copy size={11} color={colors.primary} />}
                      <Text style={[styles.copyBtnText, { color: copiedAccount ? "#10B981" : colors.primary }]}>
                        {copiedAccount ? "Copied" : "Copy"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={[styles.accountNumberText, { color: colors.textPrimary }]}>
                    {currentAccountNumber}
                  </Text>
                  <Text style={[styles.accountNameText, { color: colors.textSecondary }]}>
                    {currentAccountName}
                  </Text>

                  {/* Transaction Reference Input */}
                  <View style={styles.refInputGroup}>
                    <Text style={[styles.refInputLabel, { color: colors.textPrimary }]}>
                      Transfer Reference Code *
                    </Text>
                    <TextInput
                      value={transactionRef}
                      onChangeText={setTransactionRef}
                      placeholder={paymentMethod === "telebirr" ? "e.g. 7GA829104" : "e.g. CBE-84920194"}
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.refTextInput,
                        {
                          backgroundColor: colors.inputBg,
                          borderColor: colors.border,
                          color: colors.textPrimary,
                        },
                      ]}
                      autoCapitalize="characters"
                    />
                  </View>

                  {/* Payment Receipt Proof */}
                  <View style={styles.proofUploadBox}>
                    <View style={styles.proofHeaderRow}>
                      <Text style={[styles.refInputLabel, { color: colors.textPrimary }]}>
                        Receipt Screenshot *
                      </Text>
                      <View style={styles.verifiedTagPill}>
                        <ShieldCheck size={11} color="#10B981" />
                        <Text style={styles.verifiedTagPillText}>PIN Unlocks After Check</Text>
                      </View>
                    </View>

                    {screenshotProof ? (
                      <View style={[styles.proofPreviewCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <Image source={{ uri: screenshotProof }} style={styles.proofThumb} />
                        <View style={styles.proofMetaInfo}>
                          <View style={styles.proofAttachedBadge}>
                            <CheckCircle2 size={12} color="#10B981" />
                            <Text style={styles.proofAttachedBadgeText}>Screenshot Attached</Text>
                          </View>
                          <View style={styles.proofActionsRow}>
                            <TouchableOpacity onPress={handlePickProofFromDevice} style={styles.proofActionPill}>
                              <Upload size={11} color={colors.primary} />
                              <Text style={[styles.proofActionPillText, { color: colors.primary }]}>Device</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={handleCameraSnapProof} style={styles.proofActionPill}>
                              <Camera size={11} color={colors.primary} />
                              <Text style={[styles.proofActionPillText, { color: colors.primary }]}>Camera</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    ) : (
                      <View style={[styles.proofEmptyCard, { borderColor: colors.border }]}>
                        <View style={styles.proofButtonsRow}>
                          <TouchableOpacity
                            onPress={handlePickProofFromDevice}
                            style={[styles.proofBtnPrimary, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}
                          >
                            <Upload size={13} color={colors.primary} />
                            <Text style={[styles.proofBtnPrimaryText, { color: colors.primary }]}>Pick Screenshot</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={handleCameraSnapProof}
                            style={[styles.proofBtnSecondary, { borderColor: colors.border, backgroundColor: colors.card }]}
                          >
                            <Camera size={13} color={colors.textPrimary} />
                            <Text style={[styles.proofBtnSecondaryText, { color: colors.textPrimary }]}>Camera</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                </View>
              )}

              {/* Clean Pricing Breakdown */}
              <View style={[styles.breakdownBox, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
                <View style={styles.breakdownRow}>
                  <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>
                    {language === "am" ? "ዋጋ:" : "Item Price:"}
                  </Text>
                  <Text style={[styles.breakdownVal, { color: colors.textPrimary }]}>ETB {itemPrice.toLocaleString()}</Text>
                </View>
                <View style={styles.breakdownRow}>
                  <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>
                    {language === "am" ? "የመድረክ ክፍያ:" : "Service Fee:"}
                  </Text>
                  <Text style={[styles.breakdownVal, { color: "#10B981" }]}>
                    {escrowFee <= 0
                      ? language === "am"
                        ? "ETB 0 (ነፃ)"
                        : "ETB 0 (0% Buyer Fee)"
                      : `+ETB ${escrowFee.toLocaleString()}`}
                  </Text>
                </View>
                <View style={[styles.breakdownRow, styles.breakdownTotal, { borderTopColor: colors.border }]}>
                  <Text style={[styles.totalLabel, { color: colors.textPrimary }]}>
                    {language === "am" ? "ጠቅላላ:" : "Total to Pay:"}
                  </Text>
                  <Text style={[styles.totalVal, { color: colors.primary }]}>ETB {totalAmount.toLocaleString()}</Text>
                </View>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 12,
                  paddingHorizontal: 4,
                }}
              >
                <Text style={{ fontSize: 11, color: colors.textSecondary, flex: 1, paddingRight: 8 }}>
                  {language === "am"
                    ? "የገዢ ጥበቃ ውሎችን እና የመረከቢያ ህግን እቀበላለሁ"
                    : "I accept Buyer Protection Terms & Pickup Code policy"}
                </Text>
                <Switch
                  value={termsAccepted}
                  onValueChange={setTermsAccepted}
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor={termsAccepted ? colors.primary : "#CBD5E1"}
                />
              </View>

              {/* Checkout Action Button */}
              <TouchableOpacity
                disabled={isInitiatingTxsure}
                onPress={() => {
                  if (!termsAccepted) {
                    showErrorToast("Terms Required", "Please accept the checkout terms first.");
                    return;
                  }
                  handleConfirmEscrow();
                }}
                activeOpacity={0.88}
                style={[styles.checkoutBtn, { backgroundColor: paymentMethod === "txsure" ? "#059669" : colors.primary }]}
              >
                {isInitiatingTxsure ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <ShieldCheck size={18} color="#FFFFFF" />
                    <Text style={styles.checkoutBtnText}>
                      {paymentMethod === "txsure"
                        ? language === "am"
                          ? `ETB ${totalAmount.toLocaleString()} በTXSure ክፈል`
                          : `Pay ETB ${totalAmount.toLocaleString()} via TXSure`
                        : language === "am"
                        ? `ETB ${totalAmount.toLocaleString()} ክፈል`
                        : `Pay ETB ${totalAmount.toLocaleString()} Safely`}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          )}
        </Animatable.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(7, 13, 30, 0.85)",
    justifyContent: "flex-end",
  },
  modalCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    maxHeight: "92%",
    paddingTop: 12,
    paddingBottom: 24,
    paddingHorizontal: 18,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 14,
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  backBtnText: {
    fontSize: 11,
    fontWeight: "700",
  },
  closeBtn: {
    padding: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  imageWrapper: {
    width: "100%",
    height: 190,
    borderRadius: 20,
    overflow: "hidden",
    position: "relative",
    marginBottom: 12,
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  escrowBadgeTop: {
    position: "absolute",
    bottom: 8,
    left: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(16, 185, 129, 0.95)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  escrowBadgeTopText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  titleSection: {
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 6,
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  tagPillText: {
    fontSize: 10,
    fontWeight: "700",
  },
  productTitle: {
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 24,
    marginBottom: 6,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  priceText: {
    fontSize: 22,
    fontWeight: "900",
  },
  origPriceText: {
    fontSize: 13,
    textDecorationLine: "line-through",
  },
  sellerCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  sellerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sellerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  sellerAvatarText: {
    fontSize: 12,
    fontWeight: "800",
  },
  sellerName: {
    fontSize: 12,
    fontWeight: "700",
  },
  locationMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  locationMetaText: {
    fontSize: 11,
    fontWeight: "600",
  },
  trustScorePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  trustScoreText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#F59E0B",
  },
  specsCard: {
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    gap: 6,
  },
  specRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  specLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  specValue: {
    fontSize: 11,
    fontWeight: "700",
  },
  guaranteeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  guaranteeTitle: {
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 2,
  },
  guaranteeSub: {
    fontSize: 10,
    lineHeight: 14,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 6,
  },
  favBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  buyBtn: {
    flex: 1.4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 48,
    borderRadius: 16,
    paddingHorizontal: 10,
  },
  exchangeBtn: {
    flex: 0.9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    height: 48,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 8,
  },
  exchangeBtnText: {
    fontSize: 12,
    fontWeight: "800",
  },
  buyBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  checkoutHeader: {
    marginBottom: 14,
  },
  checkoutTitle: {
    fontSize: 18,
    fontWeight: "900",
  },
  checkoutSub: {
    fontSize: 11,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 8,
    marginTop: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  methodRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  methodCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  methodInfo: {
    flex: 1,
  },
  methodTitle: {
    fontSize: 11,
    fontWeight: "700",
  },
  methodSub: {
    fontSize: 9,
    marginTop: 1,
  },
  payOptionsCol: {
    gap: 8,
    marginBottom: 12,
  },
  payOptionCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  payOptionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#94A3B8",
    alignItems: "center",
    justifyContent: "center",
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  payOptionTitle: {
    fontSize: 12,
    fontWeight: "800",
  },
  payOptionSub: {
    fontSize: 10,
    marginTop: 1,
  },
  accountCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  accountCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  accountLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  copyBtnText: {
    fontSize: 10,
    fontWeight: "700",
  },
  accountNumberText: {
    fontSize: 18,
    fontWeight: "900",
    fontFamily: "monospace",
    letterSpacing: 0.5,
  },
  accountNameText: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 2,
    marginBottom: 8,
  },
  refInputGroup: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  refInputLabel: {
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 6,
    textTransform: "uppercase",
  },
  refTextInput: {
    borderWidth: 0,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 13,
    fontFamily: "monospace",
    fontWeight: "700",
  },
  cashNoticeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  recommendedPill: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  recommendedPillText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#047857",
  },
  manualWalletTabs: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  manualWalletTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  manualWalletTabActiveBlue: {
    borderColor: "#0078D4",
    backgroundColor: "rgba(0, 120, 212, 0.08)",
  },
  manualWalletTabActivePurple: {
    borderColor: "#8B2F9E",
    backgroundColor: "rgba(139, 47, 158, 0.08)",
  },
  manualWalletTabText: {
    fontSize: 11.5,
    fontWeight: "800",
  },
  cashNoticeText: {
    fontSize: 11,
    lineHeight: 15,
    flex: 1,
  },
  breakdownBox: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    gap: 6,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  breakdownLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  breakdownVal: {
    fontSize: 11,
    fontWeight: "700",
  },
  breakdownTotal: {
    borderTopWidth: 1,
    paddingTop: 8,
    marginTop: 2,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: "800",
  },
  totalVal: {
    fontSize: 16,
    fontWeight: "900",
  },
  checkoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
  },
  checkoutBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  successScroll: {
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 6,
  },
  successIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 6,
  },
  successSubtitle: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 17,
    marginBottom: 14,
    maxWidth: 320,
  },
  refBanner: {
    width: "100%",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    marginBottom: 12,
  },
  refLabel: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  refCodeText: {
    fontSize: 15,
    fontWeight: "900",
    fontFamily: "monospace",
    marginVertical: 3,
  },
  pendingBadge: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  pendingBadgeText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#F59E0B",
  },
  pinBox: {
    width: "100%",
    borderWidth: 1.5,
    borderRadius: 18,
    padding: 16,
    alignItems: "center",
    marginBottom: 14,
  },
  pinHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  pinHeaderTitle: {
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  pinCode: {
    fontSize: 32,
    fontWeight: "900",
    letterSpacing: 6,
    fontFamily: "monospace",
    marginVertical: 4,
  },
  pinWarning: {
    fontSize: 10,
    color: "#EF4444",
    textAlign: "center",
    fontWeight: "700",
    marginTop: 4,
    maxWidth: 280,
    lineHeight: 14,
  },
  pinExpireBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginVertical: 4,
  },
  pinExpireText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#D97706",
  },
  confirmedScreenshotCard: {
    width: "100%",
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    marginBottom: 14,
  },
  confirmedScreenshotHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  confirmedScreenshotTitle: {
    fontSize: 11,
    fontWeight: "800",
  },
  confirmedScreenshotImage: {
    width: "100%",
    height: 120,
    borderRadius: 10,
  },
  proofUploadBox: {
    marginTop: 12,
  },
  proofHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  verifiedTagPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verifiedTagPillText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#10B981",
  },
  proofPreviewCard: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 8,
    gap: 10,
    alignItems: "center",
  },
  proofThumb: {
    width: 64,
    height: 64,
    borderRadius: 8,
  },
  proofMetaInfo: {
    flex: 1,
    gap: 4,
  },
  proofAttachedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  proofAttachedBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#10B981",
  },
  proofActionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  proofActionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: 6,
    backgroundColor: "rgba(29, 107, 243, 0.08)",
  },
  proofActionPillText: {
    fontSize: 10,
    fontWeight: "800",
  },
  proofEmptyCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    padding: 12,
    gap: 8,
  },
  proofButtonsRow: {
    flexDirection: "row",
    gap: 8,
  },
  proofBtnPrimary: {
    flex: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  proofBtnPrimaryText: {
    fontSize: 11,
    fontWeight: "800",
  },
  proofBtnSecondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  proofBtnSecondaryText: {
    fontSize: 11,
    fontWeight: "700",
  },
  activityButton: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
  },
  activityButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  suggestSection: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  suggestTitle: {
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 10,
  },
  suggestScroll: {
    gap: 10,
    paddingRight: 8,
  },
  suggestCard: {
    width: 136,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  suggestImg: {
    width: "100%",
    height: 88,
  },
  suggestBody: {
    padding: 8,
    gap: 3,
  },
  suggestItemTitle: {
    fontSize: 11,
    fontWeight: "700",
  },
  suggestPrice: {
    fontSize: 12,
    fontWeight: "800",
  },
});
