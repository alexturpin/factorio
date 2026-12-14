import type { Entry, Spec } from "./types"

const directions = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] } as const

function isDirection(dir: string): dir is Entry["dir"] {
  return Object.hasOwn(directions, dir)
}

/** A patch is atomic. Syntactically valid drafts remain editable even when checks fail. */
export function update(
  spec: Spec,
  previous: Entry[],
  lines: string,
): { error: string[] } | { entities: Entry[]; check: ReturnType<typeof inspect> } {
  if (lines.length > 18_000) return { error: ["Layout edits must fit 18000 characters"] }
  const entries = new Map(previous.map((entry) => [entry.id, entry]))
  let next = Math.max(0, ...entries.keys()) + 1
  const edited = new Set<number>()
  const error: string[] = []
  for (const raw of lines.split(/[;\n]/)) {
    const line = raw.trim()
    if (!line) continue
    if (error.length === 10) return { error }
    const prefix = line.match(/^(\d+):/)
    const id = prefix ? Number(prefix[1]) : next++
    if (id < 1 || id > 2000 || edited.has(id)) {
      error.push(`Invalid or repeated ID ${id}`)
      continue
    }
    edited.add(id)
    next = Math.max(next, id + 1)
    const parts = line
      .slice(prefix?.[0].length ?? 0)
      .trimStart()
      .split(/\s+/)
    const [code, x, y, dir = "N", length = "1"] = parts
    if (code === "del" && entries.delete(id)) continue
    if (
      !Object.hasOwn(spec.legend, code) ||
      !isDirection(dir) ||
      parts.length > 5 ||
      !/^-?\d+$/.test(x) ||
      !/^-?\d+$/.test(y) ||
      Math.max(Math.abs(+x), Math.abs(+y)) > 40 ||
      !/^\d+$/.test(length) ||
      +length < 1 ||
      +length > (code === "B" ? 81 : 1)
    ) {
      error.push(`Invalid entry ${line.slice(0, 80)}`)
      continue
    }
    entries.set(id, { id, kind: spec.legend[code], x: +x, y: +y, dir, length: +length })
  }
  const entities = [...entries.values()]
  if (
    entities.length < 1 ||
    entities.length > 400 ||
    entities.reduce((n, e) => n + e.length, 0) > 1000
  )
    error.push("Require 1–400 entries, max 1000 tiles/entities")
  if (error.length) return { error: error.slice(0, 10) }
  return { entities, check: inspect(spec, entities) }
}

export function expand(entries: Entry[]): (Entry & { length: 1 })[] {
  return entries.flatMap((entry) => {
    const [dx, dy] = directions[entry.dir]
    return Array.from({ length: entry.length }, (_, i) => ({
      ...entry,
      x: entry.x + i * dx,
      y: entry.y + i * dy,
      length: 1 as const,
    }))
  })
}

type Tile = Entry & {
  role: string
  item: string
  edges: Tile[]
  consumers: Set<Tile>
}

const describe = (e: Tile) => `#${e.id} ${e.kind}(${e.x},${e.y})`

function inspect(spec: Spec, entries: Entry[]) {
  let errors = 0
  const problems = new Set<string>()
  function report(message: string) {
    errors++
    if (problems.size < 24) problems.add(message)
  }

  const grid = new Map<string, Tile>()
  const at = (x: number, y: number) => grid.get(`${x},${y}`)
  const tiles = expand(entries).map((entry): Tile => {
    const [role, item = ""] = entry.kind.split(":")
    const tile: Tile = { ...entry, role, item, edges: [], consumers: new Set() }
    const radius = role === "make" ? 1 : 0
    if (Math.max(Math.abs(tile.x), Math.abs(tile.y)) > 40) report(`${describe(tile)} off grid`)
    for (let x = tile.x - radius; x <= tile.x + radius; x++) {
      for (let y = tile.y - radius; y <= tile.y + radius; y++) {
        const existing = at(x, y)
        if (existing) report(`${describe(tile)} overlaps ${describe(existing)}`)
        grid.set(`${x},${y}`, tile)
      }
    }
    return tile
  })

  const of = (role: string) => tiles.filter((tile) => tile.role === role)
  const machines = of("make")
  const inputs = of("input")
  const belts = of("belt")
  const poles = of("pole")
  const arms = [...of("arm"), ...of("long")]
  for (const { recipe, minMachines } of spec.sizing) {
    const count = machines.filter((e) => e.item === recipe).length
    if (count < minMachines || (spec.minimumOnly && count !== minMachines))
      report(
        `${recipe} has ${count}, needs ${spec.minimumOnly ? "exactly" : "at least"} ${minMachines}`,
      )
  }
  for (const item of [...spec.inputs, "output"]) {
    const count =
      item === "output" ? of("output").length : inputs.filter((e) => e.item === item).length
    if (!count || (spec.shared && count !== 1))
      report(`Need ${spec.shared ? "exactly one" : "at least one"} chest for ${item}`)
  }
  if (spec.shared && !belts.length) report("Must distribute via belts")

  checkPower(poles, [...machines, ...arms], report)

  for (const arm of arms) {
    const [dx, dy] = directions[arm.dir]
    const reach = arm.role === "long" ? 2 : 1
    const x = reach * dx
    const y = reach * dy
    const pickup = at(arm.x + x, arm.y + y)
    const drop = at(arm.x - x, arm.y - y)
    if (!pickup || !["make", "input", "belt"].includes(pickup.role))
      report(`${describe(arm)} invalid pickup at ${arm.x + x},${arm.y + y}`)
    if (!drop || !["make", "output", "belt"].includes(drop.role))
      report(`${describe(arm)} invalid drop at ${arm.x - x},${arm.y - y}`)
    if (pickup && drop) pickup.edges.push(drop)
  }
  for (const belt of belts) {
    const [dx, dy] = directions[belt.dir]
    const next = at(belt.x + dx, belt.y + dy)
    if (next?.role !== "belt") continue
    const [nx, ny] = directions[next.dir]
    if (dx !== -nx || dy !== -ny) belt.edges.push(next)
  }

  // Follow directed belts through turns and cycles, stopping at each assembler or output.
  const sources = [...machines, ...inputs]
  for (const source of sources) {
    const visited = new Set([source])
    for (const tile of visited) {
      for (const next of tile.edges) {
        if (next.role === "belt") visited.add(next)
        else if (next.role === "make" || next.role === "output") source.consumers.add(next)
      }
    }
    const destinations = [...source.consumers]
    if (
      !destinations.some((e) =>
        e.role === "output"
          ? source.item === spec.out
          : spec.recipes[e.item].ingredients[source.item],
      )
    )
      report(`${describe(source)} cannot reach any valid consumer`)
    if (source.item !== spec.out && destinations.some((e) => e.role === "output"))
      report(`${describe(source)} can contaminate output`)
  }
  for (const machine of machines) {
    for (const item of Object.keys(spec.recipes[machine.item].ingredients)) {
      if (!sources.some((e) => e.item === item && e.consumers.has(machine)))
        report(`${describe(machine)} missing directed path for ${item}`)
    }
  }

  const bounds: Record<string, number> = {}
  for (const { recipe, itemsPerMinute } of spec.sizing) {
    if (recipe === spec.out) continue
    const producers = machines.filter((e) => e.item === recipe)
    const consumers = machines.filter((e) => spec.recipes[e.item].ingredients[recipe])
    const cap = maxFlow(spec, recipe, producers, consumers)
    bounds[recipe] = cap
    if (cap < itemsPerMinute - 1e-6) {
      const suppliers = Object.fromEntries(
        consumers.map((consumer) => [
          consumer.id,
          producers.filter((p) => p.consumers.has(consumer)).map((p) => p.id),
        ]),
      )
      report(
        `${recipe} routing limited to ${cap}/min of ${itemsPerMinute}. Consumer to reachable suppliers ${JSON.stringify(suppliers)}`,
      )
    }
  }
  return { approved: !errors, errors, total: tiles.length, problems: [...problems], bounds }
}

function checkPower(poles: Tile[], powered: Tile[], report: (message: string) => void) {
  const loose = new Set(poles)
  for (const first of loose) {
    const queue = [first]
    loose.delete(first)
    for (const a of queue) {
      for (const b of loose) {
        if (Math.hypot(a.x - b.x, a.y - b.y) <= 9) {
          loose.delete(b)
          queue.push(b)
        }
      }
    }
    const other = loose.values().next().value
    if (other) report(`Disconnected network containing ${describe(first)} from ${describe(other)}`)
  }
  for (const e of powered) {
    // A pole needs to cover only one tile of an assembler's 3x3 footprint.
    const radius = e.role === "make" ? 4 : 3
    if (!poles.some((p) => Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= radius))
      report(`${describe(e)} unpowered`)
  }
}

/** Optimistic per-intermediate capacity. Assumes unlimited belt and inserter throughput. */
function maxFlow(spec: Spec, item: string, producers: Tile[], consumers: Tile[]) {
  const source = 0
  const sink = -1
  const residual: Record<number, Map<number, number>> = { [source]: new Map() }
  function edge(from: number, to: number, capacity: number) {
    residual[from] ??= new Map()
    residual[to] ??= new Map()
    residual[from].set(to, capacity)
    residual[to].set(from, 0)
  }
  const recipe = spec.recipes[item]
  for (const producer of producers) {
    edge(source, producer.id, (45 * recipe.yield) / recipe.seconds)
    for (const consumer of consumers) {
      if (producer.consumers.has(consumer)) edge(producer.id, consumer.id, Infinity)
    }
  }
  for (const consumer of consumers) {
    const r = spec.recipes[consumer.item]
    edge(consumer.id, sink, (45 * r.ingredients[item]) / r.seconds)
  }

  // Edmonds–Karp. Reverse edges allow earlier allocations to be reassigned.
  let flow = 0
  while (true) {
    const parent: Record<number, number> = { [source]: source }
    const queue = [source]
    for (const from of queue) {
      for (const [to, capacity] of residual[from]) {
        if (capacity > 1e-8 && parent[to] === undefined) {
          parent[to] = from
          queue.push(to)
        }
      }
      if (parent[sink] !== undefined) break
    }
    if (parent[sink] === undefined) return flow
    let amount = Infinity
    for (let to = sink; to !== source; to = parent[to])
      amount = Math.min(amount, residual[parent[to]].get(to)!)
    for (let to = sink; to !== source; to = parent[to]) {
      const from = parent[to]
      const forward = residual[from]
      const reverse = residual[to]
      forward.set(to, forward.get(to)! - amount)
      reverse.set(from, reverse.get(from)! + amount)
    }
    flow += amount
  }
}
