// Regenerate from the pinned local export. Never import the raw dump in the app.
import { createHash } from "node:crypto"
import { existsSync, readFileSync, writeFileSync } from "node:fs"

const source = new URL("../data/2.1.25/vanilla-space-age/", import.meta.url)
const read = (name) => readFileSync(new URL(name, source), "utf8")
const { version, build, mods, sha256 } = JSON.parse(read("manifest.json"))
const dump = read("data-raw-dump.json")
if (createHash("sha256").update(dump).digest("hex") !== sha256) {
  throw new Error("Raw game dump does not match its manifest")
}
const raw = JSON.parse(dump)
const snapshot = {
  version,
  build,
  mods,
  settings: JSON.parse(read("mod-settings-dump.json")),
  sha256,
}

const list = (value) => Object.values(value ?? {})
const pick = (record, fields) =>
  Object.fromEntries(fields.filter((key) => key in record).map((key) => [key, record[key]]))
const surfaceDefaults = Object.fromEntries(
  list(raw["surface-property"]).map((p) => [p.name, p.default_value]),
)
const surfaces = [...list(raw.planet), ...list(raw.surface)]
const properties = (s) => ({ ...surfaceDefaults, ...s.surface_properties })

function matchingSurfaces(conditions) {
  return surfaces
    .filter((s) =>
      conditions.every(({ property, min, max }) => {
        const value = properties(s)[property]
        if (value === undefined) throw new Error("Unknown surface property " + property)
        return value >= (min ?? -Infinity) && value <= (max ?? Infinity)
      }),
    )
    .map((s) => s.name)
}

// Keep gameplay fields explicitly so graphics, sounds and scripts stay out of the bundle.
const fields = `
  type name hidden subgroup stack_size weight place_result place_as_equipment_result
  plant_result default_import_location spoil_ticks spoil_result fuel_categories fuel_value
  burnt_result fuel_acceleration_multiplier fuel_top_speed_multiplier
  max_health inventory_size inventory_size_bonus trash_inventory_size provides_flight
  equipment_grid equipment_categories width height shape categories take_result
  charging_energy robot_limit charging_station_count charging_station_count_affected_by_quality
  construction_radius logistics_radius robot_slots_count material_slots_count
  energy_input energy_per_shield max_shield_value movement_bonus power
  max_payload_size max_energy energy_per_tick energy_per_move allow_remote_driving
  speed max_speed max_power capacity quality_affects_capacity quality_affects_inventory_size
  consumption energy_usage energy_consumption production heating_energy
  allowed_effects effect_receiver effect module_slots category tier
  crafting_categories crafting_speed fixed_recipe surface_conditions
  mining_speed resource_categories resource_searching_radius resource_drain_rate_percent
  researching_speed inputs science_pack_drain_rate_percent supply_area_distance maximum_wire_distance
  max_distance extension_speed rotation_speed filter_count stack_size_bonus max_belt_stack_size
  pumping_speed fluid_usage_per_tick target_temperature maximum_temperature
  default_temperature max_temperature heat_capacity neighbour_bonus
  rocket_parts_required_to_launch rocket_parts_storage_cap rocket_inventory_size
  radius growth_ticks from to length solar_power_in_space entities_require_heating
  default_value is_time
`
  .trim()
  .split(/\s+/)
const energyFields = `
  type buffer_capacity input_flow_limit output_flow_limit usage_priority emissions_per_minute
  fuel_categories fuel_inventory_size effectivity drain maximum_temperature
  minimum_temperature specific_heat max_transfer
`
  .trim()
  .split(/\s+/)
const types = new Set([
  "fluid",
  "resource",
  "equipment-grid",
  "planet",
  "surface",
  "surface-property",
  "space-location",
  "space-connection",
  "asteroid-chunk",
])
const prototypes = []
for (const table of list(raw)) {
  for (const p of list(table)) {
    if (p.parameter || p.name.endsWith("-unknown")) continue
    if (!(types.has(p.type) || p.type.endsWith("-equipment") || p.stack_size || p.max_health))
      continue
    const row = pick(p, fields)
    if (p.energy_source) row.energy_source = pick(p.energy_source, energyFields)
    if (p.burner) row.burner = pick(p.burner, energyFields)
    if (p.minable)
      row.minable = pick(p.minable, [
        "mining_time",
        "required_fluid",
        "fluid_amount",
        "result",
        "results",
        "count",
      ])
    if (p.fluid_box?.volume) row.fluid_volume = p.fluid_box.volume
    if (p.charging_offsets) row.charging_positions = p.charging_offsets.length
    if (p.surface_conditions) row.matching_surfaces = matchingSurfaces(p.surface_conditions)
    if (p.surface_properties) row.surface_properties_with_defaults = properties(p)
    if (p.type === "planet") {
      row.map_gen_resources = Object.keys(
        p.map_gen_settings.autoplace_settings.entity.settings,
      ).filter((id) => raw.resource[id])
    }
    prototypes.push(row)
  }
}

// Fuel is separate from recipe ingredients (e.g. the captive biter spawner).
const fuels = prototypes.filter((p) => p.fuel_categories && p.fuel_value)
for (const row of prototypes) {
  const accepts = row.energy_source?.fuel_categories ?? row.burner?.fuel_categories
  if (accepts) {
    row.matching_fuels = fuels
      .filter((p) => p.fuel_categories.some((c) => accepts.includes(c)))
      .map((p) => p.name)
  }
}

// Index every direct effect, including hidden recycling unlocks.
const unlocks = new Map()
for (const tech of list(raw.technology)) {
  const effects = list(tech.effects)
  for (const effect of effects) {
    if (!["unlock-recipe", "unlock-quality"].includes(effect.type)) continue
    const key = effect.type + ":" + (effect.recipe ?? effect.quality)
    if (!unlocks.has(key)) unlocks.set(key, [])
    unlocks.get(key).push(tech.name)
  }
  const visible = effects.filter((effect) => !effect.hidden)
  const row = pick(tech, [
    "type",
    "name",
    "unit",
    "research_trigger",
    "max_level",
    "upgrade",
    "ignore_tech_cost_multiplier",
  ])
  row.prerequisites = list(tech.prerequisites)
  row.effects = visible
  if (effects.length > visible.length) row.hidden_effect_count = effects.length - visible.length
  prototypes.push(row)
}
for (const quality of list(raw.quality)) {
  if (quality.hidden) continue
  const row = pick(quality, [
    "type",
    "name",
    "level",
    "next",
    "next_probability",
    "chain_probability",
    ...Object.keys(quality).filter((key) => key.endsWith("_multiplier")),
  ])
  row.direct_unlocks = unlocks.get("unlock-quality:" + row.name) ?? []
  prototypes.push(row)
}
for (const recipe of list(raw.recipe)) {
  if (recipe.parameter || recipe.name === "recipe-unknown") continue
  const row = pick(recipe, [
    "type",
    "name",
    "enabled",
    "hidden",
    "hide_from_player_crafting",
    "main_product",
    "allow_productivity",
    "allow_quality",
    "surface_conditions",
    "preserve_products_in_machine_output",
  ])
  row.categories = recipe.categories ?? ["crafting"]
  row.energy_required = recipe.energy_required ?? 0.5
  row.enabled = recipe.enabled ?? true
  const defaults = ["categories", "energy_required", "enabled"].filter(
    (field) => recipe[field] === undefined,
  )
  if (defaults.length) row.defaulted_fields = defaults
  row.ingredients = list(recipe.ingredients)
  row.results = list(recipe.results)
  row.direct_unlocks = unlocks.get("unlock-recipe:" + row.name) ?? []
  if (recipe.surface_conditions) row.matching_surfaces = matchingSurfaces(recipe.surface_conditions)
  prototypes.push(row)
}

// Rebuild the reference from a local dump without replacing an archived export.
const reference = JSON.stringify({ recipe: raw.recipe, technology: raw.technology })
const referenceFile = new URL("recipes-and-technologies.json", source)
if (!existsSync(referenceFile)) {
  writeFileSync(referenceFile, reference, { flag: "wx" })
} else if (read("recipes-and-technologies.json").trim() !== reference) {
  throw new Error("Existing recipe reference does not match the pinned dump")
}

const output = JSON.stringify({ snapshot, prototypes }) + "\n"
writeFileSync(new URL("../src/game/data.json", import.meta.url), output)
console.log(
  `Indexed ${prototypes.length} gameplay prototypes for ${version} in ${Buffer.byteLength(output)} bytes`,
)
