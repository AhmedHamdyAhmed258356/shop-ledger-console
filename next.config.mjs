import path from "node:path";

const apiBase = process.env.API_BASE_URL ?? "https://shop-ledger-api-production.up.railway.app";

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // The browser only ever talks to this origin. Everything under /api goes to
    // the deployed Shop Ledger API, so there is no CORS surface and the refresh
    // token can live in an httpOnly cookie.
    return [{ source: "/api/:path*", destination: `${apiBase}/api/:path*` }];
  },
  webpack(config) {
    config.resolve.alias = { ...config.resolve.alias, "@": path.join(process.cwd(), "src") };
    return config;
  },
};

export default nextConfig;
