import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createSessionToken,
  getAuthConfig,
  isHttpsRequest,
  SESSION_TTL_SECONDS,
  verifyCredentials,
  verifySessionToken,
} from "../auth.ts";

const TEST_ENV = {
  AUTH_USERNAME: "operator",
  AUTH_PASSWORD: "super-secret-password",
  AUTH_SECRET: "0123456789abcdef0123456789abcdef",
};

describe("auth credentials and signed session tokens", () => {
  it("fails closed when required env vars are missing or secret is too short", async () => {
    assert.equal(getAuthConfig({}), null);
    assert.equal(
      getAuthConfig({ ...TEST_ENV, AUTH_SECRET: "short" }),
      null
    );
    assert.equal(await verifyCredentials("operator", "super-secret-password", {}), false);
  });

  it("verifies valid credentials and rejects wrong username/password", async () => {
    assert.equal(
      await verifyCredentials("operator", "super-secret-password", TEST_ENV),
      true
    );
    assert.equal(
      await verifyCredentials(" operator ", "super-secret-password", TEST_ENV),
      true
    );
    assert.equal(
      await verifyCredentials("operator", "wrong-password", TEST_ENV),
      false
    );
    assert.equal(
      await verifyCredentials("admin", "super-secret-password", TEST_ENV),
      false
    );
  });

  it("signs and verifies a session token within TTL", async () => {
    const now = 1_700_000_000_000;
    const token = await createSessionToken("operator", TEST_ENV, now);
    const payload = await verifySessionToken(token, TEST_ENV, now + 10_000);

    assert.ok(payload);
    assert.equal(payload.sub, "operator");
    assert.equal(payload.exp, Math.floor(now / 1000) + SESSION_TTL_SECONDS);
  });

  it("rejects expired, tampered, or wrong-secret tokens", async () => {
    const now = 1_700_000_000_000;
    const token = await createSessionToken("operator", TEST_ENV, now);

    // Expired
    const expired = await verifySessionToken(
      token,
      TEST_ENV,
      now + (SESSION_TTL_SECONDS + 10) * 1000
    );
    assert.equal(expired, null);

    // Tampered payload
    const [payloadB64, sigB64] = token.split(".");
    const tampered = `${payloadB64.slice(0, -2)}AA.${sigB64}`;
    assert.equal(await verifySessionToken(tampered, TEST_ENV, now + 1000), null);

    // Wrong secret
    assert.equal(
      await verifySessionToken(
        token,
        { ...TEST_ENV, AUTH_SECRET: "zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz" },
        now + 1000
      ),
      null
    );
  });

  it("derives HTTPS cookie security flag from request protocol or proxy header", () => {
    assert.equal(isHttpsRequest(new Request("http://localhost:3000/api/auth/login")), false);
    assert.equal(isHttpsRequest(new Request("https://peatguard.vercel.app/api/auth/login")), true);
    assert.equal(
      isHttpsRequest(
        new Request("http://127.0.0.1:3000/api/auth/login", {
          headers: { "x-forwarded-proto": "https" },
        })
      ),
      true
    );
  });
});
