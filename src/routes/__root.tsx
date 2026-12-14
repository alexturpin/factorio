import {
  ActionIcon,
  ColorSchemeScript,
  MantineProvider,
  Tooltip,
  createTheme,
  mantineHtmlProps,
  useMantineColorScheme,
  useComputedColorScheme,
} from "@mantine/core"
import { ModalsProvider } from "@mantine/modals"
import { Notifications } from "@mantine/notifications"
import { IconBook2, IconMessageCircle, IconMoon, IconSun } from "@tabler/icons-react"
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query"
import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
  Link,
  Outlet,
  useRouterState,
} from "@tanstack/react-router"

import { version } from "../../data/2.1.25/vanilla-space-age/manifest.json"

import "@mantine/core/styles.css"
import "@mantine/dates/styles.css"
import "@mantine/notifications/styles.css"
import { Chat } from "../chat/Chat"

import classes from "../Shell.module.css"
import appCss from "../styles.css?url"

const theme = createTheme({
  primaryColor: "orange",
  primaryShade: { light: 7, dark: 5 },
  autoContrast: true,
  defaultRadius: "md",
  fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif',
  colors: {
    dark: [
      "#e0e2e6",
      "#b2b6bf",
      "#90959e",
      "#636871",
      "#464a52",
      "#34383f",
      "#272a30",
      "#1b1d21",
      "#17191c",
      "#111317",
    ],
  },
})
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Factorio · Space Age" },
      { name: "robots", content: "noindex,nofollow" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/mark.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootDocument,
  component: Workspace,
  notFoundComponent: () => (
    <div className={classes.missing}>
      Page not found. <Link to="/">Return to chat</Link>
    </div>
  ),
})
function Workspace() {
  const { queryClient } = Route.useRouteContext()
  const chat = useRouterState({ select: (s) => s.location.pathname === "/" })
  const { toggleColorScheme } = useMantineColorScheme()
  const mode = useComputedColorScheme("dark")
  const themeLabel = mode === "dark" ? "Use light theme" : "Use dark theme"
  return (
    <QueryClientProvider client={queryClient}>
      <main className={classes.shell}>
        <header className={classes.header}>
          <div className={classes.brand}>
            <img src="/mark.svg" alt="" width="32" height="32" />
            <strong>Factorio</strong>
            <span>Space Age</span>
          </div>
          <nav aria-label="Main">
            <Link to="/" activeOptions={{ exact: true }}>
              <IconMessageCircle size={18} aria-hidden />
              Chat
            </Link>
            <Link to="/reference">
              <IconBook2 size={18} aria-hidden />
              Reference
            </Link>
          </nav>
          <div className={classes.right}>
            <span>v{version}</span>
            <Tooltip label={themeLabel}>
              <ActionIcon
                aria-label={themeLabel}
                variant="subtle"
                color="gray"
                onClick={() => toggleColorScheme()}
              >
                {mode === "dark" ? <IconSun size={20} /> : <IconMoon size={20} />}
              </ActionIcon>
            </Tooltip>
          </div>
        </header>
        <div className={classes.pane} hidden={!chat}>
          <Chat />
        </div>
        <Outlet />
      </main>
    </QueryClientProvider>
  )
}
function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript defaultColorScheme="dark" />
        <HeadContent />
      </head>
      <body>
        <MantineProvider theme={theme} defaultColorScheme="dark">
          <ModalsProvider>
            <Notifications withAutoCloseProgress />
            {children}
          </ModalsProvider>
        </MantineProvider>
        <Scripts />
      </body>
    </html>
  )
}
