import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
// @ts-expect-error Node's built-in TypeScript runner requires the source extension.
import { SECURITY_HEADERS } from "./security-headers.ts";

type Header = { key: string; value: string };

const headers = SECURITY_HEADERS as ReadonlyArray<Header>;
const find = (name: string) => headers.filter((h) => h.key.toLowerCase() === name.toLowerCase());

function frameAncestors(): string[] {
  const csp = find("Content-Security-Policy");
  assert.equal(csp.length, 1, "exactly one Content-Security-Policy header");
  const directives = csp[0].value.split(";").map((d) => d.trim()).filter(Boolean);
  const fa = directives.filter((d) => d.split(/\s+/)[0].toLowerCase() === "frame-ancestors");
  assert.equal(fa.length, 1, "exactly one frame-ancestors directive");
  return fa[0].split(/\s+/).slice(1);
}

// What a browser does with frame-ancestors for a parent page on `origin`,
// limited to the source forms this policy may use ('self', 'none', exact origins).
function mayFrame(origin: string, appOrigin = "https://portfolio.west-solutions.web.id"): boolean {
  return frameAncestors().some((src) => (src === "'self'" ? origin === appOrigin : src === origin));
}

test("frame-ancestors allows only the app itself and the Watchbell console", () => {
  assert.deepEqual(frameAncestors(), ["'self'", "https://ops.tzm.web.id"]);
  assert.equal(find("Content-Security-Policy")[0].value, "frame-ancestors 'self' https://ops.tzm.web.id");
});

test("no X-Frame-Options header (it would block the Watchbell console)", () => {
  assert.equal(find("X-Frame-Options").length, 0);
});

test("every other site stays blocked from framing the app", () => {
  assert.equal(mayFrame("https://ops.tzm.web.id"), true);
  assert.equal(mayFrame("https://portfolio.west-solutions.web.id"), true);
  for (const origin of [
    "https://evil.example",
    "http://ops.tzm.web.id",
    "https://ops.tzm.web.id.evil.example",
    "https://tzm.web.id",
    "https://demo-ops.tzm.web.id",
    "https://ops.tzm.web.id:8443",
    "null",
  ]) {
    assert.equal(mayFrame(origin), false, `${origin} must not frame the app`);
  }
  for (const src of frameAncestors()) {
    assert.ok(!src.includes("*"), `no wildcard source (${src})`);
    assert.ok(!/^(https?:|data:|blob:|filesystem:)$/i.test(src), `no scheme-only source (${src})`);
  }
});

test("next.config.ts sends these headers on every route and sets no X-Frame-Options", () => {
  const config = readFileSync(new URL("../../next.config.ts", import.meta.url), "utf8");
  assert.match(config, /source:\s*"\/:path\*"/);
  assert.match(config, /headers:\s*\[\.\.\.SECURITY_HEADERS\]/);
  assert.doesNotMatch(config, /x-frame-options/i);
  assert.doesNotMatch(config, /frame-ancestors/i, "frame-ancestors is defined only in security-headers.ts");
});

test("the other security headers are unchanged", () => {
  assert.equal(find("X-Content-Type-Options")[0]?.value, "nosniff");
  assert.equal(find("Referrer-Policy")[0]?.value, "strict-origin-when-cross-origin");
  assert.equal(find("Permissions-Policy")[0]?.value, "camera=(), microphone=(), geolocation=()");
});
