import assert from "node:assert/strict";
import { test } from "vitest";
import { getCookieDomain, SHARED_COOKIE_DOMAIN } from "../lib/cookieDomain.mjs";

test("preferences are shared only on gtktsc.com hosts", () => {
  assert.equal(getCookieDomain("simple-ascii-chart.gtktsc.com"), SHARED_COOKIE_DOMAIN);
  assert.equal(getCookieDomain("GTKTSC.COM"), SHARED_COOKIE_DOMAIN);
  assert.equal(getCookieDomain("localhost"), undefined);
  assert.equal(getCookieDomain("127.0.0.1"), undefined);
  assert.equal(getCookieDomain("preview.vercel.app"), undefined);
  assert.equal(getCookieDomain("evilgtktsc.com"), undefined);
  assert.equal(getCookieDomain(undefined), undefined);
});
