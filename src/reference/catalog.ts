export interface Product {
  name: string
  type: string
  amount: number
  extra_count_fraction?: number
  independent_probability?: number
  shared_probability?: { min: number; max: number }
  temperature?: number
}
export interface Recipe {
  name: string
  categories?: string[]
  enabled?: boolean
  hidden?: boolean
  energy_required?: number
  ingredients?: Record<string, Product> | Product[]
  results?: Record<string, Product> | Product[]
  surface_conditions?: { property: string; min?: number; max?: number }[]
  parameter?: boolean
}
interface Tech {
  name: string
  effects?: { type: string; recipe?: string }[]
  prerequisites?: string[]
}
export interface Snapshot {
  recipe: Record<string, Recipe>
  technology: Record<string, Tech>
}
export type Field = "name" | "ingredients" | "results"
export type Group = "production" | "recycling" | "placeholders"
export const title = (key: string) =>
  key
    .replaceAll("-", " ")
    .replace(/^./, (letter) => letter.toUpperCase())
    .replace(/\bmk\d/g, (word) => word.toUpperCase())
export function groupFor(r: Recipe): Group {
  if (r.parameter || r.name === "recipe-unknown") return "placeholders"
  return r.categories?.includes("recycling") ? "recycling" : "production"
}
export function createCatalog(raw: Snapshot) {
  const unlocks = new Map<string, Tech[]>()
  for (const tech of Object.values(raw.technology)) {
    for (const effect of tech.effects ?? []) {
      if (effect.type === "unlock-recipe" && effect.recipe) {
        const list = unlocks.get(effect.recipe) ?? []
        list.push(tech)
        unlocks.set(effect.recipe, list)
      }
    }
  }
  const all = Object.values(raw.recipe).sort((a, b) => a.name.localeCompare(b.name))
  function filter(group: Group | "all", field: Field, search: string) {
    const words = search
      .trim()
      .toLowerCase()
      .split(/[\s-]+/)
      .filter(Boolean)
    return all.filter((r) => {
      if (group !== "all" && groupFor(r) !== group) return false
      if (!words.length) return true
      const possible =
        field === "name" ? [r.name] : Object.values(r[field] ?? {}).map((p: Product) => p.name)
      return possible.some((name) => words.every((word) => name.includes(word)))
    })
  }
  return { filter, unlocks, total: all.length }
}
export function quantity(p: Product) {
  const pct = (v: number) => Number((v * 100).toFixed(4)) + "%"
  const shared = p.shared_probability
  const chance = shared ? shared.max - shared.min : p.independent_probability
  const extra = p.extra_count_fraction
  return [
    p.amount || !extra ? String(p.amount) : "",
    extra ? (p.amount ? "+ " : "") + pct(extra) + " chance of 1" : "",
    chance != null ? "at " + pct(chance) + (shared ? " (shared)" : "") : "",
  ]
    .filter(Boolean)
    .join(" ")
}
