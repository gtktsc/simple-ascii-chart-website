import { afterEach, test, vi } from "vitest";
import assert from "node:assert/strict";
import {
  createContentSecurityPolicy,
  createSecurityHeaders,
} from "@pixxl-tools/components/security";
import nextConfig from "../next.config.mjs";

function productionCsp({ scriptSrc, styleSrc, workerSrc }) {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    scriptSrc,
    styleSrc,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self'",
    workerSrc,
    "manifest-src 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

// Outside the playground no inline <style> and no eval (the library base).
const PRODUCTION_CSP = productionCsp({
  scriptSrc: "script-src 'self' 'unsafe-inline'",
  styleSrc: "style-src 'self'",
  workerSrc: "worker-src 'self'",
});

const PLAYGROUND_CSP = productionCsp({
  scriptSrc: "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  styleSrc: "style-src 'self' 'unsafe-inline'",
  workerSrc: "worker-src 'self' blob:",
});

async function getHeaderMap(source = "/:path*") {
  const rules = await nextConfig.headers();

  assert.deepEqual(
    rules.map((rule) => rule.source),
    ["/:path*", "/playground/:path*"],
  );
  const rule = rules.find((candidate) => candidate.source === source);

  return Object.fromEntries(rule.headers.map(({ key, value }) => [key, value]));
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
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  });
});

test("the headers are the library's house policy with no site additions", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const [base] = await nextConfig.headers();

  assert.deepEqual(base.headers, createSecurityHeaders({ development: false }));
  assert.equal(
    (await getHeaderMap("/playground/:path*"))["Content-Security-Policy"],
    createContentSecurityPolicy({
      script: ["'unsafe-eval'"],
      style: ["'unsafe-inline'"],
      worker: ["blob:"],
    }),
  );
});

test("only the playground may evaluate editor code and start blob workers", async () => {
  vi.stubEnv("NODE_ENV", "production");

  const csp = (await getHeaderMap())["Content-Security-Policy"];
  assert.doesNotMatch(csp, /unsafe-eval|worker-src 'self' blob:/);
  // Only Monaco (playground) injects <style> elements.
  assert.match(csp, /style-src 'self'; /);
  // The later rule overrides only the policy on /playground/*.
  assert.deepEqual(await getHeaderMap("/playground/:path*"), {
    "Content-Security-Policy": PLAYGROUND_CSP,
  });
});

test("development CSP allows the HMR websocket and plain http", async () => {
  vi.stubEnv("NODE_ENV", "development");

  const csp = (await getHeaderMap())["Content-Security-Policy"];

  assert.match(csp, /connect-src 'self' ws: wss:/);
  assert.doesNotMatch(csp, /upgrade-insecure-requests/);
  assert.match(csp, /script-src 'self' 'unsafe-inline' 'unsafe-eval'/);
  assert.equal("Strict-Transport-Security" in (await getHeaderMap()), false);
  // The playground keeps its additions in development, once each.
  assert.match(
    (await getHeaderMap("/playground/:path*"))["Content-Security-Policy"],
    /script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline';.* worker-src 'self' blob:;/,
  );
});

test("no CORS headers are added and documentation redirects remain", async () => {
  const headers = await getHeaderMap();
  const redirects = await nextConfig.redirects();

  assert.equal("Access-Control-Allow-Origin" in headers, false);
  assert.equal(redirects.length, 8);
  assert.deepEqual(redirects[0], {
    destination: "/documentation/6.0.0/plot",
    permanent: true,
    source: "/documentation/plot",
  });
});
