import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["src/**/*.contract.test.ts", "node_modules/**"],
    env: { NEXT_PUBLIC_API_URL: "http://api.test", NEXT_PUBLIC_API_MODE: "demo", TZ: "Europe/Brussels" },
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      // Generated shadcn parts, thin route files (covered end to end) and test helpers.
      exclude: ["src/components/ui/**", "src/app/**", "src/test/**", "src/**/*.test.{ts,tsx}"],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 80 },
    },
  },
});
