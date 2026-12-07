import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const isVercel = Boolean(process.env.VERCEL);

export default defineConfig({
  vite: {
    // Keep Vite's public base at the site root. A nested "/assets/" base
    // makes lazy-loaded route chunks resolve to "/assets/assets/<file>" on Vercel.
    base: "/",
  },
  tanstackStart: {
    server: { entry: "server" },
  },
  nitro: isVercel ? { preset: "vercel" } : undefined,
});
