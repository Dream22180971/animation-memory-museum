import type { NextConfig } from "next";
import { animations } from "./src/data/animations.json";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  images: {
    localPatterns: [
      { pathname: "/images/**", search: "" },
      ...animations.filter(({ poster }) => poster.includes("?")).map(({ poster }) => {
        const [pathname, version] = poster.split("?");
        return { pathname, search: `?${version}` };
      }),
    ],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default nextConfig;
