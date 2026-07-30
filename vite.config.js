import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base path — depends on WHERE the built files will live:
//
// 1) Own domain / shared hosting, served from the domain root
//    (e.g. https://mydomain.com/):            base: "/"
//
// 2) Own domain, served from a subfolder
//    (e.g. https://mydomain.com/attendance/):  base: "/attendance/"
//
// 3) GitHub Pages project site
//    (e.g. https://username.github.io/repo/):  base: "/repo/"
export default defineConfig({
  plugins: [react()],
  base: "/school/",
});
