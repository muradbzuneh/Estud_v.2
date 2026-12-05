import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Linking,
  ActivityIndicator,
} from "react-native";
import * as Animatable from "react-native-animatable";
import {
  Sparkles,
  CheckCircle2,
  Download,
  X,
  ShieldCheck,
  RefreshCw,
  Smartphone,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { showSuccessToast, showErrorToast } from "../utils/toast";

export function MobileUpdateModal() {
  const {
    isUpdateModalVisible,
    setUpdateModalVisible,
    appVersion,
    upgradeAppVersion,
    applyOtaUpdate,
    isOtaUpdateReady,
    colors,
    language,
    serverRelease,
  } = useApp();
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateFinished, setUpdateFinished] = useState(false);

  if (!isUpdateModalVisible) return null;

  const handleClose = () => {
    setIsUpdating(false);
    setUpdateFinished(false);
    setUpdateModalVisible(false);
  };

  const targetVer = serverRelease?.version
    ? `v${serverRelease.version.replace(/^v/i, "")}`
    : "v2.5.1";

  const handleDownloadUpdate = async () => {
    setIsUpdating(true);
    try {
      const otaApplied = await applyOtaUpdate();
      if (!otaApplied) {
        if (serverRelease?.downloadUrl) {
          Linking.openURL(serverRelease.downloadUrl).catch(() => {});
        } else {
          showErrorToast(
            language === "am" ? "ዝመና አልተገኘም" : "OTA Bundle Not Published Yet",
            language === "am"
              ? "አዲሱ APK ወይም EAS Update ገና አልተጫነም።"
              : `No OTA bundle found for ${appVersion}. Install the new ${targetVer} APK or publish via EAS.`
          );
        }
      }
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Modal
      visible={isUpdateModalVisible}
      animationType="fade"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Animatable.View
          animation="zoomIn"
          duration={300}
          style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          {/* Close button */}
          <TouchableOpacity
            onPress={handleClose}
            style={[styles.closeBtn, { backgroundColor: "#F1F5F9" }]}
          >
            <X size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.iconCircle, { backgroundColor: "#FEF3C7" }]}>
              <Sparkles size={26} color="#F59E0B" />
            </View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {language === "am" ? "የቤኪሴ ዝመና ማዕከል" : "Bekise Release Hub"}
            </Text>
            <View style={styles.versionBadge}>
              <Text style={styles.versionBadgeText}>{appVersion} Latest Release</Text>
            </View>
          </View>

          {/* Body */}
          <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
            <View style={[styles.releaseBox, { backgroundColor: "#F8FAFC", borderColor: colors.border }]}>
              <Text style={[styles.releaseTitle, { color: colors.textPrimary }]}>
                {serverRelease?.title || (language === "am" ? "በዚህ ስሪት ምን አዲስ ነገር አለ?" : "What's New in This Release:")}
              </Text>

              {(serverRelease?.releaseNotes && serverRelease.releaseNotes.length > 0
                ? serverRelease.releaseNotes
                : [
                    "Real-Time Buy, Sell & Exchange Admin Activation Sync",
                    "Instant Over-The-Air (OTA) App Updates via expo-updates",
                    "New Campus Navy & Signature Orange UI + Preloader",
                  ]
              ).map((note, idx) => (
                <View key={idx} style={styles.featureRow}>
                  <CheckCircle2 size={15} color="#10B981" />
                  <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                    {note}
                  </Text>
                </View>
              ))}
            </View>

            {/* In-App Over-The-Air Status */}
            <View style={[styles.statusBox, { backgroundColor: colors.cobaltLight, borderColor: colors.cobalt }]}>
              <Smartphone size={16} color={colors.cobalt} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.statusBoxText, { color: colors.cobalt }]}>
                  {isOtaUpdateReady
                    ? `Over-The-Air Update Ready (${targetVer})`
                    : `In-App Update Sync (${targetVer})`}
                </Text>
                <Text style={{ fontSize: 9, color: colors.textSecondary, marginTop: 2 }}>
                  Updates directly inside the app — no APK reinstall needed
                </Text>
              </View>
            </View>

          </ScrollView>

          {/* Action Buttons */}
          <View style={{ gap: 8 }}>
            {serverRelease?.downloadUrl ? (
              <TouchableOpacity
                onPress={() => {
                  Linking.openURL(serverRelease.downloadUrl!).catch(() => {
                    showSuccessToast(
                      language === "am" ? "ማውረጃ" : "Update Installer",
                      language === "am" ? "አዲሱ APK በቅርቡ ይከፈታል።" : "Opening installer package..."
                    );
                  });
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  paddingVertical: 10,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: "#F8FAFC",
                }}
              >
                <Download size={14} color={colors.cobalt} />
                <Text style={{ fontSize: 11, fontWeight: "700", color: colors.cobalt }}>
                  Optional Native APK ({targetVer})
                </Text>
              </TouchableOpacity>
            ) : null}

            {updateFinished ? (
              <TouchableOpacity
                onPress={handleClose}
                style={[styles.actionBtn, { backgroundColor: "#10B981" }]}
              >
                <CheckCircle2 size={16} color="#FFFFFF" />
                <Text style={styles.actionBtnText}>
                  {language === "am" ? "ዝመናው ተጠናቋል • ዝጋ" : "Up to Date • Done"}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={handleDownloadUpdate}
                disabled={isUpdating}
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              >
                {isUpdating ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.actionBtnText}>
                      {language === "am" ? "ዝመናው እየተጫነ ነው..." : `Applying Update (${appVersion})...`}
                    </Text>
                  </>
                ) : (
                  <>
                    <RefreshCw size={15} color="#FFFFFF" />
                    <Text style={styles.actionBtnText}>
                      {language === "am" ? `የቅርብ ጊዜውን ስሪት ጫን (${appVersion})` : `Apply & Refresh ${appVersion}`}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </Animatable.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(7, 13, 30, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 10,
  },
  closeBtn: {
    alignSelf: "flex-end",
    padding: 6,
    borderRadius: 16,
    marginBottom: 6,
  },
  header: {
    alignItems: "center",
    marginBottom: 16,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  versionBadge: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 6,
  },
  versionBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#1D6BF3",
  },
  scroll: {
    maxHeight: 280,
    marginBottom: 16,
  },
  releaseBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
    gap: 8,
  },
  releaseTitle: {
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 4,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  featureText: {
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
    fontWeight: "500",
  },
  statusBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusBoxText: {
    fontSize: 10,
    fontWeight: "700",
    flex: 1,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 16,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  actionBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
});
