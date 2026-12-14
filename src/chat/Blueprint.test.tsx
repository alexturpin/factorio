import { MantineProvider } from "@mantine/core"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import type { BlueprintArtifact } from "../blueprint/types"
import { Blueprint } from "./Blueprint"

it("shows the assembler footprint, chest locations and direction of travel without exposing the import string", () => {
  const blueprint: BlueprintArtifact = {
    label: "Iron gear wheel",
    product: "iron-gear-wheel",
    target: 30,
    rawPerMin: { "iron-plate": 60 },
    version: "2.1.25",
    string: "0ImportString",
    entities: [
      { id: 1, kind: "input:iron-plate", x: -4, y: 2, dir: "N", length: 1 },
      { id: 2, kind: "belt", x: -3, y: 2, dir: "E", length: 1 },
      { id: 3, kind: "arm", x: -2, y: 2, dir: "W", length: 1 },
      { id: 4, kind: "make:iron-gear-wheel", x: 0, y: 2, dir: "N", length: 1 },
      { id: 5, kind: "arm", x: 2, y: 2, dir: "W", length: 1 },
      { id: 6, kind: "output", x: 3, y: 2, dir: "N", length: 1 },
    ],
  }
  const html = renderToStaticMarkup(
    <MantineProvider>
      <Blueprint blueprint={blueprint} />
    </MantineProvider>,
  )
  expect(html).toContain("8 × 3 tiles")
  expect(html).toContain("Input · Iron plate (1, 2)")
  expect(html).toContain("Output · Iron gear wheel (8, 2)")
  expect(html).toContain("Iron plate · 60/min")
  expect(html).toContain("target 30/min")
  expect(html).toContain("Belt · east (2, 2)")
  expect(html).toContain("Bulk inserter · east (3, 2)")
  expect(html).toContain("Copy blueprint string")
  expect(html).not.toContain(blueprint.string)
})
