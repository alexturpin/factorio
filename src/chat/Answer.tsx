import { ActionIcon, Group, Loader, Text, Tooltip } from "@mantine/core"
import { notifications } from "@mantine/notifications"
import { IconCheck, IconCopy, IconExternalLink, IconRefresh } from "@tabler/icons-react"
import type { UIMessage } from "ai"
import { lazy, memo, Suspense, useState } from "react"

import { Blueprint } from "./Blueprint"
import { lookupLabel, messageBlueprint, messageText, references } from "./messages"

import classes from "./Chat.module.css"

const Markdown = lazy(() => import("./Markdown"))

export function Progress({ message }: { message?: UIMessage }) {
  const last = message?.role === "assistant" ? message.parts.at(-1) : undefined
  const label = last && lookupLabel(last)
  const checks = message?.parts.filter((part) => part.type === "tool-checkLayout").length ?? 0
  const progress =
    last?.type === "tool-checkLayout"
      ? checks > 1
        ? "Refining layout…"
        : "Designing blueprint…"
      : last?.type === "data-blueprint"
        ? "Writing instructions…"
        : label
          ? `Checking ${label}`
          : last?.type === "text"
            ? "Writing…"
            : "Thinking…"
  return (
    <Group role="status" gap="xs" my="sm" wrap="nowrap">
      <Loader type="dots" size="sm" aria-hidden />
      <Text size="sm" c="dimmed" truncate>
        {progress}
      </Text>
    </Group>
  )
}

export const Answer = memo(function Answer({
  message,
  streaming,
  retry,
}: {
  message: UIMessage
  streaming: boolean
  retry?: () => void
}) {
  const [copied, setCopied] = useState(false)
  const text = messageText(message)
  const { sources, lookups } = references(message)
  const blueprint = messageBlueprint(message)
  if (!text && !blueprint) return null
  return (
    <article className={classes.answer} aria-label="Astra">
      {lookups.size > 0 && (
        <details className={classes.lookups}>
          <summary>
            {lookups.size} {lookups.size === 1 ? "lookup" : "lookups"}
          </summary>
          {Array.from(lookups, (label) => (
            <div key={label}>{label}</div>
          ))}
        </details>
      )}
      {text && (
        <div className={classes.markdown}>
          <Suspense fallback={<div style={{ whiteSpace: "pre-wrap" }}>{text}</div>}>
            <Markdown text={text} />
          </Suspense>
        </div>
      )}
      {blueprint && <Blueprint blueprint={blueprint} />}
      {sources.size > 0 && (
        <Group gap="xs" mt="md" aria-label="Sources">
          {Array.from(sources, ([href, { title }]) => (
            <a
              key={href}
              className={classes.source}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Text size="xs" truncate>
                {title}
              </Text>
              <IconExternalLink size={13} aria-hidden />
            </a>
          ))}
        </Group>
      )}
      {!streaming && (
        <Group gap={4} mt="xs">
          {text && (
            <Tooltip label={copied ? "Copied" : "Copy answer"}>
              <ActionIcon
                variant="subtle"
                color="gray"
                aria-label={copied ? "Copied" : "Copy answer"}
                onMouseLeave={() => setCopied(false)}
                onBlur={() => setCopied(false)}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(text)
                    setCopied(true)
                  } catch {
                    notifications.show({
                      id: "copy-answer",
                      color: "red",
                      message: "Couldn’t copy the answer. Select the text to copy it.",
                    })
                  }
                }}
              >
                {copied ? <IconCheck size={16} aria-hidden /> : <IconCopy size={16} aria-hidden />}
              </ActionIcon>
            </Tooltip>
          )}
          {retry && (
            <Tooltip label="Regenerate answer">
              <ActionIcon
                aria-label="Regenerate answer"
                variant="subtle"
                color="gray"
                onClick={retry}
              >
                <IconRefresh size={16} aria-hidden />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      )}
    </article>
  )
})
