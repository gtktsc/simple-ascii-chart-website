// 'unsafe-inline' covers Next.js inline bootstrap scripts, the JSON-LD block
// and pixxl's ThemeScript (statically rendered pages carry no nonce) plus
// Monaco's injected styles. Only the playground, which runs editor code with
// `new Function` and starts Monaco's workers, gets 'unsafe-eval' and blob:
// workers (R2-025); links into it load a new document (SiteShell and
// components/PlaygroundActionLink.tsx), so it never runs under another
// page's policy.
// `next dev` needs eval and a websocket for HMR everywhere and runs over
// plain http, so it skips upgrade-insecure-requests.
function buildContentSecurityPolicy(isDevelopment, { playground = false } = {}) {
  const evalSource = playground || isDevelopment ? " 'unsafe-eval'" : "";
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src 'self' 'unsafe-inline'${evalSource}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    isDevelopment ? "connect-src 'self' ws:" : "connect-src 'self'",
    playground ? "worker-src 'self' blob:" : "worker-src 'self'",
    "manifest-src 'self'",
  ];

  return (
    isDevelopment ? directives : [...directives, "upgrade-insecure-requests"]
  ).join("; ");
}

// HSTS is sent by the app as well as by Vercel, so every deployment (and a
// self-hosted `next start` behind TLS) keeps it; `next dev` runs over plain
// http and skips it. Subdomains are covered by the gtktsc.com apex policy.
const STRICT_TRANSPORT_SECURITY = "max-age=63072000";

function buildSecurityHeaders(isDevelopment) {
  return [
    {
      key: "Content-Security-Policy",
      value: buildContentSecurityPolicy(isDevelopment),
    },
    ...(isDevelopment
      ? []
      : [{ key: "Strict-Transport-Security", value: STRICT_TRANSPORT_SECURITY }]),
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
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    const isDevelopment = process.env.NODE_ENV !== "production";

    // The later rule overrides the CSP of the first one on the playground.
    return [
      {
        headers: buildSecurityHeaders(isDevelopment),
        source: "/:path*",
      },
      {
        headers: [
          {
            key: "Content-Security-Policy",
            value: buildContentSecurityPolicy(isDevelopment, { playground: true }),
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

module.exports = nextConfig;
