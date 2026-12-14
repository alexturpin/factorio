import { describe, expect, it } from "vitest"

import { expand, update } from "./layout"
import type { Entry, Spec } from "./types"

const gears: Spec = {
  inputs: ["iron-plate"],
  out: "iron-gear-wheel",
  target: 90,
  shared: false,
  minimumOnly: false,
  legend: {
    A: "arm",
    X: "long",
    B: "belt",
    P: "pole",
    O: "output",
    Fe: "input:iron-plate",
    G: "make:iron-gear-wheel",
  },
  sizing: [{ recipe: "iron-gear-wheel", itemsPerMinute: 90, minMachines: 1 }],
  recipes: { "iron-gear-wheel": { seconds: 0.5, yield: 1, ingredients: { "iron-plate": 2 } } },
  rawPerMin: { "iron-plate": 180 },
}
const direct = "G 0 0; Fe -3 0; A -2 0 W; A 2 0 W; O 3 0; P 0 2"

function draft(lines: string, previous: Entry[] = [], spec = gears) {
  const result = update(spec, previous, lines)
  if ("error" in result) throw new Error(result.error.join("\n"))
  return result
}

describe("layout edits", () => {
  it("keeps the base immutable and assigns one stable ID to every belt run", () => {
    const { entities } = draft("8: B 4 2 W 2\nP 0 0")
    const patch = draft("8:B 3 4 S 3;9:del;P 6 6", entities)
    expect(entities.map((e) => e.id)).toEqual([8, 9])
    expect(entities[0].length).toBe(2)
    expect(patch.check.total).toBe(4)
    expect(expand(patch.entities).map((e) => [e.id, e.x, e.y, e.length])).toEqual([
      [8, 3, 4, 1],
      [8, 3, 5, 1],
      [8, 3, 6, 1],
      [10, 6, 6, 1],
    ])
  })
  it("discards the entire patch on invalid syntax or repeated IDs", () => {
    const { entities } = draft(direct)
    for (const line of [
      "6:del;6:P 1 2",
      "7:del",
      "0:P 0 0",
      "2001:P 0 0",
      "P 41 0",
      "P 1.2 0",
      "B 0 0 N 82",
      "P 1 1 N 2",
      "B 0 0 constructor",
      "toString 0 0",
    ]) {
      expect(update(gears, entities, line), line).toHaveProperty("error")
    }
    expect(draft("", entities).check.approved).toBe(true)
  })
  it("bounds input, expanded entities and reported diagnostics", () => {
    for (const lines of ["", "P 0 0;".repeat(401), "B -40 0 E 81;".repeat(13), " ".repeat(18001)]) {
      expect(update(gears, [], lines)).toHaveProperty("error")
    }
    const { check } = draft("B 40 0 E 81")
    expect(check.errors).toBeGreaterThan(80)
    expect(check.problems).toHaveLength(24)
    expect(check.problems[0]).toEqual("#1 belt(41,0) off grid")
  })
})

describe("static layout checks", () => {
  it("checks direct insertion, power coverage, collisions and pole connectivity", () => {
    const { entities, check } = draft(direct)
    expect(check).toEqual({ approved: true, errors: 0, total: 6, problems: [], bounds: {} })
    for (const [patch, message] of [
      ["6:del", "unpowered"],
      ["3:A -2 0 E", "missing directed path for iron-plate"],
      ["P 1 -1", "overlaps"],
      ["5:del", "chest for output"],
      ["P 9 3", "Disconnected network"],
      ["Fe 8 0; A 9 0 W; O 10 0", "can contaminate output"],
    ]) {
      expect(draft(patch, entities).check.problems.join("\n")).toContain(message)
    }
    expect(draft("P 9 2", entities).check.approved).toBe(true)
  })
  it("follows pickup direction and long reach through a belt corner but not opposing belts", () => {
    const layout =
      "Fe -8 -2; A -7 -2 W; B -6 -2 E 2; B -4 -2 S 3; X -2 0 W; G 0 0; A 2 0 W; O 3 0; P -5 1; P 0 2"
    const spec = { ...gears, shared: true }
    const { entities, check } = draft(layout, [], spec)
    expect(check.approved).toBe(true)
    expect(draft("3:B -6 -2 E; B -5 -2 W", entities, spec).check.problems).toContain(
      "#6 make:iron-gear-wheel(0,0) missing directed path for iron-plate",
    )
  })
  it("enforces shared chests, belts and minimum machine counts only when requested", () => {
    const spec = { ...gears, shared: true, minimumOnly: true }
    expect(draft(direct + "; O 6 3; G 9 0", [], spec).check.problems).toEqual(
      expect.arrayContaining([
        "iron-gear-wheel has 2, needs exactly 1",
        "Need exactly one chest for output",
        "Must distribute via belts",
      ]),
    )
  })
  it("reassigns shared intermediate capacity and detects bottlenecks despite valid paths", () => {
    const spec: Spec = {
      ...gears,
      inputs: ["copper-plate", "iron-plate"],
      out: "electronic-circuit",
      target: 180,
      legend: {
        ...gears.legend,
        Cu: "input:copper-plate",
        C: "make:electronic-circuit",
        W: "make:copper-cable",
      },
      sizing: [
        { recipe: "electronic-circuit", itemsPerMinute: 180, minMachines: 2 },
        { recipe: "copper-cable", itemsPerMinute: 540, minMachines: 3 },
      ],
      recipes: {
        "electronic-circuit": {
          seconds: 0.5,
          yield: 1,
          ingredients: { "iron-plate": 1, "copper-cable": 3 },
        },
        "copper-cable": { seconds: 0.5, yield: 2, ingredients: { "copper-plate": 1 } },
      },
      rawPerMin: { "copper-plate": 270, "iron-plate": 180 },
    }
    // W1 feeds either circuit machine. W2 and W3 can each feed only one.
    const { entities, check } = draft(
      `
      W 8 0; W 0 0; W 16 0; C 4 0; C 12 0
      A 2 0 W; A 6 0 E; A 10 0 W; A 14 0 E
      Cu 0 -3; A 0 -2; Cu 8 -3; A 8 -2; Cu 16 -3; A 16 -2
      Fe 4 -3; A 4 -2; Fe 12 -3; A 12 -2
      A 4 2 N; O 4 3; A 12 2 N; O 12 3
      P 2 1; P 8 2; P 8 -4; P 14 1
    `,
      [],
      spec,
    )
    expect(check.approved).toBe(true)
    expect(check.bounds).toEqual({ "copper-cable": 540 })
    expect(draft("8:del", entities, spec).check.problems).toEqual([
      'copper-cable routing limited to 450/min of 540. Consumer to reachable suppliers {"4":[1,2],"5":[3]}',
    ])
  })
})
