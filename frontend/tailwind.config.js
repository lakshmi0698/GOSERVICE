/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./admin/index.html", "./privacy/index.html", "./src/**/*.{ts,tsx}"],
  corePlugins: { container: false }, // site.css defines its own .container
  theme: { extend: {} },
  plugins: [],
};
