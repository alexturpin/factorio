import { inflateSync } from "node:zlib"

import { describe, expect, it } from "vitest"

import { encodeBlueprint } from "./encode"
import { update } from "./layout"
import { calculateProduction } from "./production"

describe("Space Age production planning", () => {
  it("expands intermediates, shared ingredients, aliases and multi-item outputs", () => {
    const spec = calculateProduction({
      name: "green science",
      perMinute: 45,
      minimumOnly: true,
      shared: true,
    })
    if ("error" in spec) throw new Error(spec.error)
    expect(spec.rawPerMin).toEqual({ "iron-plate": 247.5, "copper-plate": 67.5 })
    expect(spec.sizing.reduce((sum, item) => sum + item.minMachines, 0)).toBe(11)
    expect(spec.recipes["transport-belt"].yield).toBe(2)
    expect(spec.sizing).toContainEqual({
      recipe: "iron-gear-wheel",
      itemsPerMinute: 67.5,
      minMachines: 1,
    })
    const blue = calculateProduction({ name: "chemical-science-pack", perMinute: 18 })
    if ("error" in blue) throw new Error(blue.error)
    expect(blue.sizing.reduce((n, r) => n + r.minMachines, 0)).toBe(18)
    expect(blue.inputs.sort()).toEqual([
      "copper-plate",
      "iron-plate",
      "plastic-bar",
      "steel-plate",
      "sulfur",
    ])
  })
  it("respects pre-made inputs and rejects a disconnected supply boundary", () => {
    expect(
      calculateProduction({ name: "red science", perMinute: 9, inputs: ["gear", "copper-plate"] }),
    ).toMatchObject({
      rawPerMin: { "iron-gear-wheel": 9, "copper-plate": 9 },
      sizing: [{ minMachines: 1 }],
    })
    expect(
      calculateProduction({ name: "red science", perMinute: 9, inputs: ["iron-plate"] }),
    ).toHaveProperty("error")
  })
  it.each(["unknown-thing", "constructor", "iron-plate", "processing-unit", "water"])(
    "fails closed for unsupported product %s",
    (name) => {
      expect(calculateProduction({ name, perMinute: 60 })).toHaveProperty("error")
    },
  )
  it("round-trips the exact preview positions, recipes, directions and power connections", () => {
    const spec = calculateProduction({ name: "gear", perMinute: 90 })
    if ("error" in spec) throw new Error(spec.error)
    const result = update(
      spec,
      [],
      "G 0 0;Fe -3 0;A -2 0 W;A 2 0 W;B 3 0 E 4;A 7 0 W;O 8 0;P 0 2;P 6 2",
    )
    if ("error" in result) throw new Error(result.error.join(","))
    expect(result.check.approved).toBe(true)
    const artifact = encodeBlueprint(spec, result.entities)
    expect(artifact.string[0]).toBe("0")
    const { blueprint } = JSON.parse(
      inflateSync(Buffer.from(artifact.string.slice(1), "base64")).toString(),
    )
    expect(blueprint.version).toBe(562954250027018)
    expect(blueprint.entities).toHaveLength(12)
    expect(blueprint.entities[0]).toMatchObject({
      name: "assembling-machine-2",
      recipe: "iron-gear-wheel",
    })
    expect(blueprint.entities[2].direction).toBe(12)
    expect(blueprint.entities[7]).toMatchObject({ name: "transport-belt", direction: 4 })
    expect(blueprint.wires).toEqual([[12, 5, 11, 5]])
    artifact.entities.forEach((e, i) =>
      expect(blueprint.entities[i]).toMatchObject({
        entity_number: i + 1,
        position: { x: e.x + 0.5, y: e.y + 0.5 },
      }),
    )
  })
})
