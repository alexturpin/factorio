import { createFileRoute } from "@tanstack/react-router"
import * as z from "zod"

import { Reference } from "../reference/Reference"
export const Route = createFileRoute("/reference")({
  component: Reference,
  head: () => ({ meta: [{ title: "Recipe reference · Factorio" }] }),
  validateSearch: z.object({
    recipe: z.string().max(120).optional().catch(undefined),
    group: z.enum(["all", "production", "recycling", "placeholders"]).optional().catch(undefined),
    by: z.enum(["name", "results", "ingredients"]).optional().catch(undefined),
    q: z.string().max(100).optional().catch(undefined),
  }),
})
