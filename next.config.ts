import type { NextConfig } from "next";

// cacheComponents / partialPrefetching are disabled on purpose: the project
// rules forbid Next.js caching tricks. Route Handlers stay dynamic and every
// client fetch uses `cache: "no-store"`.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
