/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary:   "#8A6642",
        secondary: "#00904B",
        error:     "#F44336",
        warning:   "#FFC107",
      },
      backgroundImage: {
        'soft-primary-gradient': "linear-gradient(to right, rgba(169, 123, 80, 0.1), #ffffff)",
        'form-header-gradient':  "linear-gradient(to right, rgba(169, 123, 80, 0.5), rgba(229, 231, 235, 0.5))",
      },
    },
  },
  plugins: [],
}
