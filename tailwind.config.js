/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#6C63FF",
          50: "#F0EFFE",
          100: "#E1DFFE",
          200: "#C4BFFC",
          300: "#A69FFA",
          400: "#897FF8",
          500: "#6C63FF",
          600: "#4F45E8",
          700: "#3B32CC",
          800: "#2A23A8",
          900: "#1C1782",
        },
        accent: {
          DEFAULT: "#FF6B6B",
          50: "#FFF0F0",
          100: "#FFE1E1",
          200: "#FFC3C3",
          300: "#FFA5A5",
          400: "#FF8787",
          500: "#FF6B6B",
          600: "#FF3A3A",
          700: "#E81010",
          800: "#B30C0C",
          900: "#7F0808",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          secondary: "#F8F7FF",
          tertiary: "#F0EFFE",
        },
        text: {
          primary: "#1A1A2E",
          secondary: "#6B7280",
          muted: "#9CA3AF",
        },
        success: "#22C55E",
        warning: "#F59E0B",
        error: "#EF4444",
        info: "#3B82F6",
      },
      fontFamily: {
        sans: ["Inter", "System"],
        heading: ["Poppins", "System"],
      },
      borderRadius: {
        xl: "16px",
        "2xl": "20px",
        "3xl": "28px",
      },
    },
  },
  plugins: [],
};
