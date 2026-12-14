import { createFileRoute } from "@tanstack/react-router"
// The root keeps the conversation mounted while the reference is open.
export const Route = createFileRoute("/")({ component: () => null })
