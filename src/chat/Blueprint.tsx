import { Button, Group, Modal, Paper, Text, Textarea } from "@mantine/core"
import { useClipboard, useDisclosure } from "@mantine/hooks"
import { IconCheck, IconCopy, IconMaximize } from "@tabler/icons-react"
import { useId, useState } from "react"

import type { BlueprintArtifact, Entry } from "../blueprint/types"

import classes from "./Blueprint.module.css"

const tile = 28
const number = new Intl.NumberFormat("en", { maximumFractionDigits: 3 })
const equipment: Record<string, string> = {
  make: "Assembler 2",
  belt: "Belt",
  arm: "Bulk inserter",
  long: "Long-handed inserter",
  pole: "Medium pole",
}

function name(id: string) {
  return id.charAt(0).toUpperCase() + id.slice(1).replaceAll("-", " ")
}

function bounds(entries: Entry[]) {
  const radius = (e: Entry) => (e.kind.startsWith("make:") ? 1 : 0)
  const left = Math.min(...entries.map((e) => e.x - radius(e)))
  const top = Math.min(...entries.map((e) => e.y - radius(e)))
  return {
    left,
    top,
    width: Math.max(...entries.map((e) => e.x + radius(e))) - left + 1,
    height: Math.max(...entries.map((e) => e.y + radius(e))) - top + 1,
  }
}

function SymbolTile({ kind, text, turns = 1 }: { kind: string; text?: string; turns?: number }) {
  if (kind === "make") {
    const lines = text?.split(" ") ?? []
    const size = Math.min(
      15,
      64 / Math.max(1, lines.length),
      118 / Math.max(1, ...lines.map((line) => line.length)),
    )
    return (
      <>
        <rect
          x="-40"
          y="-40"
          width="80"
          height="80"
          rx="7"
          fill="#15514e"
          stroke="#58dfb6"
          strokeWidth="2"
        />
        <path d="M-32 -32h5 M27 -32h5 M-32 32h5 M27 32h5" stroke="#65b9a7" strokeWidth="3" />
        {lines.map((line, i) => (
          <text key={i} y={(i - (lines.length - 1) / 2) * (size + 1)} fill="white" fontSize={size}>
            {line}
          </text>
        ))}
      </>
    )
  }
  if (kind === "pole") {
    return (
      <>
        <circle r="11" fill="#d2adff" />
        <path d="M2 -8 -6 1h5l-1 7 8-10H1Z" fill="#351a56" />
      </>
    )
  }
  if (kind === "input" || kind === "output") {
    return (
      <>
        <rect
          x="-13"
          y="-13"
          width="26"
          height="26"
          rx="4"
          fill={kind === "input" ? "#93d6ff" : "#ffe078"}
        />
        <text fontSize="17" fill="#102033">
          {text}
        </text>
      </>
    )
  }
  const belt = kind === "belt"
  return (
    <g transform={`rotate(${turns * 90})`}>
      <rect
        x="-12"
        y="-13"
        width="24"
        height="26"
        rx={belt ? 2 : 7}
        fill={belt ? "#435673" : kind === "long" ? "#ff8385" : "#ffad62"}
      />
      <path
        d={
          belt
            ? "M-6 2 0-4 6 2"
            : kind === "long"
              ? "M-6 -2 0 -8 6 -2 M-6 6 0 0 6 6"
              : "M-6 -1 0 -7 6 -1 M0 -7V7"
        }
        stroke={belt ? "#e1ecff" : "#201713"}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </g>
  )
}

function Layout({
  blueprint,
  expanded = false,
}: {
  blueprint: BlueprintArtifact
  expanded?: boolean
}) {
  const grid = useId()
  const [fit, setFit] = useState(false)
  const { entities, product, rawPerMin, target } = blueprint
  const { left, top, width, height } = bounds(entities)
  const columns = width + 2
  const rows = height + 2
  const inputs = Object.keys(rawPerMin)
  const code = (item: string) => "ABCDEFGHIJKLMNPQRSTUVWXYZ"[inputs.indexOf(item)]
  const counts = new Map<string, number>()
  for (const e of entities) {
    const [kind] = e.kind.split(":")
    counts.set(kind, (counts.get(kind) ?? 0) + 1)
  }
  return (
    <div className={classes.layout}>
      {expanded && (
        <Group justify="space-between" px="sm" py="xs">
          <Text size="sm">Scroll to explore the layout</Text>
          <Button variant="white" color="dark" size="xs" onClick={() => setFit(!fit)}>
            {fit ? "Enlarge tiles" : "Fit layout"}
          </Button>
        </Group>
      )}
      <div
        className={expanded ? classes.expanded : classes.preview}
        tabIndex={expanded ? 0 : undefined}
        role={expanded ? "region" : undefined}
        aria-label={expanded ? "Scrollable blueprint" : undefined}
      >
        <svg
          viewBox={`0 0 ${columns * tile} ${rows * tile}`}
          role="img"
          aria-label={`${blueprint.label} blueprint, ${width} by ${height} tiles. Arrows show item travel.`}
          style={expanded && !fit ? { minWidth: columns * 36, minHeight: rows * 36 } : undefined}
          textAnchor="middle"
          dominantBaseline="central"
          fontWeight="650"
        >
          <defs>
            <pattern id={grid} width={tile} height={tile} patternUnits="userSpaceOnUse">
              <path d={`M${tile} 0H0V${tile}`} stroke="#293c52" fill="none" />
              <circle r="2" fill="#4b627b" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${grid})`} />
          {entities.map(({ kind: key, x, y, dir }) => {
            const [kind, item] = key.split(":")
            // Inserter directions point at the pickup tile. Show item travel instead.
            const turns = (kind === "arm" || kind === "long" ? "SWNE" : "NESW").indexOf(dir)
            const direction = ["north", "east", "south", "west"][turns]
            const label =
              kind === "input" ? code(item) : kind === "output" ? "O" : item && name(item)
            const title = item
              ? `${equipment[kind] ?? "Input"} · ${name(item)}`
              : kind === "output"
                ? `Output · ${name(product)}`
                : kind === "pole"
                  ? equipment[kind]
                  : `${equipment[kind]} · ${direction}`
            return (
              <g
                key={`${x},${y}`}
                transform={`translate(${(x - left + 1.5) * tile} ${(y - top + 1.5) * tile})`}
              >
                <title>{`${title} (${x - left + 1}, ${y - top + 1})`}</title>
                <SymbolTile kind={kind} text={label} turns={turns} />
              </g>
            )
          })}
        </svg>
      </div>
      <div className={classes.key}>
        <Group gap="sm">
          {inputs.map((item) => (
            <span key={item}>
              <b>{code(item)}</b>
              {name(item)} · {number.format(rawPerMin[item])}/min
            </span>
          ))}
          <span>
            <b className={classes.output}>O</b>
            {name(product)} · target {number.format(target)}/min
          </span>
        </Group>
        <Group gap="sm" mt="xs" c="#c4d2e2">
          {Object.entries(equipment).map(
            ([kind, label]) =>
              counts.has(kind) && (
                <span key={kind}>
                  <svg
                    aria-hidden
                    width="16"
                    height="16"
                    viewBox={kind === "make" ? "-42 -42 84 84" : "-14 -14 28 28"}
                  >
                    <SymbolTile kind={kind} />
                  </svg>
                  {label} × {counts.get(kind)}
                </span>
              ),
          )}
        </Group>
        {expanded && (
          <details className={classes.locations}>
            <summary>Chest locations</summary>
            Count columns and rows from the top left, starting at (1, 1).
            <ul>
              {entities.map(({ kind, x, y }) => {
                const [type, item] = kind.split(":")
                if (type !== "input" && type !== "output") return null
                return (
                  <li key={`${x},${y}`}>
                    ({x - left + 1}, {y - top + 1}){" "}
                    {type === "input" ? `Supply ${name(item)}` : `Collect ${name(product)}`}
                  </li>
                )
              })}
            </ul>
          </details>
        )}
      </div>
    </div>
  )
}

export function Blueprint({ blueprint }: { blueprint: BlueprintArtifact }) {
  const [opened, { open, close }] = useDisclosure(false)
  const { copy, copied, error } = useClipboard()
  const { width, height } = bounds(blueprint.entities)
  return (
    <Paper
      component="section"
      withBorder
      radius="lg"
      my="md"
      className={classes.card}
      aria-label="Blueprint"
    >
      <Group justify="space-between" gap="xs" p="sm">
        <div>
          <Text size="xs" fw={600} c="var(--accent)">
            Experimental blueprint · Space Age {blueprint.version}
          </Text>
          <Text size="lg" fw={650}>
            {blueprint.label}
          </Text>
        </div>
        <Text size="xs" c="dimmed">
          {width} × {height} tiles · {blueprint.entities.length} entities
        </Text>
      </Group>
      <Layout blueprint={blueprint} />
      <Text size="sm" px="sm" pt="xs">
        Paste the string into <strong>Import string</strong> in Factorio. Power any pole, supply the
        blue chests and collect from O. Arrows show item movement.
      </Text>
      <Text size="xs" c="dimmed" px="sm" pt={4}>
        Static checks only. Verify throughput in game.
      </Text>
      <Group p="sm" justify="space-between" gap="xs">
        <Button
          variant="default"
          size="xs"
          leftSection={<IconMaximize size={15} aria-hidden />}
          onClick={open}
        >
          Expand
        </Button>
        <Button
          onClick={() => copy(blueprint.string)}
          color={copied ? "teal" : "orange"}
          leftSection={
            copied ? <IconCheck size={16} aria-hidden /> : <IconCopy size={16} aria-hidden />
          }
        >
          <span aria-live="polite">{copied ? "Copied!" : "Copy blueprint string"}</span>
        </Button>
      </Group>
      {error && (
        <Textarea
          mx="sm"
          mb="sm"
          readOnly
          value={blueprint.string}
          onFocus={(event) => event.currentTarget.select()}
          label="Blueprint string"
          error="Clipboard unavailable. Select and copy the string above."
        />
      )}
      <Modal
        opened={opened}
        onClose={close}
        fullScreen
        title={blueprint.label}
        closeButtonProps={{ "aria-label": "Close blueprint" }}
        removeScrollProps={{ allowPinchZoom: true }}
      >
        <Layout blueprint={blueprint} expanded />
      </Modal>
    </Paper>
  )
}
