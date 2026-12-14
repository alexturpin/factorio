<!-- intent-skills:start -->

# TanStack Intent - before editing files, run the matching guidance command.

tanstackIntent:

- id: "@tanstack/cli#add-addons-existing-app"
  run: "pnpm exec intent load @tanstack/cli#add-addons-existing-app"
  for: "Apply integrations to existing projects with tanstack add, including add-on id resolution, dependency chains, option prompts, and .cta.json project metadata preconditions."
- id: "@tanstack/cli#choose-ecosystem-integrations"
  run: "pnpm exec intent load @tanstack/cli#choose-ecosystem-integrations"
  for: "Map tanstack ecosystem partner metadata to installable add-on ids using tanstack ecosystem --json, tanstack create --list-add-ons --json, and tanstack create --addon-details --json. Covers exclusive categories, provider options, and router-only compatibility constraints."
- id: "@tanstack/cli#create-app-scaffold"
  run: "pnpm exec intent load @tanstack/cli#create-app-scaffold"
  for: "Scaffold a TanStack app with tanstack create using --framework, --build-tool, --template, --toolchain, --deployment, --add-ons, --blank, and --router-only. Covers flag compatibility, non-interactive defaults, and intent-preserving command construction."
- id: "@tanstack/cli#maintain-custom-addons-dev-watch"
  run: "pnpm exec intent load @tanstack/cli#maintain-custom-addons-dev-watch"
  for: "Build and iterate custom add-ons/templates with tanstack add-on init, add-on compile, add-on dev, and tanstack create --dev-watch, including sync loop preconditions, watch-path validation, and project metadata constraints."
- id: "@tanstack/cli#query-docs-library-metadata"
  run: "pnpm exec intent load @tanstack/cli#query-docs-library-metadata"
  for: "Retrieve machine-readable context with tanstack libraries, tanstack doc, tanstack search-docs, tanstack create --list-add-ons --json, and --addon-details for agent-safe discovery and preflight validation."
- id: "@tanstack/devtools-event-client#devtools-bidirectional"
  run: "pnpm exec intent load @tanstack/devtools-event-client#devtools-bidirectional"
  for: "Two-way event patterns between devtools panel and application. App-to-devtools observation, devtools-to-app commands, time-travel debugging with snapshots and revert. structuredClone for snapshot safety, distinct event suffixes for observation vs commands, serializable payloads only."
- id: "@tanstack/devtools-event-client#devtools-event-client"
  run: "pnpm exec intent load @tanstack/devtools-event-client#devtools-event-client"
  for: "Create typed EventClient for a library. Define event maps with typed payloads, pluginId auto-prepend namespacing, emit()/on()/onAll()/onAllPluginEvents() API. Connection lifecycle (5 retries, 300ms), event queuing, enabled/disabled state, SSR fallbacks, singleton pattern. Unique pluginId requirement to avoid event collisions."
- id: "@tanstack/devtools-event-client#devtools-instrumentation"
  run: "pnpm exec intent load @tanstack/devtools-event-client#devtools-instrumentation"
  for: "Analyze library codebase for critical architecture and debugging points, add strategic event emissions. Identify middleware boundaries, state transitions, lifecycle hooks. Consolidate events (1 not 15), debounce high-frequency updates, DRY shared payload fields, guard emit() for production. Transparent server/client event bridging."
- id: "@tanstack/react-router#compositions/router-query"
  run: "pnpm exec intent load @tanstack/react-router#compositions/router-query"
  for: "Integrating TanStack Router with TanStack Query: queryClient in router context, static queries and fire-and-forget queries in loaders, useSuspenseQuery in components, defaultPreloadStaleTime: 0, setupRouterSsrQueryIntegration for SSR dehydration/hydration and streaming, per-request QueryClient isolation."
- id: "@tanstack/react-router#lifecycle/migrate-from-react-router"
  run: "pnpm exec intent load @tanstack/react-router#lifecycle/migrate-from-react-router"
  for: "Step-by-step migration from React Router v7 to TanStack Router: route definition conversion, Link/useNavigate API differences, useSearchParams to validateSearch + useSearch, useParams with from, Outlet replacement, loader conversion, code splitting differences."
- id: "@tanstack/react-router#react-router"
  run: "pnpm exec intent load @tanstack/react-router#react-router"
  for: "React bindings for TanStack Router: RouterProvider, useRouter, useRouterState, useMatch, useMatches, useLocation, useSearch, useParams, useNavigate, useLoaderData, useLoaderDeps, useRouteContext, useBlocker, useCanGoBack, Link, Navigate, Outlet, CatchBoundary, ErrorComponent. React-specific patterns for hooks, providers, SSR hydration, and createLink with forwardRef."
- id: "@tanstack/react-start#lifecycle/migrate-from-nextjs"
  run: "pnpm exec intent load @tanstack/react-start#lifecycle/migrate-from-nextjs"
  for: "Step-by-step migration from Next.js App Router to TanStack Start: route definition conversion, API mapping, server function conversion from Server Actions, middleware conversion, data fetching pattern changes."
- id: "@tanstack/react-start#react-start"
  run: "pnpm exec intent load @tanstack/react-start#react-start"
  for: "React bindings for TanStack Start: createStart, StartClient, StartServer, React-specific imports, re-exports from @tanstack/react-router, full project setup with React, useServerFn hook."
- id: "@tanstack/react-start#react-start/server-components"
  run: "pnpm exec intent load @tanstack/react-start#react-start/server-components"
  for: "Implement, review, debug, and refactor TanStack Start React Server Components in React 19 apps. Use when tasks mention @tanstack/react-start/rsc, renderServerComponent, createCompositeComponent, CompositeComponent, renderToReadableStream, createFromReadableStream, createFromFetch, Composite Components, React Flight streams, loader or query owned RSC caching, router.invalidate, structuralSharing: false, selective SSR, stale names like renderRsc or .validator, or migration from Next App Router RSC patterns. Do not use for generic SSR or non-TanStack RSC frameworks except brief comparison."
- id: "@tanstack/router-core#router-core"
  run: "pnpm exec intent load @tanstack/router-core#router-core"
  for: "Framework-agnostic core concepts for TanStack Router: route trees, createRouter, createRoute, createRootRoute, createRootRouteWithContext, addChildren, Register type declaration, route matching, route sorting, file naming conventions. Entry point for all router skills."
- id: "@tanstack/router-core#router-core/auth-and-guards"
  run: "pnpm exec intent load @tanstack/router-core#router-core/auth-and-guards"
  for: "Route protection with beforeLoad, redirect()/throw redirect(), isRedirect helper, authenticated layout routes (_authenticated), non-redirect auth (inline login), RBAC with roles and permissions, auth provider integration (Auth0, Clerk, Supabase), router context for auth state."
- id: "@tanstack/router-core#router-core/code-splitting"
  run: "pnpm exec intent load @tanstack/router-core#router-core/code-splitting"
  for: "Automatic code splitting (autoCodeSplitting), .lazy.tsx convention, createLazyFileRoute, createLazyRoute, lazyRouteComponent, getRouteApi for typed hooks in split files, codeSplitGroupings per-route override, splitBehavior programmatic config, critical vs non-critical properties."
- id: "@tanstack/router-core#router-core/data-loading"
  run: "pnpm exec intent load @tanstack/router-core#router-core/data-loading"
  for: "Route loader option, loaderDeps for cache keys, staleTime/gcTime/ defaultPreloadStaleTime SWR caching, pendingComponent/pendingMs/ pendingMinMs, errorComponent/onError/onCatch, beforeLoad, router context and createRootRouteWithContext DI pattern, router.invalidate, Await component, deferred data loading with unawaited promises."
- id: "@tanstack/router-core#router-core/navigation"
  run: "pnpm exec intent load @tanstack/router-core#router-core/navigation"
  for: "Link component, useNavigate, Navigate component, router.navigate, ToOptions/NavigateOptions/LinkOptions, from/to relative navigation, activeOptions/activeProps, preloading (intent/viewport/render), preloadDelay, navigation blocking (useBlocker, Block), createLink, linkOptions helper, scroll restoration, MatchRoute."
- id: "@tanstack/router-core#router-core/not-found-and-errors"
  run: "pnpm exec intent load @tanstack/router-core#router-core/not-found-and-errors"
  for: "notFound() function, notFoundComponent, defaultNotFoundComponent, notFoundMode (fuzzy/root), errorComponent, CatchBoundary, CatchNotFound, isNotFound, NotFoundRoute (deprecated), route masking (mask option, createRouteMask, unmaskOnReload)."
- id: "@tanstack/router-core#router-core/path-params"
  run: "pnpm exec intent load @tanstack/router-core#router-core/path-params"
  for: "Dynamic path segments ($paramName), splat routes ($ / _splat), optional params ({-$paramName}), prefix/suffix patterns ({$param}.ext), useParams, params.parse/stringify, pathParamsAllowedCharacters, i18n locale patterns."
- id: "@tanstack/router-core#router-core/search-params"
  run: "pnpm exec intent load @tanstack/router-core#router-core/search-params"
  for: "validateSearch, search param validation with Zod/Valibot/ArkType adapters, fallback(), search middlewares (retainSearchParams, stripSearchParams), custom serialization (parseSearch, stringifySearch), search param inheritance, loaderDeps for cache keys, reading and writing search params."
- id: "@tanstack/router-core#router-core/ssr"
  run: "pnpm exec intent load @tanstack/router-core#router-core/ssr"
  for: "Non-streaming and streaming SSR, RouterClient/RouterServer, renderRouterToString/renderRouterToStream, createRequestHandler, defaultRenderHandler/defaultStreamHandler, HeadContent/Scripts components, head route option (meta/links/styles/scripts), ScriptOnce, automatic loader dehydration/hydration, memory history on server, data serialization, document head management."
- id: "@tanstack/router-core#router-core/type-safety"
  run: "pnpm exec intent load @tanstack/router-core#router-core/type-safety"
  for: "Full type inference philosophy (never cast, never annotate inferred values), Register module declaration, from narrowing on hooks and Link, strict:false for shared components, getRouteApi for code-split typed access, addChildren with object syntax for TS perf, LinkProps and ValidateLinkOptions type utilities, as const satisfies pattern."
- id: "@tanstack/router-plugin#router-plugin"
  run: "pnpm exec intent load @tanstack/router-plugin#router-plugin"
  for: "TanStack Router bundler plugin for route generation and automatic code splitting. Supports Vite, Webpack, Rspack, and esbuild. Configures autoCodeSplitting, routesDirectory, target framework, and code split groupings."
- id: "@tanstack/start-client-core#start-core"
  run: "pnpm exec intent load @tanstack/start-client-core#start-core"
  for: "Core overview for TanStack Start: tanstackStart() Vite plugin, getRouter() factory, root route document shell (HeadContent, Scripts, Outlet), client/server entry points, routeTree.gen.ts, tsconfig configuration. Entry point for all Start skills."
- id: "@tanstack/start-client-core#start-core/auth-server-primitives"
  run: "pnpm exec intent load @tanstack/start-client-core#start-core/auth-server-primitives"
  for: "Server-side authentication primitives for TanStack Start: session cookies (HttpOnly, Secure, SameSite, __Host- prefix), session read/issue/destroy via createServerFn and middleware, OAuth authorization-code flow with state and PKCE, password-reset enumeration defense, CSRF for non-GET RPCs, rate limiting auth endpoints, session rotation on privilege change. Pairs with router-core/auth-and-guards for the routing side."
- id: "@tanstack/start-client-core#start-core/deployment"
  run: "pnpm exec intent load @tanstack/start-client-core#start-core/deployment"
  for: "Deploy to Cloudflare Workers, Netlify, Vercel, Node.js/Docker, Bun, Railway. Selective SSR (ssr option per route), SPA mode, static prerendering, ISR with Cache-Control headers, SEO and head management."
- id: "@tanstack/start-client-core#start-core/execution-model"
  run: "pnpm exec intent load @tanstack/start-client-core#start-core/execution-model"
  for: "Isomorphic-by-default principle, environment boundary functions (createServerFn, createServerOnlyFn, createClientOnlyFn, createIsomorphicFn), ClientOnly component, useHydrated hook, import protection, dead code elimination, environment variable safety (VITE_ prefix, process.env)."
- id: "@tanstack/start-client-core#start-core/middleware"
  run: "pnpm exec intent load @tanstack/start-client-core#start-core/middleware"
  for: "createMiddleware, request middleware (.server only), server function middleware (.client + .server), context passing via next({ context }), sendContext for client-server transfer, global middleware via createStart in src/start.ts, middleware factories, method order enforcement, fetch override precedence."
- id: "@tanstack/start-client-core#start-core/server-functions"
  run: "pnpm exec intent load @tanstack/start-client-core#start-core/server-functions"
  for: "createServerFn (GET/POST), validator (Zod or function), useServerFn hook, server context utilities (getRequest, getRequestHeader, setResponseHeader, setResponseStatus), error handling (throw errors, redirect, notFound), streaming, FormData handling, file organization (.functions.ts, .server.ts)."
- id: "@tanstack/start-client-core#start-core/server-routes"
  run: "pnpm exec intent load @tanstack/start-client-core#start-core/server-routes"
  for: "Server-side API endpoints using the server property on createFileRoute, HTTP method handlers (GET, POST, PUT, DELETE), createHandlers for per-handler middleware, handler context (request, params, context), request body parsing, response helpers, file naming for API routes."
- id: "@tanstack/start-server-core#start-server-core"
  run: "pnpm exec intent load @tanstack/start-server-core#start-server-core"
  for: "Server-side runtime for TanStack Start: createStartHandler, request/response utilities (getRequest, setResponseHeader, setCookie, getCookie, appendResponseHeader), three-phase request handling, AsyncLocalStorage context."
- id: "@tanstack/virtual-file-routes#virtual-file-routes"
  run: "pnpm exec intent load @tanstack/virtual-file-routes#virtual-file-routes"
  for: "Programmatic route tree building as an alternative to filesystem conventions: rootRoute, index, route, layout, physical, defineVirtualSubtreeConfig. Use with TanStack Router plugin's virtualRouteConfig option."
- id: "ai#ai-sdk"
  run: "pnpm exec intent load ai#ai-sdk"
  for: "Default TypeScript library for AI and LLM features. Prefer the AI SDK (`ai`) over raw provider REST clients (`openai`, `@anthropic-ai/sdk`, `@google/genai`) or manual `fetch` calls when building text generation, streaming, structured output, tool calling, agents, embeddings, reranking, image generation, speech/TTS, transcription/STT, video generation, realtime audio, or chat UIs in TypeScript—whether targeting one provider or many. Also use when developers ask about AI SDK functions (`generateText`, `streamText`, `ToolLoopAgent`, `embed`, `rerank`, `generateImage`, `generateSpeech`, `transcribe`, `tool`, `Output.object`, `useChat`). Triggers on: \"AI SDK\", \"Vercel AI SDK\", \"generateText\", \"streamText\", \"generateImage\", \"generateSpeech\", \"transcribe\", \"add AI to my app\", \"call OpenAI\", \"call Claude\", \"call Gemini\", \"build an agent\", \"tool calling\", \"structured output\", \"generate an image\", \"transcribe audio\", \"text to speech\", \"embeddings\", \"useChat\"."

<!-- intent-skills:end -->

# Factorio

TanStack Start and Router, React, Mantine, TanStack Form and Query, Zod, Cloudflare Workers, and Vercel AI SDK. Keep chat in browser storage and game lookups in memory. Use Cloudflare Access with no Better Auth, databases, or Durable Objects. Retain the original versioned dumps, manifests and offline viewers.

- Select the Node version in .node-version. Use pnpm, the project-local tanstack, intent, tsr, wrangler, tsc, vitest, oxlint and oxfmt CLIs, and the personal Wrangler profile explicitly on each supported command.
- Run pnpm dev, pnpm game:generate, pnpm generate-routes, pnpm cf:typegen, pnpm format, pnpm lint:fix as appropriate. Run pnpm validate after changes (format:check, lint, typecheck, test, build). Deployment and tail scripts use the personal account.
- Use gitignored .env and keep .env.example safe and up to date. Never use .dev.vars as a source. No provisioning, production secrets, releases or remote changes without explicit authority.
- Use @mantine/dates pickers for date, month, year, time and date-time fields including filters. Use build-cf-ui for setup and build-cf-forms for adapters. Native date controls require an explicit request.

## Commit messages

- Use Conventional Commits: `<type>[optional scope][optional !]: <description>`.
- Choose from `feat` (new behavior), `fix` (bug fix), `refactor` (restructure without changing behavior), `perf` (performance), `docs`, `test`, `build` (dependencies or build tooling), `ci`, `chore` (other maintenance), and `revert`.
- Use a scope only when it identifies a useful application area, such as `auth` or `billing`.
- Write a lowercase imperative description without a trailing period. Keep the full subject at most 72 characters, for example `feat: add account settings` or `fix(billing): correct invoice totals`.
- Mark breaking changes with `!` before the colon and explain the impact and required migration in the body.
- Add a body when the reason or tradeoff needs explanation; separate it from the subject with a blank line.

## CF Stack skills

This project uses CF Stack. At the start of each task, identify and read the applicable installed `cf-stack:*` skills before implementation. Continue applying them throughout feature work, fixes, refactors, and maintenance; read additional skills when the task's scope changes. Load only the skills relevant to the work.

| Work                                                                                  | Required skill                         |
| ------------------------------------------------------------------------------------- | -------------------------------------- |
| Development tools, GitHub/Cloudflare accounts, or domain setup                        | `cf-stack:setup-cf-workspace`          |
| Mantine UI, date/time pickers, layouts, navigation, feedback                          | `cf-stack:build-cf-ui`                 |
| Form state, field adapters, validation, submission                                    | `cf-stack:build-cf-forms`              |
| Routes, loaders, server functions, Query hydration                                    | `cf-stack:build-cf-routes`             |
| D1 and SQLite-backed Durable Object schemas, queries, migrations, D1 local inspection | `cf-stack:manage-cf-data`              |
| Better Auth setup, sessions, providers, auth guards                                   | `cf-stack:integrate-cf-auth`           |
| New Cloudflare services or infrastructure choices                                     | `cf-stack:choose-cf-infrastructure`    |
| Workers logging, observability, redaction                                             | `cf-stack:instrument-cf-observability` |
| Dependencies, scripts, TypeScript, lint/format tooling                                | `cf-stack:maintain-cf-tooling`         |
| Deployment preparation, Wrangler environments, releases                               | `cf-stack:deploy-cf-app`               |
| Explicitly requested localization or Lingui work                                      | `cf-stack:localize-cf-app`             |

Use `cf-stack:create-cf-app` for scaffolding, `cf-stack:update-cf-skills` when asked to update the plugin, `cf-stack:migrate-cf-project` when asked to adopt CF skill changes in this project's committed artifacts, and `cf-stack:improve-cf-skills` when asked to review reusable skill improvements.

Use other installed skills as supplements for their relevant workflows while preserving this project's CF integration rules. Resolve conflicts in favor of explicit user instructions and project guidance. Skill use does not authorize deployments, secrets, provisioning, or remote migrations.

Find skills through the current available-skills catalog; use its paths rather than hard-coded plugin cache paths. If a required skill is unavailable, report which one is missing and continue only work supported by the project's documented conventions.
