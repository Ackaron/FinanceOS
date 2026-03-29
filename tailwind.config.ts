import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0D1117",
        card: "#161B22",
        "text-primary": "#E6EDF3",
        "text-muted": "#8B949E",
        "accent-success": "#10B981",
        "accent-warning": "#F59E0B",
        "accent-info": "#3B82F6",
        danger: "#EF4444",
      },
      fontFamily: {
        mono: ["var(--font-roboto-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "Liberation Mono", "Courier New", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
