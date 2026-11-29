import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Path,
  Polygon,
  Circle,
} from "react-native-svg";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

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
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entrance animation
    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
    ]).start();

    // Smooth continuous spinner rotation
    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1050,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinLoop.start();

    // Smooth fade-out before unmounting
    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 380,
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

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <StatusBar style="light" />

      {/* Deep Royal Navy Gradient Background + Sweeping Orange Wave */}
      <Svg
        width={SCREEN_WIDTH}
        height={SCREEN_HEIGHT}
        viewBox="0 0 390 844"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id="navyBg" x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0%" stopColor="#081C44" />
            <Stop offset="48%" stopColor="#0C2E6B" />
            <Stop offset="100%" stopColor="#051330" />
          </LinearGradient>
          <RadialGradient id="centerGlow" cx="50%" cy="42%" r="45%">
            <Stop offset="0%" stopColor="#1D6BF3" stopOpacity="0.32" />
            <Stop offset="100%" stopColor="#081C44" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="orangeWave" x1="0" y1="0" x2="1" y2="0.4">
            <Stop offset="0%" stopColor="#FB923C" stopOpacity="0.92" />
            <Stop offset="55%" stopColor="#F97316" stopOpacity="1" />
            <Stop offset="100%" stopColor="#EA580C" stopOpacity="0.95" />
          </LinearGradient>
        </Defs>

        <Rect width="390" height="844" fill="url(#navyBg)" />
        <Rect width="390" height="844" fill="url(#centerGlow)" />

        {/* Subtle decorative dark arc */}
        <Path
          d="M-30 610 C 120 560, 260 660, 420 585 L 420 844 L -30 844 Z"
          fill="#061638"
          opacity="0.7"
        />

        {/* Signature Sweeping Orange Wave */}
        <Path
          d="M-10 695 C 95 695, 220 655, 395 570 L 395 628 C 235 705, 110 725, -10 715 Z"
          fill="url(#orangeWave)"
        />
      </Svg>

      {/* Center Brand Showcase */}
      <Animated.View
        style={[
          styles.centerContent,
          {
            opacity: contentOpacity,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Crisp White Graduation Cap */}
        <Svg width={94} height={68} viewBox="0 0 96 68" fill="none" style={styles.capSvg}>
          <Polygon points="48,6 92,23 48,40 4,23" fill="#FFFFFF" />
          <Path
            d="M23 30V45C23 50.5 34 55 48 55C62 55 73 50.5 73 45V30L48 40L23 30Z"
            fill="#FFFFFF"
            opacity="0.95"
          />
          <Path
            d="M15 26V45"
            stroke="#F97316"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <Circle cx="15" cy="48" r="4" fill="#F97316" />
        </Svg>

        {/* Signature 'estud' Wordmark */}
        <View style={styles.wordmarkRow}>
          <Svg width={44} height={46} viewBox="0 0 44 46" fill="none">
            <Path
              d="M36 22C36 13.5 29.5 7 19.5 7C9.4 7 2.5 14 2.5 23.8C2.5 33.8 9.6 40.5 20.4 40.5C27.5 40.5 32.9 37.6 35.5 32.7L28.5 28.9C26.7 31.4 23.9 32.7 20.4 32.7C15.5 32.7 12 30.2 11.2 26.2H35.8C35.9 24.8 36 23.4 36 22ZM11.5 20C12.5 16.4 15.6 14 19.6 14C23.6 14 26.6 16.4 27.4 20H11.5Z"
              fill="#F97316"
            />
          </Svg>
          <Text style={styles.wordmarkStud}>stud</Text>
        </View>

        <Text style={styles.tagline}>Buy • Sell • Study Better</Text>
      </Animated.View>

      {/* Bottom Loader & Ethiopia Marketplace Footer */}
      <View style={styles.bottomArea}>
        <Animated.View style={[styles.spinnerWrapper, { transform: [{ rotate: spin }] }]}>
          <Svg width={42} height={42} viewBox="0 0 42 42" fill="none">
            <Circle
              cx="21"
              cy="21"
              r="16"
              stroke="rgba(255,255,255,0.14)"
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
    backgroundColor: "#081C44",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 72,
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -24,
  },
  capSvg: {
    marginBottom: 4,
  },
  wordmarkRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  wordmarkStud: {
    fontSize: 46,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -1.5,
    marginLeft: -4,
  },
  tagline: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: "600",
    color: "#E2E8F0",
    letterSpacing: 0.4,
  },
  bottomArea: {
    alignItems: "center",
    paddingBottom: 16,
  },
  spinnerWrapper: {
    marginBottom: 28,
  },
  footerText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  footerSubText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#F8FAFC",
    marginTop: 2,
  },
});
