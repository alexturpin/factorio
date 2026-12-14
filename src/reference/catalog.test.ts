import { expect, it } from "vitest"

import raw from "../../data/2.1.25/vanilla-space-age/recipes-and-technologies.json?raw"
import { createCatalog, quantity, type Snapshot } from "./catalog"
const data: Snapshot = JSON.parse(raw)
const { filter, unlocks } = createCatalog(data)
it("keeps alternate routes, recycling and placeholders distinct", () => {
  expect(filter("production", "results", "iron plate").map((r) => r.name)).toEqual([
    "casting-iron",
    "iron-plate",
  ])
  expect(filter("recycling", "results", "iron plate")).toHaveLength(42)
  expect(filter("placeholders", "name", "")).toHaveLength(11)
  expect(
    filter("all", "ingredients", "superconductor").some(
      (r) => r.name === "personal-roboport-mk2-equipment",
    ),
  ).toBe(true)
  expect(unlocks.get("casting-iron")?.map((t) => t.name)).toEqual(["foundry"])
})
it("shows probabilistic amounts and never calls a zero-base fractional output guaranteed", () => {
  expect(quantity({ name: "iron-plate", type: "item", amount: 0, extra_count_fraction: 0.5 })).toBe(
    "50% chance of 1",
  )
  expect(
    quantity({
      name: "ice",
      type: "item",
      amount: 1,
      shared_probability: { min: 0.33, max: 0.38 },
    }),
  ).toBe("1 at 5% (shared)")
})
