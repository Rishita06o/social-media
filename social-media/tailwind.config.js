/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        pixora: {
          void: "#07080d",
          deep: "#0c1018",
          surface: "#121a26",
          raised: "#1a2332",
          stroke: "#2a3a50",
          muted: "#8b9cb0",
          ice: "#e8ecf4",
          dim: "#cbd5e1",
          violet: "#a78bfa",
          "violet-deep": "#6d28d9",
          cyan: "#22d3ee",
          teal: "#2dd4bf",
          rose: "#fb7185",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        display: ['"Outfit"', '"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        pixora: "0 4px 32px -8px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(167, 139, 250, 0.06)",
        "pixora-glow": "0 0 48px -12px rgba(109, 40, 217, 0.45)",
        "pixora-cyan": "0 0 40px -10px rgba(34, 211, 238, 0.25)",
      },
      backgroundImage: {
        "pixora-mesh":
          "radial-gradient(ellipse 80% 60% at 20% -10%, rgba(109, 40, 217, 0.18), transparent 50%), radial-gradient(ellipse 60% 50% at 100% 100%, rgba(34, 211, 238, 0.1), transparent 45%)",
        "pixora-shine":
          "linear-gradient(135deg, rgba(167, 139, 250, 0.12) 0%, transparent 50%, rgba(34, 211, 238, 0.08) 100%)",
        "pixora-btn":
          "linear-gradient(135deg, #7c3aed 0%, #5b21b6 45%, #0891b2 100%)",
        "pixora-btn-hover":
          "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 40%, #06b6d4 100%)",
      },
    },
  },
  plugins: [],
};
