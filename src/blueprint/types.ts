import * as z from "zod"

const item = z.string().regex(/^[a-z0-9-]{1,100}$/)
const entry = z.object({
  id: z.int().min(1).max(2000),
  kind: z.string().regex(/^(?:(?:make|input):[a-z0-9-]{1,100}|arm|long|pole|belt|output)$/),
  x: z.int().min(-40).max(40),
  y: z.int().min(-40).max(40),
  dir: z.enum(["N", "E", "S", "W"]),
  length: z.int().min(1).max(81),
})

export type Entry = z.infer<typeof entry>
export type Recipe = { seconds: number; yield: number; ingredients: Record<string, number> }
export type Spec = {
  inputs: string[]
  out: string
  target: number
  shared: boolean
  minimumOnly: boolean
  legend: Record<string, string>
  sizing: { recipe: string; itemsPerMinute: number; minMachines: number }[]
  recipes: Record<string, Recipe>
  rawPerMin: Record<string, number>
}

// Only the Worker produces these. Validate again when loading browser history.
export const blueprintArtifact = z.object({
  label: z.string().min(1).max(140),
  product: item,
  target: z.number().positive(),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  rawPerMin: z.record(item, z.number().positive()),
  string: z
    .string()
    .max(128000)
    .regex(/^0[A-Za-z0-9+/]+={0,2}$/),
  entities: z
    .array(entry.extend({ length: z.literal(1) }))
    .min(1)
    .max(1000),
})
export type BlueprintArtifact = z.infer<typeof blueprintArtifact>
