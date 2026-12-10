import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Node-only HTTP client used for the optional Telegram proxy; load it from node_modules instead of bundling.
  serverExternalPackages: ["undici"],
  images: {
    // Portfolio card photos (src/data/projects.ts)
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default withNextIntl(nextConfig);
