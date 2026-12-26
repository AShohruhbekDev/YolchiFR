/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        ink: {
          950: "#0B0E14",
          900: "#121722",
          800: "#181F2E",
          700: "#232B3E",
        },
        brand: {
          400: "#7D8BFF",
          500: "#5B6CFA",
          600: "#4A5BE8",
        },
        canvas: "#0B0E14",
        surface: "#121722",
        "surface-elevated": "#181F2E",
        "border-hairline": "#232B3E",
        accent: "#5B6CFA",
        "accent-hover": "#4A5BE8",
        "emerald-accent": "#10B981",
      },
    },
  },
  plugins: [],
};