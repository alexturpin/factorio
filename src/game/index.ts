// Server only. Build the indexes once per isolate from the checked-in snapshot.
import data from "./data.json"

type Prototype = {
  readonly name: string
  readonly type: string
  readonly shape?: { width: number; height: number }
  readonly categories?: string[]
  readonly equipment_grid?: string
  readonly width?: number
  readonly height?: number
  readonly equipment_categories?: string[]
  readonly crafting_categories?: string[]
  readonly ingredients?: Array<{ name: string }>
  readonly results?: Array<{ name: string }>
  readonly matching_surfaces?: string[]
  readonly energy_source?: { fuel_categories?: string[] }
  readonly [field: string]: unknown
}

export const snapshot = data.snapshot
const records: readonly Prototype[] = data.prototypes
const machines = records.filter((p) => p.crafting_categories)
const names = new Map<string, Prototype[]>()
const recipes = {
  input: new Map<string, Prototype[]>(),
  output: new Map<string, Prototype[]>(),
  name: new Map<string, Prototype[]>(),
}
function add(index: Map<string, Prototype[]>, key: string, record: Prototype) {
  const rows = index.get(key)
  if (rows) rows.push(record)
  else index.set(key, [record])
}
for (const p of records) {
  add(names, p.name, p)
  if (p.type !== "recipe") continue
  add(recipes.name, p.name, p)
  for (const key of new Set(p.ingredients?.map((i) => i.name))) add(recipes.input, key, p)
  for (const key of new Set(p.results?.map((i) => i.name))) add(recipes.output, key, p)
}

const aliases = new Map(
  Object.entries({
    "green-circuit": "electronic-circuit",
    "red-circuit": "advanced-circuit",
    "blue-circuit": "processing-unit",
    "green-chip": "electronic-circuit",
    "red-chip": "advanced-circuit",
    "blue-chip": "processing-unit",
    "red-science": "automation-science-pack",
    "green-science": "logistic-science-pack",
    "blue-science": "chemical-science-pack",
    "black-science": "military-science-pack",
    "grey-science": "military-science-pack",
    "gray-science": "military-science-pack",
    "purple-science": "production-science-pack",
    "yellow-science": "utility-science-pack",
    "white-science": "space-science-pack",
    "yellow-belt": "transport-belt",
    "red-belt": "fast-transport-belt",
    "blue-belt": "express-transport-belt",
    "green-belt": "turbo-transport-belt",
    belt: "transport-belt",
    underground: "underground-belt",
    "long-inserter": "long-handed-inserter",
    gear: "iron-gear-wheel",
    "iron-gear": "iron-gear-wheel",
    "copper-wire": "copper-cable",
    lds: "low-density-structure",
    steel: "steel-plate",
    plastic: "plastic-bar",
    sulphur: "sulfur",
    "sulphuric-acid": "sulfuric-acid",
    "em-plant": "electromagnetic-plant",
    emp: "electromagnetic-plant",
    "cryo-plant": "cryogenic-plant",
    "assembler-1": "assembling-machine-1",
    "assembler-2": "assembling-machine-2",
    "assembler-3": "assembling-machine-3",
    "construction-bot": "construction-robot",
    "logistic-bot": "logistic-robot",
    "logistics-bot": "logistic-robot",
    "personal-roboport-mk1": "personal-roboport-equipment",
    "personal-roboport-1": "personal-roboport-equipment",
    "personal-roboport-2": "personal-roboport-mk2-equipment",
    "portable-solar-panel": "solar-panel-equipment",
    "portable-fission-reactor": "fission-reactor-equipment",
    "portable-fusion-reactor": "fusion-reactor-equipment",
    "personal-battery": "battery-equipment",
    "personal-battery-mk2": "battery-mk2-equipment",
    "personal-battery-mk3": "battery-mk3-equipment",
    "power-armor-2": "power-armor-mk2",
    platform: "space-platform",
    engine: "engine-unit",
    "electric-engine": "electric-engine-unit",
  }),
)
function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .replace(/armour/g, "armor")
    .replace(/\b(?:mk|mark)-?(iii|ii|i|[123])\b/g, (_, n: string) => "mk" + (Number(n) || n.length))
}
function resolve(text: string, index = names) {
  const key = normalize(text)
  for (const word of [key, key.replace(/s$/, "")]) {
    if (index.has(word)) return word
    const alias = aliases.get(word)
    if (alias) return alias
    if (index.has(word + "-equipment")) return word + "-equipment"
    if (index.has(word + "-pack")) return word + "-pack"
  }
  return key
}
function get(name: string, type?: string) {
  const found = names.get(resolve(name)) ?? []
  return type ? found.filter((p) => p.type === normalize(type)) : found
}

export function searchPrototypes({ query, type }: { query: string; type?: string }) {
  const key = resolve(query)
  const words = normalize(query).split("-").filter(Boolean)
  const filter = type && normalize(type)
  const matches: Array<{ name: string; types: string[]; rank: number }> = []
  for (const [name, group] of names) {
    const types = group.map((p) => p.type).filter((t) => !filter || t === filter)
    if (!types.length || !key) continue
    const rank =
      name === key
        ? 0
        : name.startsWith(key)
          ? 1
          : name.includes(key)
            ? 2
            : words.every((w) => name.includes(w))
              ? 3
              : types.includes(key)
                ? 4
                : -1
    if (rank >= 0) matches.push({ name, types, rank })
  }
  matches.sort(
    (a, b) =>
      a.rank - b.rank || a.name.length - b.name.length || a.name.localeCompare(b.name, "en"),
  )
  return {
    query: key,
    total: matches.length,
    matches: matches.slice(0, 15).map(({ name, types }) => ({ name, types })),
  }
}
function gridFor(record: Prototype) {
  return record.equipment_grid ? get(record.equipment_grid, "equipment-grid")[0] : undefined
}
export function inspectPrototype({ name, type }: { name: string; type?: string }) {
  const matches = get(name, type)
  if (!matches.length)
    return { found: false, suggestions: searchPrototypes({ query: name, type }).matches }
  return {
    found: true,
    records: matches.map((p) => (p.equipment_grid ? { ...p, grid: gridFor(p) } : p)),
  }
}
export function inspectTechnology({ name }: { name: string }) {
  return inspectPrototype({ name, type: "technology" })
}
export function inspectQuality({ name }: { name: string }) {
  return inspectPrototype({ name, type: "quality" })
}

const hostTypes = new Set([
  "armor",
  "car",
  "spider-vehicle",
  "locomotive",
  "cargo-wagon",
  "fluid-wagon",
  "artillery-wagon",
])
export function checkEquipment({ equipment, target }: { equipment: string; target: string }) {
  const host = get(target).find((p) => hostTypes.has(p.type))
  const part = get(equipment).find((p) => p.type.endsWith("-equipment"))
  if (!host)
    return {
      compatible: null,
      reason: "Unknown vehicle or armor",
      suggestions: searchPrototypes({ query: target }).matches,
    }
  if (!part?.shape)
    return {
      compatible: null,
      reason: "No matching grid equipment",
      suggestions: searchPrototypes({ query: equipment }).matches,
    }
  const grid = gridFor(host)
  const evidence = {
    target: { type: host.type, name: host.name, equipment_grid: host.equipment_grid ?? null },
    equipment: part,
    scope:
      "Empty base grid at normal quality. Power, inventory, research and free space in a save are unknown.",
  }
  if (!grid) return { ...evidence, compatible: false, reason: "Target has no equipment grid" }
  const shared = part.categories?.filter((c) => grid.equipment_categories?.includes(c)) ?? []
  const fits = part.shape.width <= (grid.width ?? 0) && part.shape.height <= (grid.height ?? 0)
  return {
    ...evidence,
    grid,
    shared_categories: shared,
    fits,
    compatible: fits && shared.length > 0,
  }
}

function candidates(recipe: Prototype) {
  return machines.filter((m) => {
    if (m.fixed_recipe && m.fixed_recipe !== recipe.name) return false
    if (
      m.type === "character" &&
      (recipe.hide_from_player_crafting ||
        recipe.matching_surfaces?.every((s) => s === "space-platform"))
    )
      return false
    if (
      m.matching_surfaces &&
      recipe.matching_surfaces &&
      !m.matching_surfaces.some((s) => recipe.matching_surfaces?.includes(s))
    )
      return false
    return m.crafting_categories?.some((c) => recipe.categories?.includes(c))
  })
}

type RecipeQuery = {
  name: string
  by?: keyof typeof recipes
  group?: "production" | "recycling" | "all"
  offset?: number
}
export function findRecipes({
  name,
  by = "output",
  group = "production",
  offset = 0,
}: RecipeQuery) {
  const key = resolve(name, recipes[by])
  const all = recipes[by].get(key) ?? []
  const matches = all.filter(
    (p) => group === "all" || p.categories?.includes("recycling") === (group === "recycling"),
  )
  const used = new Set<Prototype>()
  const page = matches.slice(offset, offset + 6).map((recipe) => {
    const available = candidates(recipe)
    for (const m of available) used.add(m)
    return { ...recipe, crafted_by: available.map((m) => m.name) }
  })
  return {
    name: key,
    by,
    group,
    total: matches.length,
    excluded_by_group: all.length - matches.length,
    next_offset: offset + page.length < matches.length ? offset + page.length : null,
    recipes: page,
    machines: Array.from(used, (m) => ({
      name: m.name,
      crafting_speed: m.crafting_speed,
      fixed_recipe: m.fixed_recipe,
      surface_conditions: m.surface_conditions,
      matching_surfaces: m.matching_surfaces,
      effect_receiver: m.effect_receiver,
      fuel_categories: m.energy_source?.fuel_categories,
      matching_fuels: m.matching_fuels,
    })),
    ...(!all.length ? { suggestions: searchPrototypes({ query: name }).matches } : {}),
  }
}
