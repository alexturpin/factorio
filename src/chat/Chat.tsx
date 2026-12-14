import {
  ActionIcon,
  Button,
  Drawer,
  Group,
  Skeleton,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core"
import { useMounted } from "@mantine/hooks"
import { modals } from "@mantine/modals"
import { IconHistory, IconMessage, IconPlus, IconTrash } from "@tabler/icons-react"
import { generateId } from "ai"
import { useCallback, useState } from "react"

import { Conversation } from "./Conversation"
import { currentKey, threadPrefix, readThreads } from "./history"
import { threadTitle, type Thread } from "./messages"

import classes from "./Chat.module.css"

export function Chat() {
  const mounted = useMounted()
  return mounted ? (
    <ChatArchive />
  ) : (
    <Skeleton width="min(92%, 760px)" h={112} radius="lg" m="auto" />
  )
}

function loadArchive() {
  try {
    const threads = readThreads(localStorage)
    return {
      threads,
      id: localStorage.getItem(currentKey) || threads[0]?.id || generateId(),
      unsaved: false,
    }
  } catch {
    return { threads: [], id: generateId(), unsaved: true }
  }
}

function ChatArchive() {
  const [initial] = useState(loadArchive)
  const [threads, setThreads] = useState(initial.threads)
  const [id, setId] = useState(initial.id)
  const [opened, setOpened] = useState(false)
  const [unsaved, setUnsaved] = useState(initial.unsaved)
  const [busy, setBusy] = useState(false)
  const active = threads.find((thread) => thread.id === id)

  function select(next: string) {
    setId(next)
    setOpened(false)
    try {
      localStorage.setItem(currentKey, next)
    } catch {
      setUnsaved(true)
    }
  }

  const save = useCallback((thread: Thread) => {
    setThreads((prev) => [thread, ...prev.filter((row) => row.id !== thread.id)])
    try {
      localStorage.setItem(threadPrefix + thread.id, JSON.stringify(thread))
      localStorage.setItem(currentKey, thread.id)
      setUnsaved(false)
    } catch {
      setUnsaved(true)
    }
  }, [])

  function confirmDelete(thread: Thread) {
    modals.openConfirmModal({
      title: "Delete chat?",
      children: <Text size="sm">This removes “{threadTitle(thread)}” from this browser.</Text>,
      labels: { confirm: "Delete chat", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm() {
        try {
          localStorage.removeItem(threadPrefix + thread.id)
          sessionStorage.removeItem(threadPrefix + thread.id)
          setThreads((prev) => prev.filter((row) => row.id !== thread.id))
          if (thread.id === id) select(generateId())
        } catch {
          setUnsaved(true)
        }
      },
    })
  }

  return (
    <section className={classes.chat} aria-label="Chat">
      <Group wrap="nowrap" className={classes.toolbar} gap="xs">
        <Button
          leftSection={<IconHistory size={17} aria-hidden />}
          variant="subtle"
          color="gray"
          size="compact-sm"
          onClick={() => setOpened(true)}
        >
          History
        </Button>
        <Text size="sm" c="dimmed" ta="center" flex={1} truncate>
          {active && threadTitle(active)}
        </Text>
        <Button
          disabled={busy}
          leftSection={<IconPlus size={16} aria-hidden />}
          variant="default"
          size="xs"
          onClick={() => select(generateId())}
        >
          New chat
        </Button>
      </Group>
      {unsaved && (
        <Text ta="center" role="alert" c="orange" size="sm">
          Chat history couldn’t be saved. Check browser storage.
        </Text>
      )}
      <Drawer
        closeButtonProps={{ "aria-label": "Close history" }}
        opened={opened}
        onClose={() => setOpened(false)}
        title="Chat history"
        size="sm"
      >
        <Text size="sm" mb="md" c="dimmed">
          {threads.length
            ? "Saved in this browser"
            : "Your chats will appear here on this browser."}
        </Text>
        {threads.map((thread) => (
          <Group
            key={thread.id}
            gap={4}
            wrap="nowrap"
            className={classes.thread}
            data-active={id === thread.id || undefined}
          >
            <UnstyledButton
              flex={1}
              miw={0}
              p="xs"
              disabled={busy}
              aria-current={id === thread.id}
              onClick={() => select(thread.id)}
            >
              <Group wrap="nowrap" gap="xs">
                <IconMessage size={16} aria-hidden />
                <Text flex={1} size="sm" truncate>
                  {threadTitle(thread)}
                </Text>
              </Group>
              <Text ml={26} size="xs" c="dimmed">
                {new Date(thread.updated).toLocaleString(undefined, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </Text>
            </UnstyledButton>
            <Tooltip label="Delete chat">
              <ActionIcon
                variant="subtle"
                color="gray"
                disabled={busy}
                aria-label={`Delete chat “${threadTitle(thread)}”`}
                onClick={() => confirmDelete(thread)}
              >
                <IconTrash size={16} aria-hidden />
              </ActionIcon>
            </Tooltip>
          </Group>
        ))}
        {busy && (
          <Text size="sm" mt="sm">
            Stop the current response to switch chats.
          </Text>
        )}
      </Drawer>
      <Conversation key={id} id={id} initial={active?.messages} save={save} onBusy={setBusy} />
    </section>
  )
}
