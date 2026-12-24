/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}"],
  theme: {
    // Square corners everywhere: with no values here, rounded classes don't exist.
    borderRadius: {},
    extend: {
      // The app itself stays neutral, so the only strong color on screen is the one being worked on.
      colors: {
        page: "rgb(var(--ui-page) / <alpha-value>)",
        well: "rgb(var(--ui-well) / <alpha-value>)",
        line: "rgb(var(--ui-line) / <alpha-value>)",
        ink: "rgb(var(--ui-ink) / <alpha-value>)",
        dim: "rgb(var(--ui-dim) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-archivo)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
