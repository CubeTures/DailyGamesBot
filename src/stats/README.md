# Stats

The numbers behind `/stats`. The server does all the maths and sends finished
numbers (`GET /api/stats/{people,group,player,game}`, in
`src/launcher/api/stats.py`); the page (`frontend/src/lib/stats/`) words
and draws them. `replies.ts` there describes the replies.

| Module | Holds |
|---|---|
| `model.py` | `Result`, `Puzzle`, `Tally` and other plain types; median, rounding |
| `load.py` | Stored results turned into that model |
| `measure.py` | `Measure`: indexes results, places each in its puzzle, counts meetings |
| `elo.py`, `standings.py`, `records.py`, `awards.py`, `panel.py` | One measure each, as functions of a `Measure` or its results |
| `view.py` | What the three pages share: who and when they cover, common JSON |
| `group.py`, `player.py`, `game.py` | One page's reply each |

Nothing from `measure.py` down touches the database, so tests build results by
hand.

## What the words mean

- **Meeting**: two players with a result for the same (game, puzzle).
- **Rivals beaten**: the share of meetings won, a tie counting half. The main
  measure. A tie is the same score, whatever the time: most games' times are
  wall clock and run while a tab sits open.
- **Place**: as on the launcher's scoreboard (score, then time, then who
  finished first). A first place needs a win and company.
- **Usual**: the median score of wins. Never a mean, which one abandoned tab
  would ruin.
- **Ranked**: enough meetings and enough shared puzzles, by the limits at the
  top of `standings.py`. The rest are listed below, without a rank. The
  Champion record uses a game's standings, so the two can't disagree.
- **Elo**: starts at 1000; each day uses the ratings it opened with.
- Times are compared only in games with `own_time`. Co-op games are left out;
  games a player has hidden aren't.

## Rules to keep

- **Privacy.** Whatever is asked for, only players sharing a server with the
  viewer are read, and anyone else is a 404 like a nonexistent player. Hours
  of play go only to the player themselves. A result's `data` never leaves
  the server; `panel.read()` takes just what a panel counts.
- **The pick** (whole servers and single people) changes what compares people,
  never a player's own facts: played, usual, streaks, calendar. The viewer and
  the player whose page it is are always in.
- **Speed.** Count from a result's place in its puzzle (`beat`, `tied`,
  `fell`) rather than listing pairs: a big group has millions.
- **The page.** Judge it at 390px first, where most people see it: fewer
  columns there, no sideways scrolling. Explanations go behind the (i), not in
  paragraphs. Don't repeat a name already on screen.

## Adding to it

The server sends a `kind`; the page has a table of what to write for each.

| To add | On the server | On the page |
|---|---|---|
| An award | A function in `awards.py`, listed in `_AWARDS` | `Award` in `replies.ts`; `AWARDS` and `line` in `group/AwardFact.svelte` |
| A record | A function in `records.py`, called in `records()` | `GameRecord` in `replies.ts`; `RECORD_TITLES` and `recordValue()` in `stats.svelte.ts` |
| A kind of game panel | A model and `Stats` field in `src/games/models.py`; reading and comparing in `panel.py` | `Inside` in `replies.ts`; a component for its body, used in `game/Inside.svelte` |

Once a kind is in `replies.ts`, `npm run check` points at whatever doesn't
handle it yet. Build panels from the components in `parts/`. What a page is
drawn from is one `Stats` (`stats.svelte.ts`, from `getStats()`): the reply
showing, who is compared, and how to write names, scores and days.
