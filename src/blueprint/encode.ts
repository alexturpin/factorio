import { deflateSync } from "node:zlib"

import { snapshot } from "../game"
import { expand } from "./layout"
import { blueprintArtifact, type Entry, type Spec } from "./types"

const titles = new Map(
  Object.entries({
    "automation-science-pack": "Red science",
    "logistic-science-pack": "Green science",
    "chemical-science-pack": "Blue science",
    "electronic-circuit": "Green circuits",
    "advanced-circuit": "Red circuits",
  }),
)

const names = new Map(
  Object.entries({
    make: "assembling-machine-2",
    input: "iron-chest",
    output: "iron-chest",
    pole: "medium-electric-pole",
    belt: "transport-belt",
    arm: "bulk-inserter",
    long: "long-handed-inserter",
  }),
)

// A short spanning tree avoids relying on automatic copper connections at import.
function connections(entities: Entry[]) {
  const poles = entities.flatMap((e, i) =>
    e.kind === "pole" ? [{ x: e.x, y: e.y, id: i + 1, group: i }] : [],
  )
  const edges = poles.flatMap((a, i) =>
    poles.slice(0, i).flatMap((b) => {
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      return d <= 9 ? [{ a, b, d }] : []
    }),
  )
  const wires: number[][] = []
  for (const { a, b } of edges.sort((l, r) => l.d - r.d)) {
    if (a.group === b.group) continue
    const from = b.group
    for (const pole of poles) if (pole.group === from) pole.group = a.group
    wires.push([a.id, 5, b.id, 5])
  }
  if (wires.length !== poles.length - 1) throw new Error("Disconnected poles")
  return wires
}

export function encodeBlueprint(spec: Spec, entries: Entry[]) {
  const entities = expand(entries)
  const { out: product, target, rawPerMin } = spec
  const label =
    titles.get(product) ?? product[0].toUpperCase() + product.slice(1).replaceAll("-", " ")
  const xmin = Math.min(...entities.map((e) => e.x - Number(e.kind.startsWith("make:"))))
  const ymin = Math.min(...entities.map((e) => e.y - Number(e.kind.startsWith("make:"))))
  const boxes = entities.filter((e) => e.kind.startsWith("input:") || e.kind === "output")
  const description = [
    "Supply power at any pole. Chest tiles from top left (column, row), starting at 1.",
    ...boxes.map(
      (e) =>
        `(${e.x - xmin + 1}, ${e.y - ymin + 1}) ${e.kind === "output" ? "Collect " + product : "Supply " + e.kind.slice(6)}`,
    ),
  ].join("\n")
  const wires = connections(entities)
  const blueprint = {
    item: "blueprint",
    label: label + " · " + target + "/min",
    description,
    icons: [{ signal: { type: "item", name: product }, index: 1 }],
    // Factorio packs major, minor, patch and map format revision into 16-bit fields.
    version: [...snapshot.version.split(".").map(Number), 10].reduce((v, n) => v * 65536 + n, 0),
    entities: entities.map(({ x, y, kind, dir }, i) => {
      const [type, recipe] = kind.split(":")
      return {
        entity_number: i + 1,
        name: names.get(type),
        position: { x: x + 0.5, y: y + 0.5 },
        recipe: type === "make" ? recipe : undefined,
        direction: ["arm", "long", "belt"].includes(type) ? "NESW".indexOf(dir) * 4 : undefined,
      }
    }),
    wires: wires.length ? wires : undefined,
  }
  const string = "0" + deflateSync(JSON.stringify({ blueprint })).toString("base64")
  return blueprintArtifact.parse({
    label,
    product,
    target,
    version: snapshot.version,
    rawPerMin,
    string,
    entities,
  })
}
