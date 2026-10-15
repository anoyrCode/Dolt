/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "#F7F8FA", dark: "#0F0F10" },
        surface: { DEFAULT: "#FFFFFF", dark: "#171719" },
        border: { DEFAULT: "#E5E7EB", dark: "#27272A" },
        muted: { DEFAULT: "#F1F3F6", dark: "#1F1F23" },
        "text-primary": { DEFAULT: "#18181B", dark: "#FAFAFA" },
        "text-secondary": { DEFAULT: "#71717A", dark: "#A1A1AA" },
        "text-on-muted": { DEFAULT: "#52525B", dark: "#A1A1AA" },
        accent: { DEFAULT: "#2563EB", dark: "#3B82F6" },
        "accent-soft": { DEFAULT: "#E0EAFF", dark: "#1C3360" },
        "accent-soft-fg": { DEFAULT: "#1D4ED8", dark: "#93C5FD" },
        success: { DEFAULT: "#15803D", dark: "#4ADE80" },
        "success-soft": { DEFAULT: "#E8F7EE", dark: "#12261A" },
        danger: { DEFAULT: "#DC2626", dark: "#F87171" },
        "danger-soft": { DEFAULT: "#FDECEC", dark: "#2A1515" },
      },
      borderRadius: {
        sm: "8px",
        DEFAULT: "10px",
        lg: "12px",
      },
      // Tightened tracking for Inter at display sizes (visual refresh §4.1).
      letterSpacing: {
        title: "-0.6px",
        number: "-0.5px",
        brand: "-0.3px",
      },
    },
  },
  // Weight comes from the app Text component, which picks the matching Inter
  // file (§19); Tailwind's fontWeight would make Android synthesize bold.
  corePlugins: { fontWeight: false },
  plugins: [],
};
