import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Supabase Storage (treatment photos, product shots) is allow-listed here
    // once the bucket exists in Phase 2.
    remotePatterns: [],
    // Default TTL is 60s, so every image re-transforms on cache expiry and
    // burns through Vercel's 5k/month free-tier transformations. 31 days
    // matches Vercel's max CDN cache, so each image+width variant is
    // transformed once instead of continuously.
    minimumCacheTTL: 2678400,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          // Enforced by browsers over HTTPS only (ignored on http://localhost).
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
