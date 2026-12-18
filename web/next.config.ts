import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    localPatterns: [{ pathname: "/**" }],
  },
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      "next-intl": path.resolve(__dirname, "src/shims/next-intl.ts"),
    };
    config.module.rules.push({
      test: /\.svg$/i,
      issuer: /\.[jt]sx?$/,
      use: ["@svgr/webpack"],
    });
    return config;
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      "*.svg": {
        loaders: ["@svgr/webpack"],
        as: "*.js",
      },
    },
    resolveAlias: {
      "next-intl": path.resolve(__dirname, "src/shims/next-intl.ts"),
    },
  },
};

export default nextConfig;