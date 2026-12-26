# Daily Games Bot

A mitmproxy reverse proxy that serves daily web games from `localhost` and
captures each player's result, plus a Discord bot that hands out play links and
announces results. `README.md` is the user-facing overview, `SETUP.md` covers
deploying behind Cloudflare Tunnel; the technical details live here.

## Commands

```sh
uv sync                          # install deps (incl. dev tools)
(cd frontend && npm ci && npm run build)  # the pages; needed to run anything below
uv run python3 -m src            # proxy + launcher + Discord bot
uv run python3 -m src.proxy      # proxy + launcher only (no token needed)
uv run python3 -m src.discord_bot      # Discord bot only
uv run python3 -m src.games            # validate games/ and regenerate games/schema.json
uv run python3 -m src.store reset-token ID  # invalidate a leaked /play link
uv run alembic revision --autogenerate -m "..."  # migration for a changed model
docker compose up --build        # everything, in Docker
npm run dev                      # in frontend/, beside src.proxy: the pages with hot reload
npm run check                    # in frontend/: types and Svelte's checks
npm run format                   # in frontend/: format with Prettier (format:check only checks)
npm run lint                     # in frontend/: ESLint
npm test                         # in frontend/: unit tests of the pages' logic
uv run pytest tests/unit tests/e2e  # offline unit tests + every game has a driver (10s)
uv run pytest tests/site         # the launcher and stats pages, in Chrome (3 min)
uv run pytest -m seasons         # their looks in every month, in Chrome (3.5 min)
uv run pytest -m 'not live'      # all of the above (7 min; rarely needed)
uv run pytest -m live            # play every game live and check its capture
uv run pytest -m live -k wordle --headed   # one game, watching the browser
```

`.env` (from `.env.example`) holds `DISCORD_BOT_TOKEN` and, optionally,
`DISCORD_RESULTS_CHANNEL_IDS` (comma-separated channels results are announced
in, at most one per server; the old `DISCORD_RESULTS_CHANNEL_ID` is its
fallback), `DISCORD_ADMIN_CHANNEL_ID` (daily test reports and
`/announcement`; see below) and
`DGB_PUBLIC_URL` / `DGB_PROXY_PORT` / `DGB_GAME_HOST` (where it's served; see
below).

## Before finishing any change

Run all of these and fix anything they report:

```sh
uv run ruff format --check --diff
uv run ruff check
uv run pyright --level error
uv run pytest tests/unit tests/e2e
```

The tests in Chrome are slow, so run only those the change can affect. While
working, run single files or tests (`uv run pytest tests/site/test_stats.py`,
`-k <name>`); run the wider set below once, when the change is done, and after
fixing a failure rerun only what failed. Don't run everything offline
(`-m 'not live'`) unless asked: the bot's daily run does.

If `games/` or `src/games/` changed, also run
`uv run python3 -m src.games`. It regenerates `games/schema.json`;
commit the result. If a game's capture (`vars.js`, `fields.js`, triggers)
or the capture runtime changed, run that game's live tests
(`uv run pytest -m live -k <game>`); see `tests/README.md`.

If the launcher or stats pages (`frontend/`) or their server (`src/launcher/`)
changed, run `npm run format`, `npm run lint`, `npm run check`, `npm test` and
`npm run build` in `frontend/`, then `uv run pytest tests/site`. A new entry in
`shortcodes.json` needs only the unit tests. If the months' or week's looks
(`frontend/src/lib/seasons/`, `frontend/src/lib/week/`), the theme
(`layout.css`) or the pages' headers or layout changed, also run
`uv run pytest -m seasons` (not part of `tests/site` by default).

Pyright runs in strict mode against `src/` and `tests/`, so every function
needs full type annotations. Its config is `[tool.pyright]` in
`pyproject.toml`. The same checks run as pre-commit hooks
(`uv run pre-commit install`).

## Layout

- `src/settings.py`: repo paths, public URL and ports, database path,
  `.env` settings, logging setup
- `src/games/`: game config models (`models.py`), loading and validation
  (`loader.py`), the loaded games (`registry.py`), schema generation
  (`schema.py`), and `game_day.js`, the JS `gameDay()` shared by the
  capture script (which strips its `export`s) and the pages (its Python twin
  is `Reset.day_at`)
- `src/store/`: the database (`data/results.db`, override with
  `DGB_DB_PATH`), through SQLAlchemy. One module per subject: `results.py`, `players.py`,
  `subscriptions.py`, `hidden_games.py`, `starts.py` (co-op games
  started), `invites.py` (servers a co-op start is posted in), `guilds.py` (servers players
  registered with, their primary one, server names); `models.py` has the
  tables, `db.py` the sessions, `sqlite.py` everything SQLite-specific,
  `migrate.py` upgrades the database, `migrations/` holds the Alembic
  migrations; `__main__.py` is the admin CLI
- `src/proxy/`: mitmdump launcher (`mitmdump.py`), the addon it loads and
  that routes each subdomain to its game (`addon.py`), localhost rewrites
  (`rewrite.py`)
- `src/proxy/capture/`: the `/__dgb/` paths (`__init__.py`), capture script
  building and injection (`script.py`, `runtime.js`), the endpoints that
  save results (`endpoints.py`)
- `src/proxy/hooks/<game>.py`: optional per-game `request(flow)` /
  `response(flow)` hooks (see `hooks/__init__.py`); `route_foreign_hosts()`
  builds them for games that fetch from other hosts
- `src/launcher/`: the HTTP server (`server.py`; FastAPI, run by uvicorn in a
  thread) with its JSON API (`api/`: a router per module, a function per
  route, joined in `api/__init__.py`), what it fills into the
  built pages (`pages.py`), and the page for visitors without a working token
  (`templates/locked.html.j2`)
- `frontend/`: the launcher (`/`) and stats pages (`/stats`), in Svelte 5 and
  SvelteKit 3 with TypeScript, built to files in `frontend/build/`.
  `src/routes/` only puts each page together. `src/lib/launcher/` and
  `src/lib/stats/` have a class each for the page's state
  (`launcher.svelte.ts`, `stats.svelte.ts`; components get it from context)
  and its components; plain logic is in `.ts` files with tests beside them.
  `src/lib/shared/` is what both use (buttons, dropdowns, pills, ranked rows,
  board heads, icons): look there before writing a new component, and put
  anything both pages use there. Styling is Tailwind utilities in the markup;
  `src/routes/layout.css` has the theme (colors, animations, breakpoints) and
  the little that utilities can't say, such as `paper`, the tinted surface of
  cards and boards. Use its text sizes and corners rather than `text-[...]` or
  `rounded-[...]`, and `shared/control.ts` for buttons, fields, links and rows.
  Blue is winning and orange losing; red only ever means the primary server. Libraries: icons are
  Lucide's (`@lucide/svelte/icons/<name>`), date maths is `Temporal`
  (`temporal-polyfill`), chart maths d3's (the SVG is ours), and the icons'
  colors come from `colorthief`
- `frontend/src/lib/seasons/`: the launcher's look for each month: `months/`
  has a file of drawings per month, made with `draw.ts` (`things.ts` has those
  several months use, and `eye()` and `blush()` for faces; everything is lit from
  the top left), `season.svelte.ts` picks and loads the month's,
  `Season.svelte` and `SeasonSymbol.svelte` place them, and `layers.ts` and
  `seasons.css` move them. `particles/` is the month's particles, run by
  tsParticles: `kinds.ts` puts each kind in its terms, `shapes.ts` draws what a
  picture can't be, and `clearings.ts` finds open page for those that appear in
  place
- `frontend/src/lib/week/`: what the launcher has for the day of the week: the
  week's game of tic-tac-toe (`tictactoe.ts` plays it, `board.ts` has its pencil
  lines, `TicTacToe.svelte` shows it) and `WeekLight.svelte`
- `src/stats/`: the stats pages' numbers (see its `README.md`)
- `src/discord_bot/`: client, polling loops, `/play` and `/primary` (`bot.py`), result
  posts (`announcer.py`), `/announcement`
  (`admin_announcement.py`), username lookups (`player_names.py`), game roles
  (`roles.py`), results channel lookups (`channels.py`), the daily test run
  (`daily_tests.py`)
- `src/announce.py`: renders a result's `announcement.j2`, and has the emoji
  each month's announcements open with (`MONTH_EMOJI`)
- `tests/unit/`: offline tests of the store, rewrites, capture endpoints,
  announcements and launcher API, each on a scratch database
- `tests/site/`: offline tests of the launcher and stats pages in Chrome: what
  they do, how usable they are (`test_usability.py`) and the looks of the months
  (`test_seasons.py`) and weekdays (`test_week.py`); what they know of the markup is in `pages.py`
- `tests/e2e/`: live end-to-end tests of every game's capture; one driver per
  game in `tests/e2e/games/` (see `tests/README.md`)
- `games/<name>/`: one directory per game (`config.toml`, `fields.js`,
  `announcement.j2`, icon); format in `games/README.md`, which also lists
  everything a new game needs. Anything particular to one game goes here,
  as config, never as a game name in `src/` (a `proxy/hooks/` module is the
  one exception)

## How it works

- **Proxy.** Everything is served through one mitmproxy listener on 8080
  (`DGB_PUBLIC_URL`, default `http://localhost:8080`). Each game has its own
  subdomain of it (`http://wordle.localhost:8080`), so its own origin and
  storage (`DGB_GAME_HOST`, e.g. `{game}-daily.example.com`, overrides the
  host when nested subdomains can't get a certificate); the addon picks the game by the Host header and reverse-proxies it
  1:1 to its real origin. The launcher's host (`DGB_PUBLIC_URL`) goes to the
  launcher's server, on 127.0.0.1:8090; any other host gets a 404. Chrome and Firefox resolve `*.localhost` themselves; in
  production, put a TLS-terminating reverse proxy with wildcard DNS in front
  and forward every host, keeping the Host header. `rewrite.py` strips
  `X-Frame-Options`/CSP/HSTS and rewrites cookies so games work from a
  `localhost` origin over plain HTTP. Absolute URLs back to the game's own
  origin are rewritten to its subdomain in text responses.
- **Capture.** A game's `config.toml` `[[triggers]]` say when the player has
  finished; `fields.js` says which result fields to extract. The proxy
  injects `capture/runtime.js` into the game's pages, which evaluates them
  and reports back; `capture/endpoints.py` saves results via
  `src/store/results.py`, keyed on the player's Discord ID (looked up
  from the `dgb_token` cookie; see the Discord bot below). When `fields.js` gives
  no `time_secs`, `runtime.js` fills it in as the time since the game's
  first page load that game day (a day starts at the config's `[reset]`; see
  `src/games/game_day.js`), kept in the game's localStorage under `__dgb_timer`.
- **Pages.** `npm run build` makes a file per page that is empty but for its
  scripts (`ssr = false`): which games there are is only known when the server
  starts. `pages.py` then puts the game configs into each at
  `<!--DGB_BOOT-->`, as JSON that `frontend/src/lib/shared/boot.ts` reads, and
  the server adds the viewer's token as it sends one. Scripts and styles are
  sent to anyone, those with a hash in their name to be cached for good. Links
  between the two pages load the page anew (`data-sveltekit-reload`), so the
  token is checked.
- **Launcher.** It shows a card per game and a
  scoreboard (score, ties broken by `time_secs`) read from `GET /api/results?day=YYYY-MM-DD&token=...&guild=ID` on the
  launcher's server. It shows the viewer's own results plus those of the
  players registered with the server picked in its dropdown (from
  `/api/me`, shown with two or more servers), if the viewer is registered
  with it too. With two or more there's also "All servers" first
  (`guild=all`), for everyone sharing any server with the viewer; its rows
  carry `in_primary`, and the page highlights the primary server's players
  (`--primary`, red) and tints "See all" when some are below the cut. It opens
  on the pick last made in that browser (`localStorage` `guild`), else the
  primary server. The chosen day is kept in the URL as `#day=YYYY-MM-DD`.
  The board can go forward to tomorrow while some game is already on it.
  It opens on the home day: tomorrow once the viewer has a result on it,
  otherwise today. The button back to it is labelled with that day. A view following the home day
  moves to tomorrow on its own when that first result lands.
  Results are filed by game day, not capture time: `runtime.js` reports the
  day the page loaded in, by the game's `[reset]`, as `game_day`. So a game
  resetting at Eastern midnight, played at 10pm Pacific, shows on the
  viewer's tomorrow. A card's "Done" state is for its game's current game
  day (`gameDays` in `launcher.svelte.ts`, using the shared `gameDay()`). Cards of
  games whose reset isn't `local` show, in a pill in their footer, when
  it next comes round on the viewer's clock (e.g. "5 PM"), unless that's
  the same wall-clock time as the reset itself. Each card is tinted with
  its icon's dominant color (`icon-color.ts`). A flame pill in each card's
  footer shows the viewer's streak in that game (two or more game days in a
  row with a result, from `GET /api/streaks`; `results.streaks()`): fire-colored once
  today's is played, styled like the reset pill while it ended yesterday and
  can still be kept going, gone after that. From the second day, every
  announcement's header ends in `:fire: N`, the streak as of that result's
  game day (`StoredResult.streak`). Clicking a result shows the
  game's `announcement.j2` rendered as HTML. With
  `DISCORD_RESULTS_CHANNEL_IDS` set, a bell on each card toggles the
  player's game role via `GET`/`POST /api/subscriptions`. Cards are divs
  whose title link stretches over the whole card, so the bell can be a
  button inside it.
- **Seasons.** The launcher is dressed for the month of the viewer's own date
  (`launcher.today`, never the day of the scoreboard): page colors and a wash
  (`data-month` on `<html>`), a strip along the top, a symbol by the title (on
  a phone, beside the tagline and the Stats button under it), and a scene
  along the bottom.
  About half the cards get a decoration, by their place among the games the
  viewer hasn't hidden (`places.ts`); stacks go without.
  The stats page has only the colors and particles: the rest is `Season`'s
  `scenery`, which it leaves out.
  With `npm run dev`, fields in the corner try out other months and days.
  Each month's drawings load as a chunk of their own; if that fails, the page
  goes without. They're strings of SVG set as `innerHTML` by `Art.svelte`, so
  never put a player's or game's name in one. Their classes (`a-*`) and colors
  are in `seasons.css` rather than utilities, as Tailwind doesn't see into the
  strings. `layers.ts` makes each moving part an element of its own, turned by
  0.03°: browsers snap upright things to whole pixels, so slow movement
  stutters without that. Movement stays small and slow, and what shows only
  for a moment has to be hidden by default, for reduced motion.
  The particles' canvas scrolls as part of the page, never `fixed`: browsers scroll
  without waiting for scripts, so moving things to follow it stutters. It reaches
  beyond the screen and is put elsewhere before that runs out (`scroll.ts`).
  tsParticles is loaded only for whoever hasn't asked for less motion. Its packages
  have to be of one exact version, and its image shape isn't used, as it draws the
  SVG anew every frame.
- **Weeks.** Two things on the launcher mark the day of the week, also by the
  viewer's own date and starting on Monday. Beside the title is a game of
  tic-tac-toe with a move a day. It's made from the week's number, so everyone
  has the same one and nothing is stored. Whoever starts wins with Sunday's
  move, or it's a tie that neither could still win, which is scratched out.
  And a light crosses the top of the page, in the month's `--glow`
  (`seasons.css`), deeper each day. It's as strong as the tagline's contrast
  allows; `test_week.py` measures that in every month.
- **Stats pages.** `/stats` (linked from the launcher's header) is a second
  page: `#group`, `#player-DISCORD_ID` and `#game-NAME`. The server does the
  maths and the page only draws. One picker on every page says who is
  compared (whole servers and single people, in `localStorage` `stats_pick`);
  only players sharing a server with the viewer are ever read. What differs
  by game comes from its `[stats]` config. Definitions, rules and how to add
  an award, record or panel: `src/stats/README.md`.
- **Discord bot.** `/play` replies ephemerally with a launcher link tagged
  `?token=...`, a UUID saved in `players.token` that stands in for the
  player's Discord ID. It's made on their first `/play` and kept after
  that; if a link leaks, an admin runs
  `uv run python3 -m src.store reset-token DISCORD_ID` and the player's
  next `/play` gets a new one. The launcher's server only sends the page
  for a working token, from `?token=` or the HttpOnly `dgb_token` cookie it
  sets on the launcher's host then; anyone else gets `locked.html.j2`
  ("run /play", or "link expired" for a reset token) with a 401. It fills
  the token into the page's `dgb-token` meta tag, and the page strips it
  from the URL. Every launcher API, `/api/results` included, takes the
  token, never a Discord ID; a 401 from `/api/me` reloads the page. Game
  subdomains can't see the launcher's storage or cookies, so its card links
  go through the game's `/__dgb/enter?token=...&to=`, which sets an
  HttpOnly `dgb_token` cookie on that subdomain and redirects to the
  game. Any other request to a game's subdomain without a working token
  cookie gets a 404 (`has_working_token()` in `capture/endpoints.py`, which
  caches a working token for 60s, so a reset takes up to a minute to lock
  games). The bot records usernames for the
  scoreboard on first `/play` and after each result.
- **Servers.** `/play` run in a server registers the player with it
  (`player_guilds`); the first becomes their primary server (the one the
  scoreboard opens on in a browser that hasn't picked one yet) until `/primary`, run in another, changes it. Players
  are never unregistered. The bot keeps server names in `guilds` for the
  launcher. On startup it registers players from before servers were tracked
  with each results channel's server they're a member of. With
  `DISCORD_RESULTS_CHANNEL_IDS` set, it polls every 15s for unannounced
  results and posts each in the results channel of every server its player
  is registered with, using the game's `announcement.j2` (`announcements`
  records where it went, so a failed post is retried without repeating the
  rest); player mentions don't ping, and results over 6 hours old when first
  seen are skipped. A channel ID names its server; if two are in the same
  server, the bot logs an error and uses the first.
- **Co-op games.** A game with `coop = true` (Cross with Friends) is played
  together, any number of times a day; `puzzle_id` is the shared game. A
  trigger with `report = "start"` posts to `/__dgb/start` whenever a player
  plays in one, recording the game's ID for them (`coop_players`); the
  first is also a start (`starts` table). The first solve reported, from
  anyone, is saved as a result for every recorded player with their own
  score from the `players` roster (`_save_shared_game()` in
  `capture/endpoints.py`); later reports are duplicates. The announcer
  posts one message per shared game; the launcher's `/api/results` sums
  each player's day into one row, and its card has a "Co-op" pill in its
  footer. The bot
  posts it with `/join/<game>?to=PATH` on the launcher, which redirects the
  clicker through the game's `/__dgb/enter` with their own token. With
  `DISCORD_RESULTS_CHANNEL_IDS` set, opening a co-op card (plain click)
  first shows checkboxes of the player's servers; the pick is saved per
  game in `coop_invites` via `GET`/`POST /api/invites`, and starts are
  posted only in those servers (all of them if they've never picked, none
  for an empty pick). Invites only decide where the start is posted, never
  who a result shows: a finished game's post in a server ranks only the
  players registered with it, and the launcher's announcement only the
  viewer and those sharing any server with them (`members` in
  `announce.render_coop()`, required so nothing leaks by default). Anyone
  else, players outside the proxy included, is left out of the count,
  total and ranks. Format in
  `games/README.md`.
- **Game roles.** On startup the bot creates a mentionable role named after
  each game's `title` in each results channel's server (reusing one that
  already has that name; needs Manage Roles). Announcements ping it. Role
  picks from the launcher are saved in the `subscriptions` table and the bot
  polls every 15s to give or take the role in each of those servers the
  player is registered with. The table is the source of
  truth: roles changed by hand in Discord aren't reflected on the launcher.
- **Daily tests.** With `DISCORD_ADMIN_CHANNEL_ID` set, the bot runs
  `pytest -m 'not live'` and then `pytest -m live` in subprocesses every day
  at `daily_tests.RUN_AT` (12:00 UTC). Only if a test failed or errored, or a
  run broke (timeout, other exit code), it posts them in that channel with
  each run's output and a zip of `tests/e2e/.artifacts/` (minus traces)
  attached. The post opens with 🔴 if capturing is degraded (a live test
  raised the harness's `CaptureFailed`, or a unit test failed), otherwise
  🟡 (a game couldn't be played through, a site test failed, or a run broke). The live run gets its own ports (18080/18090, via
  `DGB_PUBLIC_URL` and `DGB_LAUNCHER_PORT`) so it doesn't collide with the
  running proxy; both runs blank the other `DGB_*` URL settings so `.env`
  doesn't leak into them, and use a scratch `DGB_DB_PATH`. Needs the dev
  dependencies and Chrome: in Docker, the image from `Dockerfile.with-tests`
  (published as `ghcr.io/<repo>-with-tests` by `.github/workflows/build.yml`
  beside the plain one), which also installs `libnss-myhostname` so
  `*.localhost` resolves outside Chrome.
- **Admin announcements.** `/announcement`, run in the
  `DISCORD_ADMIN_CHANNEL_ID` channel, opens a form for a message and posts it
  as the bot in every results channel, without pinging anyone, then replies
  with the servers it reached and any it couldn't. It's registered only with
  that channel's server and refuses other channels; access to the channel is
  the only permission check.
- **Modes.** A game with several modes scored differently has one game
  per mode (see `games/README.md`): the extra ones name the main one with
  `mode_of`, and each has a `mode` name (`check_modes()` in `loader.py`).
  The launcher stacks a game's modes into one card (`ModeStack.svelte`), the mode on top in front and the next one
  peeking out behind; only two ever show, and switching makes the card
  behind the mode picked before shuffling the front one behind it. The
  pill under the title names the mode showing (even when it's the only
  one, so a lone mode isn't mistaken for the game) and shows each other
  as a badge, green once played; a click on it, on the card behind, a
  drag of the front card or the arrow keys switch. The scoreboard stacks the
  modes played that day the same way, its pill replacing the player count,
  and both stacks of a game switch together; the mode on top is kept per
  browser (`localStorage` `stack_tops`). Hiding works per mode; edit mode
  puts every mode back in its stack.
- **Hiding games.** Each player chooses which games they see. The pencil
  beside "Games" puts the launcher in edit mode, where every card shows
  with an eye; each click cycles the game through shown, card hidden
  (`card`) and card and scoreboard hidden (`all`). Choices are saved per
  `discord_id` in `hidden_games` via `GET`/`POST /api/hidden` (and cached
  in `localStorage` so hidden cards don't flash on load). It's only the
  player's view: the game is still proxied and its results are kept and
  announced.

## Changing the database

- No raw SQL, and nothing SQLite-specific (its dialect, PRAGMAs, `sqlite3`)
  outside `src/store/sqlite.py`. The other store modules take and return
  plain values and frozen dataclasses; models don't leave `src/store/`
  (the live tests' harness aside).
- To change a table, edit `models.py`, then run
  `uv run alembic revision --autogenerate -m "what changed"` on an up-to-date
  database (a scratch `DGB_DB_PATH`; `uv run alembic upgrade head` makes one)
  and review the file it writes. `test_migrations_match_the_models` fails
  while one is missing. Never edit a migration that has been released.
- Every entry point calls `migrate.upgrade()` first, which copies the database
  to `<name>.before-<revision>.db` and runs the pending migrations in one
  transaction. The proxy inside mitmdump relies on its parent for this.
- Changing a column's type needs its rows converted by hand (see `0002`):
  SQLite's cast from text to a date keeps only the year.
- Foreign keys are enforced: a player or server has to be in its table before
  anything refers to it (`players.add`, `guilds.register`).
- A store function that writes should start with a write (see `db.py`).

## Gotchas

- The server keeps the built pages in memory but reads the files they load from
  disk: `npm run build` breaks a running one's pages until it's restarted. `npm run dev` needs none of that, but asks the running server
  (`src.proxy`) for the games, the token and the API; open the /play link with
  Vite's port in place of the proxy's.
- The site tests fake `Date`, not `Temporal.Now`: take the current time from
  `Date.now()`.
- Of two utilities for one property on an element, the one later in Tailwind's
  stylesheet wins, not the one later in `class`: choose between them in code
  rather than overriding. Whoever a row or name is for is `data-who`, whose
  colors are `text-who` and `bg-who-soft`.
- `{@html}` is only for `discordHtml()`'s output (`Announcement.svelte`).
- Each game's subdomain maps to one origin. If a game's JS fetches an absolute URL on
  a different host (separate API/CDN subdomain), that request bypasses the
  proxy and may fail on CORS; fix it with a hook calling
  `route_foreign_hosts()` (see `src/proxy/hooks/dailyorbs.py`).
- The store is shared across processes (the proxy runs inside mitmdump), so
  the bot learns of new results, names and role picks by polling it, never
  by being called. Call store functions from async code via
  `asyncio.to_thread`.
- Log with `logging.getLogger(__name__)`, not `print`; mitmproxy picks up
  the proxy's logs, and the entry points call `configure_logging()`.
- To add a game or fix its result capture, use the `/add-game` skill
  (`.claude/skills/add-game/SKILL.md`). Test against a scratch database by
  setting `DGB_DB_PATH`.
