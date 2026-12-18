import type { NextConfig } from "next";
import { animations } from "./src/data/animations.json";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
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
