/**
 * Vitest Configuration for CampusBoard Frontend Unit & Component Tests.
 *
 * Configures jsdom browser emulation, React JSX support, path alias mapping
 * (@/* -> src/*), and Testing Library setup hooks.
 */

import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Vitest test runner configuration
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
