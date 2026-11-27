import { createRequire } from "node:module";
import { afterEach, test, vi } from "vitest";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const nextConfig = require("../next.config.js");

const PRODUCTION_CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "upgrade-insecure-requests",
].join("; ");

async function getHeaderMap() {
  const rules = await nextConfig.headers();

  assert.equal(rules.length, 1);
  assert.equal(rules[0].source, "/:path*");

  return Object.fromEntries(rules[0].headers.map(({ key, value }) => [key, value]));
}

afterEach(() => {
  vi.unstubAllEnvs();
});

test("production responses carry the full security header set", async () => {
  vi.stubEnv("NODE_ENV", "production");

  assert.deepEqual(await getHeaderMap(), {
    "Content-Security-Policy": PRODUCTION_CSP,
    "Cross-Origin-Opener-Policy": "same-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  });
});

test("development CSP allows the HMR websocket and plain http", async () => {
  vi.stubEnv("NODE_ENV", "development");

  const csp = (await getHeaderMap())["Content-Security-Policy"];

  assert.match(csp, /connect-src 'self' ws:/);
  assert.doesNotMatch(csp, /upgrade-insecure-requests/);
  assert.match(csp, /script-src 'self' 'unsafe-inline' 'unsafe-eval'/);
});

test("no HSTS or CORS headers are added and documentation redirects remain", async () => {
  const headers = await getHeaderMap();
  const redirects = await nextConfig.redirects();

  assert.equal("Strict-Transport-Security" in headers, false);
  assert.equal("Access-Control-Allow-Origin" in headers, false);
  assert.equal(redirects.length, 8);
  assert.deepEqual(redirects[0], {
    destination: "/documentation/6.0.0/plot",
    permanent: true,
    source: "/documentation/plot",
  });
});
