import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose"

type Identity = Pick<Env, "ACCESS_TEAM_DOMAIN" | "ACCESS_AUD">

// Only the team's public verification keys are cached between requests.
let keys: ReturnType<typeof createRemoteJWKSet> | undefined
let keyIssuer = ""
function teamKeys(issuer: string) {
  if (!keys || keyIssuer !== issuer) {
    keyIssuer = issuer
    keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer))
  }
  return keys
}
export async function checkAccess(
  request: Request,
  config: Identity,
  dev: boolean,
  resolveKeys: (issuer: string) => JWTVerifyGetKey = teamKeys,
) {
  const { hostname, origin } = new URL(request.url)
  if (
    !["GET", "HEAD"].includes(request.method) &&
    (request.headers.get("origin") !== origin ||
      request.headers.get("sec-fetch-site") === "cross-site")
  )
    return 403
  if (dev && ["127.0.0.1", "localhost", "[::1]"].includes(hostname)) return 200
  const { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: audience } = config
  if (!audience || !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(team)) return 503
  const token = request.headers.get("cf-access-jwt-assertion")
  if (!token) return 401
  const issuer = "https://" + team
  try {
    await jwtVerify(token, resolveKeys(issuer), {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "sub"],
    })
    return 200
  } catch {
    return 403
  }
}

// Keep logged metadata on an explicit allowlist. No client data, tokens or exceptions.
export function audit(request: Request, status: number, event: "access.check" | "chat.request") {
  const path = new URL(request.url).pathname
  const route = path === "/api/chat" || path === "/api/reference" ? path : "page"
  const method = ["POST", "GET", "HEAD"].includes(request.method) ? request.method : "other"
  const ray = request.headers.get("cf-ray")
  const requestId = ray && /^[a-f0-9]{16}(?:-[A-Z]{3})?$/.test(ray) ? ray : crypto.randomUUID()
  console.info({
    event,
    method,
    route,
    requestId,
    status,
    outcome: status < 400 ? "accepted" : "rejected",
  })
}
