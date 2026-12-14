import { tool } from "ai"
import * as z from "zod"

import * as game from "./index"

const name = z.string().trim().min(1).max(100)
const type = name
  .optional()
  .describe("Exact prototype type, e.g. assembling-machine. Omit if unsure.")

export const gameTools = {
  searchPrototypes: tool({
    description:
      "Find matching IDs and types by partial name, words or common alias in this snapshot. Up to 15 names.",
    inputSchema: z.object({ query: name, type }),
    execute: async (input) => game.searchPrototypes(input),
  }),
  inspectPrototype: tool({
    description:
      "Look up a specific name or alias across types, including entity, item, planet, fluid, resource and equipment. Selected raw fields at base quality. Matching surfaces satisfy explicit surface properties only. Missing fields are unknown.",
    inputSchema: z.object({ name, type }),
    execute: async (input) => game.inspectPrototype(input),
  }),
  checkEquipment: tool({
    description:
      "Test whether one equipment piece fits a vehicle or armor by size and category. Specify the personal version for portable equipment, e.g. personal roboport MK2. Null means unresolved.",
    inputSchema: z.object({ equipment: name, target: name }),
    execute: async (input) => game.checkEquipment(input),
  }),
  findRecipes: tool({
    description:
      "Find recipes by exact output (default), input or recipe name. Production excludes recycling, use group all for both. Includes hidden recipes, base amounts and probabilities, direct unlocks, matching crafting categories and surface restrictions. energy_required is seconds at speed 1. character means hand crafting. Use next_offset for more.",
    inputSchema: z.object({
      name,
      by: z.enum(["name", "input", "output"]).optional(),
      group: z.enum(["production", "recycling", "all"]).optional(),
      offset: z.number().int().min(0).max(1000).optional(),
    }),
    execute: async (input) => game.findRecipes(input),
  }),
  inspectTechnology: tool({
    description:
      "Look up a technology by name for prerequisites, research trigger or science cost and visible effects. To find which tech unlocks a recipe, use findRecipes.",
    inputSchema: z.object({ name }),
    execute: async (input) => game.inspectTechnology(input),
  }),
  inspectQuality: tool({
    description:
      "Get one quality tier, level, explicit multipliers, next tier probabilities and direct unlocks. No implicit scaling is calculated.",
    inputSchema: z.object({ name: z.enum(["normal", "uncommon", "rare", "epic", "legendary"]) }),
    execute: async (input) => game.inspectQuality(input),
  }),
}
