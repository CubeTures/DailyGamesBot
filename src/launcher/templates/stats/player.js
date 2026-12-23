// A player's page (src/stats/player.py).

function playerPage() {
  const id = reply.player, mine = isMe(id);
  if (reply.empty) {
    const who = mine ? "You haven't" : nameOf(id) + " hasn't";
    return html`${pageHead(coloredName(id))}${plainPanel(html`<p>${who} finished a puzzle yet.</p>`)}`;
  }
  const byDay = new Map();
  reply.results.forEach((r) => byDay.set(r.day, [...(byDay.get(r.day) || []), r]));
  if (!byDay.has(state.day)) state.day = Math.max(...byDay.keys());
  return html`${playerHead(id)}${headlines(byDay.size)}
    ${halves(calendar(byDay), dayPanel(id, byDay.get(state.day)))}
    ${gamesTable()}
    ${halves(headToHead(id))}
    ${mine ? halves(achievements(id), hoursPanel()) : achievements(id)}`;
}

function playerHead(id) {
  const { since, favourites, against, menu } = reply;
  const record = against && against.won + against.lost > 0 && html`<p class="against">
    <span>You against ${coloredName(id)}</span>${recordBar(against)}<b>${wonLost(against)}</b></p>`;
  const from = since ? "Playing since " + formatDay(since) : "Here from the start";
  const mostly = favourites.map((game) => GAMES[game].title).join(" and ");
  return pageHead(coloredName(id), html`${tagline(`${from}, mostly ${mostly}`)}${record}`,
    playerDropdown("player", "Player", id, menu));
}

function headlines(days) {
  const { share, rank, rated, longest } = reply;
  return plainPanel(tiles([
    ["Rivals beaten", percent(share),
      rank ? `${ordinal(rank)} of ${rated} ranked` : "not enough puzzles yet"],
    ["Puzzles finished", count(reply.finished), "on " + plural(days, "day")],
    ["First places", count(reply.firsts), `of ${count(reply.company)} with company`],
    ["Longest streak", plural(longest.days, "day"), GAMES[longest.game].title],
    ["Achievements", recordsHeld(), `of ${reply.record_count} group records`],
  ]));
}
function recordsHeld() {
  return reply.achievements.reduce((n, { records }) => n + records.length, 0);
}

// ---------- Calendar ----------

function calendar(byDay) {
  // The month shown, counting back from the latest.
  const end = utcDate(reply.last), start = utcDate(0);
  const first = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - state.month, 1));
  const year = first.getUTCFullYear(), month = first.getUTCMonth();
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const firstDay = Math.round((first - Date.parse(reply.first)) / DAY_MS);
  const mostBack = (end.getUTCFullYear() - start.getUTCFullYear()) * 12
    + end.getUTCMonth() - start.getUTCMonth();
  const blanks = (first.getUTCDay() + 6) % 7;
  const title = first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const body = html`<div class="calendar">
    ${["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((name) => html`<span class="weekday">${name}</span>`)}
    ${Array.from({ length: blanks }, () => html`<span></span>`)}
    ${Array.from({ length }, (_, i) => calendarDay(i + 1, firstDay + i, byDay.get(firstDay + i)))}</div>`;
  return panel(title, body, {
    info: "Games played each day. A double ring is a day with a first place. Pick a day to see it.",
    tools: stepper("month", "month", state.month, mostBack),
  });
}
function calendarDay(date, day, results) {
  if (!results) {
    const outside = day < 0 || day > reply.last;
    return html`<span class="${outside && "outside"}"><small>${date}</small></span>`;
  }
  const firsts = results.filter((r) => r.field > 1 && r.place === 1 && isWin(r)).length;
  const games = plural(results.length, "game");
  // Stamped by hand, so never quite straight.
  const tilt = (day * 37) % 23 - 11;
  return html`<button type="button" data-set="day" data-value="${day}" aria-pressed="${state.day === day}"
    aria-label="${formatDay(day)}, ${games}"
    data-tip="${games}${firsts > 0 && ", " + plural(firsts, "first place")}"><small>${date}</small><b
    class="${firsts > 0 && "first"}" style="rotate:${tilt}deg">${results.length}</b></button>`;
}

function dayPanel(id, results) {
  const sorted = results.slice().sort((a, b) => a.place / a.field - b.place / b.field);
  const their = isMe(id) ? "your" : "their";
  const gaugeTip = (r) => `Better than ${Math.min(99, r.percent)}% of ${their} own results, ties counting half`;
  const row = (r) => html`<li><a class="row" href="#game-${r.game}">
    ${gameIcon(r.game, "small")}<span class="name">${GAMES[r.game].title}</span>
    <span class="score">${resultScore(r)}</span><span class="place">${placeOf(r)}</span>
    <span class="gauge" data-tip="${gaugeTip(r)}"><i style="width:${r.percent}%"></i></span></a></li>`;
  return panel(formatDay(state.day), html`<ol class="ranks day">${sorted.map(row)}</ol>`, {
    cls: "flush",
    info: !onPhone() && `The bar is how good each result was by ${their} own standards.`,
    note: plural(results.length, "game"),
  });
}

// ---------- Games ----------

// The games table's columns; `sort` gives what to order by, highest first,
// where that makes sense.
const GAME_COLUMNS = [
  { key: "title", title: "Game" },
  { key: "played", title: "Played", sort: (r) => r.played },
  { key: "streak", title: "Streak", sort: (r) => r.streak },
  { key: "usual", title: "Usual" },
  { key: "best", title: "Best" },
  { key: "lately", title: "Last 7" },
  { key: "share", title: "Rivals beaten", sort: (r) => (r.share == null ? -1 : r.share) },
];

function gamesTable() {
  const { sort } = GAME_COLUMNS.find((c) => c.key === state.sort);
  const rows = reply.games.slice().sort((a, b) => (sort
    ? sort(b) - sort(a) || b.played - a.played
    : GAMES[a.game].title.localeCompare(GAMES[b.game].title)));
  const heading = ({ key, title, sort: sortable }) => html`<th class="${key}"
    ${key === state.sort && html`aria-sort="${key === "title" ? "ascending" : "descending"}"`}>
    ${sortable || key === "title"
      ? html`<button type="button" data-set="sort" data-value="${key}">${title}</button>` : title}</th>`;
  return panel("Games", html`<div class="scroll"><table class="games-table">
    <thead><tr>${GAME_COLUMNS.map(heading)}</tr></thead>
    <tbody>${rows.map(gameRow)}</tbody></table></div>`, { cls: "flush", note: plural(rows.length, "game") });
}
function gameRow(r) {
  const usual = formatScore(r.game, r.usual), best = r.best ? resultScore(r.best) : "–";
  return html`<tr>
    <td class="title"><a href="#game-${r.game}">${gameIcon(r.game, "small")}
      <span>${GAMES[r.game].title}<small>usual ${usual}, best ${best}</small></span></a></td>
    <td>${count(r.played)}</td>
    <td class="streak">${r.streak > 1 ? html`<b>${r.streak}</b>` : "–"}</td>
    <td class="usual">${usual}</td><td class="best">${best}</td>
    <td class="lately">${formBars(r.form)}</td>
    <td class="share" data-tip="${plural(r.met, "meeting")}">${shareBar(r.share)}</td></tr>`;
}

// ---------- Head to head ----------

function headToHead(id) {
  const { duels } = reply;
  if (!duels.length) {
    const nobody = html`<p>Nobody has met ${nameInSentence(id)} five times yet.</p>`;
    return panel("Head to head", nobody, { cls: "wide" });
  }
  const chosen = duels.find((d) => d.player === state.rival) || duels.find((d) => isMe(d.player)) || duels[0];
  return [rivalsPanel(duels, chosen), duelPanel(id, chosen)];
}

function rivalsPanel(duels, chosen) {
  const shown = duels.filter((d, i) => i < 10 || d === chosen);
  const row = (d) => html`<button type="button" class="${whoClass(d.player)}"
    data-set="rival" data-value="${d.player}" aria-pressed="${d === chosen}">
    <span class="name">${nameOf(d.player)}</span>${meetingDots(d.last)}${recordBar(d)}<b>${wonLost(d)}</b></button>`;
  return panel("Head to head", html`<div class="records ${duels[0].met >= 1000 && "thousands"}">
    ${shown.map(row)}</div>${legend([["won", "Won"], ["tied", "Tied"], ["lost", "Lost"]])}`, {
    info: "The dots are the last five meetings. Pick a rival to compare game by game.",
    tools: duels.length > 11
      && playerDropdown("rival", "Rival", chosen.player, duels.map((d) => d.player)),
  });
}

// The player against one rival, game by game.
function duelPanel(id, rival) {
  const lead = rival.won - rival.lost, them = rival.player;
  const verb = lead > 0 ? " lead " : lead < 0 ? " trail " : "’re level at ";
  const ties = rival.drawn > 0 && " with " + plural(rival.drawn, "tie");
  const { rows, footer } = shorten("duel", rival.games, "game", firstAndMine(10, () => null));
  const row = (g) => html`<div>${gameIcon(g.game, "small")}<span class="name">${GAMES[g.game].title}</span>
    ${recordBar(g)}<b>${wonLost(g)}</b></div>`;
  const link = html`<a class="more" href="#player-${them}">See ${isMe(them) ? "your" : "their"} page</a>`;
  return panel(html`${isMe(id) ? "You" : coloredName(id)} and ${isMe(them) ? "you" : coloredName(them)}`,
    html`<p class="lede">${isMe(id) ? "You" : "They"}${verb}${wonLost(rival)}${ties}.</p>
      <div class="records by-game">${rows.map(row)}</div>`, { tools: link, footer });
}

// ---------- Achievements and hours ----------

function achievements(id) {
  const mine = isMe(id);
  const link = ({ game, records }) => html`<a href="#game-${game}">${gameIcon(game, "small")}
    <span><b>${GAMES[game].title}</b>${records.map((r) => html`<small>${RECORDS[r.kind].title}
      <em>${recordValue(r, game)}</em></small>`)}</span></a>`;
  const body = reply.achievements.length
    ? html`<div class="achievements">${reply.achievements.map(link)}</div>` : html`<p>None yet.</p>`;
  return panel("Achievements", body, { info: `The group records ${mine ? "you" : "they"} hold.` });
}

function hoursPanel() {
  const { hours } = reply, peak = Math.max(...hours);
  const bar = (n, hour) => html`<div data-tip="${hour}:00, ${plural(n, "puzzle")}">
    <i style="height:${n && Math.max(3, n / peak * 100)}%"></i>
    <span class="x">${hour % 6 === 0 && hour + ":00"}</span></div>`;
  return panel("When you play", html`<div class="histogram">${hours.map(bar)}</div>`,
    { info: "The hours you finish puzzles. Only you see this." });
}
