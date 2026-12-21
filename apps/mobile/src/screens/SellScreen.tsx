import React, { useMemo, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  LogIn,
  Package,
  Plus,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Store,
  XCircle,
} from "lucide-react-native";
import * as Animatable from "react-native-animatable";
import { useApp } from "../context/AppContext";
import type { MobileProductItem } from "../components/MobileProductCard";
import { pickImageFromDevice, takePhotoWithCamera } from "../utils/imagePicker";
import { showErrorToast, showSuccessToast } from "../utils/toast";

const CATEGORY_OPTIONS = [
  { id: "laptops", label: "Laptops & PCs" },
  { id: "phones", label: "Phones & Audio" },
  { id: "books", label: "Books & Notes" },
  { id: "fashion", label: "Fashion" },
  { id: "sports", label: "Sports & Dorm" },
] as const;

const CONDITION_OPTIONS = ["Brand New", "Like New", "Good", "Fair"] as const;

type FormStep = 1 | 2;

export function SellScreen() {
  const {
    isAuthenticated,
    setAuthModalVisible,
    addProduct,
    syncTxsurePayment,
    currentCampus,
    campuses,
    setActiveTab,
    platformSettings,
    colors,
  } = useApp();

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [step, setStep] = useState<FormStep>(1);

  // Step 1: Item details
  const [photos, setPhotos] = useState<string[]>([]);
  const [coverIndex, setCoverIndex] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(CATEGORY_OPTIONS[0].id);
  const [condition, setCondition] = useState<string>("Like New");
  const [price, setPrice] = useState("");
  const [allowBarter, setAllowBarter] = useState(false);

  // Step 2: Campus, address & visibility preferences
  const [campus, setCampus] = useState(currentCampus || campuses[0] || "Wollo University – KIOT Campus");
  const [sellerContactAddress, setSellerContactAddress] = useState("");
  const [showSellerContact, setShowSellerContact] = useState(true);
  const [allowInAppP2P, setAllowInAppP2P] = useState(true);
  const [contactPhone, setContactPhone] = useState("");
  const [contactHandle, setContactHandle] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [feePayMethod, setFeePayMethod] = useState<"MANUAL" | "TXSURE">("MANUAL");
  const [feeChannel, setFeeChannel] = useState<"TELEBIRR" | "CBE_TRANSFER">("TELEBIRR");
  const [feeTransactionRef, setFeeTransactionRef] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedProduct, setSubmittedProduct] = useState<{
    title: string;
    price: number;
    campus: string;
    address?: string;
    checkoutUrl?: string | null;
    paymentId?: string;
    txsureReference?: string;
    postingFeeAmount?: number;
  } | null>(null);
  const [isSyncingFee, setIsSyncingFee] = useState(false);

  const campusChoices = useMemo(() => {
    const list = campuses.length > 0 ? campuses : [currentCampus || "Sidist Kilo"];
    return Array.from(new Set(list));
  }, [campuses, currentCampus]);

  const numericPrice = Number(price) || 0;
  const feeType = platformSettings?.postingFeeType === "FIXED" ? "FIXED" : "PERCENTAGE";
  const feeValue = Number(platformSettings?.postingFeeValue ?? 5);

  const estimatedPostingFee = useMemo(() => {
    if (numericPrice <= 0) return 0;
    return feeType === "FIXED"
      ? Number(feeValue.toFixed(2))
      : Number(((numericPrice * feeValue) / 100).toFixed(2));
  }, [numericPrice, feeType, feeValue]);

  const postingFeeLabel = useMemo(() => {
    if (feeType === "FIXED") {
      return `${feeValue} ETB flat`;
    }
    return `${feeValue}%`;
  }, [feeType, feeValue]);

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handlePickFromDevice = async () => {
    if (photos.length >= 5) {
      showErrorToast("Limit Reached", "You can upload up to 5 photos per listing.");
      return;
    }
    try {
      const uri = await pickImageFromDevice();
      if (uri) {
        setPhotos((prev) => [...prev, uri]);
      }
    } catch {
      showErrorToast("Photo Error", "Could not select image from gallery.");
    }
  };

  const handleCameraSnap = async () => {
    if (photos.length >= 5) {
      showErrorToast("Limit Reached", "You can upload up to 5 photos per listing.");
      return;
    }
    try {
      const uri = await takePhotoWithCamera();
      if (uri) {
        setPhotos((prev) => [...prev, uri]);
      }
    } catch {
      showErrorToast("Camera Error", "Could not open camera.");
    }
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (coverIndex >= next.length) {
        setCoverIndex(Math.max(0, next.length - 1));
      } else if (index < coverIndex) {
        setCoverIndex((c) => Math.max(0, c - 1));
      }
      return next;
    });
  };

  const validateStep1 = () => {
    if (photos.length === 0) {
      showErrorToast("Photos Required", "Add at least 1 photo of your item.");
      return false;
    }
    if (title.trim().length < 3) {
      showErrorToast("Title Too Short", "Enter a clear item title (at least 3 characters).");
      return false;
    }
    if (description.trim().length < 6) {
      showErrorToast("Description Needed", "Add a brief item description (at least 6 characters).");
      return false;
    }
    if (numericPrice <= 0) {
      showErrorToast("Valid Price Required", "Enter an asking price greater than 0 ETB.");
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (!validateStep1()) return;
    setStep(2);
    scrollToTop();
  };

  const handleBackStep = () => {
    setStep(1);
    scrollToTop();
  };

  const resetForm = () => {
    setStep(1);
    setPhotos([]);
    setCoverIndex(0);
    setTitle("");
    setDescription("");
    setCategory(CATEGORY_OPTIONS[0].id);
    setCondition("Like New");
    setPrice("");
    setAllowBarter(false);
    setCampus(currentCampus || campuses[0] || "Wollo University – KIOT Campus");
    setSellerContactAddress("");
    setShowSellerContact(true);
    setAllowInAppP2P(true);
    setContactPhone("");
    setContactHandle("");
    setTermsAccepted(false);
    setFeePayMethod("MANUAL");
    setFeeChannel("TELEBIRR");
    setFeeTransactionRef("");
    setSubmittedProduct(null);
  };

  const handleSubmit = async () => {
    if (!validateStep1()) {
      setStep(1);
      return;
    }

    // Dynamic validation based on user preference switches
    if (!showSellerContact && !allowInAppP2P) {
      showErrorToast(
        "Buyer Option Required",
        "Enable at least one option: Direct Contact or Protected Online Checkout."
      );
      return;
    }

    if (showSellerContact) {
      if (!contactPhone.trim() && !contactHandle.trim()) {
        showErrorToast(
          "Contact Required",
          "Direct contact is enabled — provide a phone number or Telegram/WhatsApp handle."
        );
        return;
      }
      if (!sellerContactAddress.trim() && !campus.trim()) {
        showErrorToast(
          "Address Required",
          "Select a campus or enter your meetup address so buyers know where to meet."
        );
        return;
      }
    }

    if (!termsAccepted) {
      showErrorToast(
        "Accept Terms",
        "Please accept the Bekise Terms & Listing Policy before submitting."
      );
      return;
    }

    if (estimatedPostingFee > 0 && feePayMethod === "MANUAL" && feeTransactionRef.trim().length < 6) {
      showErrorToast(
        "Transfer Code Required",
        `Transfer ETB ${estimatedPostingFee.toFixed(2)} and enter your 6+ character Telebirr/CBE reference code.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const orderedPhotos = [
        photos[coverIndex] || photos[0],
        ...photos.filter((_, i) => i !== coverIndex),
      ].filter(Boolean);

      const cleanPhone = showSellerContact ? contactPhone.trim() || undefined : undefined;
      const cleanHandle = showSellerContact ? contactHandle.trim() || undefined : undefined;
      const cleanAddress = sellerContactAddress.trim() || undefined;
      const selectedCampus = campus.trim() || currentCampus || "Sidist Kilo";

      const payload: Omit<MobileProductItem, "id" | "rating" | "reviewCount"> & {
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
      } = {
        title: title.trim(),
        price: numericPrice,
        category,
        location: selectedCampus,
        condition,
        imageUrl: orderedPhotos[0],
        images: orderedPhotos,
        isExchangeEligible: allowBarter,
        description: description.trim(),
        contactPhone: cleanPhone,
        sellerContactPhone: cleanPhone,
        sellerContactHandle: cleanHandle,
        sellerContactAddress: cleanAddress,
        showSellerContact,
        allowInAppP2P,
        termsAccepted: true,
        postingFeePaymentMethod: estimatedPostingFee > 0 ? feePayMethod : undefined,
        postingFeeChannel: estimatedPostingFee > 0 && feePayMethod === "MANUAL" ? feeChannel : undefined,
        postingFeeTransactionRef:
          estimatedPostingFee > 0 && feePayMethod === "MANUAL"
            ? feeTransactionRef.trim()
            : undefined,
      };

      const res = await addProduct(payload);
      setSubmittedProduct({
        title: title.trim(),
        price: numericPrice,
        campus: selectedCampus,
        address: cleanAddress,
        checkoutUrl: res.checkoutUrl,
        paymentId: res.paymentId,
        txsureReference: res.txsureReference,
        postingFeeAmount: res.postingFeeAmount,
      });

      if (res.checkoutUrl) {
        try {
          await Linking.openURL(res.checkoutUrl);
        } catch {
          showSuccessToast(
            "Listing Saved!",
            "Open Activity tab to complete your posting fee payment."
          );
        }
      } else if (res.postingFeeAutoVerified) {
        showSuccessToast(
          "Verified & Published!",
          "Your posting fee transfer was verified and your item is now live."
        );
      } else {
        showSuccessToast("Listing Submitted!", "Your item has been sent to Admin for review.");
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not submit your listing. Please try again.";
      showErrorToast("Submission Failed", message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["top"]}>
        <View style={styles.authRequiredContainer}>
          <Animatable.View
            animation="fadeInUp"
            duration={350}
            style={[
              styles.authRequiredCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={[styles.authIconCircle, { backgroundColor: `${colors.primary}18` }]}>
              <Store size={34} color={colors.primary} />
            </View>
            <Text style={[styles.authRequiredTitle, { color: colors.textPrimary }]}>
              Sign In to Sell on Campus
            </Text>
            <Text style={[styles.authRequiredSub, { color: colors.textMuted }]}>
              Post items with zero extra buyer fees and choose direct contact or protected online checkout.
            </Text>
            <TouchableOpacity
              onPress={() => setAuthModalVisible(true)}
              style={[styles.actionBtnPrimary, { backgroundColor: colors.primary }]}
              activeOpacity={0.85}
            >
              <LogIn size={18} color="#FFFFFF" />
              <Text style={styles.actionBtnPrimaryText}>Sign In / Join Bekise</Text>
            </TouchableOpacity>
          </Animatable.View>
        </View>
      </SafeAreaView>
    );
  }

  if (submittedProduct) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["top"]}>
        <View style={styles.successContainer}>
          <Animatable.View
            animation="bounceIn"
            duration={500}
            style={[styles.successIconBox, { backgroundColor: "#10B98118" }]}
          >
            <CheckCircle2 size={56} color="#10B981" />
          </Animatable.View>
          <Text style={[styles.successTitle, { color: colors.textPrimary }]}>
            {submittedProduct.checkoutUrl ? "Listing Sent • Complete Fee" : "Listing Submitted"}
          </Text>
          <Text style={[styles.successSub, { color: colors.textMuted }]}>
            {submittedProduct.checkoutUrl
              ? `Pay your one-time ETB ${(submittedProduct.postingFeeAmount ?? 0).toFixed(2)} listing fee on TXSure. Admin will approve your item to go live.`
              : "Your listing is under quick admin review before going live on campus."}
          </Text>

          <View
            style={[
              styles.liveSummaryBox,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.summaryItemTitle, { color: colors.textPrimary }]}>
              {submittedProduct.title}
            </Text>
            <Text style={[styles.summaryMetaText, { color: colors.cobalt }]}>
              {submittedProduct.price.toLocaleString()} ETB • 0% Extra Buyer Fee
            </Text>
            <Text style={[styles.summaryMetaSub, { color: colors.textMuted }]}>
              Campus: {submittedProduct.campus}
              {submittedProduct.address ? ` • ${submittedProduct.address}` : ""}
            </Text>
          </View>

          {submittedProduct.checkoutUrl && (
            <>
              <TouchableOpacity
                onPress={() => Linking.openURL(submittedProduct.checkoutUrl!)}
                style={[styles.actionBtnPrimary, { backgroundColor: "#059669" }]}
                activeOpacity={0.85}
              >
                <ExternalLink size={18} color="#FFFFFF" />
                <Text style={styles.actionBtnPrimaryText}>Open TXSure Payment Page</Text>
              </TouchableOpacity>

              {submittedProduct.paymentId && (
                <TouchableOpacity
                  disabled={isSyncingFee}
                  onPress={async () => {
                    setIsSyncingFee(true);
                    try {
                      const res = await syncTxsurePayment({ paymentId: submittedProduct.paymentId });
                      showSuccessToast("Payment Status", `TXSure status: ${res?.txsureStatus || res?.localStatus}`);
                    } catch (e: any) {
                      showErrorToast("Sync Error", e?.message || "Could not check payment status.");
                    } finally {
                      setIsSyncingFee(false);
                    }
                  }}
                  style={[
                    styles.actionBtnSecondary,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                  activeOpacity={0.85}
                >
                  {isSyncingFee ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <RefreshCw size={18} color={colors.primary} />
                  )}
                  <Text style={[styles.actionBtnSecondaryText, { color: colors.primary }]}>
                    Check TXSure Payment Status
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}

          <TouchableOpacity
            onPress={() => {
              resetForm();
              setActiveTab("activity");
            }}
            style={[styles.actionBtnPrimary, { backgroundColor: colors.cobalt }]}
            activeOpacity={0.85}
          >
            <Compass size={18} color="#FFFFFF" />
            <Text style={styles.actionBtnPrimaryText}>View Status in Activity</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={resetForm}
            style={[
              styles.actionBtnSecondary,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            activeOpacity={0.85}
          >
            <PlusCircle size={18} color={colors.textPrimary} />
            <Text style={[styles.actionBtnSecondaryText, { color: colors.textPrimary }]}>
              Post Another Item
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Top Header + Continuous 2-Step Indicator */}
        <View style={[styles.headerBar, { borderBottomColor: colors.border, backgroundColor: colors.headerBg }]}>
          <View style={styles.headerTopRow}>
            <View>
              <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Sell an Item</Text>
              <Text style={[styles.headerSub, { color: colors.textMuted }]}>
                Step {step} of 2 • {step === 1 ? "Item Details" : "Visibility & Contact"}
              </Text>
            </View>
          </View>

          <View style={styles.stepTabsRow}>
            <TouchableOpacity
              onPress={() => {
                setStep(1);
                scrollToTop();
              }}
              style={[
                styles.stepPill,
                {
                  backgroundColor: step === 1 ? "#059669" : colors.background,
                  borderColor: step === 1 ? "#059669" : colors.border,
                },
              ]}
              activeOpacity={0.85}
            >
              {step > 1 ? (
                <Check size={15} color="#059669" />
              ) : (
                <Package size={15} color="#FFFFFF" />
              )}
              <Text
                style={[
                  styles.stepPillText,
                  { color: step === 1 ? "#FFFFFF" : colors.textPrimary },
                ]}
              >
                1. Item Details
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleNextStep}
              style={[
                styles.stepPill,
                {
                  backgroundColor: step === 2 ? "#059669" : colors.background,
                  borderColor: step === 2 ? "#059669" : colors.border,
                },
              ]}
              activeOpacity={0.85}
            >
              <ShieldCheck size={15} color={step === 2 ? "#FFFFFF" : colors.textMuted} />
              <Text
                style={[
                  styles.stepPillText,
                  { color: step === 2 ? "#FFFFFF" : colors.textMuted },
                ]}
              >
                2. Visibility & Contact
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 1 ? (
            <Animatable.View animation="fadeIn" duration={220} style={styles.stepBody}>
              {/* Photos */}
              <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Item Photos</Text>
                  <Text style={[styles.sectionHint, { color: colors.textMuted }]}>
                    {photos.length}/5 added
                  </Text>
                </View>

                {photos.length === 0 ? (
                  <View
                    style={[
                      styles.emptyPhotoBox,
                      { borderColor: colors.border, backgroundColor: colors.background },
                    ]}
                  >
                    <ImageIcon size={32} color={colors.cobalt} />
                    <Text style={[styles.emptyPhotoText, { color: colors.textMuted }]}>
                      Add clear photos (tap a photo later to set Cover)
                    </Text>
                    <View style={styles.photoBtnRow}>
                      <TouchableOpacity
                        onPress={handlePickFromDevice}
                        style={[styles.photoActionBtn, { backgroundColor: colors.cobalt }]}
                        activeOpacity={0.85}
                      >
                        <FolderOpen size={16} color="#FFFFFF" />
                        <Text style={styles.photoActionText}>Gallery</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={handleCameraSnap}
                        style={[styles.photoActionBtn, { backgroundColor: colors.primary }]}
                        activeOpacity={0.85}
                      >
                        <Camera size={16} color="#FFFFFF" />
                        <Text style={styles.photoActionText}>Camera</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.photoStrip}
                    >
                      {photos.map((uri, idx) => (
                        <TouchableOpacity
                          key={`${uri}-${idx}`}
                          onPress={() => setCoverIndex(idx)}
                          style={[
                            styles.photoThumbWrap,
                            {
                              borderColor: coverIndex === idx ? colors.primary : colors.border,
                            },
                          ]}
                          activeOpacity={0.85}
                        >
                          <Image source={{ uri }} style={styles.photoThumb} />
                          {coverIndex === idx && (
                            <View style={[styles.coverBadge, { backgroundColor: colors.primary }]}>
                              <Text style={styles.coverBadgeText}>Cover</Text>
                            </View>
                          )}
                          <TouchableOpacity
                            onPress={() => handleRemovePhoto(idx)}
                            style={styles.removePhotoBtn}
                          >
                            <XCircle size={20} color="#EF4444" />
                          </TouchableOpacity>
                        </TouchableOpacity>
                      ))}

                      {photos.length < 5 && (
                        <TouchableOpacity
                          onPress={handlePickFromDevice}
                          style={[
                            styles.addMoreTile,
                            { borderColor: colors.border, backgroundColor: colors.background },
                          ]}
                        >
                          <Plus size={24} color={colors.cobalt} />
                          <Text style={[styles.addMoreLabel, { color: colors.textMuted }]}>Add</Text>
                        </TouchableOpacity>
                      )}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Title & Description */}
              <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Basic Details</Text>

                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Item Title *</Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g. HP EliteBook 840 G6 Core i5"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.spaciousInput,
                    { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.textPrimary },
                  ]}
                />

                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Description *</Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Condition, battery life, included charger/accessories, defects..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  style={[
                    styles.spaciousInput,
                    styles.multilineInput,
                    { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.textPrimary },
                  ]}
                />

                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Category</Text>
                <View style={styles.chipsWrap}>
                  {CATEGORY_OPTIONS.map((item) => {
                    const active = category === item.id;
                    return (
                      <TouchableOpacity
                        key={item.id}
                        onPress={() => setCategory(item.id)}
                        style={[
                          styles.chipBtn,
                          {
                            backgroundColor: active ? colors.cobalt : colors.background,
                            borderColor: active ? colors.cobalt : colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.chipText, { color: active ? "#FFFFFF" : colors.textPrimary }]}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Condition</Text>
                <View style={styles.chipsWrap}>
                  {CONDITION_OPTIONS.map((cond) => {
                    const active = condition === cond;
                    return (
                      <TouchableOpacity
                        key={cond}
                        onPress={() => setCondition(cond)}
                        style={[
                          styles.chipBtn,
                          {
                            backgroundColor: active ? colors.primary : colors.background,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.chipText, { color: active ? "#FFFFFF" : colors.textPrimary }]}>
                          {cond}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Pricing & Barter */}
              <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Pricing</Text>
                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Asking Price (ETB) *</Text>
                <TextInput
                  value={price}
                  onChangeText={(txt) =>
                    setPrice(txt.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1"))
                  }
                  placeholder="e.g. 24500"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                  style={[
                    styles.spaciousInput,
                    { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.textPrimary },
                  ]}
                />

                <View style={[styles.feeNoticeBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <View style={styles.feeRow}>
                    <Text style={[styles.feeLabel, { color: colors.textMuted }]}>Buyer Pays</Text>
                    <Text style={[styles.feeValue, { color: colors.textPrimary }]}>
                      {numericPrice > 0 ? `${numericPrice.toLocaleString()} ETB (0% markup)` : "—"}
                    </Text>
                  </View>
                  <View style={styles.feeRow}>
                    <Text style={[styles.feeLabel, { color: colors.textMuted }]}>
                      Seller Posting Fee ({postingFeeLabel})
                    </Text>
                    <Text style={[styles.feeValue, { color: colors.primary }]}>
                      {numericPrice > 0 ? `${estimatedPostingFee.toLocaleString()} ETB` : "—"}
                    </Text>
                  </View>
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
                      Open to Item Swap / Trade
                    </Text>
                    <Text style={[styles.switchSub, { color: colors.textMuted }]}>
                      Let campus buyers offer another item in trade with cash difference.
                    </Text>
                  </View>
                  <Switch
                    value={allowBarter}
                    onValueChange={setAllowBarter}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>

              <TouchableOpacity
                onPress={handleNextStep}
                style={[styles.submitBtn, { backgroundColor: "#059669" }]}
                activeOpacity={0.85}
              >
                <Text style={styles.submitBtnText}>Save &amp; Continue</Text>
                <ArrowRight size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </Animatable.View>
          ) : (
            <Animatable.View animation="fadeIn" duration={220} style={styles.stepBody}>
              {/* Campus & Meetup Spot */}
              <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.fieldLabel, { color: colors.textMuted, marginTop: 0 }]}>Campus *</Text>
                <View style={styles.chipsWrap}>
                  {campusChoices.map((c) => {
                    const active = campus === c;
                    return (
                      <TouchableOpacity
                        key={c}
                        onPress={() => setCampus(c)}
                        style={[
                          styles.chipBtn,
                          {
                            backgroundColor: active ? "#059669" : colors.background,
                            borderColor: active ? "#059669" : colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.chipText, { color: active ? "#FFFFFF" : colors.textPrimary }]}>
                          {c}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                  Meetup Spot{showSellerContact ? " *" : " (Optional)"}
                </Text>
                <TextInput
                  value={sellerContactAddress}
                  onChangeText={setSellerContactAddress}
                  placeholder="e.g. KIOT Main Gate, Dorm Block 4"
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
                  style={[
                    styles.spaciousInput,
                    styles.addressInput,
                    { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.textPrimary },
                  ]}
                />
              </View>

              {/* Visibility Preferences & Contact */}
              <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.switchRow}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
                      Show My Contact Directly
                    </Text>
                  </View>
                  <Switch
                    value={showSellerContact}
                    onValueChange={setShowSellerContact}
                    trackColor={{ false: colors.border, true: "#059669" }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                {showSellerContact && (
                  <View style={styles.contactFieldsBox}>
                    <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                      Phone Number *
                    </Text>
                    <TextInput
                      value={contactPhone}
                      onChangeText={setContactPhone}
                      placeholder="+251 9XX XXX XXX"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="phone-pad"
                      style={[
                        styles.spaciousContactInput,
                        { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.textPrimary },
                      ]}
                    />

                    <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                      Telegram / WhatsApp (Optional)
                    </Text>
                    <TextInput
                      value={contactHandle}
                      onChangeText={setContactHandle}
                      placeholder="@username"
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="none"
                      style={[
                        styles.spaciousContactInput,
                        { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.textPrimary },
                      ]}
                    />
                  </View>
                )}

                <View style={[styles.switchRow, { marginTop: 12 }]}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
                      Allow Protected Online Checkout
                    </Text>
                  </View>
                  <Switch
                    value={allowInAppP2P}
                    onValueChange={setAllowInAppP2P}
                    trackColor={{ false: colors.border, true: "#059669" }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                {estimatedPostingFee > 0 && (
                  <View style={[styles.feeNoticeBox, { backgroundColor: colors.background, borderColor: colors.border, marginTop: 12, gap: 10 }]}>
                    <View style={styles.feeRow}>
                      <Text style={[styles.feeLabel, { color: colors.textMuted }]}>
                        Posting Fee ({postingFeeLabel})
                      </Text>
                      <Text style={[styles.feeValue, { color: "#059669" }]}>
                        ETB {estimatedPostingFee.toFixed(2)}
                      </Text>
                    </View>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <TouchableOpacity
                        onPress={() => setFeePayMethod("MANUAL")}
                        style={{
                          flex: 1,
                          paddingVertical: 8,
                          paddingHorizontal: 10,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: feePayMethod === "MANUAL" ? "#059669" : colors.border,
                          backgroundColor: feePayMethod === "MANUAL" ? "rgba(5,150,105,0.1)" : colors.card,
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: "700", color: feePayMethod === "MANUAL" ? "#059669" : colors.textSecondary, textAlign: "center" }}>
                          Manual Transfer (Rec.)
                        </Text>
                      </TouchableOpacity>
                      {(platformSettings as any)?.txsureConfigured !== false && (
                        <TouchableOpacity
                          onPress={() => setFeePayMethod("TXSURE")}
                          style={{
                            flex: 1,
                            paddingVertical: 8,
                            paddingHorizontal: 10,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: feePayMethod === "TXSURE" ? "#059669" : colors.border,
                            backgroundColor: feePayMethod === "TXSURE" ? "rgba(5,150,105,0.1)" : colors.card,
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: "700", color: feePayMethod === "TXSURE" ? "#059669" : colors.textSecondary, textAlign: "center" }}>
                            TXSure Online
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    {feePayMethod === "MANUAL" && (
                      <View style={{ gap: 8 }}>
                        <View style={{ flexDirection: "row", gap: 8 }}>
                          <TouchableOpacity
                            onPress={() => setFeeChannel("TELEBIRR")}
                            style={{
                              flex: 1,
                              paddingVertical: 6,
                              borderRadius: 999,
                              backgroundColor: feeChannel === "TELEBIRR" ? "#059669" : colors.card,
                              borderWidth: 1,
                              borderColor: feeChannel === "TELEBIRR" ? "#059669" : colors.border,
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: "700", color: feeChannel === "TELEBIRR" ? "#FFF" : colors.textSecondary, textAlign: "center" }}>
                              Telebirr ({platformSettings?.telebirrAccount || "0911002233"})
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => setFeeChannel("CBE_TRANSFER")}
                            style={{
                              flex: 1,
                              paddingVertical: 6,
                              borderRadius: 999,
                              backgroundColor: feeChannel === "CBE_TRANSFER" ? "#059669" : colors.card,
                              borderWidth: 1,
                              borderColor: feeChannel === "CBE_TRANSFER" ? "#059669" : colors.border,
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: "700", color: feeChannel === "CBE_TRANSFER" ? "#FFF" : colors.textSecondary, textAlign: "center" }}>
                              CBE ({platformSettings?.cbeAccount || "1000234567891"})
                            </Text>
                          </TouchableOpacity>
                        </View>
                        <TextInput
                          value={feeTransactionRef}
                          onChangeText={setFeeTransactionRef}
                          placeholder="Enter Telebirr/CBE Transfer Code (e.g. BL72K9M4X1)"
                          placeholderTextColor={colors.textMuted}
                          style={[
                            styles.spaciousContactInput,
                            { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.textPrimary },
                          ]}
                        />
                      </View>
                    )}
                  </View>
                )}

                <View style={[styles.switchRow, { marginTop: 12 }]}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[styles.switchTitle, { color: colors.textPrimary }]}>
                      Accept Terms &amp; Listing Policy *
                    </Text>
                  </View>
                  <Switch
                    value={termsAccepted}
                    onValueChange={setTermsAccepted}
                    trackColor={{ false: colors.border, true: "#059669" }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>

              {/* Step 2 Navigation Buttons */}
              <View style={styles.step2ActionsRow}>
                <TouchableOpacity
                  onPress={handleBackStep}
                  disabled={isSubmitting}
                  style={[
                    styles.backBtn,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                  activeOpacity={0.85}
                >
                  <ArrowLeft size={18} color={colors.textPrimary} />
                  <Text style={[styles.backBtnText, { color: colors.textPrimary }]}>Back</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={isSubmitting}
                  style={[
                    styles.submitBtn,
                    {
                      flex: 1,
                      marginTop: 0,
                      backgroundColor: isSubmitting ? colors.textMuted : "#059669",
                    },
                  ]}
                  activeOpacity={0.85}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <CheckCircle2 size={18} color="#FFFFFF" />
                      <Text style={styles.submitBtnText}>
                        {estimatedPostingFee > 0
                          ? `Submit & Pay ${estimatedPostingFee.toFixed(2)} ETB`
                          : "Submit Listing"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </Animatable.View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  headerTitle: { fontSize: 20, fontWeight: "800" },
  headerSub: { fontSize: 12, marginTop: 2, fontWeight: "500" },
  badgeZeroMarkup: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeZeroText: { fontSize: 11, fontWeight: "700" },
  stepTabsRow: {
    flexDirection: "row",
    gap: 8,
  },
  stepPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  stepPillText: { fontSize: 12.5, fontWeight: "700" },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  stepBody: { gap: 14 },
  sectionCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15.5, fontWeight: "700", marginBottom: 4 },
  sectionSubText: { fontSize: 12.5, marginBottom: 8, lineHeight: 18 },
  sectionHint: { fontSize: 12, fontWeight: "600" },
  emptyPhotoBox: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
    gap: 10,
  },
  emptyPhotoText: { fontSize: 12.5, textAlign: "center" },
  photoBtnRow: { flexDirection: "row", gap: 10, marginTop: 4 },
  photoActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  photoActionText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  photoStrip: { gap: 10, paddingVertical: 4 },
  photoThumbWrap: {
    width: 92,
    height: 92,
    borderRadius: 14,
    borderWidth: 2,
    overflow: "hidden",
    position: "relative",
  },
  photoThumb: { width: "100%", height: "100%" },
  coverBadge: {
    position: "absolute",
    left: 5,
    bottom: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  coverBadgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  removePhotoBtn: {
    position: "absolute",
    top: 3,
    right: 3,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
  },
  addMoreTile: {
    width: 92,
    height: 92,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  addMoreLabel: { fontSize: 11, fontWeight: "600" },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: "600",
    marginTop: 10,
    marginBottom: 6,
  },
  spaciousInput: {
    minHeight: 46,
    borderWidth: 0,
    borderRadius: 23,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
  },
  multilineInput: {
    minHeight: 96,
    borderRadius: 18,
    paddingTop: 12,
  },
  addressInput: {
    minHeight: 68,
    borderRadius: 18,
    paddingTop: 12,
  },
  spaciousContactInput: {
    minHeight: 48,
    borderWidth: 0,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14.5,
    width: "100%",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 2,
  },
  chipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipText: { fontSize: 12.5, fontWeight: "600" },
  feeNoticeBox: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  feeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  feeLabel: { fontSize: 12.5, fontWeight: "500" },
  feeValue: { fontSize: 13, fontWeight: "700", flexShrink: 1, textAlign: "right" },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  switchTitle: { fontSize: 14, fontWeight: "700" },
  switchSub: { fontSize: 12, marginTop: 2, lineHeight: 17 },
  prefCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  contactFieldsBox: {
    marginTop: 8,
    paddingTop: 6,
    gap: 2,
  },
  hiddenContactNote: {
    fontSize: 12,
    fontStyle: "italic",
    marginTop: 8,
  },
  step2ActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 1,
  },
  backBtnText: { fontSize: 14, fontWeight: "700" },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
    shadowColor: "#F97316",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 8,
  },
  submitBtnText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  successContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  successIconBox: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: { fontSize: 22, fontWeight: "800", textAlign: "center" },
  successSub: { fontSize: 13.5, textAlign: "center", lineHeight: 20, marginBottom: 6 },
  liveSummaryBox: {
    width: "100%",
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 4,
    marginBottom: 8,
  },
  summaryItemTitle: { fontSize: 16, fontWeight: "700" },
  summaryMetaText: { fontSize: 14, fontWeight: "700" },
  summaryMetaSub: { fontSize: 12.5, marginTop: 2 },
  actionBtnPrimary: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
  },
  actionBtnPrimaryText: { color: "#FFFFFF", fontSize: 14.5, fontWeight: "700" },
  actionBtnSecondary: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  actionBtnSecondaryText: { fontSize: 14, fontWeight: "700" },
  authRequiredContainer: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  authRequiredCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    gap: 12,
  },
  authIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  authRequiredTitle: { fontSize: 19, fontWeight: "800", textAlign: "center" },
  authRequiredSub: { fontSize: 13.5, textAlign: "center", lineHeight: 20, marginBottom: 6 },
});
