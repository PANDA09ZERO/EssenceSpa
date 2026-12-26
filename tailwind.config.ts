import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        papel: "#F4F4EE",
        hoja: "#FFFFFF",
        tinta: { DEFAULT: "#32301A", suave: "#5C5A46" },
        borde: { DEFAULT: "#DDDCCF", campo: "#A9A893", boton: "#B9B8A4" },
        gris: "#E6E5D9",
        oliva: { DEFAULT: "#4A4B22", suave: "#E8E9D8" },
        luz: { DEFAULT: "#F2C14E", suave: "#FBF0D2", texto: "#5A4308" },
        vino: { DEFAULT: "#6E2436", suave: "#F6E6E8", borde: "#CFA7AE" },
        pared: "#C9C3B4",
      },
      fontFamily: {
        titulo: ["var(--font-titulo)", "Optima", "Candara", "sans-serif"],
        texto: ["var(--font-texto)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
