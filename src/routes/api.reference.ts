import { createFileRoute } from "@tanstack/react-router"

import snapshot from "../../data/2.1.25/vanilla-space-age/recipes-and-technologies.json?raw"
export const Route = createFileRoute("/api/reference")({
  server: {
    handlers: {
      GET: () =>
        new Response(snapshot, {
          headers: { "content-type": "application/json", "cache-control": "private, max-age=3600" },
        }),
    },
  },
})
