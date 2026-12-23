// The group page (src/stats/group.py).

const PERIODS = [["week", "Week"], ["month", "4 weeks"], ["all", "All time"]];

// How the standings rank, by state.by. `even` is the chart's middle line.
const MEASURES = {
  share: {
    title: "Rivals beaten", unit: "%", even: 50, step: 20, moved: "Places",
    info: "How often you beat someone who finished the same puzzle. 50% is even."
      + " Each point covers the four weeks before it.",
  },
  elo: {
    title: "Elo", unit: "", even: 1000, step: 50, moved: "Points",
    info: "A running score that starts at 1000. Beating someone rated above you earns more"
      + " than beating someone below.",
  },
};

function groupPage() {
  const { period } = reply, allTime = state.period === "all";
  const dates = formatDays(period.from, period.to);
  const primary = pickedServer() && pickedServer() === primaryServer();
  const unit = state.period === "week" ? "week" : "four weeks";
  return html`${pageHead(
    html`${pickName()}${primary && html` <span class="pill primary">Primary server</span>`}`,
    tagline(`${plural(reply.players, "player")} finished ${plural(reply.finished, "puzzle")}, `
      + (allTime ? "since " + formatDay(0) : dates)),
    [
      segmented("period", "Period", PERIODS),
      !allTime && stepper("back", unit, period.back, period.most_back),
    ],
  )}
  ${reply.awards.length > 0 && panel("Awards",
    html`<div class="facts">${reply.awards.map(awardFact)}</div>`, { note: allTime ? "All time" : dates })}
  ${halves(groupStandings(), rankChart())}
  ${champions()}${turnout()}${matrix()}`;
}

// ---------- Awards ----------

// By the `kind` the server gives (src/stats/awards.py). `mark` stands in for
// a game's icon.
const AWARDS = {
  best: {
    title: "Best result",
    line: (a) => `${resultScore(a.result)}, better than ${a.percent}% of all results`,
  },
  improved: {
    title: "Most improved", mark: "▲",
    line: (a) => `Results up ${a.points} points on ${isMe(a.player) ? "your" : "their"} previous four weeks`,
  },
  upset: {
    title: "Biggest upset",
    line: (a) => html`Beat ${coloredInSentence(a.other.player)}
      ${resultScore(a.result)} to ${resultScore(a.other)}`,
  },
  photo: {
    title: "Photo finish",
    line: (a) => html`Same score as ${coloredInSentence(a.other)}, ${plural(a.seconds, "second")} faster`,
  },
  allrounder: {
    title: "All-rounder", mark: "◎",
    line: (a) => `Played ${a.games} different games`,
  },
  fullest: {
    title: "Fullest puzzle",
    line: (a) => html`${a.players} of you played; ${coloredInSentence(a.winner)} won`,
  },
};

function awardFact(award) {
  const { title, line, mark } = AWARDS[award.kind], { game } = award;
  const day = award.result ? award.result.day : award.day;
  return html`<div>
    ${game
      ? html`<a href="#game-${game}" aria-label="${GAMES[game].title}">${gameIcon(game, "medium")}</a>`
      : html`<span class="icon medium mono" aria-hidden="true">${mark}</span>`}
    <div><small>${title}${day != null && " · " + formatDay(day)}</small>
      <b>${award.player ? playerLink(award.player) : GAMES[game].title}</b>
      <span>${line(award)}</span></div>
  </div>`;
}

// ---------- Standings ----------

function movedCell(moved, measure) {
  if (moved == null) return html`<span></span>`;
  if (moved === "new") {
    return html`<span class="moved" data-tip="Not ranked the period before">new</span>`;
  }
  const since = " since the period before";
  const arrow = moved > 0 ? "▲" : "▼";
  return html`<span class="moved ${moved > 0 ? "up" : moved < 0 && "down"}"
    data-tip="${(moved ? measure.moved : "No change") + since}">${moved ? arrow + Math.abs(moved) : "–"}</span>`;
}

function groupStandings() {
  const measure = MEASURES[state.by];
  const cells = (row) => html`${movedCell(row.moved, measure)}
    <span class="score">${row.value == null ? "–" : row.value + measure.unit}</span>
    <span class="time">${count(row.met)} met</span>`;
  return standingsPanel(reply.standings, cells, {
    tools: segmented("by", "Rank by", Object.entries(MEASURES).map(([key, m]) => [key, m.title])),
  });
}

function rankChart() {
  const measure = MEASURES[state.by], all = reply.chart.lines;
  const lines = all.filter((l) => (!onPhone() || l.index < 4 || isMe(l.player)) && l.points.length > 1);
  const cut = reply.chart.cut || (onPhone() && all.some((l) => l.index >= 4 && !isMe(l.player)));
  const drawn = cut && ` Only the leaders and ${onPhone() ? "you" : "those around you"} are drawn.`;
  // About as tall as the standings beside it.
  const height = innerWidth <= 760 ? 300 : clamp(reply.standings.rows.length * 35 - 60, 280, 440);
  let body = chart(height, (w, h) => drawRankChart(lines, measure, w, h));
  if (!all.length) body = html`<p class="quiet">Nobody has enough meetings yet.</p>`;
  else if (!lines.length) body = html`<p class="quiet">Not enough history before this date.</p>`;
  return panel(measure.title + " over time", body, { info: measure.info + (drawn || "") });
}

function drawRankChart(lines, { unit, even, step }, width, height) {
  const from = reply.chart.start, to = reply.period.to;
  const values = lines.flatMap((l) => l.points.map(([, value]) => value));
  const low = Math.floor(Math.min(...values) / step) * step;
  const high = Math.max(Math.ceil(Math.max(...values) / step) * step, low + step);
  const longest = Math.max(...lines.map((l) => textWidth(nameOf(l.player))));
  const nameWidth = Math.min(width < 460 ? 90 : 116, longest) + 1;
  const left = 40, right = width - nameWidth - 14;
  const x = (day) => left + (day - from) / Math.max(1, to - from) * (right - left);
  const y = (value) => 8 + (high - value) / (high - low) * (height - 38);

  const ticks = [];
  for (let value = low; value <= high; value += step) ticks.push(value);
  const endOf = (line) => line.points[line.points.length - 1][1];
  const sorted = lines.slice().sort((a, b) => endOf(b) - endOf(a));
  const labels = spreadLabels(sorted.map((l) => y(endOf(l))), 17, height - 32);
  const drawLine = (line, i) => {
    const points = line.points.map(([day, value]) => [x(day), y(value)]), path = linePath(points);
    const toLabel = linePath([points[points.length - 1], [right + 8, labels[i]]]);
    return html`<g class="line ${whoClass(line.player)}" data-line="${line.player}"
      data-tip="${nameOf(line.player)}: ${Math.round(endOf(line))}${unit}">
      <path class="hit-line" d="${path}"/><path class="ink" d="${path}"/><path class="lead" d="${toLabel}"/>
      ${svgText(right + 12, labels[i] + 4, "start", fitText(nameOf(line.player), nameWidth))}</g>`;
  };
  // The viewer's is drawn last, over the others.
  const mine = sorted.findIndex((l) => isMe(l.player));
  return html`${ticks.map((t) => gridLine(left, right, y(t), t + unit, t === even && "even"))}
    ${svgText(x(from), height - 4, "start", formatDay(from))}
    ${svgText(x(to), height - 4, "end", formatDay(to))}
    ${sorted.map((line, i) => i !== mine && drawLine(line, i))}${mine >= 0 && drawLine(sorted[mine], mine)}`;
}

// ---------- Champions ----------

function champions() {
  const held = reply.champions.filter((c) => c.top), open = reply.champions.filter((c) => !c.top);
  const { rows, footer } = shorten("champions", held, "game", firstAndMine(9, (c) => c.top.player));
  const upForGrabs = held.length > 0 && open.length > 0 && html`<p class="note">
    Up for grabs, with too few meetings: ${open.map((c, i) => html`${i > 0 && ", "}<a
    href="#game-${c.game}">${GAMES[c.game].title}</a>`)}.</p>`;
  const body = held.length
    ? html`<div class="champions">${rows.map(championLink)}</div>${upForGrabs}`
    : html`<p>No game has two ranked players in this period.</p>`;
  return panel("Champions", body, { info: "Who has beaten the most rivals in each game.", footer });
}
function championLink({ game, top, second, mine, rated }) {
  const next = isMe(top.player) ? html`; ${coloredName(second)} is next`
    : mine && `; you're ${ordinal(mine)} of ${rated}`;
  return html`<a href="#game-${game}" data-game="${game}">${gameIcon(game, "medium")}
    <span><small>${GAMES[game].title}</small><b>${coloredName(top.player)}</b>
      <small>${top.value}% of rivals beaten${next}</small></span></a>`;
}

// ---------- Turnout ----------

function turnout() {
  const { from, to, rows: players } = reply.turnout;
  const first = onPhone() ? Math.max(from, to - 13) : from, days = [];
  for (let day = first; day <= to; day++) days.push(day);
  const all = players.map(({ player, days: played }) => {
    const games = days.map((day) => played[day] || 0);
    return { player, games, total: games.reduce((a, b) => a + b, 0) };
  }).filter((r) => r.total).sort((a, b) => b.total - a.total);
  const most = Math.max(1, ...all.flatMap((r) => r.games));
  const { rows, footer } = shorten("turnout", all, "player", firstAndMine(12, (r) => r.player));
  const cell = (row, n, i) => html`<td
    data-tip="${nameOf(row.player)}, ${formatDay(days[i])}: ${plural(n, "game")}"><i
    style="--v:${n ? 22 + n / most * 78 : 0}%"></i></td>`;
  const isMonday = (day) => utcDate(day).getUTCDay() === 1;
  const body = html`<div class="scroll"><table class="turnout">
    <thead><tr><th></th>${days.map((day) => html`<th>${isMonday(day)
      && html`<span>${formatDay(day)}</span>`}</th>`)}<th></th></tr></thead>
    <tbody>${rows.map((row) => html`<tr class="${whoClass(row.player)}">
      <th>${playerLink(row.player)}</th>${row.games.map((n, i) => cell(row, n, i))}
      <td class="total">${count(row.total)}</td></tr>`)}</tbody></table></div>`;
  const info = `Games finished each day over ${onPhone() ? 2 : 4} weeks. Darker is more.`;
  return panel("Turnout", body, { info, footer });
}

// ---------- Who beats whom ----------

const MATRIX_NEED = 3; // meetings, for a pair to have a number

function matrix() {
  const { players, all, cells } = reply.matrix;
  const shown = players.filter((id, i) => i < (onPhone() ? 5 : 10) || isMe(id));
  const body = shown.length < 2
    ? html`<p>Too few meetings${state.matrix && " in this game"}.</p>`
    : html`<div class="scroll"><table class="matrix">
      <thead><tr><th></th>${shown.map((id) => html`<th class="${whoClass(id)}"><span>${nameOf(id)}</span></th>`)}
      </tr></thead>
      <tbody>${shown.map((a) => html`<tr class="${whoClass(a)}"><th>${playerLink(a)}</th>
        ${shown.map((b) => matrixCell(a, b, cells[a][b]))}</tr>`)}</tbody></table></div>`;
  return panel("Who beats whom", body, {
    info: "How often the player on the left beats the one above. Blue is winning, orange losing."
      + (all > shown.length ? " Only those who've met the most are shown." : ""),
    tools: dropdown("matrix", "Game", state.matrix,
      [["", "All games"], ...people.games.map((game) => [game, GAMES[game].title])]),
  });
}
function matrixCell(a, b, record) {
  if (a === b) return html`<td class="self"></td>`;
  if (!record || record.met < MATRIX_NEED) {
    return html`<td class="few" data-tip="${plural(record ? record.met : 0, "meeting")}">·</td>`;
  }
  const { share, won, drawn, lost } = record;
  return html`<td class="${share > 50 ? "up" : share < 50 && "down"}"
    style="--v:${Math.min(64, Math.abs(share - 50) * 1.7)}%"
    data-tip="${nameOf(a)} against ${nameInSentence(b)}: won ${won}, tied ${drawn}, lost ${lost}">${share}</td>`;
}
