// How the stats pages write scores, days, names and counts.

const DAY_MS = 864e5;

// ---------- Numbers ----------

function clamp(n, low, high) { return Math.max(low, Math.min(high, n)); }
function count(n) { return n.toLocaleString("en-US"); }
function plural(n, word) { return count(n) + " " + word + (n === 1 ? "" : "s"); }
function percent(n) { return n == null ? "–" : n + "%"; }
function signed(n) { return (n > 0 ? "+" : "−") + Math.abs(n); }
function wonLost(record) { return count(record.won) + "–" + count(record.lost); }

function ordinal(n) {
  const teens = n % 100 > 10 && n % 100 < 14;
  return n + ((!teens && ["", "st", "nd", "rd"][n % 10]) || "th");
}

function mean(values) { return values.reduce((a, b) => a + b, 0) / values.length; }
function median(values) {
  const sorted = values.slice().sort((a, b) => a - b), middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

// ---------- Scores ----------

function scaleOf(game) { return reply.scales[game] || { lo: 0, top: 1, step: 1 }; }
function hasFewScores(game) { return scaleOf(game).top - scaleOf(game).lo <= 12; }

// A score of `game`, or an average of some.
function formatScore(game, n) {
  if (n == null) return "–";
  const tenths = Math.round(n * 10) / 10;
  if (GAMES[game].scoreIsPar) return n === 0 ? "par" : signed(tenths);
  const scale = scaleOf(game);
  const shown = scale.step < 1 || scale.top <= 10 ? tenths : Math.round(n);
  return (shown < 0 ? "−" + Math.abs(shown) : count(shown)) + GAMES[game].scoreSuffix;
}

function isWin(result) { return !result.lost && result.score != null; }
// A loss is "–", as on the launcher.
function resultScore(result) {
  return isWin(result) ? formatScore(result.game, result.score) : "–";
}
function duration(secs) { return secs == null ? "–" : formatTime(secs); }

// "🥇 of 12", or "alone" without company.
function placeOf(result) {
  if (result.field < 2) return "alone";
  return (result.place < 4 ? medalOrRank(result.place) : ordinal(result.place)) + " of " + result.field;
}

// ---------- Days ----------

// Days in a reply count from its `first`.
function utcDate(day) { return new Date(Date.parse(reply.first) + day * DAY_MS); }

function formatDay(day) {
  if (day === reply.today) return "Today";
  const date = utcDate(day);
  const thisYear = date.getUTCFullYear() === utcDate(reply.today).getUTCFullYear();
  return date.toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: thisYear ? undefined : "numeric", timeZone: "UTC",
  });
}
function formatDays(from, to) {
  return from === to ? formatDay(from) : formatDay(from) + " – " + formatDay(to);
}

// ---------- People ----------

function nameOf(id) { return isMe(id) ? "You" : playerName(id, people.names[id]); }
// The same, mid-sentence.
function nameInSentence(id) { return isMe(id) ? "you" : nameOf(id); }
function byName(a, b) { return isMe(b) - isMe(a) || nameOf(a).localeCompare(nameOf(b)); }

// The class coloring a player's row or name, as on the launcher's scoreboard:
// the viewer, or someone from their primary server where there are others.
function whoClass(id) { return isMe(id) ? "me" : isMarked(id) ? "primary" : ""; }
function coloredName(id) { return html`<span class="name ${whoClass(id)}">${nameOf(id)}</span>`; }
function coloredInSentence(id) {
  return html`<span class="name ${whoClass(id)}">${nameInSentence(id)}</span>`;
}
function playerLink(id) {
  return html`<a class="player-link ${whoClass(id)}" href="#player-${id}">${nameOf(id)}</a>`;
}
