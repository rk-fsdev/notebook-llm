/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#0f1216",
        panel: "#151922",
        soft: "#9aa4b2",
        brand: "#7b8cff"
      },
      boxShadow: {
        card: "0 6px 18px rgba(0,0,0,0.35)"
      }
    },
  },
  plugins: [],
}

