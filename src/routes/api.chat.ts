import { createFileRoute } from "@tanstack/react-router"
import { env } from "cloudflare:workers"

import { audit } from "../server/access"
import { handleChat } from "../server/chat"

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const response = await handleChat(request, env)
          audit(request, response.status, "chat.request")
          return response
        } catch {
          audit(request, 502, "chat.request")
          return new Response("Could not start an answer. Try again.", { status: 502 })
        }
      },
    },
  },
})
