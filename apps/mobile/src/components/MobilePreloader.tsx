import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Rect,
  Path,
  Circle,
} from "react-native-svg";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const BEKISE_LOGO = require("../../assets/logos/bekise-logo.png");

interface MobilePreloaderProps {
  onFinish: () => void;
  durationMs?: number;
}

export function MobilePreloader({
  onFinish,
  durationMs = 2000,
}: MobilePreloaderProps) {
  const spinAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
    ]).start();

    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinLoop.start();

    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 360,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start(() => {
        spinLoop.stop();
        onFinish();
      });
    }, durationMs);

    return () => {
      clearTimeout(timer);
      spinLoop.stop();
    };
  }, [durationMs, fadeAnim, onFinish, scaleAnim, spinAnim, contentOpacity]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const logoWidth = Math.min(SCREEN_WIDTH * 0.66, 260);
  const logoHeight = Math.round(logoWidth * (506 / 1674));

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <StatusBar style="dark" />

      {/* Clean Light Background + Bekise Navy & Orange Accent Wave */}
      <Svg
        width={SCREEN_WIDTH}
        height={SCREEN_HEIGHT}
        viewBox="0 0 390 844"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id="lightBg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFFFFF" />
            <Stop offset="65%" stopColor="#F5F7FB" />
            <Stop offset="100%" stopColor="#EEF3FB" />
          </LinearGradient>
          <LinearGradient id="orangeWave" x1="0" y1="0" x2="1" y2="0.4">
            <Stop offset="0%" stopColor="#FB923C" stopOpacity="0.95" />
            <Stop offset="55%" stopColor="#F97316" stopOpacity="1" />
            <Stop offset="100%" stopColor="#EA580C" stopOpacity="0.95" />
          </LinearGradient>
        </Defs>

        <Rect width="390" height="844" fill="url(#lightBg)" />

        {/* Subtle Navy Bottom Curve */}
        <Path
          d="M-30 715 C 120 675, 265 735, 420 690 L 420 844 L -30 844 Z"
          fill="#0A2458"
          opacity="0.06"
        />

        {/* Signature Sweeping Orange Wave */}
        <Path
          d="M-10 708 C 95 708, 220 676, 395 612 L 395 634 C 235 692, 110 722, -10 718 Z"
          fill="url(#orangeWave)"
        />
      </Svg>

      {/* Center Bekise Brand Showcase */}
      <Animated.View
        style={[
          styles.centerContent,
          {
            opacity: contentOpacity,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Image
          source={BEKISE_LOGO}
          style={{ width: logoWidth, height: logoHeight }}
          resizeMode="contain"
        />
        <Text style={styles.tagline}>Buy • Sell • Trade Safely</Text>
      </Animated.View>

      {/* Bottom Loader & Ethiopia Marketplace Footer */}
      <View style={styles.bottomArea}>
        <Animated.View style={[styles.spinnerWrapper, { transform: [{ rotate: spin }] }]}>
          <Svg width={40} height={40} viewBox="0 0 42 42" fill="none">
            <Circle
              cx="21"
              cy="21"
              r="16"
              stroke="rgba(10, 36, 88, 0.12)"
              strokeWidth="3.5"
            />
            <Path
              d="M21 5 A16 16 0 0 1 37 21"
              stroke="#F97316"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>

        <Text style={styles.footerText}>Your Student Marketplace</Text>
        <Text style={styles.footerSubText}>in Ethiopia 🇪🇹</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 72,
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -20,
  },
  tagline: {
    marginTop: 14,
    fontSize: 14,
    fontWeight: "700",
    color: "#0A2458",
    letterSpacing: 0.4,
  },
  bottomArea: {
    alignItems: "center",
    paddingBottom: 16,
  },
  spinnerWrapper: {
    marginBottom: 24,
  },
  footerText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0A2458",
    letterSpacing: 0.2,
  },
  footerSubText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#F97316",
    marginTop: 2,
  },
});
