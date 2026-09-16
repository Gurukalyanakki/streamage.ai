/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: "#07070a",
        surface: "rgba(255, 255, 255, 0.035)",
        "surface-hover": "rgba(255, 255, 255, 0.07)",
        "surface-solid": "#0e0e14",
        "surface-card": "rgba(14, 14, 20, 0.85)",
        border: "rgba(255, 255, 255, 0.10)",
        "border-subtle": "rgba(255, 255, 255, 0.06)",
        "border-strong": "rgba(255, 255, 255, 0.18)",
        "border-glow": "rgba(168, 85, 247, 0.35)",
        accent: {
          purple: "#a855f7",
          "purple-light": "#c084fc",
          "purple-dark": "#7e22ce",
          fuchsia: "#d946ef",
          magenta: "#ec4899",
          indigo: "#6366f1",
          "indigo-light": "#818cf8",
          cyan: "#06b6d4",
          emerald: "#10b981",
          amber: "#f59e0b",
          rose: "#f43f5e"
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        display: ['"BubbledotICG-FinePos"', '"Geist Pixel Circle"', 'monospace'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'glow-purple': '0 0 30px -4px rgba(168, 85, 247, 0.45)',
        'glow-fuchsia': '0 0 30px -4px rgba(217, 70, 239, 0.45)',
        'glow-indigo': '0 0 30px -4px rgba(99, 102, 241, 0.45)',
        'glow-cyan': '0 0 25px -4px rgba(6, 182, 212, 0.35)',
        'dark-card': '0 20px 40px -15px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.08)',
        'dark-card-hover': '0 25px 50px -12px rgba(0, 0, 0, 0.9), 0 0 24px -2px rgba(168, 85, 247, 0.25), 0 0 0 1px rgba(168, 85, 247, 0.35)',
      }
    },
  },
  plugins: [],
}
