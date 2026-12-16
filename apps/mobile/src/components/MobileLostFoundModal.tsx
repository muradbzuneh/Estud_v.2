import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  ActivityIndicator,
} from "react-native";
import * as Animatable from "react-native-animatable";
import {
  X,
  PlusCircle,
  MapPin,
  Clock,
  ShieldCheck,
  Phone,
  Sparkles,
  Upload,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { MobileLostFoundRecord } from "../utils/api";
import { showSuccessToast, showErrorToast } from "../utils/toast";
import { pickImageFromDevice } from "../utils/imagePicker";

interface MobileLostFoundModalProps {
  visible: boolean;
  onClose: () => void;
}

const LF_CATEGORIES = [
  "Student IDs",
  "Tech & Calculators",
  "Dorm Keys",
  "Textbooks",
  "Bags & Items",
];

export function MobileLostFoundModal({ visible, onClose }: MobileLostFoundModalProps) {
  const {
    colors,
    currentCampus,
    language,
    t,
    isAuthenticated,
    setAuthModalVisible,
    lostFoundItems,
    myLostFoundItems,
    submitLostFoundReport,
    submitLostFoundClaim,
  } = useApp();

  const [activeTab, setActiveTab] = useState<"ALL" | "FOUND" | "LOST" | "MINE">("ALL");
  const [isReporting, setIsReporting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportType, setReportType] = useState<"LOST" | "FOUND">("FOUND");

  // Form inputs
  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] = useState(LF_CATEGORIES[0]);
  const [formLocation, setFormLocation] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formSecretMark, setFormSecretMark] = useState("");
  const [formContact, setFormContact] = useState("");
  const [formPhoto, setFormPhoto] = useState<string | null>(null);

  // Claim modal state
  const [claimingItem, setClaimingItem] = useState<MobileLostFoundRecord | null>(null);
  const [claimProof, setClaimProof] = useState("");
  const [claimContact, setClaimContact] = useState("");

  if (!visible) return null;

  const handleReportSubmit = async () => {
    if (!isAuthenticated) {
      setAuthModalVisible(true);
      return;
    }
    if (!formTitle.trim() || !formLocation.trim() || !formDescription.trim()) {
      showErrorToast(
        language === "am" ? "ያልተሟሉ መረጃዎች" : "Missing Details",
        language === "am"
          ? "እባክዎ ስም፣ ቦታ እና መግለጫ ይሙሉ።"
          : "Please fill item title, location, and description."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await submitLostFoundReport({
        type: reportType,
        title: formTitle.trim(),
        category: formCategory,
        campusName: currentCampus.split("(")[0].trim(),
        locationDetail: formLocation.trim(),
        description: formDescription.trim(),
        privateOwnershipMark: formSecretMark.trim() || undefined,
        contactPhone: formContact.trim() || undefined,
        imageUrls: formPhoto ? [formPhoto] : undefined,
      });

      setIsReporting(false);
      setActiveTab("MINE");
      setFormTitle("");
      setFormLocation("");
      setFormDescription("");
      setFormSecretMark("");
      setFormContact("");
      setFormPhoto(null);
    } catch (err: any) {
      showErrorToast(
        language === "am" ? "መላክ አልተሳካም" : "Submission Failed",
        err?.message || "Could not submit report"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClaimSubmit = async () => {
    if (!isAuthenticated) {
      setAuthModalVisible(true);
      return;
    }
    if (!claimProof.trim() || !claimingItem) {
      showErrorToast(
        language === "am" ? "ማስረጃ ያስፈልጋል" : "Proof Required",
        language === "am"
          ? "የባለቤትነት ማረጋገጫ መግለጫ ይጻፉ።"
          : "Please enter identifying proof."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await submitLostFoundClaim({
        reportId: claimingItem.id,
        privateProofDescription: claimProof.trim(),
        claimantContact: claimContact.trim() || undefined,
      });
      setClaimingItem(null);
      setClaimProof("");
      setClaimContact("");
    } catch (err: any) {
      showErrorToast(
        language === "am" ? "ጥያቄው አልተላከም" : "Claim Failed",
        err?.message || "Could not submit claim"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const sourceList = activeTab === "MINE" ? myLostFoundItems : lostFoundItems;
  const filteredItems =
    activeTab === "ALL" || activeTab === "MINE"
      ? sourceList
      : sourceList.filter((i) => i.type === activeTab);

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animatable.View
          animation="fadeInUp"
          duration={300}
          style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.iconCircle, { backgroundColor: "#ECFDF5" }]}>
                <Sparkles size={20} color="#10B981" />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.textPrimary }]}>
                  {t.lostFoundTitle}
                </Text>
                <Text style={[styles.subTitle, { color: colors.textSecondary }]}>
                  {t.lostFoundSub}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: "#F1F5F9" }]}>
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Subheader Action Bar */}
          <View style={styles.navRow}>
            <View style={[styles.tabBar, { backgroundColor: "#F1F5F9" }]}>
              {(["ALL", "FOUND", "LOST", "MINE"] as const).map((tab) => (
                <TouchableOpacity
                  key={tab}
                  onPress={() => {
                    setIsReporting(false);
                    setClaimingItem(null);
                    setActiveTab(tab);
                  }}
                  style={[
                    styles.tabItem,
                    activeTab === tab && !isReporting && [styles.tabItemActive, { backgroundColor: colors.card }],
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.tabText,
                      { color: activeTab === tab && !isReporting ? colors.primary : colors.textMuted },
                    ]}
                  >
                    {tab === "ALL"
                      ? t.catAll
                      : tab === "FOUND"
                      ? (language === "am" ? "የተገኙ" : "Found")
                      : tab === "LOST"
                      ? (language === "am" ? "የጠፉ" : "Lost")
                      : (language === "am" ? "የኔ" : "Mine")}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              onPress={() => {
                setClaimingItem(null);
                setIsReporting(!isReporting);
              }}
              style={[styles.reportBtn, { backgroundColor: isReporting ? "#EF4444" : "#10B981" }]}
            >
              <PlusCircle size={14} color="#FFFFFF" />
              <Text style={styles.reportBtnText}>
                {isReporting ? t.cancelBtn : t.btnReport}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Body Content */}
          <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
            {isReporting ? (
              /* Report Form */
              <View style={styles.formContainer}>
                <Text style={[styles.formHeader, { color: colors.textPrimary }]}>
                  {language === "am" ? "የጠፋ ወይም የተገኘ ዕቃ ያሳውቁ" : "Submit Lost or Found Notice"}
                </Text>

                {/* Type Switcher */}
                <View style={styles.typeSwitchRow}>
                  <TouchableOpacity
                    onPress={() => setReportType("FOUND")}
                    style={[
                      styles.typeSwitchBtn,
                      reportType === "FOUND" && { backgroundColor: "#10B981" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeSwitchText,
                        { color: reportType === "FOUND" ? "#FFFFFF" : colors.textSecondary },
                      ]}
                    >
                      {language === "am" ? "ዕቃ አግኝቻለሁ" : "I Found an Item"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setReportType("LOST")}
                    style={[
                      styles.typeSwitchBtn,
                      reportType === "LOST" && { backgroundColor: "#F59E0B" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeSwitchText,
                        { color: reportType === "LOST" ? "#FFFFFF" : colors.textSecondary },
                      ]}
                    >
                      {language === "am" ? "ዕቃ ጠፍቶብኛል" : "I Lost an Item"}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>{t.itemTitleLabel}</Text>
                  <TextInput
                    placeholder={language === "am" ? "ለምሳሌ፡ የKIOT መታወቂያ ወይም ካልኩሌተር" : "e.g. KIOT Student ID, Calculator"}
                    placeholderTextColor={colors.textMuted}
                    value={formTitle}
                    onChangeText={setFormTitle}
                    style={[styles.input, { backgroundColor: "#F8FAFC", color: colors.textPrimary, borderColor: colors.border }]}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>{t.categoryLabel}</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
                    {LF_CATEGORIES.map((cat) => (
                      <TouchableOpacity
                        key={cat}
                        onPress={() => setFormCategory(cat)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 10,
                          borderWidth: 1,
                          marginRight: 8,
                          backgroundColor: formCategory === cat ? colors.primaryLight : "#F8FAFC",
                          borderColor: formCategory === cat ? colors.primary : colors.border,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: "700",
                            color: formCategory === cat ? colors.primary : colors.textSecondary,
                          }}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>
                    {language === "am" ? "የተገኘበት / የጠፋበት ቦታ *" : "Location Found / Last Seen *"}
                  </Text>
                  <TextInput
                    placeholder={language === "am" ? "ለምሳሌ፡ ቤተ መጻሕፍት 2ኛ ፎቅ" : "e.g. Science Library 2nd floor"}
                    placeholderTextColor={colors.textMuted}
                    value={formLocation}
                    onChangeText={setFormLocation}
                    style={[styles.input, { backgroundColor: "#F8FAFC", color: colors.textPrimary, borderColor: colors.border }]}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>{t.itemDescriptionLabel}</Text>
                  <TextInput
                    placeholder={language === "am" ? "ቀለም፣ ልዩ ምልክት ወይም ዝርዝር..." : "Color, condition, distinguishing details..."}
                    placeholderTextColor={colors.textMuted}
                    multiline
                    numberOfLines={3}
                    value={formDescription}
                    onChangeText={setFormDescription}
                    style={[styles.textArea, { backgroundColor: "#F8FAFC", color: colors.textPrimary, borderColor: colors.border }]}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>{t.contactOptionalLabel}</Text>
                  <TextInput
                    placeholder="0911..."
                    keyboardType="phone-pad"
                    placeholderTextColor={colors.textMuted}
                    value={formContact}
                    onChangeText={setFormContact}
                    style={[styles.input, { backgroundColor: "#F8FAFC", color: colors.textPrimary, borderColor: colors.border }]}
                  />
                </View>

                {reportType === "FOUND" && (
                  <View style={styles.inputGroup}>
                    <Text style={[styles.label, { color: "#F59E0B" }]}>
                      {language === "am" ? "የባለቤትነት ማረጋገጫ ጥያቄ (አማራጭ)" : "Ownership Verification Hint (Optional)"}
                    </Text>
                    <TextInput
                      placeholder={language === "am" ? "ለምሳሌ፡ በጀርባው ላይ ያለ ምልክት" : "e.g. Sticker or initials only owner knows"}
                      placeholderTextColor={colors.textMuted}
                      value={formSecretMark}
                      onChangeText={setFormSecretMark}
                      style={[styles.input, { backgroundColor: "#F8FAFC", color: colors.textPrimary, borderColor: "#F59E0B" }]}
                    />
                  </View>
                )}

                <TouchableOpacity
                  onPress={async () => {
                    const uri = await pickImageFromDevice();
                    if (uri) setFormPhoto(uri);
                  }}
                  style={[
                    styles.cancelBtn,
                    {
                      borderColor: formPhoto ? "#10B981" : colors.border,
                      flexDirection: "row",
                      justifyContent: "center",
                      gap: 8,
                      paddingVertical: 10,
                    },
                  ]}
                >
                  <Upload size={14} color={formPhoto ? "#10B981" : colors.primary} />
                  <Text style={{ fontSize: 12, fontWeight: "700", color: formPhoto ? "#10B981" : colors.primary }}>
                    {formPhoto
                      ? (language === "am" ? "ፎቶ ተያይዟል ✓" : "Photo Attached ✓")
                      : (language === "am" ? "ፎቶ ያያይዙ (አማራጭ)" : "Attach Photo (Optional)")}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleReportSubmit}
                  disabled={isSubmitting}
                  style={[
                    styles.submitBtn,
                    { backgroundColor: reportType === "FOUND" ? "#10B981" : "#F59E0B", opacity: isSubmitting ? 0.75 : 1 },
                  ]}
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitBtnText}>{t.submitBtn}</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : claimingItem ? (
              /* Claim Proof Form */
              <View style={styles.formContainer}>
                <Text style={[styles.formHeader, { color: colors.textPrimary }]}>
                  {t.btnClaim}: {claimingItem.title}
                </Text>
                <Text style={[styles.formSub, { color: colors.textSecondary }]}>
                  {claimingItem.campus} &bull; {claimingItem.locationDetail || "Campus Hub"}
                </Text>

                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>
                    {language === "am" ? "የባለቤትነት ማረጋገጫ *" : "Ownership Proof *"}
                  </Text>
                  <TextInput
                    placeholder={language === "am" ? "የመታወቂያ ቁጥር ወይም ልዩ ምልክት..." : "State ID number or private mark..."}
                    placeholderTextColor={colors.textMuted}
                    multiline
                    numberOfLines={4}
                    value={claimProof}
                    onChangeText={setClaimProof}
                    style={[styles.textArea, { backgroundColor: "#F8FAFC", color: colors.textPrimary, borderColor: colors.border }]}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>{t.contactOptionalLabel}</Text>
                  <TextInput
                    placeholder="0911..."
                    keyboardType="phone-pad"
                    placeholderTextColor={colors.textMuted}
                    value={claimContact}
                    onChangeText={setClaimContact}
                    style={[styles.input, { backgroundColor: "#F8FAFC", color: colors.textPrimary, borderColor: colors.border }]}
                  />
                </View>

                <View style={styles.formActionsRow}>
                  <TouchableOpacity
                    onPress={() => setClaimingItem(null)}
                    style={[styles.cancelBtn, { borderColor: colors.border }]}
                  >
                    <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>{t.cancelBtn}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleClaimSubmit}
                    disabled={isSubmitting}
                    style={[styles.submitClaimBtn, { backgroundColor: "#10B981", opacity: isSubmitting ? 0.75 : 1 }]}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.submitBtnText}>{t.submitBtn}</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ) : filteredItems.length === 0 ? (
              <View style={{ paddingVertical: 34, alignItems: "center", gap: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: colors.textPrimary }}>
                  {activeTab === "MINE"
                    ? (language === "am" ? "ምንም ሪፖርት የለም" : "No submitted reports yet")
                    : (language === "am" ? "ምንም የጸደቀ ሪፖርት የለም" : "No approved items yet")}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, textAlign: "center" }}>
                  {t.lostFoundSub}
                </Text>
              </View>
            ) : (
              /* Item List */
              <View style={styles.itemsList}>
                {filteredItems.map((item) => {
                  const isPending = item.status === "PENDING_APPROVAL";
                  const isRejected = item.status === "REJECTED";
                  const isClaimSubmitted = item.status === "CLAIM_SUBMITTED";
                  return (
                    <View
                      key={item.id}
                      style={[styles.itemCard, { backgroundColor: "#F8FAFC", borderColor: colors.border }]}
                    >
                      <View style={styles.itemHeader}>
                        <View style={styles.itemBadges}>
                          <View
                            style={[
                              styles.typeBadge,
                              { backgroundColor: item.type === "FOUND" ? "#10B981" : "#F59E0B" },
                            ]}
                          >
                            <Text style={styles.typeBadgeText}>{item.type}</Text>
                          </View>
                          <Text style={[styles.categoryText, { color: colors.textSecondary }]}>
                            {item.category}
                          </Text>
                        </View>

                        {isPending ? (
                          <View style={styles.claimPendingBadge}>
                            <Text style={styles.claimPendingText}>{t.lostFoundPendingNotice}</Text>
                          </View>
                        ) : isRejected ? (
                          <View style={[styles.claimPendingBadge, { backgroundColor: "rgba(239,68,68,0.16)" }]}>
                            <Text style={[styles.claimPendingText, { color: "#EF4444" }]}>{t.rejectedLabel}</Text>
                          </View>
                        ) : isClaimSubmitted ? (
                          <View style={styles.claimPendingBadge}>
                            <Text style={styles.claimPendingText}>
                              {language === "am" ? "ጥያቄ ቀርቧል" : "Claim Pending"}
                            </Text>
                          </View>
                        ) : (
                          <View style={styles.activeHubBadge}>
                            <Text style={styles.activeHubText}>
                              {language === "am" ? "ጸድቋል" : "Approved"}
                            </Text>
                          </View>
                        )}
                      </View>

                      {item.imageUrl ? (
                        <Image
                          source={{ uri: item.imageUrl }}
                          style={{ width: "100%", height: 120, borderRadius: 10, marginBottom: 8 }}
                          resizeMode="cover"
                        />
                      ) : null}

                      <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                      <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{item.description}</Text>

                      <View style={styles.locationRow}>
                        <MapPin size={12} color="#10B981" />
                        <Text style={[styles.locationText, { color: colors.textSecondary }]}>
                          {item.campus} &bull; {item.locationDetail || "Campus Desk"}
                        </Text>
                      </View>

                      <View style={styles.bottomRow}>
                        <View style={styles.dateRow}>
                          <Clock size={11} color={colors.textMuted} />
                          <Text style={[styles.dateText, { color: colors.textMuted }]}>
                            {item.date}
                          </Text>
                        </View>

                        {!isPending && !isRejected && (
                          <TouchableOpacity
                            onPress={() => setClaimingItem(item)}
                            style={[
                              styles.claimBtn,
                              item.type === "LOST" && { backgroundColor: "#F59E0B" },
                            ]}
                          >
                            {item.type === "FOUND" ? (
                              <ShieldCheck size={12} color="#FFFFFF" />
                            ) : (
                              <Phone size={12} color="#FFFFFF" />
                            )}
                            <Text style={styles.claimBtnText}>
                              {item.type === "FOUND"
                                ? t.btnClaim
                                : (language === "am" ? "አግኝቼዋለሁ" : "I Found This")}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </Animatable.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(7, 13, 30, 0.75)",
    justifyContent: "flex-end",
  },
  modalCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
    maxHeight: "88%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "900",
  },
  subTitle: {
    fontSize: 11,
    marginTop: 1,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 16,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  tabBar: {
    flexDirection: "row",
    borderRadius: 999,
    padding: 3,
    flex: 1,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 7,
    borderRadius: 999,
  },
  tabItemActive: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  tabText: {
    fontSize: 11,
    fontWeight: "800",
  },
  reportBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  reportBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  scroll: {
    maxHeight: 460,
  },
  itemsList: {
    gap: 12,
    paddingBottom: 16,
  },
  itemCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  itemBadges: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  typeBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "900",
  },
  categoryText: {
    fontSize: 10,
    fontWeight: "600",
  },
  claimPendingBadge: {
    backgroundColor: "rgba(168, 85, 247, 0.15)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  claimPendingText: {
    color: "#A855F7",
    fontSize: 9,
    fontWeight: "700",
  },
  activeHubBadge: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  activeHubText: {
    color: "#10B981",
    fontSize: 9,
    fontWeight: "700",
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 3,
  },
  itemDesc: {
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 8,
  },
  locationText: {
    fontSize: 10,
    fontWeight: "600",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(150, 150, 150, 0.2)",
    paddingTop: 8,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  dateText: {
    fontSize: 10,
  },
  claimBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#10B981",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  claimBtnText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  formContainer: {
    paddingVertical: 6,
    gap: 10,
  },
  formHeader: {
    fontSize: 14,
    fontWeight: "800",
  },
  formSub: {
    fontSize: 11,
  },
  typeSwitchRow: {
    flexDirection: "row",
    gap: 8,
  },
  typeSwitchBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(150, 150, 150, 0.2)",
  },
  typeSwitchText: {
    fontSize: 11,
    fontWeight: "800",
  },
  inputGroup: {
    gap: 4,
  },
  label: {
    fontSize: 10,
    fontWeight: "700",
  },
  input: {
    height: 42,
    borderRadius: 21,
    borderWidth: 0,
    paddingHorizontal: 14,
    fontSize: 12,
  },
  textArea: {
    borderRadius: 16,
    borderWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 12,
    textAlignVertical: "top",
  },
  submitBtn: {
    height: 44,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  formActionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontSize: 11,
    fontWeight: "700",
  },
  submitClaimBtn: {
    flex: 2,
    height: 42,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
});
