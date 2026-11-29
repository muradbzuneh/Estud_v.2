import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Path, Polygon, Circle } from "react-native-svg";

export type MobileLogoVariant = "light" | "dark" | "app-icon-light" | "app-icon-dark";

interface EstudLogoProps {
  size?: number;
  variant?: MobileLogoVariant;
  showText?: boolean;
}

export function EstudLogo({
  size = 28,
  variant = "light",
  showText = true,
}: EstudLogoProps) {
  const isDark = variant === "dark" || variant === "app-icon-dark";
  const isAppIcon = variant === "app-icon-light" || variant === "app-icon-dark";

  const capColor = isDark ? "#FFFFFF" : "#0A2458";
  const capAccent = "#F97316";
  const eColor = "#F97316";
  const textColor = isDark ? "#FFFFFF" : "#0A2458";

  const markHeight = Math.round(size * 1.08);
  const markWidth = Math.round(markHeight * (36 / 44));
  const wordSize = Math.round(size * 0.78);

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconWrapper,
          isAppIcon && {
            width: size,
            height: size,
            borderRadius: Math.round(size * 0.26),
            backgroundColor: isDark ? "#0A2458" : "#FFF7ED",
            borderWidth: 1,
            borderColor: isDark ? "rgba(255,255,255,0.14)" : "rgba(249,115,22,0.25)",
          },
        ]}
      >
        <Svg
          width={isAppIcon ? Math.round(size * 0.72) : markWidth}
          height={isAppIcon ? Math.round(size * 0.84) : markHeight}
          viewBox="0 0 36 44"
          fill="none"
        >
          {/* Crisp Graduation Cap sitting cleanly above the 'e' */}
          <Polygon points="18,2 34,8.5 18,15 2,8.5" fill={capColor} />
          <Path
            d="M8.5 12V17.5C8.5 19.3 12.8 20.8 18 20.8C23.2 20.8 27.5 19.3 27.5 17.5V12L18 15.5L8.5 12Z"
            fill={capColor}
            opacity={0.94}
          />
          <Path
            d="M4.5 9.8V17"
            stroke={capAccent}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <Circle cx="4.5" cy="18.6" r="1.9" fill={capAccent} />

          {/* Bold Geometric Orange 'e' aligned flush to the bottom baseline */}
          <Path
            d="M29.8 32.2C29.8 26.8 25.5 22.8 19.1 22.8C12.4 22.8 7.8 27.3 7.8 33.4C7.8 39.6 12.4 43.6 19.4 43.6C24.1 43.6 27.6 41.7 29.3 38.6L24.8 36.2C23.7 37.8 21.8 38.7 19.5 38.7C16.2 38.7 13.9 37.1 13.4 34.7H29.7C29.8 33.9 29.8 33.1 29.8 32.2ZM13.6 31.1C14.2 28.8 16.3 27.2 19.0 27.2C21.7 27.2 23.7 28.8 24.2 31.1H13.6Z"
            fill={eColor}
          />
        </Svg>
      </View>

      {showText && (
        <Text
          style={[
            styles.logoText,
            {
              fontSize: wordSize,
              lineHeight: wordSize,
              color: textColor,
              marginLeft: -2,
              marginBottom: 1,
            },
          ]}
        >
          stud
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  iconWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontWeight: "900",
    letterSpacing: -0.7,
    includeFontPadding: false,
  },
});
