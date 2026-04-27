export const APP_NAME = "Gali'Pet";
export const APP_VERSION = "1.0.0";

// Supabase — replace with your project values or use .env
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

// Stripe
export const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_KEY ?? "";
export const STRIPE_SECRET_KEY = process.env.EXPO_PUBLIC_STRIPE_SECRET ?? "";

// Google OAuth
export const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? "";

// Design tokens (mirror tailwind config — useful for StyleSheet fallbacks)
export const COLORS = {
  primary: "#6C63FF",
  primaryLight: "#F0EFFE",
  accent: "#FF6B6B",
  accentLight: "#FFF0F0",
  surface: "#FFFFFF",
  surfaceSecondary: "#F8F7FF",
  surfaceTertiary: "#F0EFFE",
  textPrimary: "#1A1A2E",
  textSecondary: "#6B7280",
  textMuted: "#9CA3AF",
  success: "#22C55E",
  warning: "#F59E0B",
  error: "#EF4444",
  info: "#3B82F6",
  border: "#E5E7EB",
  shadow: "#000000",
};

export const SIZES = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FONT_SIZES = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 24,
  "2xl": 28,
  "3xl": 34,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
};
