import {
  createContentSecurityPolicy,
  createSecurityHeaderRoutes,
} from "@pixxl-tools/components/security";

// Security headers come from the library (one house policy for every pixxl
// site): CSP, HSTS (two years, includeSubDomains; production only),
// nosniff, DENY framing, referrer and permissions policies, COOP. This site
// adds no third-party sources: everything is served from 'self'.
//
// Only the playground, which runs editor code with `new Function`, starts
// Monaco's blob: workers and lets Monaco inject <style> elements, gets
// 'unsafe-eval', blob: workers and inline styles. Links into it load a new
// document (SiteShell and components/PlaygroundActionLink.tsx), so it never
// runs under another page's policy.
const PLAYGROUND_CSP_SOURCES = {
  script: ["'unsafe-eval'"],
  style: ["'unsafe-inline'"],
  worker: ["blob:"],
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    // `next dev`: eval for React refresh, inline styles for CSS hot reload,
    // the HMR websocket, plain http (no upgrade-insecure-requests, no HSTS).
    const development = process.env.NODE_ENV !== "production";

    // The later rule overrides only the CSP of the first one on the playground.
    return [
      ...createSecurityHeaderRoutes({ development }, "/:path*"),
      {
        headers: [
          {
            key: "Content-Security-Policy",
            value: createContentSecurityPolicy({
              ...PLAYGROUND_CSP_SOURCES,
              development,
            }),
          },
        ],
        source: "/playground/:path*",
      },
    ];
  },
  async redirects() {
    return [
      "plot",
      "render-chart",
      "candlestick",
      "heatmap",
      "sparkline",
      "histogram",
      "renderers",
      "reference",
    ].map((surface) => ({
      destination: `/documentation/6.0.0/${surface}`,
      permanent: true,
      source: `/documentation/${surface}`,
    }));
  },
};

export default nextConfig;
