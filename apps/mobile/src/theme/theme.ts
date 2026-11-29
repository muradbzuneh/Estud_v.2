export type ThemeMode = "light" | "dark";

export interface ColorPalette {
  mode: ThemeMode;
  background: string;
  card: string;
  cardElevated: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primary: string;      // Signature Action Orange (#F97316)
  primaryLight: string;
  primaryDark: string;
  cobalt: string;       // Trust Cobalt Blue (#1D6BF3)
  cobaltLight: string;
  navy: string;         // Deep Campus Navy (#0A2458)
  accent: string;       // Warm Orange-Amber Accent
  accentLight: string;
  success: string;
  successLight: string;
  danger: string;
  dangerLight: string;
  inputBg: string;
  headerBg: string;
  tabBarBg: string;
  tabBarBorder: string;
  heroNavy: string;
}

export const lightColors: ColorPalette = {
  mode: "light",
  background: "#F5F7FB",
  card: "#FFFFFF",
  cardElevated: "#FFFFFF",
  border: "#E6ECF5",
  borderStrong: "#CBD5E1",
  textPrimary: "#0A1B3D",
  textSecondary: "#475569",
  textMuted: "#94A3B8",
  primary: "#F97316",       // Signature Vibrant Orange
  primaryLight: "#FFF7ED",
  primaryDark: "#EA580C",
  cobalt: "#1D6BF3",        // Campus Trust Cobalt Blue
  cobaltLight: "#EFF6FF",
  navy: "#0A2458",          // Deep Royal Navy
  accent: "#F97316",
  accentLight: "#FFEDD5",
  success: "#10B981",
  successLight: "#ECFDF5",
  danger: "#EF4444",
  dangerLight: "#FEE2E2",
  inputBg: "#F1F5F9",
  headerBg: "#FFFFFF",
  tabBarBg: "#FFFFFF",
  tabBarBorder: "#E6ECF5",
  heroNavy: "#081C44",
};

export const darkColors: ColorPalette = {
  mode: "dark",
  background: "#06122B",    // Deep Midnight Navy
  card: "#0C1E42",          // Elevated Navy Card
  cardElevated: "#132B59",  // Nested Navy Surface
  border: "rgba(255, 255, 255, 0.10)",
  borderStrong: "rgba(255, 255, 255, 0.20)",
  textPrimary: "#F8FAFC",
  textSecondary: "#A3B8DF",
  textMuted: "#647CA8",
  primary: "#FB923C",       // Luminous Orange for Dark Mode
  primaryLight: "rgba(249, 115, 22, 0.16)",
  primaryDark: "#F97316",
  cobalt: "#60A5FA",        // Crisp Sky-Cobalt for Dark Mode
  cobaltLight: "rgba(29, 107, 243, 0.18)",
  navy: "#081C44",
  accent: "#FB923C",
  accentLight: "rgba(251, 146, 60, 0.18)",
  success: "#34D399",
  successLight: "rgba(52, 211, 153, 0.16)",
  danger: "#F87171",
  dangerLight: "rgba(248, 113, 113, 0.16)",
  inputBg: "#0F244D",
  headerBg: "#081736",
  tabBarBg: "#081736",
  tabBarBorder: "rgba(255, 255, 255, 0.08)",
  heroNavy: "#081C44",
};

export function getThemeColors(mode: ThemeMode): ColorPalette {
  return mode === "dark" ? darkColors : lightColors;
}
