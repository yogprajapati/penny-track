import type { NextConfig } from "next";

// A strict Content-Security-Policy is deliberately omitted here: getting it
// right requires enumerating every script/style/connect source Next.js dev
// mode, Radix portals, UploadThing, and Google avatars need, and an
// untested CSP is more likely to silently break the app than protect it.
// The headers below are safe, well-understood defaults that don't have
// that failure mode.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
