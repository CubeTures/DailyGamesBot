---
name: add-game
description: Add a new web game to the Daily Games Bot, or build/fix the result-capture config for an existing one. Opens the game through the local proxy in a Playwright browser with an event recorder, has the user play it, then inspects what the page did (storage, network, analytics, DOM events, final screen) to write the games/<name>/ triggers, fields and Discord announcement that report the player's result, and verifies them end to end, including in the launcher. Use when the user wants to add/support a game, or create, debug or fix capture config for a game.
argument-hint: <game url | existing game name>
---

# Add a game / build its capture config

Goal: a `games/<name>/` directory whose `config.toml` `[[triggers]]` fire
exactly once the player has **finished** today's puzzle (won *or* lost), with
every reported field already final, and that extracts a stable `puzzle_id`
plus the result fields (`fields.js`) and turns them into an announcement
(`announcement.j2`) in the house style (header, score line, qualifiers, emoji).

Read `games/README.md` first. It is the format reference: the files in a
game's directory, trigger types, the expression helpers, the standard field
names, and the announcement house style. The runtime that executes the config
is `src/proxy/capture/runtime.js`. Use `games/wordle/` and `games/minutecryptic/` as
the models for a finished game: commented `vars.js`, a short `when`, and an
announcement that reads like the game's share screen.

A finished game touches these, and nothing else in `src/` names it ("Adding a
game" in `games/README.md`):

| file | what |
|------|------|
| `games/<name>/config.toml` | metadata (`title`, `description`, `icon`, `origin`, `landing_path`), `[[triggers]]`, and as they apply `higher_score_wins`, `own_time`, `[reset]`, `mode`/`mode_of`, `coop`, `[stats]` |
| `games/<name>/icon.png` | launcher icon, square, at most 128px |
| `games/<name>/vars.js` | commented lookups shared by `when` and the fields |
| `games/<name>/fields.js` | the result: `puzzle_id` plus standard and game-specific fields |
| `games/<name>/announcement.j2` | the Discord / launcher message |
| `games/<name>/started.j2` | co-op games only: the message when one is started |
| `tests/e2e/games/<name>.py` | the live-test driver (step 10) |
| `frontend/src/lib/shared/shortcodes.json` | only for an emoji shortcode it doesn't have |
| `src/proxy/hooks/<name>.py` | only if the game's traffic needs changing |

Paths below are relative to the repo root. `$SCRATCH` is your scratchpad dir.
Playwright tools are the `mcp__plugin_playwright_playwright__*` MCP tools.

## 1. Set up the game entry

- **Existing game** (argument is a name in `games/`): read the files in `games/<name>/` and skip to step 2.
- **New game** (argument is a URL):
  - Run `uv run python3 -m src.games` to see the existing games.
  - Split the URL into `origin` (scheme + host) and `landing_path` (path + query).
  - Derive `name` from the host, e.g. `www.minutecryptic.com` becomes `minutecryptic`. It must be lowercase `[a-z0-9]`; it's also the game's subdomain, `http://<name>.localhost:8080`.
  - Write `games/<name>/config.toml` starting with a `#:schema ../schema.json` line, then `name`, `title`, `description`, `icon`, `origin` and `landing_path`, and no triggers yet. Use the game's own spelling for `title` (`Minute Cryptic`, not `Minutecryptic`).
  - For `description`, write one short sentence on how the game plays, based on the site's `<meta name="description">` or `og:description`.
  - For `icon`, save the site's largest square icon as `games/<name>/icon.png` and set `icon = "icon.png"`. Look for `apple-touch-icon` or a `<link rel="icon">` of 128px or more, and fall back to `/favicon.ico`. Convert an `.ico` to PNG by extracting its largest frame, and downscale anything over 128px to 128px, e.g. `uv run --no-project --with pillow python -I -c ...`. View the result to make sure it's the logo and not a blank or placeholder image.
  - Run the config command again to validate.
  - Check what kind of game it is. If it has modes scored differently, each
    is its own game, tied together with `mode` and `mode_of` ("Modes" in
    `games/README.md`); ask the user which modes they want. If it's played
    together rather than daily, see "Co-op games" there.

## 2. Start the proxy (no Discord bot needed)

Use a scratch DB so test results never reach the real one. Run it with
`run_in_background`:

```sh
DGB_DB_PATH=$SCRATCH/add-game.db uv run python3 -m src.proxy
```

Wait until `curl -s -o /dev/null -w '%{http_code}' http://<name>.localhost:8080/`
answers (with a 404: there's no token cookie yet), retrying if the connection is refused. If the ports are already taken,
an earlier proxy is still running: stop it as in step 8.

## 3. Open the game with the recorder

1. If you already used the browser in this session, call `browser_close` first. Init scripts stack up per context.
2. Install the recorder: call `browser_run_code_unsafe` with `filename` set to the **absolute** path of `.claude/skills/add-game/install-recorder.js`. It records fetch, XHR and sendBeacon calls with bodies, plus storage writes, cookie writes, dispatched DOM events, postMessage, history changes and dataLayer pushes. The log persists across reloads.
3. Get a token for the test player, as `/play` would: `DGB_DB_PATH=$SCRATCH/add-game.db uv run python3 -c "from src.store import players; print(players.token_for('dgb-test'))"`. Call `browser_navigate` to `http://localhost:8080/?token=<token>`. For a new game, take a `browser_snapshot` and check its card shows the right title, description and icon.
4. Call `browser_navigate` to `http://<name>.localhost:8080/__dgb/enter?token=<token>&to=<landing_path>` (what the card's link does). It sets the `dgb_token` cookie that results are keyed on (via the player it stands for), on the game's subdomain, and redirects to the game. Take a `browser_snapshot` to confirm the game actually renders and is playable.
   - If it's broken, check `browser_console_messages` and `browser_network_requests`. Typical causes are absolute URLs to another host (see "Known limitation" in `README.md`) or the game living in a cross-origin iframe. In the iframe case, the config's `origin` should probably be the iframe's origin.
   - Fix the problem or report it before involving the user.
5. Check whether today's puzzle already shows as finished in this browser profile. If it does, tell the user. Ideally they play from a fresh state.

## 4. Hand over to the user and STOP (run 1)

Tell the user:

- Play the game to the end in the Playwright browser window, until the results or score screen is showing. Try to win: a losing run comes later if the game has one.
- Say "done" here, along with the result they got (score, win/loss, time). That is the ground truth for checking the extracted fields.

**End your turn and wait.** Don't poll or touch the browser while they play.

## 5. Collect evidence (after the user says done)

Use `browser_evaluate` to collect:

- `() => __dgbRec.mark("user done")`
- `() => __dgbRec.summary()`: the whole timeline. If it's huge, narrow it with `summary({kind: "net"})`, `summary({kind: "storage"})`, `summary({grep: "score|result|complete|win|solve|finish|stat"})`, or `{from: N}`.
- `() => __dgbRec.storageKeys()`: which storage keys the game wrote while playing. Ignore ad and tracker noise.
- `() => __dgbRec.storage("<regex of the interesting keys>")`: their current values.
- `() => __dgbRec.get(i)`: full bodies of interesting network, event and dataLayer entries.

Then cross-check:

- `browser_snapshot` of the final screen.
- `browser_network_requests` (`static: false`), which also catches requests the in-page recorder can't see.

Work out what changed **at the moment of finishing**, for example:

- a storage key's status flipping
- a POST of stats
- an analytics event like `level_complete`
- a results modal appearing

Also find where the puzzle's identity lives: puzzle number, date or id.

**Save the run before moving on.** Step 6 wipes the browser's copy of it.
Call `browser_evaluate` with `filename` set to the absolute path of
`.playwright-mcp/add-game/run-<n>-<outcome>.json` (e.g. `run-1-win.json`).
Playwright can only write inside the repo, not to `$SCRATCH`, and
`.playwright-mcp/` is gitignored. Return everything the triggers might need:

```js
() => ({
  outcome: "win",                       // what the user reported, plus their score etc.
  storage: __dgbRec.storage("<regex of the interesting keys>"),
  entries: [/* indices of key net/event/dataLayer entries */].map(i => __dgbRec.get(i)),
  timeline: __dgbRec.summary({ grep: "<same regex>|<interesting urls>" }),
})
```

Also note the final screen in a sentence or two, since DOM state isn't in the file.

## 6. Losing run (run 2)

Wins and losses often look different, for example a different status value, a
different modal, or a missing score. A config built from a win alone will
silently miss losses, so get a real one where the game has it.

1. Ask the user with `AskUserQuestion` whether the game has a lose or fail state. Options:
   - **"Yes, I'll play again and lose"**
   - **"No, every game ends in a result"**, e.g. a score or a time with no failure
   - **"Not sure"**: check the game's help screen yourself, then treat it as yes or no

   If run 1 was a loss, ask about a winning run instead. Everything below applies the same way with the outcomes swapped.
2. If there's no lose state, skip to step 7 and say so in the report.
3. Otherwise start a fresh session for the game. Today's puzzle is already finished in this browser, and the Playwright profile persists, so `browser_close` alone isn't enough. Wipe the game origin's storage (cookies, local/sessionStorage, IndexedDB, cache, service workers) with `browser_run_code_unsafe`:
   ```js
   async (page) => {
     const origin = "http://<name>.localhost:8080";
     const cdp = await page.context().newCDPSession(page);
     await cdp.send("Storage.clearDataForOrigin", { origin, storageTypes: "all" });
     await cdp.detach();
     return "cleared";
   }
   ```
   This also removes the game's `dgb_token` cookie and the recorder's log. The recorder itself stays installed.
4. Call `browser_navigate` to the `/__dgb/enter` URL from step 3 again.
5. Take a `browser_snapshot` to confirm today's puzzle is **unplayed** again. If it still shows finished, the game keeps state server-side (by account or IP), so a second run isn't possible this way. In that case:
   - Say so.
   - Skip the run and treat the losing path as unverified.
   - Cover it in step 9 with synthetic states built from what you know.
6. Hand over: ask the user to play today's puzzle again and **lose on purpose**, e.g. by entering wrong guesses until it ends or letting the timer run out. They should say "done" plus what the losing screen showed. **End your turn and wait.**
7. After "done", collect evidence and save it to `.playwright-mcp/add-game/run-2-lose.json`, exactly as in step 5.
8. Compare the two runs. Note the fields and keys that differ (status values, row or attempt counts, score present or absent) and the ones that don't. Both outcomes must satisfy `when`, and `won` must tell them apart.

## 7. Choose signals and write the config

### Triggers

Prefer structured, durable signals over presentation. Rough order:

1. **Storage state** with an explicit finished status (`page` trigger using `ls()`/`ss()`). It survives reloads, so it also re-reports on revisit, which dedupe absorbs. This is usually best.
2. **Network**: an API call that saves the result or stats, or a response containing them (`network` trigger on `req.json`/`res.json`). Only use a request that happens when the player finishes. Re-fetching state on page load is fine too.
3. **Analytics/dataLayer** completion events (`page` trigger such as `window.dataLayer?.some(e => e.event === "...")`), or **custom DOM events** (`event` trigger).
4. **DOM text** of the results screen (`text()`, `exists()`). Use it only as a last resort or a fallback, since it breaks on redesigns.

Rules:

- `when` must be false mid-game and true for both wins and losses. Base this on the real values from both runs (step 6), not on guessed status names.
- `when` must only become true once **every field is final**. A result is saved the first time a trigger fires and never updated, so a field read during an end-of-game animation stays wrong. If a field comes from the DOM, `when` waits for it too (Wordle's `finished` requires `rows.length === st.data.currentRowIndex`, i.e. every used row has flipped).
- `when` must exclude non-daily modes (archive, practice, unlimited) unless `puzzle_id` tells them apart.
- `puzzle_id` must be identical across reloads and across every trigger of the game, otherwise one play gets saved twice. Prefer the game's own puzzle number, then date, then `today()`.
- Multiple triggers are fine as primary and fallback. The first to fire is saved and later ones count as duplicates. Keep their fields consistent.
- Keep `when` in `config.toml` short. For anything longer, compute it in `vars.js` (e.g. `const finished = ...`) and set `when = "finished"`.

### vars.js and fields.js

- Put lookups that `when` and the fields share, like "find the state object", in `vars.js` instead of repeating them.
- Open `vars.js` with a comment showing what the game stores, with a trimmed real value from the runs and what each key means (see `games/wordle/vars.js` and `games/minutecryptic/vars.js`). Note how a loss shows up and how archive/practice plays are excluded.
- When storage lacks something the announcement needs (Wordle's tile colours), derive it from the DOM in `vars.js`, say in a comment where on the page it comes from, and gate `when` on it as above.
- Capture what the stats panel would count (see "Stats pages" below) even if
  the announcement doesn't show it. Results saved without it never count.
- Use the standard field names from `games/README.md` where they fit (`won`, `score`, `max_score`, `attempts`, `time_secs`, `share_text`). Report `won` whenever the game can be lost. Add game-specific extras freely, especially anything the announcement shows. Only report `time_secs` if the game times the solve itself; otherwise the capture script fills it in. Either way, show it in the announcement. Set `[reset]` to when the game's daily puzzle changes (default: the player's local midnight).
- Comment any field whose meaning isn't obvious: a score's sign or units, a derived number, a formula (see `games/minutecryptic/fields.js`).
- Write `vars.js` and `fields.js` defensively with `?.`. A throw anywhere skips the whole check (no result is sent), and a field that silently comes back null is a bug.
- Don't capture secrets or tokens. Keep `share_text`-like data small. Fields may hold the answer (Wordle's `guesses` end with it), but the announcement must not show it. When the player's answers are their own and can't be looked up later (Krillion's free-text answers), capture them as a field so the announcement can show them behind a spoiler.

### Scoring

Decide `score` (and `higher_score_wins` in `config.toml`) by "Scoring" in
`games/README.md`. In short:

- The game's own headline score if it has one, exactly as the game computes it.
- Otherwise a score that every mistake, hint, reveal or lost life moves, so no
  two runs the game would call different tie. A count every win shares (all 6
  orbs, all 4 groups) isn't enough on its own; subtract or count the mistakes.
- One scale, one direction, with its formula and its range (perfect, typical,
  loss) commented in `fields.js`.
- Losses are `won: false` (ranked below every win); their `score` ranks them
  among themselves, so keep it on the same scale where a loss can be partly good.
- Time only breaks ties, unless the game itself counts it.
- Report the raw counts (`orbs`, `groups_found`, `attempts`) as fields of their
  own: the announcement's score line shows the primary metric, not `score`.
- Check the ranking with a perfect win, a sloppy win, a close loss and a bad
  loss from the runs (or `data/real.db`): they must sort in that order.

### Stats pages

The game appears on the stats pages with no work. Settle these in
`config.toml` ("Stats pages" in `games/README.md`):

- `own_time = true` if `fields.js` reports the game's own `time_secs`, else
  leave it out.
- `[stats]` `score_suffix` or `score_is_par` if a bare number would read
  wrong as the score.
- `[stats.split]` or `[stats.rounds]` if something inside the game is worth
  comparing: which kind of answer, group or first guess, or which rounds get
  passed. Most games have neither. Propose it to the user in your report
  rather than forcing one. Never count the answer itself.

Check a panel reads each run's fields as expected (indexes into `parts` for a
split, `(name, passed)` pairs for rounds; `[]` means it matched nothing):

```sh
uv run python3 -c "import json, sys; from src.games.registry import GAMES_BY_NAME as G; from src.stats.panel import read; print(read(G['<name>'], json.loads(sys.argv[1])))" '<fields JSON from a run>'
```

### announcement.j2

Write the game's announcement following the house style in "Announcement" in
`games/README.md`:

- Every game uses the same layout, so the channel reads as one system:

  ```
  {{ season }} {{ player }} played **{{ game }}** #{{ puzzle_number }}{{ " :fire: %d" % streak if streak > 1 }}
  <score> in <time>
  :emoji: <qualifier>
  :emoji: <qualifier>
  <emoji grid or bar>
  ||<spoilers>||
  ```

- **Header.** Exactly as above, opening with the month's emoji (`season`) and ending in the player's streak (`streak`, shown from its second day). `{{ puzzle_id }}` replaces `#{{ puzzle_number }}` only if the game has no number. Nothing else goes on it: modes like hard mode are qualifiers.
- **Score line.** Only the game's primary metric, the thing the player is going for, then the time that breaks ties. It's often not the scoreboard's `score`: Orbs ranks by orbs minus mistakes but says `6 orbs`, with the mistakes as a qualifier. Never put the scoreboard's number, or "points" invented for it, on this line; say points only when the game scores in points. Then the time: `{{ " in %s" % (time_secs | duration) if time_secs }}`, or `after` for a loss or give-up. No qualifiers, no emoji.
  - A numeric score starts with the number, in the game's terms: `3 guesses`, `4 groups`, `77 points`, `2 under par`, `160 uniqueness` (not `Uniqueness 160`). Count nouns go through `| plural` so 1 reads `1 guess`.
  - Leave off the maximum or target; players know it: `3 guesses`, not `3/6 guesses`; `245 points`, not `245/700`.
  - Special outcomes are words in place of the number: a loss (`Out of guesses after 5:00`, `Out of hearts after 0:40`), a give-up (`Gave up after 1:10`), a zero-mistake solve (`Perfect in 0:40`) and par (`At par in 1:05`). A loss in a game that ranks partial scores shows the partial score instead (`2 groups after 1:01`, `3 orbs after 2:00`).
  - When the time is the score (Gauntle), the line is just the time: `9:10.11 total time`.
- **Qualifiers.** Everything else worth knowing about the run, each on its own line: an emoji, then the qualifier in sentence case (`:x: 3 mistakes`, `:bulb: 2 hints`, `:fire: Hard mode`, `:trophy: Top 29%`). Ranks and bands the score earns go here too (`:medal: Mayor`, `:shrimp: Schooler`). Only show counts that aren't zero. A fraction is fine on a qualifier line when its total isn't otherwise known (`:white_check_mark: 9/9 correct`, `:sparkles: 3/11 flawless`). Reuse the emoji other games use for the same thing: `:x:` mistakes, wrong guesses and misses, `:bulb:` hints, `:eyes:` peeks and reveals, `:ring_buoy:` answers revealed, `:fire:` hard mode, `:trophy:` percentiles, `:sparkles:` flawless.
- **Emoji.** Then the share screen's emoji grid or bar, if it has one. Per-item breakdowns (Gauntle's games, Fermi's factors) go here, a line each.
- **Spoilers** last (see below).
- Plain text: no bold besides the game in the header, no exclamations.
- Compare with existing templates before writing a new one so it reads like them: `wordle` (loss on the score line, a mode qualifier), `bracketcity` (every part), `chess` (`Perfect`), `minutecryptic` (`At par`, give-up), `gauntle` (time as the score).
- Every outcome reads correctly: win, loss or give-up, and missing optional fields (`{% if x is not none %}`).
- Never spell out the answer. The player's own answers (see above) go in one `||spoiler||` block at the end, a line each, escaped with `| md` (see `games/krillion/announcement.j2`).
- Emoji as Discord shortcodes (`:green_square:`), only ones in `frontend/src/lib/shared/shortcodes.json`. If you need another, add it there (the shortcode and its emoji) so the launcher renders it too; `uv run pytest` fails on a template using one that isn't there.
- Only the markdown the launcher renders: `**bold**`, `*italic*`, `__underline__`, `~~strike~~`, `` `code` ``, `||spoiler||`.

Preview it for every outcome with the field values from the runs. `data/real.db` holds real results from real players (`sqlite3 data/real.db "select data from results where game='<name>'"`), useful for checking the template reads well on real data:

```sh
uv run python3 -m src.announce <name> '<fields JSON from a run>'
```

### Validate

```sh
uv run python3 -m src.games
uv run python3 -m src.proxy.capture <name> > $SCRATCH/capture.js && node --check $SCRATCH/capture.js
```

The first checks the config, the files in the directory, `fields.js`'s
`export default` and `puzzle_id`, and the template's syntax, and regenerates
`games/schema.json`. The second is the only check of the JavaScript itself.

## 8. Restart the proxy

The script is built when the proxy starts, so restart it after every config
change:

```sh
pkill -TERM -f -- '-m [s]rc\.proxy$'   # bracket keeps pkill from matching its own shell
ss -ltn | grep -E ':(8080|8090)\b' || echo free
```

Then start it again as in step 2.

## 9. Verify end to end

All of these must pass. Iterate on the config (steps 7 and 8) until they do.

1. **Positive, live.** Reload the played page (it now holds the last run) and wait about 3s, then check `() => __dgb.status()`.
   - `log` should show `200 {"status": "saved"}`, or `duplicate` on later runs.
   - `errors` should be empty.
   - The fields should match the user's ground truth.
   - Confirm the row in the DB:
     ```sh
     DGB_DB_PATH=$SCRATCH/add-game.db uv run python3 -c "
     from sqlalchemy import select
     from src.store.db import session
     from src.store.models import Result as R
     with session() as s:
         for row in s.execute(select(R.game, R.discord_id, R.puzzle_id, R.data, R.trigger)): print(row)"
     ```
2. **Positive, replayed.** The browser only holds the last run, so check the other saved run(s) by replaying them. Nothing gets sent.
   - **Storage triggers.** In a fresh context entered as a fresh player (as in check 4), write the run's saved `storage` values into `localStorage`/`sessionStorage`, then call `__dgb.dryRun()`. The trigger must fire, with fields matching that run's ground truth.
   - **Network triggers.** Replay the saved entries:
     ```js
     () => { const e = /* entry from run-N.json, or __dgbRec.get(i) */; return __dgb.testNetwork(e.method, e.url, e.req, e.res, e.status); }
     ```
3. **Mid-game.** From the saved runs, derive an unfinished state, e.g. the storage value as it was after the first move (the timeline has each write). Replay it the same way and confirm nothing fires.
4. **Negative (fresh player).** A brand-new context, entered as a second test player who hasn't played. Without a working `dgb_token` cookie the proxy answers every game request with a 404, so get their token first: `DGB_DB_PATH=$SCRATCH/add-game.db uv run python3 -c "from src.store import players; print(players.token_for('dgb-fresh'))"`. Then use `browser_run_code_unsafe`:
   ```js
   async (page) => {
     const ctx = await page.context().browser().newContext();
     try {
       const p = await ctx.newPage();
       await p.goto("http://<name>.localhost:8080/__dgb/enter?token=<fresh token>&to=<landing_path>");
       await p.waitForTimeout(4000);
       return await p.evaluate(() => ({ dry: __dgb.dryRun(), log: __dgb.state.log, errors: __dgb.state.errors }));
     } finally { await ctx.close(); }
   }
   ```
   Every `dry[].fired` must be `false` and `log` must be empty. A 400 entry in `log` means something fired.
5. If a mode the config must ignore (archive, practice) can't be derived from the runs, consider asking the user to start one. That checks `when` stays false there.
6. **Launcher.** The launcher reads the same scratch DB. Call `browser_navigate` to `http://localhost:8080/`, find the `dgb-test` row for the game on today's scoreboard (shown as `Player …test`), click it and `browser_snapshot` the dialog. The announcement must render as intended: no raw `:shortcode:` or `**` left over, no `None`, the outcome reads right. The mention shows as a literal `<@dgb-test>` because the test ID isn't numeric; that's expected.

7. **Stats.** Unless the game is co-op, open
   `http://localhost:8080/stats?token=<token>#game-<name>`. The page must load
   with the score written the way the game writes it. A panel only shows with
   a second player sharing a server, so check it with the command under
   "Stats pages" in step 7.

## 10. Clean up and report

- Stop the proxy (step 8) and call `browser_close`.
- Add a live-test driver, `tests/e2e/games/<name>.py`, with one `play` that
  reaches the end of the game the surest way while every field the capture
  reports gets real data (see "Adding a game" in `tests/README.md`), and run it
  with `uv run pytest -m live -k <name>`. A new game fails `uv run pytest`
  until it has one.
- Delete `$SCRATCH/add-game.db` and `.playwright-mcp/add-game/`.
- Run `uv run pytest`, and `uv run ruff format --check`, `uv run ruff check`
  and `uv run pyright --level error` (the driver is Python).
- Run `uv run python3 -m src.games` once more, then `git status`. The changes should be only files in the table at the top. A change anywhere else in `src/` needs a reason in your report.
- Report to the user:
  - which signal(s) you chose and why
  - the fields captured, with the values seen in verification for each outcome (win and lose)
  - the announcement as rendered for each outcome, and whether it looked right in the launcher dialog
  - what you set for the stats pages, or why nothing was needed
  - whether the losing path was verified with a real run, with synthetic states only, or not at all (and why)
  - anything fragile, such as DOM-based triggers or timezone-based `puzzle_id`
  - any proxy fixes needed
- Don't commit unless asked.
