import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import { MapPin, Bell, User, LogIn, ChevronDown, Menu } from "lucide-react-native";
import { EstudLogo } from "./EstudLogo";
import { useApp } from "../context/AppContext";

interface MobileHeaderProps {
  campusName?: string;
  unreadCount?: number;
  isAuthenticated?: boolean;
  avatarUrl?: string;
  onCampusPress?: () => void;
  onNotificationsPress?: () => void;
  onProfilePress?: () => void;
  onAuthPress?: () => void;
  onMenuPress?: () => void;
}

export function MobileHeader({
  campusName = "AAU 4 Kilo",
  unreadCount = 1,
  isAuthenticated = true,
  avatarUrl,
  onCampusPress,
  onNotificationsPress,
  onProfilePress,
  onAuthPress,
  onMenuPress,
}: MobileHeaderProps) {
  const { colors, t, isLiveConnected } = useApp();
  const isDark = colors.mode === "dark";

  return (
    <View style={[styles.container, { backgroundColor: colors.headerBg, borderBottomColor: colors.border }]}>
      {/* Left: Clean Menu Button + Official Estud Brand Mark */}
      <View style={styles.leftSection}>
        <TouchableOpacity
          onPress={onMenuPress}
          activeOpacity={0.7}
          style={[styles.menuBtn, { backgroundColor: colors.inputBg }]}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Menu size={19} color={colors.textPrimary} />
        </TouchableOpacity>
        <EstudLogo size={25} showText={true} variant={isDark ? "dark" : "light"} />
      </View>

      {/* Right: Integrated Campus + Live Indicator Pill, Bell & Profile */}
      <View style={styles.rightSection}>
        <TouchableOpacity
          onPress={onCampusPress}
          activeOpacity={0.75}
          style={[
            styles.campusPill,
            {
              backgroundColor: colors.cobaltLight,
              borderColor: isDark ? colors.border : "#DBEAFE",
            },
          ]}
        >
          <View
            style={[
              styles.liveDot,
              { backgroundColor: isLiveConnected ? "#10B981" : "#F59E0B" },
            ]}
          />
          <MapPin size={11} color={colors.cobalt} />
          <Text numberOfLines={1} style={[styles.campusText, { color: colors.textPrimary }]}>
            {campusName}
          </Text>
          <ChevronDown size={11} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onNotificationsPress}
          activeOpacity={0.75}
          style={[styles.iconButton, { backgroundColor: colors.inputBg }]}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Bell size={18} color={colors.textPrimary} />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        {isAuthenticated ? (
          <TouchableOpacity
            onPress={onProfilePress}
            activeOpacity={0.8}
            style={[
              styles.avatarWrapper,
              { borderColor: colors.primary, backgroundColor: colors.primaryLight },
            ]}
          >
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <User size={16} color={colors.primary} />
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={onAuthPress}
            activeOpacity={0.8}
            style={[styles.signInButton, { backgroundColor: colors.primary }]}
          >
            <LogIn size={13} color="#FFFFFF" />
            <Text style={styles.signInText}>{t.signIn}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 56,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    borderBottomWidth: 1,
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  rightSection: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    marginLeft: 8,
  },
  campusPill: {
    height: 34,
    maxWidth: 132,
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 9,
    borderRadius: 17,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    flexShrink: 0,
  },
  campusText: {
    fontSize: 11,
    fontWeight: "700",
    flexShrink: 1,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    flexShrink: 0,
  },
  badge: {
    position: "absolute",
    top: 2,
    right: 2,
    backgroundColor: "#EF4444",
    borderRadius: 8,
    minWidth: 15,
    height: 15,
    paddingHorizontal: 3,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: "800",
  },
  avatarWrapper: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: "hidden",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  signInButton: {
    height: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 11,
    borderRadius: 17,
    flexShrink: 0,
  },
  signInText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
});
