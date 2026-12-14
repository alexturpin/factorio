import { createMiddleware, createStart } from "@tanstack/react-start"
import { env } from "cloudflare:workers"

import { checkAccess, audit } from "./server/access"
const guard = createMiddleware().server(async ({ request, next }) => {
  const status = await checkAccess(request, env, import.meta.env.DEV)
  if (status !== 200 || request.method === "POST") audit(request, status, "access.check")
  if (status !== 200)
    return new Response(
      status === 503
        ? "Cloudflare Access is not configured."
        : "Access denied. Refresh to sign in.",
      { status, headers: { "Cache-Control": "no-store" } },
    )
  return next()
})
export const startInstance = createStart(() => ({ requestMiddleware: [guard] }))
