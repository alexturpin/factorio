import { threadSchema, type Thread } from "./messages"

export const currentKey = "factory:current"
export const threadPrefix = "factory:chat:v1:"

export function readThreads(storage: Storage) {
  const threads: Thread[] = []
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index)
    if (!key?.startsWith(threadPrefix)) continue
    try {
      const thread = threadSchema.safeParse(JSON.parse(storage.getItem(key) ?? "null"))
      if (thread.success && key === threadPrefix + thread.data.id) threads.push(thread.data)
    } catch {
      // Ignore individual corrupted entries without discarding the rest of the archive.
    }
  }
  return threads.sort((a, b) => b.updated - a.updated)
}
