# Factorio · Space Age

One TanStack Start Worker serves [Chat](http://127.0.0.1:3175/) and the [recipe reference](http://127.0.0.1:3175/reference). Both use the same vanilla Space Age 2.1.25 export. Chat requires a fresh game lookup for every question. The reference works without an AI key.

## Local development

The public repository contains source and a version manifest. Supply your own vanilla Space Age export. The local dumps, generated game tables, private Wrangler configuration and credentials are excluded from Git.

1. Use Node 26.15.0 from `.node-version` and pnpm 11.25.0. Run `pnpm install --frozen-lockfile`. On a fresh checkout, copy `wrangler.example.jsonc` to `wrangler.jsonc` and `.env.example` to `.env`. Preserve any existing local files.
2. Run your Factorio 2.1.25 (build 88022) executable with `--dump-data` and `--mod-directory` pointing to the absolute path of `profiles/vanilla-space-age`. Use a separate write directory and default mod settings. Place `data-raw-dump.json` and `mod-settings-dump.json` from the game's script output in `data/2.1.25/vanilla-space-age/` beside the manifest.
3. Run `pnpm game:generate` to verify the pinned hash and build the two JSON files used by the app.
4. Set `CLOUDFLARE_ACCOUNT_ID` and `AI_GATEWAY_TOKEN` for chat. Keep the OpenAI key in the `default` gateway with BYOK alias `factorio`.

Run `pnpm dev` and open [the local app](http://127.0.0.1:3175/). Only the development build on loopback skips Cloudflare Access. Keep it local, since questions use the paid gateway. Test the Equipment suggestion, then try [recipes producing iron plates](http://127.0.0.1:3175/reference?by=results&q=iron%20plate).

- `pnpm game:generate` checks the SHA-256 of the raw dump against its manifest and regenerates the Worker index in `src/game/data.json`. It contains selected gameplay fields from 1,713 prototypes. The reference serves all 662 recipe records and 277 technology definitions from the original extract.
- `pnpm generate-routes` and `pnpm cf:typegen` refresh route and Worker types. Use the local Wrangler CLI with the personal profile.
- `pnpm validate` checks formatting, lint, types, tests and the production build. Tests mock the gateway. The generic CF Stack audit expects D1 and Drizzle, which this project deliberately omits.
- The Cloudflare Vite plugin is pinned to 1.72.2 because 2.0.3 rejects this project's Wrangler configuration workflow. `pnpm build` disables copying local dotenv secrets into the preview output.

## How answers work

The Vercel AI SDK uses OpenAI Responses with `gpt-6.3-astra` via [Cloudflare AI Gateway BYOK](https://developers.cloudflare.com/ai-gateway/configuration/bring-your-own-keys/). The Worker sends `cf-aig-byok-alias: factorio`. Six tools query the in-memory index for names, prototypes, recipes, equipment compatibility, research and quality. A missing field means unknown. The model can search the Factorio wiki, www.factorio.com and Factorio Cheat Sheet when the export leaves gaps. The provider includes subdomains in search filters. The UI only links to the three exact HTTPS hosts. The game export takes precedence.

The browser stores chats in local storage and drafts in session storage. Clearing site data removes them. Recent text, up to 40 messages and 24,000 characters, travels through the gateway to OpenAI with each question. The Worker requests no response storage, gateway payload logging or answer caching. The reference response can be cached privately for one hour. There is no server chat archive or resumable stream. Retry interrupted replies in the chat.

## Experimental chat blueprints

Select the Blueprint starter and send it, or ask for a production rate such as “Make a blueprint for 45 green science per minute from iron and copper plates.” Use **Expand** for a larger view and chest coordinates. Choose **Copy blueprint string** and paste it into Factorio’s Import string dialog. Supply power to one pole, keep the blue inputs stocked, and empty the yellow output chests. The in-game description includes chest locations.

The Worker calculates rates from standard, deterministic solid-item recipes for assembling machine 2 on Nauvis. It assumes normal quality, all research, no modules, and continuous input and output handling. The designer uses yellow belts, bulk and long-handed inserters, medium poles and iron chests. It can make intermediates on site or accept specific items in chests. Fluid handling, smelting and arbitrary new machine types are outside the designer.

Astra can submit up to five layouts or edits per request. The first layout that passes static checks becomes the preview and import string. Checks cover placement, power, ingredient paths and optimistic production capacity. A target is an estimate. The Worker does not run Factorio or simulate lane contention, startup or inserter timing. Unapproved drafts never get an import button. Approved designs stay with the chat in browser storage. Only conversation text goes back to the model on later turns, so a follow-up builds a fresh layout.

## Production

The sample Wrangler config has no routes or Access identity. Before deploying, set your own Worker name, account ID, custom domain route, `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` in your local `wrangler.jsonc`. Configure Cloudflare Access for the whole hostname and set the required Worker secrets. The app denies production requests without a configured Access identity. The custom hostname is the only public entry point. Keep workers.dev and preview URLs disabled. Manage the permitted identities in Cloudflare Access. Use One-time PIN and a one-month application session with the policy inheriting that duration.

The Worker verifies the signed Access assertion on both pages and both API routes. The issuer and audience in `wrangler.jsonc` must match the Access application. If the application is recreated, update its audience tag before releasing. Keep `AI_GATEWAY_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in Worker secrets. The build deliberately excludes the local dotenv file, so a local build can warn about missing secrets. Check the remote binding names with `pnpm exec wrangler secret list --profile personal`.

For an authorized manual release, confirm the personal account and run `pnpm run deploy`. Verify the deployed version and confirm that signed-out visitors reach Access on `/`, `/reference`, `/api/reference` and `/api/chat`. Check a permitted login and a live chat after changes to the Access policy or gateway.

## Original Factorio data

The first export is vanilla Space Age 2.1.25, build 88022. All five components in `profiles/vanilla-space-age/mod-list.json` loaded at 2.1.25 with default settings. Factorio also loads its internal core. The game used temporary mod and write directories, independently of any save.

## Inspect the export

If you have the original offline archive, open `data/2.1.25/vanilla-space-age/Factorio-recipes.html` locally. This optional viewer stays in the archive. It contains all recipe records and shows research definitions for their direct unlocks. Try **Produces** with “iron plate” and compare production with recycling. Internal identifiers supply the display names. The production group excludes recycling and placeholders but may still contain hidden or otherwise inaccessible recipes.

The same directory contains these JSON files.

- `data-raw-dump.json` is the original output of Factorio's `--dump-data`. Look up a prototype by type, then by internal name.
- `mod-settings-dump.json` is the other original game export. It contains an empty object.
- `manifest.json` records version, build, mod versions, checksums and counts by type.
- `recipes-and-technologies.json` contains the complete recipe and technology tables, minified. No gameplay fields were removed from either table.

Try these lookups from the project root with Node.js.

```sh
cd data/2.1.25/vanilla-space-age
node -p "require('./data-raw-dump.json').recipe['personal-roboport-mk2-equipment']"
node -p "require('./data-raw-dump.json').technology['personal-roboport-mk2-equipment']"
node -p "const d = require('./data-raw-dump.json'); d['equipment-grid'][d.car.tank.equipment_grid]"
```

## Notes for tool design

- Index outputs independently of recipe names. Both `iron-plate` and `casting-iron` produce iron plates. Keep recycling results separate.
- Handle missing defaults and empty objects. At speed 1 the default recipe time is 0.5 seconds and the default category is crafting. An empty Lua table may appear as `{}` where an array is normally expected. The biter egg recipe has that shape.
- Recipe categories can be plural. Check surface conditions, probabilistic products and direct technology unlocks before presenting availability or yield.
- Use the game version, mods and startup settings to identify a snapshot. The data describes prototypes. Live inventory, research progress, available power and grid occupancy are save state.
