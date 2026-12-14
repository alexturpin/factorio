import type { UIMessage } from "ai"
import { describe, expect, it } from "vitest"

import { readThreads, threadPrefix } from "./history"
import {
  messageText,
  allowedLink,
  question,
  requestMessages,
  snapshot,
  threadTitle,
} from "./messages"

const ask: UIMessage = {
  id: "a",
  role: "user",
  parts: [{ type: "text", text: "  How do I make\n iron plates?  " }],
}
const answer: UIMessage = {
  id: "b",
  role: "assistant",
  parts: [
    { type: "reasoning", text: "private" },
    {
      type: "tool-findRecipes",
      state: "output-available",
      toolCallId: "id",
      input: { name: "iron-plate" },
      output: { recipes: ["output"] },
    },
    { type: "source-url", sourceId: "good", url: "https://wiki.factorio.com/Iron_plate" },
    { type: "source-url", sourceId: "bad", url: "https://example.org/" },
    { type: "text", text: "Smelt iron ore." },
  ],
}

describe("chat messages", () => {
  it("accepts a nonempty question up to 4000 characters after trimming", () => {
    expect(question.safeParse(" \n ").success).toBe(false)
    expect(question.safeParse("x".repeat(4001)).success).toBe(false)
    expect(question.parse(" " + "a".repeat(4000) + " ")).toHaveLength(4000)
  })
  it("retains text, a lookup label and the official citation across reloads", () => {
    const saved = snapshot("chat", [ask, answer], 1)
    expect(threadTitle(saved)).toBe("How do I make iron plates?")
    expect(saved.messages[1].parts).toEqual([
      { type: "data-lookup", data: "Recipes · iron-plate" },
      {
        type: "source-url",
        sourceId: "good",
        title: "wiki.factorio.com",
        url: "https://wiki.factorio.com/Iron_plate",
      },
      { type: "text", text: "Smelt iron ore." },
    ])
    expect(snapshot("chat", saved.messages, 1)).toEqual(saved)
    expect(requestMessages(saved.messages)).toEqual(requestMessages([ask, answer]))
  })
  it("merges official text citations with source events and discards unsafe URLs", () => {
    const source = {
      type: "source",
      sourceType: "url",
      id: "1",
      title: "Iron plates",
      url: "https://wiki.factorio.com/Iron_plate",
    } as const
    const cited: UIMessage = {
      ...answer,
      parts: [
        ...answer.parts,
        {
          type: "text",
          text: "Use a furnace.",
          citations: [{ source }, { source: { ...source, id: "2", url: "https://example.org" } }],
        },
      ],
    }
    const saved = snapshot("test", [cited])
    expect(saved.messages[0].parts.filter((part) => part.type === "source-url")).toEqual([
      {
        type: "source-url",
        sourceId: "1",
        title: "Iron plates",
        url: "https://wiki.factorio.com/Iron_plate",
      },
    ])
  })
  it("preserves the last question when interrupted during a lookup", () => {
    const saved = snapshot("chat", [ask, { ...answer, parts: answer.parts.slice(0, 2) }])
    expect(saved.messages).toHaveLength(1)
    expect(messageText(saved.messages[0])).toEqual(messageText(ask))
  })
  it("sends at most 40 recent messages and 24,000 characters with no tool payloads", () => {
    const history = Array.from({ length: 50 }, (_, i) => ({ ...answer, id: String(i) }))
    const tail = requestMessages(history)
    expect(tail).toHaveLength(40)
    expect(tail[0]).toEqual({
      id: "10",
      role: "assistant",
      parts: [{ type: "text", text: "Smelt iron ore." }],
    })
    const full: UIMessage = { ...ask, parts: [{ type: "text", text: "x".repeat(4000) }] }
    expect(requestMessages(Array<UIMessage>(8).fill(full))).toHaveLength(6)
  })
  it("allows citations only on the selected HTTPS hosts", () => {
    expect(allowedLink("https://factoriocheatsheet.com/")).toBe("https://factoriocheatsheet.com/")
    expect(allowedLink("https://www.factorio.com/blog/")).toBe("https://www.factorio.com/blog/")
    for (const url of [
      "https://wiki.factorio.com.evil.test/",
      "http://wiki.factorio.com",
      "https://fake@www.factorio.com",
      "javascript:void(0)",
      "//wiki.factorio.com",
      "/any",
    ]) {
      expect(allowedLink(url)).toBeUndefined()
    }
  })
  it("skips blank and damaged records and loads recent chats first", () => {
    const values = new Map([
      [threadPrefix + "old", JSON.stringify(snapshot("old", [ask], 2))],
      [threadPrefix + "broken", "{"],
      [threadPrefix + "invalid", "{}"],
      [threadPrefix + "blank", JSON.stringify(snapshot("blank", [], 4))],
      [threadPrefix + "new", JSON.stringify(snapshot("new", [ask], 3))],
      ["other", "{}"],
    ])
    const storage: Storage = {
      length: values.size,
      getItem: (key) => values.get(key) ?? null,
      key: (i) => Array.from(values.keys())[i] ?? null,
      clear() {},
      setItem() {},
      removeItem() {},
    }
    expect(readThreads(storage).map(({ id }) => id)).toEqual(["new", "old"])
  })
})
