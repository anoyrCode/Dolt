/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "#FAFAFA", dark: "#0F0F10" },
        surface: { DEFAULT: "#FFFFFF", dark: "#171719" },
        border: { DEFAULT: "#E5E7EB", dark: "#27272A" },
        "text-primary": { DEFAULT: "#18181B", dark: "#FAFAFA" },
        "text-secondary": { DEFAULT: "#71717A", dark: "#A1A1AA" },
        accent: { DEFAULT: "#2563EB", dark: "#3B82F6" },
      },
      borderRadius: {
        sm: "8px",
        DEFAULT: "10px",
        lg: "12px",
      },
    },
  },
  // Weight comes from the app Text component, which picks the matching Inter
  // file (§19); Tailwind's fontWeight would make Android synthesize bold.
  corePlugins: { fontWeight: false },
  plugins: [],
};
