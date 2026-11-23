import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Node-only HTTP client used for the optional Telegram proxy; load it from node_modules instead of bundling.
  serverExternalPackages: ["undici"],
};

export default withNextIntl(nextConfig);
