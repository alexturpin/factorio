import { generateKeyPair, SignJWT } from "jose"
import { it, expect, vi } from "vitest"

import { checkAccess, audit } from "./access"
const team = "demo.cloudflareaccess.com"
const env = { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: "my-app" }
const local = "http://127.0.0.1:3175"
it("limits unauthenticated development to local hosts and same-origin writes", async () => {
  expect(await checkAccess(new Request(local), env, true)).toBe(200)
  expect(await checkAccess(new Request(local), env, false)).toBe(401)
  expect(await checkAccess(new Request("https://example.com"), env, true)).toBe(401)
  expect(await checkAccess(new Request(local), { ...env, ACCESS_AUD: "" }, false)).toBe(503)
  for (const origin of [local, "https://unrelated.com"]) {
    expect(
      await checkAccess(new Request(local, { method: "POST", headers: { origin } }), env, true),
    ).toBe(origin === local ? 200 : 403)
  }
})
it("requires a valid, unexpired Access assertion for this app and team", async () => {
  const { privateKey, publicKey } = await generateKeyPair("RS256")
  const issuer = "https://" + team
  for (const [aud, iss, exp, expected] of [
    ["my-app", issuer, "5m", 200],
    ["elsewhere", issuer, "5m", 403],
    ["my-app", "https://wrong", "5m", 403],
    ["my-app", issuer, "-1h", 403],
  ] as const) {
    const token = await new SignJWT({ sub: "test" })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer(iss)
      .setAudience(aud)
      .setExpirationTime(exp)
      .sign(privateKey)
    const request = new Request("https://example.com", {
      headers: { "cf-access-jwt-assertion": token },
    })
    expect(await checkAccess(request, env, false, () => async () => publicKey)).toBe(expected)
  }
})
it("logs bounded status only", () => {
  const log = vi.spyOn(console, "info").mockImplementation(() => {})
  try {
    audit(
      new Request(local + "/secret?value=secret", {
        headers: { "cf-ray": "secret", cookie: "secret" },
      }),
      403,
      "access.check",
    )
    expect(log).toHaveBeenCalledWith(
      expect.objectContaining({
        route: "page",
        outcome: "rejected",
        requestId: expect.any(String),
      }),
    )
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret")
  } finally {
    log.mockRestore()
  }
})
