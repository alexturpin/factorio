import { tool } from "ai"
import * as z from "zod"

import { encodeBlueprint } from "./encode"
import { update } from "./layout"
import { calculateProduction, productionRequest } from "./production"
import type { BlueprintArtifact, Entry, Spec } from "./types"

const limit = 5

export const layoutInstructions = `Design a compact blueprint for the exact calculateProduction target, inputs and constraints. Use checkLayout for a complete draft, then fix errors with edits. The first approved version is automatically attached to chat. Use the exact codes from legend. A shared design needs exactly one chest per input, one output chest, and belt distribution. Otherwise use as many input/output chests as useful. Prefer direct insertion. Use the minimum assembler counts if minimumOnly, otherwise allow extras. Avoid lane contention, starvation and mixing. Ensure all machines can work.
Integer tile centers -40 to 40. X east, Y south. make = 3x3 assembling machine 2 centered on tile (speed 0.75). All research, normal quality, no modules. Other entities 1x1. A bulk inserter and X long-handed inserter point TOWARD PICKUP, dropping opposite. A reaches 1 tile each way and X reaches 2 each way. Any assembler tile works. B yellow belt points along travel (15 items/sec total, 7.5 per lane). P medium pole covers 7x7 centered on itself, any machine tile in range works. Poles auto-connect within Euclidean 9. Supply power to one pole. Input chests continually replenished, O output chests emptied, no buffers. Only final product into O.
Submit lines separated by semicolons, each CODE x y [direction] [length]. N E S W required for inserters and belts. Length only for belts including first tile, default 1. Example syntax P 2 4;A 1 2 W;B 3 4 E 9. Base 0 starts a new complete draft. IDs start at 1 in order, one ID for a whole belt run. To patch, use base equal to an existing version, sending only edits. Prefix with ID and colon to replace or delete, e.g. 8:A 3 4 N;9:del;P 7 3. New entries append. Invalid syntax is discarded. Up to 400 entries, 1000 expanded entities. No narration during tool calls.`

export const answerInstructions = `If checkLayout approved the layout, the Worker has attached a copyable blueprint. The diagram already shows chest locations, item rates, counts, power and the copy button. In at most 50 words, mention the output target and any important production assumption. The card already explains importing. Do not suggest keyboard shortcuts or repeat import instructions. No heading, table or repeated parts list. Treat the rate as theoretical. No in-game test was performed. If no layout was approved, explicitly say you could not produce an importable blueprint, explain the remaining obstacle in plain language and suggest a simpler request. Never supply your own encoded string, layout code or a fake link.`

// A new session per HTTP turn. Drafts and compressed strings are never model history.
export function blueprintSession() {
  let spec: Spec | undefined
  const versions = new Map<number, Entry[]>([[0, []]])
  let attempts = 0
  let approved: { toolCallId: string; data: BlueprintArtifact } | undefined
  const tools = {
    calculateProduction: tool({
      description:
        "Start generating an importable Factorio blueprint. Use first for requests to create a blueprint or build layout. Derives recipes, required rates, assembler counts and layout codes from the local export. For ordinary recipe questions use findRecipes.",
      inputSchema: productionRequest,
      execute: async (input) => {
        if (spec) return { error: "Production goal already selected." }
        const result = calculateProduction(input)
        if (!("error" in result)) spec = result
        return result
      },
    }),
    checkLayout: tool({
      description:
        "Create or patch a blueprint. Checks geometry, power, ingredient routes and optimistic throughput bounds, ignoring lane contention, timing and inserter speed. Approval attaches a preview and import string.",
      inputSchema: z.object({ base: z.int().min(0).max(limit), lines: z.string().max(18000) }),
      execute: async ({ base, lines }, { toolCallId }) => {
        if (!spec || approved || attempts >= limit) return { error: "No active layout request." }
        const version = ++attempts
        const draft = versions.get(base)
        const result = draft ? update(spec, draft, lines) : { error: ["Unknown base version"] }
        const meta = { version, remaining: limit - version }
        if ("error" in result) return { ...meta, invalid: result.error, discarded: true }
        versions.set(version, result.entities)
        if (result.check.approved) {
          approved = { toolCallId, data: encodeBlueprint(spec, result.entities) }
        }
        return { ...meta, ...result.check, lastID: Math.max(...result.entities.map((e) => e.id)) }
      },
    }),
  }
  return {
    tools,
    get designing() {
      return !!spec
    },
    get finished() {
      return !!approved || attempts >= limit
    },
    artifact(id: string) {
      return approved?.toolCallId === id ? approved.data : undefined
    },
  }
}
