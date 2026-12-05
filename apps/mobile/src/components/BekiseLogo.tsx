import React from "react";
import { View, Image, StyleSheet } from "react-native";

export type MobileLogoVariant = "light" | "app-icon";

interface BekiseLogoProps {
  size?: number;
  variant?: MobileLogoVariant;
  showText?: boolean;
}

const LOGO_FULL = require("../../assets/logos/bekise-logo.png");
const LOGO_ICON = require("../../assets/logos/bekise-icon.png");

export function BekiseLogo({
  size = 28,
  variant = "light",
  showText = true,
}: BekiseLogoProps) {
  const isAppIcon = variant === "app-icon" || !showText;

  if (isAppIcon) {
    const iconHeight = Math.round(size * 1.05);
    const iconWidth = Math.round(iconHeight * (879 / 696));
    return (
      <View
        style={[
          styles.iconWrapper,
          variant === "app-icon" && {
            width: size,
            height: size,
            borderRadius: Math.round(size * 0.26),
            backgroundColor: "#FFFFFF",
            borderWidth: 1,
            borderColor: "#E6ECF5",
          },
        ]}
      >
        <Image
          source={LOGO_ICON}
          style={{
            width: variant === "app-icon" ? Math.round(size * 0.78) : iconWidth,
            height: variant === "app-icon" ? Math.round(size * 0.64) : iconHeight,
          }}
          resizeMode="contain"
        />
      </View>
    );
  }

  const logoHeight = Math.round(size * 1.06);
  const logoWidth = Math.round(logoHeight * (1674 / 506));

  return (
    <View style={styles.container}>
      <Image
        source={LOGO_FULL}
        style={{ width: logoWidth, height: logoHeight }}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
});
