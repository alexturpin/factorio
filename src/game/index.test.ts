import { describe, expect, it } from "vitest"

import {
  recipe,
  technology,
} from "../../data/2.1.25/vanilla-space-age/recipes-and-technologies.json"
import {
  checkEquipment,
  findRecipes,
  inspectPrototype,
  inspectQuality,
  inspectTechnology,
  searchPrototypes,
  snapshot,
} from "./index"
import { gameTools } from "./tools"

describe("Space Age snapshot", () => {
  it("indexes every non-placeholder recipe and every technology from the export", () => {
    expect(snapshot).toMatchObject({ version: "2.1.25", build: 88022, settings: {} })
    const ids = Object.keys(recipe).filter(
      (id) => !id.startsWith("parameter-") && id !== "recipe-unknown",
    )
    expect(ids).toHaveLength(651)
    for (const name of ids) {
      const result = findRecipes({ name, by: "name", group: "all" })
      expect(result.recipes.map((r) => r.name)).toEqual([name])
      expect(result.recipes[0].crafted_by.length, name).toBeGreaterThan(0)
    }
    for (const name of Object.keys(technology)) {
      expect(inspectTechnology({ name }).records?.[0].name).toBe(name)
    }
    expect(findRecipes({ name: "recipe-unknown", by: "name", group: "all" }).total).toBe(0)
  })

  it("handles partial names, aliases, matched types and missing prototypes", () => {
    expect(
      searchPrototypes({ query: "personal roboport", type: "roboport equipment" }).matches.map(
        (p) => p.name,
      ),
    ).toEqual(["personal-roboport-equipment", "personal-roboport-mk2-equipment"])
    expect(inspectPrototype({ name: "green circuits", type: "item" }).records?.[0].name).toBe(
      "electronic-circuit",
    )
    expect(inspectPrototype({ name: "unknown gizmo" }).found).toBe(false)
    expect(inspectPrototype({ name: "Nauvis" }).records?.[0]).toMatchObject({
      surface_properties_with_defaults: { gravity: 10, pressure: 1000 },
    })
    expect(inspectPrototype({ name: "biolab", type: "lab" }).records?.[0]).toMatchObject({
      matching_surfaces: ["nauvis"],
    })
  })
})

describe("equipment compatibility", () => {
  it("executes the SDK tool and joins host, grid and equipment by ID", async () => {
    const result = await gameTools.checkEquipment.execute?.(
      { equipment: "Personal Roboport MK. II", target: "Tank" },
      { toolCallId: "test", messages: [], context: {} },
    )
    expect(result).toMatchObject({
      compatible: true,
      target: { type: "car", name: "tank", equipment_grid: "medium-equipment-grid" },
      grid: { width: 6, height: 8, equipment_categories: ["armor"] },
      shared_categories: ["armor"],
      equipment: {
        type: "roboport-equipment",
        shape: { width: 2, height: 2 },
        robot_limit: 25,
        construction_radius: 20,
      },
    })
  })
  it("distinguishes no grid from unresolved names and stationary equipment", () => {
    expect(checkEquipment({ equipment: "personal roboport", target: "car" }).compatible).toBe(false)
    expect(
      checkEquipment({ equipment: "personal roboport", target: "power armour mark 2" }).compatible,
    ).toBe(true)
    expect(checkEquipment({ equipment: "roboport", target: "tank" }).compatible).toBeNull()
    expect(
      checkEquipment({ equipment: "personal roboport", target: "modded truck" }).compatible,
    ).toBeNull()
  })
})

describe("recipes", () => {
  it("indexes outputs independently of recipe name and separates recycling", () => {
    const result = findRecipes({ name: "Iron plates" })
    expect(result.recipes.map((r) => r.name)).toEqual(["iron-plate", "casting-iron"])
    expect(result.recipes[1]).toMatchObject({
      crafted_by: ["foundry"],
      direct_unlocks: ["foundry"],
      results: [{ amount: 2 }],
    })
    expect(result.machines).toContainEqual(
      expect.objectContaining({
        name: "foundry",
        crafting_speed: 4,
        effect_receiver: { base_effect: { productivity: 0.5 } },
      }),
    )
    expect(result.excluded_by_group).toBeGreaterThan(0)
    const recycled = findRecipes({ name: "iron-plate-recycling", by: "name", group: "recycling" })
    expect(recycled.recipes[0]).toMatchObject({
      hidden: true,
      direct_unlocks: ["recycling"],
      results: [{ independent_probability: 0.25 }],
    })
  })
  it("paginates ingredient results without overlap", () => {
    const first = findRecipes({ name: "iron plate", by: "input" })
    expect(first.next_offset).toBe(6)
    const second = findRecipes({ name: "iron plate", by: "input", offset: first.next_offset ?? 0 })
    expect(second.recipes.length).toBeGreaterThan(0)
    expect(second.recipes.some((r) => first.recipes.some((p) => p.name === r.name))).toBe(false)
  })
  it("preserves special conditions, empty ingredient lists and category alternatives", () => {
    const eggs = findRecipes({ name: "biter egg", by: "name" })
    expect(eggs.recipes[0]).toMatchObject({
      ingredients: [],
      crafted_by: ["captive-biter-spawner"],
    })
    expect(eggs.machines[0]).toMatchObject({
      matching_surfaces: ["nauvis"],
      fuel_categories: ["food"],
      matching_fuels: ["bioflux"],
    })
    const space = findRecipes({ name: "white science" }).recipes[0]
    expect(space).toMatchObject({ matching_surfaces: ["space-platform"] })
    expect(space.crafted_by).not.toContain("character")
    const module = findRecipes({ name: "speed module" }).recipes[0]
    expect(module.crafted_by).toEqual(
      expect.arrayContaining(["character", "assembling-machine-1", "electromagnetic-plant"]),
    )
  })
  it("reports defaults and preserves shared probability intervals", () => {
    expect(findRecipes({ name: "gear", by: "name" }).recipes[0]).toMatchObject({
      categories: ["crafting"],
      energy_required: 0.5,
      enabled: true,
      defaulted_fields: ["categories", "energy_required", "enabled"],
    })
    expect(
      findRecipes({ name: "scrap", by: "input", group: "recycling" }).recipes[0].results?.[0],
    ).toMatchObject({ name: "iron-gear-wheel", shared_probability: { min: 0, max: 0.2 } })
  })
})

it("returns direct technology costs, research triggers, and explicit quality fields", () => {
  expect(inspectTechnology({ name: "personal roboport mk2" }).records?.[0]).toMatchObject({
    prerequisites: [
      "personal-roboport-equipment",
      "electromagnetic-science-pack",
      "utility-science-pack",
    ],
    unit: { count: 750, time: 30 },
  })
  expect(inspectTechnology({ name: "space science" }).records?.[0]).toMatchObject({
    research_trigger: { type: "build-entity", entity: "asteroid-collector" },
  })
  expect(inspectQuality({ name: "legendary" }).records?.[0]).toMatchObject({
    level: 5,
    direct_unlocks: ["legendary-quality"],
    cargo_wagon_inventory_size_multiplier: 2.5,
  })
})
