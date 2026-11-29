import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        // Deep Campus Navy dark theme palette (matches Preloader & Hero Navy)
        twilight: {
          950: "#050F26",
          900: "#071633", // Deepest campus navy page background
          850: "#0A2047", // Dark navbar & headers
          800: "#0F2958", // Dark cards & container panels
          750: "#15336B", // Dark inputs & nested sub-cards
          700: "#1D4285", // Dark borders & dividers
          600: "#2753A3", // Dark active borders
          500: "#3B6EC8",
          400: "#7DA2E3", // Dark secondary & placeholder text
          300: "#B2C9F2", // Dark body & subtitle text
          200: "#D2E0F9",
          100: "#EAF1FD",
          50: "#F5F8FE",
        },
        // Trust Cobalt Blue (matches Hero Blue & Student Badges)
        brand: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#1d6bf3", // Vibrant Cobalt Blue
          700: "#144ecc", // Hover state
          800: "#0A2458", // Deep Campus Navy
          900: "#081C44",
          950: "#051330",
        },
        // Primary Action: Signature Estud Vibrant Orange (matches Mockup CTAs & Logo 'e')
        gold: {
          50: "#fff7ed",
          100: "#ffedd5",
          200: "#fed7aa",
          300: "#fdba74",
          400: "#fb923c", // Luminous Orange
          500: "#f97316", // Signature Vibrant Orange
          600: "#ea580c", // Darker orange hover
          700: "#c2410c",
          800: "#9a3412",
          900: "#7c2d12",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
