import * as z from "zod"

import { findRecipes } from "../game"
import type { Recipe, Spec } from "./types"

const name = z.string().trim().min(1).max(100)
export const productionRequest = z.object({
  name: name.describe("Target item ID, e.g. automation-science-pack"),
  perMinute: z
    .number()
    .positive()
    .max(10000)
    .describe("Target items per minute. Choose a small practical rate if unspecified."),
  inputs: z
    .array(name)
    .max(12)
    .optional()
    .describe(
      "Only if specified by the user. Exact supplied item IDs. Otherwise derive inputs recursively.",
    ),
  shared: z
    .boolean()
    .optional()
    .describe(
      "Only if requested. Exactly one chest per input and one output chest, belt distribution.",
    ),
  minimumOnly: z
    .boolean()
    .optional()
    .describe("Require the exact minimum assembler counts only if requested."),
})

const item = z.object({
  type: z.literal("item"),
  name,
  amount: z.number().positive(),
  probability: z.literal(1).optional(),
})
const deterministic = z.object({
  energy_required: z.number().positive(),
  ingredients: z.array(item).min(1),
  results: z.tuple([item]),
  hidden: z.literal(false).optional(),
  matching_surfaces: z.array(z.string()).optional(),
})

// Select the standard recipe, never a same-output alternative or recycling.
function standardRecipe(id: string): Recipe | undefined {
  const row = findRecipes({ name: id, by: "name" }).recipes[0]
  if (!row?.crafted_by.includes("assembling-machine-2")) return
  const parsed = deterministic.safeParse(row)
  if (!parsed.success) return
  const {
    energy_required,
    ingredients,
    results: [result],
    matching_surfaces,
  } = parsed.data
  if (result.name !== id || (matching_surfaces && !matching_surfaces.includes("nauvis"))) return
  return {
    seconds: energy_required,
    yield: result.amount,
    ingredients: Object.fromEntries(ingredients.map((i) => [i.name, i.amount])),
  }
}

const codes = new Map(
  Object.entries({
    "iron-plate": "Fe",
    "copper-plate": "Cu",
    "steel-plate": "St",
    "plastic-bar": "Pl",
    sulfur: "S",
    "iron-gear-wheel": "G",
    "automation-science-pack": "R",
    "electronic-circuit": "C",
    "copper-cable": "W",
    "logistic-science-pack": "L",
    inserter: "I",
    "transport-belt": "T",
    "chemical-science-pack": "H",
    "engine-unit": "E",
    "advanced-circuit": "D",
    pipe: "U",
  }),
)

export function calculateProduction(
  request: z.infer<typeof productionRequest>,
): Spec | { error: string } {
  const out = findRecipes({ name: request.name }).name
  const target = request.perMinute
  const supplied = new Set(request.inputs?.map((name) => findRecipes({ name }).name))
  if (supplied.has(out)) return { error: "The product cannot also be an input." }
  const recipes: Record<string, Recipe> = {}
  const demand = new Map<string, number>()
  const raw = new Set<string>()
  const stack = new Set<string>()
  function add(id: string, amount: number): boolean {
    if (stack.has(id) || demand.size > 24 || !Number.isFinite(amount)) return false
    demand.set(id, (demand.get(id) ?? 0) + amount)
    const recipe = supplied.has(id)
      ? undefined
      : Object.hasOwn(recipes, id)
        ? recipes[id]
        : standardRecipe(id)
    if (!recipe) {
      raw.add(id)
      return true
    }
    recipes[id] = recipe
    stack.add(id)
    for (const [ingredient, count] of Object.entries(recipe.ingredients)) {
      if (!add(ingredient, (amount * count) / recipe.yield)) return false
    }
    stack.delete(id)
    return true
  }
  if (!add(out, target))
    return { error: "Recipe chain too complex. Ask which intermediates can be supplied." }
  if (!Object.hasOwn(recipes, out))
    return {
      error:
        "No supported standard solid-item assembler 2 recipe on Nauvis. Check the product ID or explain this limitation.",
    }
  const inputs = [...raw]
  if (
    supplied.size &&
    (inputs.some((id) => !supplied.has(id)) || inputs.length !== supplied.size)
  ) {
    return {
      error:
        "Those supplies do not match the recipe chain. Required inputs with this boundary: " +
        inputs.join(", "),
    }
  }
  const sizing = Object.entries(recipes).map(([recipe, r]) => {
    const itemsPerMinute = demand.get(recipe) ?? 0
    return {
      recipe,
      itemsPerMinute,
      minMachines: Math.max(1, Math.ceil((itemsPerMinute * r.seconds) / (45 * r.yield) - 1e-9)),
    }
  })
  if (sizing.reduce((n, r) => n + r.minMachines, 0) > 100)
    return {
      error:
        "This exceeds the layout budget. Ask for a smaller target or more supplied intermediates.",
    }
  const legend: Record<string, string> = { A: "arm", X: "long", B: "belt", P: "pole", O: "output" }
  let n = 0
  for (const id of demand.keys()) {
    legend[codes.get(id) ?? "M" + ++n] = (raw.has(id) ? "input:" : "make:") + id
  }
  return {
    out,
    target,
    inputs,
    shared: request.shared ?? false,
    minimumOnly: request.minimumOnly ?? false,
    recipes,
    sizing,
    legend,
    rawPerMin: Object.fromEntries(inputs.map((id) => [id, demand.get(id) ?? 0])),
  }
}
