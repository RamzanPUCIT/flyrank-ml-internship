import type { NextConfig } from "next";

// STATIC_EXPORT=1 builds a static site for GitHub Pages (served from docs/dashboard/).
// Cache Components and Partial Prefetching are not supported with static export, so they stay on only for server builds.
const isStaticExport = process.env.STATIC_EXPORT === "1";
const basePath = isStaticExport ? "/flyrank-ml-internship/dashboard" : "";

const turbopack: NextConfig["turbopack"] = {
  rules: {
    "*.css": {
      loaders: ["@tailwindcss/turbopack"],
      as: "*.css",
    },
  },
};

const nextConfig: NextConfig = isStaticExport
  ? {
      output: "export",
      basePath,
      trailingSlash: true,
      images: { unoptimized: true },
      env: { NEXT_PUBLIC_BASE_PATH: basePath },
      turbopack,
    }
  : {
      cacheComponents: true,
      partialPrefetching: true,
      env: { NEXT_PUBLIC_BASE_PATH: "" },
      turbopack,
    };

export default nextConfig;
