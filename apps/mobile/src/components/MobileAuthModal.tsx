import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import {
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
  User,
  X,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { showErrorToast, showInfoToast } from "../utils/toast";

const DEFAULT_CAMPUS = "Wollo University – KIOT Campus";

export function MobileAuthModal() {
  const {
    isAuthModalVisible,
    setAuthModalVisible,
    authenticateWithBackend,
    loginWithGoogle,
    campuses,
    colors,
    language,
  } = useApp();

  const { height: windowHeight } = useWindowDimensions();
  const campusOptions = campuses && campuses.length > 0 ? campuses : [DEFAULT_CAMPUS];

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [campus, setCampus] = useState(campusOptions[0] || DEFAULT_CAMPUS);
  const [isCampusDropdownOpen, setCampusDropdownOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  useEffect(() => {
    if (campusOptions.length > 0 && !campusOptions.includes(campus)) {
      setCampus(campusOptions[0]);
    }
  }, [campusOptions, campus]);

  if (!isAuthModalVisible) return null;

  const clearInputs = () => {
    setName("");
    setEmail("");
    setPassword("");
    setCampusDropdownOpen(false);
  };

  const handleClose = () => {
    clearInputs();
    setAuthModalVisible(false);
  };

  const switchMode = (nextMode: "signin" | "signup") => {
    setMode(nextMode);
    setCampusDropdownOpen(false);
  };

  const handleGoogleSignIn = async () => {
    if (isGoogleLoading || isLoading) return;
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
      clearInputs();
    } catch {
      showErrorToast(
        language === "am" ? "የGoogle መግቢያ ስህተት" : "Google Sign-In Failed",
        "Please check your network and try again"
      );
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (isLoading || isGoogleLoading) return;

    if (mode === "signup" && name.trim().length < 2) {
      showErrorToast(
        language === "am" ? "የተማሪ ስም ይጎድላል" : "Full Name Required",
        "Please enter your full name (at least 2 characters)"
      );
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      showErrorToast(
        language === "am" ? "ትክክለኛ ኢሜይል ያስገቡ" : "Invalid Email",
        "Please enter a valid email address"
      );
      return;
    }
    if (!password.trim() || password.length < 8) {
      showErrorToast(
        language === "am" ? "የይለፍ ቃል አጭር ነው" : "Password Too Short",
        "Password must be at least 8 characters"
      );
      return;
    }

    setIsLoading(true);
    try {
      await authenticateWithBackend(mode, {
        name: name.trim() || "Bekise Student",
        email: email.trim(),
        password,
        campus: campus || DEFAULT_CAMPUS,
      });
      clearInputs();
    } catch (err: any) {
      showErrorToast(
        mode === "signup" ? "Sign Up Failed" : "Sign In Failed",
        err?.message || "Please check your details and try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      visible={isAuthModalVisible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardContainer}
        >
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                maxHeight: Math.round(windowHeight * 0.9),
              },
            ]}
          >
            {/* Card Top Bar */}
            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <View style={[styles.brandBadge, { backgroundColor: colors.primaryLight }]}>
                  <GraduationCap size={18} color={colors.primary} />
                </View>
                <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>
                  {mode === "signin"
                    ? language === "am"
                      ? "ወደ ቤኪሴ ይግቡ"
                      : "Sign In"
                    : language === "am"
                    ? "የተማሪ መለያ ይክፈቱ"
                    : "Create Account"}
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel="Close authentication modal"
                style={styles.closeBtn}
              >
                <X size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Sign In / Sign Up Switcher */}
            <View style={styles.tabToggle}>
              <TouchableOpacity
                onPress={() => switchMode("signin")}
                activeOpacity={0.8}
                style={[styles.toggleBtn, mode === "signin" && styles.toggleBtnActive]}
              >
                <Text
                  style={[
                    styles.toggleBtnText,
                    { color: mode === "signin" ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {language === "am" ? "መግቢያ" : "Sign In"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => switchMode("signup")}
                activeOpacity={0.8}
                style={[styles.toggleBtn, mode === "signup" && styles.toggleBtnActive]}
              >
                <Text
                  style={[
                    styles.toggleBtnText,
                    { color: mode === "signup" ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {language === "am" ? "መመዝገቢያ" : "Sign Up"}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled={true}
              bounces={false}
              contentContainerStyle={styles.scrollContent}
            >
              {/* Full Name (Sign Up only) */}
              {mode === "signup" && (
                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.textPrimary }]}>
                    {language === "am" ? "ሙሉ ስም *" : "Full Name *"}
                  </Text>
                  <View style={[styles.inputWrapper, { borderColor: colors.border }]}>
                    <User size={16} color={colors.textMuted} />
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="e.g. Yohannes Mengistu"
                      placeholderTextColor={colors.textMuted}
                      returnKeyType="next"
                      style={[styles.input, { color: colors.textPrimary }]}
                    />
                  </View>
                </View>
              )}

              {/* University / Campus Dropdown (Sign Up only) */}
              {mode === "signup" && (
                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: colors.textPrimary }]}>
                    {language === "am" ? "ዩኒቨርሲቲ / ካምፓስ *" : "University / Campus *"}
                  </Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    activeOpacity={0.8}
                    onPress={() => setCampusDropdownOpen((prev) => !prev)}
                    style={[
                      styles.dropdownTrigger,
                      {
                        borderColor: isCampusDropdownOpen ? colors.primary : colors.border,
                        backgroundColor: isCampusDropdownOpen ? "#FFFFFF" : "#F8FAFC",
                      },
                    ]}
                  >
                    <View style={styles.dropdownLeft}>
                      <Building2 size={16} color={colors.primary} />
                      <Text
                        numberOfLines={1}
                        style={[styles.dropdownValue, { color: colors.textPrimary }]}
                      >
                        {campus}
                      </Text>
                    </View>
                    {isCampusDropdownOpen ? (
                      <ChevronUp size={17} color={colors.textSecondary} />
                    ) : (
                      <ChevronDown size={17} color={colors.textSecondary} />
                    )}
                  </TouchableOpacity>

                  {isCampusDropdownOpen && (
                    <View style={[styles.dropdownMenu, { borderColor: colors.border }]}>
                      {campusOptions.map((item) => {
                        const isSelected = campus === item;
                        return (
                          <TouchableOpacity
                            key={item}
                            activeOpacity={0.75}
                            onPress={() => {
                              setCampus(item);
                              setCampusDropdownOpen(false);
                            }}
                            style={[
                              styles.dropdownOption,
                              isSelected && { backgroundColor: colors.primaryLight },
                            ]}
                          >
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.dropdownOptionText,
                                {
                                  color: isSelected ? colors.primary : colors.textPrimary,
                                  fontWeight: isSelected ? "700" : "500",
                                },
                              ]}
                            >
                              {item}
                            </Text>
                            {isSelected && <Check size={15} color={colors.primary} />}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              )}

              {/* Email Address */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>
                  {language === "am" ? "ኢሜይል *" : "Email Address *"}
                </Text>
                <View style={[styles.inputWrapper, { borderColor: colors.border }]}>
                  <Mail size={16} color={colors.textMuted} />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="student@wu.edu.et"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    style={[styles.input, { color: colors.textPrimary }]}
                  />
                </View>
              </View>

              {/* Password */}
              <View style={styles.fieldGroup}>
                <View style={styles.passwordHeaderRow}>
                  <Text style={[styles.label, { color: colors.textPrimary, marginBottom: 0 }]}>
                    {language === "am" ? "የይለፍ ቃል *" : "Password *"}
                  </Text>
                  {mode === "signin" && (
                    <TouchableOpacity
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() =>
                        showInfoToast(
                          language === "am" ? "የይለፍ ቃል መቀየሪያ" : "Password Reset",
                          "Check your email inbox for the reset link"
                        )
                      }
                    >
                      <Text style={[styles.forgotText, { color: colors.primary }]}>
                        {language === "am" ? "የይለፍ ቃል ረሱ?" : "Forgot Password?"}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                <View
                  style={[
                    styles.inputWrapper,
                    { borderColor: colors.border, marginTop: 6 },
                  ]}
                >
                  <Lock size={16} color={colors.textMuted} />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="At least 8 characters"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!showPassword}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
                    style={[styles.input, { color: colors.textPrimary }]}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff size={17} color={colors.textMuted} />
                    ) : (
                      <Eye size={17} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Primary Submit Button */}
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={isLoading || isGoogleLoading}
                activeOpacity={0.85}
                style={[styles.submitBtn, { backgroundColor: colors.primary }]}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitBtnText}>
                    {mode === "signin"
                      ? language === "am"
                        ? "ግባ"
                        : "Sign In"
                      : language === "am"
                      ? "መለያ ፍጠር"
                      : "Create Account"}
                  </Text>
                )}
              </TouchableOpacity>

              {/* Divider */}
              <View style={styles.dividerRow}>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                <Text style={[styles.dividerText, { color: colors.textMuted }]}>
                  {language === "am" ? "ወይም" : "OR"}
                </Text>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              </View>

              {/* Google OAuth Button */}
              <TouchableOpacity
                onPress={handleGoogleSignIn}
                disabled={isGoogleLoading || isLoading}
                activeOpacity={0.85}
                style={styles.googleBtn}
              >
                {isGoogleLoading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <>
                    <View style={styles.googleIconCircle}>
                      <Text style={styles.googleG}>G</Text>
                    </View>
                    <Text style={[styles.googleBtnText, { color: colors.textPrimary }]}>
                      {mode === "signin"
                        ? language === "am"
                          ? "በGoogle ይግቡ"
                          : "Continue with Google"
                        : language === "am"
                        ? "በGoogle ይመዝገቡ"
                        : "Sign up with Google"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Subtle Security Note */}
              <View style={styles.securityRow}>
                <ShieldCheck size={14} color="#10B981" />
                <Text style={[styles.securityText, { color: colors.textSecondary }]}>
                  {language === "am"
                    ? "በቤኪሴ የተማሪ ጥበቃ የተረጋገጠ"
                    : "Protected by Bekise Buyer Protection"}
                </Text>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.58)",
    justifyContent: "flex-end",
  },
  keyboardContainer: {
    width: "100%",
    justifyContent: "flex-end",
  },
  modalCard: {
    width: "100%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 28 : 20,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 12,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  tabToggle: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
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
    backgroundColor: "#FFFFFF",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 3,
    elevation: 2,
  },
  toggleBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  scrollContent: {
    paddingBottom: 12,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  passwordHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  forgotText: {
    fontSize: 12,
    fontWeight: "700",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    height: "100%",
    paddingVertical: 0,
  },
  dropdownTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  dropdownLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  dropdownValue: {
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },
  dropdownMenu: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },
  dropdownOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownOptionText: {
    fontSize: 13,
    flex: 1,
    marginRight: 8,
  },
  submitBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    shadowColor: "#F97316",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  submitBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 14,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: "700",
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  googleIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#EA4335",
    alignItems: "center",
    justifyContent: "center",
  },
  googleG: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },
  googleBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
  securityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 14,
  },
  securityText: {
    fontSize: 11,
    fontWeight: "500",
  },
});
