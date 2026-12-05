export type ThemeMode = "light";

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
  border: "#EEF1F6",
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
  inputBg: "#F3F5F9",
  headerBg: "#FFFFFF",
  tabBarBg: "#FFFFFF",
  tabBarBorder: "#EEF1F6",
  heroNavy: "#081C44",
};

export function getThemeColors(_mode?: ThemeMode): ColorPalette {
  return lightColors;
}
