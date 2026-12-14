import {
  ActionIcon,
  Button,
  Group,
  NativeSelect,
  Skeleton,
  Text,
  TextInput,
  Title,
  Tooltip,
  UnstyledButton,
} from "@mantine/core"
import {
  IconArrowRight,
  IconBox,
  IconChevronRight,
  IconClock,
  IconDroplet,
  IconFlask,
  IconRefresh,
  IconSearch,
  IconX,
} from "@tabler/icons-react"
import { useQuery } from "@tanstack/react-query"
import { getRouteApi } from "@tanstack/react-router"
import { useEffect, useRef } from "react"

import { version } from "../../data/2.1.25/vanilla-space-age/manifest.json"
import { createCatalog, groupFor, quantity, title, type Recipe, type Snapshot } from "./catalog"

import styles from "./Reference.module.css"

const route = getRouteApi("/reference")
const groups = [
  { value: "production", label: "Production" },
  { value: "recycling", label: "Recycling" },
  { value: "placeholders", label: "Placeholders" },
  { value: "all", label: "All records" },
] as const
const fields = [
  { value: "name", label: "Recipe name" },
  { value: "results", label: "Produces" },
  { value: "ingredients", label: "Uses ingredient" },
] as const

async function fetchCatalog({ signal }: { signal: AbortSignal }) {
  const response = await fetch("/api/reference", { signal })
  if (!response.ok) throw new Error("Reference unavailable")
  const snapshot: Snapshot = await response.json()
  return createCatalog(snapshot)
}

export function Reference() {
  const { data, isError, refetch } = useQuery({
    queryKey: ["recipes", version],
    queryFn: fetchCatalog,
    staleTime: Infinity,
    retry: 1,
  })
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { q = "", by = "name", group = "production" } = search
  const matches = data?.filter(group, by, q) ?? []
  const selected =
    matches.find(
      (r) => r.name === (search.recipe ?? (q ? "" : "personal-roboport-mk2-equipment")),
    ) ?? matches[0]
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const current = list.current?.querySelector('[aria-current="true"]')
    current?.scrollIntoView({ block: "nearest" })
  }, [selected?.name])
  const change = (patch: Partial<typeof search>) =>
    void navigate({
      search: { ...search, recipe: undefined, ...patch },
      replace: !patch.recipe && !patch.by,
      resetScroll: false,
    })
  return (
    <div className={styles.reference}>
      <aside>
        <Group justify="space-between" mb="sm">
          <Title order={1} size="lg">
            Recipes
          </Title>
          <Tooltip label="Reset filters">
            <ActionIcon
              size="sm"
              variant="subtle"
              color="gray"
              aria-label="Reset filters"
              onClick={() => void navigate({ search: {}, replace: true })}
            >
              <IconRefresh size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
        <TextInput
          aria-label="Search recipes"
          type="search"
          placeholder={by === "name" ? "Search recipes…" : "Search by item or fluid…"}
          leftSection={<IconSearch size={17} />}
          value={q}
          onChange={(e) => change({ q: e.currentTarget.value || undefined })}
          maxLength={100}
          rightSection={
            q ? (
              <ActionIcon
                size="xs"
                color="gray"
                variant="subtle"
                aria-label="Clear search"
                onClick={() => change({ q: undefined })}
              >
                <IconX size={14} />
              </ActionIcon>
            ) : null
          }
        />
        <div className={styles.selects}>
          <NativeSelect
            aria-label="Recipe group"
            data={[...groups]}
            value={group}
            onChange={(e) =>
              change({ group: groups.find((g) => g.value === e.currentTarget.value)?.value })
            }
          />
          <NativeSelect
            aria-label="Search by"
            data={[...fields]}
            value={by}
            onChange={(e) =>
              change({ by: fields.find((f) => f.value === e.currentTarget.value)?.value })
            }
          />
        </div>
        <Text size="xs" c="dimmed" my="sm" aria-live="polite">
          {data
            ? matches.length +
              " " +
              (matches.length === 1 ? "match" : "matches") +
              ` of ${data.total} records`
            : isError
              ? "Unavailable"
              : "Loading recipes…"}
        </Text>
        <div className={styles.results} ref={list} aria-label="Matching recipes">
          {matches.map((r) => (
            <UnstyledButton
              className={styles.match}
              key={r.name}
              aria-current={r === selected}
              onClick={() => change({ recipe: r.name })}
            >
              {title(r.name)}
              {r === selected && <IconChevronRight aria-hidden size={15} />}
            </UnstyledButton>
          ))}
        </div>
      </aside>
      {isError ? (
        <div className={styles.empty} role="alert">
          Couldn’t load the reference.
          <Button variant="default" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : !data ? (
        <article>
          <Skeleton height={36} width="65%" mb="lg" />
          <Skeleton height={200} />
        </article>
      ) : !selected ? (
        <div className={styles.empty}>No matches. Try a different item or group.</div>
      ) : (
        <article key={selected.name}>
          <div className={styles.inner}>
            <div className={styles.eyebrow}>
              {groupFor(selected) === "placeholders"
                ? "Placeholder"
                : groupFor(selected) === "recycling"
                  ? "Recycling"
                  : "Production"}
              {selected.hidden ? " · Hidden in game" : ""}
            </div>
            <Title order={2}>{title(selected.name)}</Title>
            <Text size="sm" c="dimmed" ff="monospace" mt={5}>
              {selected.name}
            </Text>
            {groupFor(selected) === "placeholders" ? (
              <Text my="lg">This game record has no ingredients or products.</Text>
            ) : (
              <>
                <div className={styles.strip}>
                  <IconClock size={18} />
                  <span>
                    <b>{selected.energy_required ?? 0.5} s</b> at crafting speed 1
                  </span>
                  <span>{(selected.categories ?? ["crafting"]).map(title).join(" · ")}</span>
                </div>
                <Products
                  recipe={selected}
                  field="ingredients"
                  explore={(name) => change({ q: name, by: "results", group: "production" })}
                />
                <Products
                  recipe={selected}
                  field="results"
                  explore={(name) => change({ q: name, by: "ingredients", group: "production" })}
                />
                {selected.surface_conditions && (
                  <>
                    <h3>Surface conditions</h3>
                    {selected.surface_conditions.map((c) => (
                      <div key={c.property}>
                        {title(c.property)} ·{" "}
                        {c.min === c.max
                          ? c.min
                          : [
                              c.min !== undefined ? "≥ " + c.min : "",
                              c.max !== undefined ? "≤ " + c.max : "",
                            ]
                              .filter(Boolean)
                              .join(" and ")}
                      </div>
                    ))}
                  </>
                )}
                <h3>Unlocked by</h3>
                {(data.unlocks.get(selected.name) ?? []).map((tech) => (
                  <Group gap="xs" key={tech.name}>
                    <IconFlask size={18} />
                    {title(tech.name)}
                  </Group>
                ))}
                {!data.unlocks.has(selected.name) && (
                  <Text size="sm">
                    {selected.enabled === false
                      ? "No direct research unlock listed."
                      : "Enabled at the start."}
                  </Text>
                )}
              </>
            )}
            <div className={styles.json}>
              <RecordDetails label="Raw recipe JSON" value={selected} />
              {data.unlocks.get(selected.name)?.map((tech) => (
                <RecordDetails
                  key={tech.name}
                  label={"Technology JSON · " + title(tech.name)}
                  value={tech}
                />
              ))}
            </div>
            <Text mt="lg" size="xs" c="dimmed">
              Vanilla Space Age {version} · Names derived from game IDs. Research reflects the game
              definitions, independent of your save.
            </Text>
          </div>
        </article>
      )}
    </div>
  )
}
function RecordDetails({ label, value }: { label: string; value: unknown }) {
  return (
    <details>
      <summary>{label}</summary>
      <pre>{JSON.stringify(value, null, 2)}</pre>
    </details>
  )
}
function Products({
  recipe,
  field,
  explore,
}: {
  recipe: Recipe
  field: "ingredients" | "results"
  explore: (name: string) => void
}) {
  const items = Object.values(recipe[field] ?? {})
  const input = field === "ingredients"
  return (
    <>
      <h3>{input ? "Ingredients" : "Products"}</h3>
      {!items.length && (
        <Text c="dimmed" size="sm">
          No entries in this recipe.
        </Text>
      )}
      {items.map((item, index) => {
        const Icon = item.type === "fluid" ? IconDroplet : IconBox
        const label = (input ? "Find recipes producing " : "Find recipes using ") + title(item.name)
        return (
          <Tooltip key={index} label={label}>
            <UnstyledButton
              className={styles.row}
              onClick={() => explore(item.name)}
              aria-label={label}
            >
              <Icon size={18} aria-hidden />
              <span>
                {title(item.name)}
                {item.temperature != null ? " · " + item.temperature + " °C" : ""}
              </span>
              <small>{item.type}</small>
              <b>{quantity(item)}</b>
              <IconArrowRight size={14} aria-hidden />
            </UnstyledButton>
          </Tooltip>
        )
      })}
    </>
  )
}
