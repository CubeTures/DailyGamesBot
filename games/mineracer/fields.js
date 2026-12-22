const won = run.status === "won";
// A clear opens every safe cell; the summary doesn't say how far a loss got.
const cells = run.cells ?? (won ? safeCells : null);
const clicks = clickStats();

export default {
  puzzle_id: day,
  // 2026-06-17, the first daily, is #1
  puzzle_number: Math.round((Date.parse(day) - Date.parse("2026-06-17")) / 864e5) + 1,
  won,
  // Lowest wins. A clear scores its time in whole seconds, as the game ranks
  // them (time_secs has the milliseconds for ties): about 25 for the day's
  // best, 60 to 300 typically. A loss scores the safe cells it left, 1 at
  // best; it only ever ranks against other losses.
  score: won
    ? Math.round(run.timeMs / 1000)
    : cells !== null && safeCells !== null ? safeCells - cells : null,
  time_secs: run.timeMs / 1000,
  clear_time: won ? clock(run.timeMs) : null,
  cells,
  safe_cells: safeCells,
  // Every click, and its split; flags count unflagging and question marks too.
  clicks: clicks?.totalActions ?? null,
  opens: clicks?.revealClicks ?? null,
  chords: clicks?.chordClicks ?? null,
  flags: clicks?.rightClicks ?? null,
  // Percent: the board's 3BV (fewest plain clicks to clear it) that got done,
  // over clicks. Chords can take it past 100.
  efficiency: clicks?.partialEfficiencyPct ?? null,
  replay_url: /^\w+$/.test(run.replayId ?? "") ? `https://mineracer.com/replay/${run.replayId}` : null,
  // Place among today's players, busted ones included, as of finishing: more
  // may still place above or below.
  rank: place?.rank ?? null,
  players_total: place?.total ?? null,
  // "Top N%", worked out as the game's result screen does.
  top_percent: won && place?.percentile > 0 ? Math.max(1, 100 - place.percentile) : null,
};
