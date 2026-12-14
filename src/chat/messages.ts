import { getToolName, isToolUIPart, type UIMessage } from "ai"
import * as z from "zod"

import { blueprintArtifact } from "../blueprint/types"

export const question = z.string().trim().min(1).max(4000)

export const sourceDomains = ["wiki.factorio.com", "www.factorio.com", "factoriocheatsheet.com"]

export function allowedLink(url?: string) {
  if (!url || !URL.canParse(url)) return undefined
  const target = new URL(url)
  if (target.protocol !== "https:" || target.username || target.password) return undefined
  if (sourceDomains.includes(target.host)) return target.href
  return undefined
}

export function messageText(message: UIMessage) {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n\n")
    .trim()
}

// Match the server's context window without echoing web pages or game data back to it.
export function requestMessages(messages: UIMessage[]) {
  let remaining = 24000
  const context: UIMessage[] = []
  for (const message of messages.slice(-40).reverse()) {
    const text = messageText(message)
    if (!text) continue
    if (text.length > remaining) break
    remaining -= text.length
    context.unshift({ id: message.id, role: message.role, parts: [{ type: "text", text }] })
  }
  return context
}

const toolLabels: Record<string, string> = {
  calculateProduction: "Production plan",
  checkLayout: "Blueprint layout",
  searchPrototypes: "Game data",
  inspectPrototype: "Prototype",
  checkEquipment: "Equipment compatibility",
  findRecipes: "Recipes",
  inspectTechnology: "Research",
  inspectQuality: "Quality",
  web_search: "Factorio web sources",
}

const labelInput = z.object({
  query: z.string().optional(),
  name: z.string().optional(),
  equipment: z.string().optional(),
  target: z.string().optional(),
})

export function lookupLabel(part: UIMessage["parts"][number]) {
  if (part.type === "data-lookup" && typeof part.data === "string") return part.data
  if (!isToolUIPart(part)) return undefined
  const tool = toolLabels[getToolName(part)] ?? "Game data"
  const input = labelInput.safeParse(part.input).data
  const detail =
    input?.query ?? input?.name ?? [input?.equipment, input?.target].filter(Boolean).join(" + ")
  return detail ? `${tool} · ${detail.slice(0, 120)}` : tool
}

const textPart = z.object({ type: z.literal("text"), text: z.string() })
const sourcePart = z.object({
  type: z.literal("source-url"),
  sourceId: z.string(),
  url: z.string(),
  title: z.string().optional(),
})
const lookupPart = z.object({ type: z.literal("data-lookup"), data: z.string() })
const blueprintPart = z.object({ type: z.literal("data-blueprint"), data: blueprintArtifact })

export function messageBlueprint(message: UIMessage) {
  const part = message.parts.find((part) => part.type === "data-blueprint")
  return part && blueprintPart.safeParse(part).data?.data
}

const savedMessage = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  parts: z.array(z.discriminatedUnion("type", [textPart, sourcePart, lookupPart, blueprintPart])),
})

export const threadSchema = z.object({
  id: z.string(),
  updated: z.number(),
  messages: z.array(savedMessage).min(1),
})
export type Thread = z.infer<typeof threadSchema>

// Both source-url events and citations attached to text can refer to the same page.
// Keep one reference per URL and discard provider metadata and raw tool results.
export function references(message: UIMessage) {
  const sources = new Map<string, z.infer<typeof sourcePart>>()
  const lookups = new Set<string>()

  function cite(sourceId: string, url: string, title?: string) {
    const href = allowedLink(url)
    if (!href) return
    const label = title || sources.get(href)?.title || new URL(href).hostname
    sources.set(href, { type: "source-url", sourceId, url: href, title: label })
  }

  for (const part of message.parts) {
    if (part.type === "source-url") cite(part.sourceId, part.url, part.title)
    if (part.type === "text") {
      for (const { source } of part.citations ?? []) {
        if (source.sourceType === "url") cite(source.id, source.url, source.title)
      }
    }
    const label = lookupLabel(part)
    if (label && (!isToolUIPart(part) || part.state === "output-available")) lookups.add(label)
  }
  return { sources, lookups }
}

export function snapshot(id: string, messages: UIMessage[], updated = Date.now()): Thread {
  const saved: Thread["messages"] = []
  for (const message of messages) {
    if (message.role === "system") continue
    const text = messageText(message)
    const blueprint = message.role === "assistant" ? messageBlueprint(message) : undefined
    if (!text && !blueprint) continue
    const { sources, lookups } = references(message)
    saved.push({
      id: message.id,
      role: message.role,
      parts: [
        ...Array.from(lookups, (data) => ({ type: "data-lookup" as const, data })),
        ...sources.values(),
        ...(blueprint ? [{ type: "data-blueprint" as const, data: blueprint }] : []),
        ...(text ? [{ type: "text" as const, text }] : []),
      ],
    })
  }
  return { id, updated, messages: saved }
}

export function threadTitle(thread: Thread) {
  const first = thread.messages[0]
  return first ? messageText(first).replace(/\s+/g, " ").slice(0, 100) : "New chat"
}
