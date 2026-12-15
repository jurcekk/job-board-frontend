import { defineConfig } from "vitest/config";

// Compares our Zod schemas with the running backend (npm run test:contract). Read-only.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { environment: "node", include: ["src/**/*.contract.test.ts"] },
});
