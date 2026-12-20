import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.OCI_BUILD === "1" ? { output: "standalone" as const } : {}),
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  outputFileTracingExcludes: { "/*": ["./.env*", "./data/**/*", "./.gstack/**/*", "./.impeccable/**/*", "./tests/**/*", "./.security-build/**/*"] },
  distDir: process.env.SECURITY_BUILD === "1" ? ".security-build" : ".next",
  experimental: { serverActions: { bodySizeLimit: "128kb" } },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
    ] }];
  },
};

export default nextConfig;
