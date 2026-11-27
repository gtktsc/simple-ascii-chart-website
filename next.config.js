// 'unsafe-eval' is required by the playground, which runs editor code with
// `new Function`; 'unsafe-inline' covers Next.js inline bootstrap scripts and
// Monaco's injected styles. `next dev` additionally needs a websocket for HMR
// and runs over plain http, so it skips upgrade-insecure-requests.
function buildContentSecurityPolicy(isDevelopment) {
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    isDevelopment ? "connect-src 'self' ws:" : "connect-src 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ];

  return (
    isDevelopment ? directives : [...directives, "upgrade-insecure-requests"]
  ).join("; ");
}

// HSTS is intentionally absent: Vercel already sends Strict-Transport-Security.
function buildSecurityHeaders(isDevelopment) {
  return [
    {
      key: "Content-Security-Policy",
      value: buildContentSecurityPolicy(isDevelopment),
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@pixxl-tools/components"],
  async headers() {
    return [
      {
        headers: buildSecurityHeaders(process.env.NODE_ENV !== "production"),
        source: "/:path*",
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

module.exports = nextConfig;
