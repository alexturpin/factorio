import { useChat } from "@ai-sdk/react"
import { ActionIcon, Alert, Button, Group, Text, Textarea, Tooltip } from "@mantine/core"
import {
  IconArrowDown,
  IconArrowUp,
  IconRotateClockwise,
  IconSparkles,
  IconSquareFilled,
} from "@tabler/icons-react"
import { useForm } from "@tanstack/react-form"
import { DefaultChatTransport, type UIMessage } from "ai"
import { useEffect, useRef, useState } from "react"

import { Answer, Progress } from "./Answer"
import { threadPrefix } from "./history"
import {
  messageBlueprint,
  messageText,
  question,
  requestMessages,
  snapshot,
  type Thread,
} from "./messages"
import { Heading, Starters } from "./Welcome"

import classes from "./Chat.module.css"

const transport = new DefaultChatTransport({
  api: "/api/chat",
  prepareSendMessagesRequest: ({ messages }) => ({ body: { messages: requestMessages(messages) } }),
})

function draft(id: string, value?: string) {
  try {
    const key = threadPrefix + id
    if (value === undefined) return sessionStorage.getItem(key) ?? ""
    if (value) sessionStorage.setItem(key, value)
    else sessionStorage.removeItem(key)
  } catch {
    // Session storage can be disabled. The active composer still works in memory.
  }
  return ""
}

type Props = {
  id: string
  initial?: UIMessage[]
  save: (thread: Thread) => void
  onBusy: (busy: boolean) => void
}

export function Conversation({ id, initial, save, onBusy }: Props) {
  const { messages, sendMessage, stop, regenerate, status, error } = useChat({
    id,
    messages: initial,
    transport,
    throttle: 45,
  })
  const busy = status === "submitted" || status === "streaming"
  const empty = messages.length === 0
  const latest = messages.at(-1)
  const input = useRef<HTMLTextAreaElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [following, setFollowing] = useState(true)
  const draftKey = empty ? "new" : id
  const [initialDraft] = useState(() => draft(draftKey))
  const form = useForm({
    defaultValues: { text: initialDraft },
    onSubmit: ({ value, formApi }) => {
      if (busy) return
      const text = question.safeParse(value.text)
      if (!text.success) return
      setFollowing(true)
      void sendMessage({ text: text.data })
      formApi.reset({ text: "" })
      draft(draftKey, "")
      input.current?.focus()
    },
  })

  useEffect(() => onBusy(busy), [busy, onBusy])
  const previous = useRef(messages)
  useEffect(() => {
    if (!messages.length || status === "streaming" || previous.current === messages) return
    previous.current = messages
    save(snapshot(id, messages))
  }, [id, messages, status, save])

  useEffect(() => {
    const container = viewport.current
    if (!container || !following || empty) return
    const follow = () => {
      container.scrollTop = container.scrollHeight
    }
    follow()
    const observer = new ResizeObserver(follow)
    observer.observe(container)
    if (container.firstElementChild) observer.observe(container.firstElementChild)
    return () => observer.disconnect()
  }, [empty, following])

  const interrupted =
    latest &&
    !busy &&
    (latest.role === "user" || (!messageText(latest) && !messageBlueprint(latest)))
  function retry() {
    setFollowing(true)
    void regenerate()
  }

  return (
    <div className={classes.conversation} data-empty={empty || undefined}>
      {empty ? (
        <Heading />
      ) : (
        <div
          className={classes.viewport}
          ref={viewport}
          onScroll={(event) => {
            const element = event.currentTarget
            setFollowing(element.scrollHeight - element.scrollTop - element.clientHeight < 60)
          }}
        >
          <div className={classes.messages} role="log" aria-label="Messages" aria-busy={busy}>
            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className={classes.user} aria-label="You">
                  {messageText(message)}
                </div>
              ) : (
                <Answer
                  key={message.id}
                  message={message}
                  streaming={message === latest && busy}
                  retry={message === latest && !error && !interrupted ? retry : undefined}
                />
              ),
            )}
            {busy && <Progress message={latest} />}
            {(error || interrupted) && (
              <Alert
                mt="md"
                color="orange"
                title={error ? "Couldn’t finish the answer" : "Response stopped"}
              >
                {error && (
                  <Text size="sm" mb="xs">
                    {friendlyError(error)}
                  </Text>
                )}
                <Button
                  size="xs"
                  variant="default"
                  leftSection={<IconRotateClockwise size={15} aria-hidden />}
                  onClick={retry}
                >
                  Try again
                </Button>
              </Alert>
            )}
          </div>
        </div>
      )}
      <div className={classes.dock}>
        {!following && !empty && (
          <ActionIcon
            size="lg"
            radius="xl"
            variant="default"
            aria-label="Jump to latest"
            className={classes.jump}
            onClick={() => setFollowing(true)}
          >
            <IconArrowDown size={18} aria-hidden />
          </ActionIcon>
        )}
        <form
          className={classes.composer}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.Field name="text">
            {(field) => (
              <>
                <Textarea
                  ref={input}
                  variant="unstyled"
                  autosize
                  minRows={1}
                  maxRows={6}
                  size="md"
                  aria-label="Message Astra"
                  placeholder={
                    empty ? "Ask about recipes, research or your factory…" : "Ask a follow-up…"
                  }
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => {
                    field.handleChange(event.currentTarget.value)
                    draft(draftKey, event.currentTarget.value)
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing)
                      return
                    event.preventDefault()
                    if (!event.repeat && !busy) event.currentTarget.form?.requestSubmit()
                  }}
                />
                <Group justify="space-between" wrap="nowrap" gap="xs" mt="sm">
                  <Group gap={6} wrap="nowrap" c="dimmed">
                    <IconSparkles size={16} aria-hidden />
                    <Text size="xs" fw={500}>
                      Astra 6.3
                    </Text>
                  </Group>
                  {field.state.value.trim().length > 4000 && (
                    <Text size="xs" c="red" role="alert">
                      Limit of 4,000 characters
                    </Text>
                  )}
                  {busy ? (
                    <Tooltip key="stop" label="Stop response">
                      <ActionIcon
                        type="button"
                        color="gray"
                        size={36}
                        radius="xl"
                        aria-label="Stop response"
                        onClick={() => void stop()}
                      >
                        <IconSquareFilled size={14} aria-hidden />
                      </ActionIcon>
                    </Tooltip>
                  ) : (
                    <Tooltip key="send" label="Send message">
                      <ActionIcon
                        className={classes.send}
                        type="submit"
                        color="orange"
                        size={36}
                        radius="xl"
                        aria-label="Send message"
                        disabled={!question.safeParse(field.state.value).success}
                      >
                        <IconArrowUp size={20} stroke={2.4} aria-hidden />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </Group>
              </>
            )}
          </form.Field>
        </form>
      </div>
      {empty && (
        <Starters
          choose={(text) => {
            form.setFieldValue("text", text)
            draft(draftKey, text)
            input.current?.focus()
          }}
        />
      )}
    </div>
  )
}

function friendlyError(error: Error) {
  if (!navigator.onLine) return "You’re offline. Reconnect and try again."
  switch (error.message) {
    case "The AI gateway is not configured.":
    case "The gateway limit was reached. Try again later.":
    case "The answer was interrupted. Try again.":
    case "The chat is too long. Start a new chat.":
    case "Send a valid chat with a question of up to 4,000 characters.":
      return error.message
    default:
      return "Check your connection and try again. Your question is still here."
  }
}
