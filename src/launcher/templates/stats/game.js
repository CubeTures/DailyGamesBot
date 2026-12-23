// A game's page (src/stats/game.py). Its charts follow the `subject`: the
// viewer, or whoever leads until they've played it.

function gamePage() {
  const { game, subject } = reply;
  if (reply.empty) {
    return html`${gameStrip(game)}${gameHead(game)}
      ${plainPanel(html`<p>Nobody picked has played ${GAMES[game].title} yet.</p>`, game)}`;
  }
  const inside = insidePanel(game, subject);
  return html`${gameStrip(game)}${gameHead(game, todayBox(game))}
    ${plainPanel(reply.mine.played ? myTiles(game) : notPlayedYet(game, subject), game)}
    ${halves(gameStandings(game), spreadPanel(game))}
    ${recentPanel(game, subject)}
    ${halves(inside, trendPanel(game, subject, !inside))}
    ${recordsPanel(game)}`;
}

// ---------- Head ----------

function gameStrip(game) {
  return html`<nav class="game-strip" aria-label="Games">${people.games.map((g) => html`<a
    href="#game-${g}" ${g === game && html`aria-current="page"`} aria-label="${GAMES[g].title}"
    data-tip="${GAMES[g].title}">${gameIcon(g, "medium")}</a>`)}</nav>`;
}
function gameHead(game, side) {
  const { title, description } = GAMES[game];
  return pageHead(title, tagline(description), side, gameIcon(game, "large"));
}

// The viewer's result today, or a link to go and get one.
function todayBox(game) {
  const { today, streak } = reply.mine;
  if (today) {
    const place = today.field > 1 ? `${ordinal(today.place)} of ${today.field} so far` : "first to play";
    return html`<p class="today"><small>Today</small><b>${resultScore(today)}</b><small>${place}</small></p>`;
  }
  return html`<p class="today"><a class="play-btn" target="_blank" rel="noopener"
    href="${page.gameLink(GAMES[game].url)}">Play</a>
    <small>${streak > 1 ? `to keep your ${streak}-day streak` : "not played today"}</small></p>`;
}

function myTiles(game) {
  const { mine, others, total, standings } = reply;
  const row = standings.rows.find((r) => isMe(r.player)), ranked = standings.rows.filter((r) => r.rank);
  return tiles([
    ["Your usual", formatScore(game, mine.usual), "everyone else: " + formatScore(game, others.usual)],
    ["Your best", mine.best ? resultScore(mine.best) : "–", mine.best && formatDay(mine.best.day)],
    ["Rivals beaten", percent(row.value),
      row.rank ? `${ordinal(row.rank)} of ${ranked.length} ranked` : "not enough puzzles yet"],
    ["Usual time", duration(mine.time), "everyone else: " + duration(others.time)],
    ["Streak", mine.streak, "longest " + mine.longest],
    ["Played", count(mine.played), `of ${count(total)} in the group`],
  ]);
}
function notPlayedYet(game, subject) {
  const lead = reply.standings.rows.find((r) => r.player === subject);
  return html`<p>You haven't played ${GAMES[game].title} yet. Here's how the group does; the charts
    follow ${coloredName(subject)}${lead && lead.rank && ", who tops the standings"}.</p>`;
}

// ---------- Standings and spread ----------

function gameStandings(game) {
  const cells = (row) => html`${formBars(row.form)}<span class="score">${percent(row.value)}</span>
    <span class="time">${formatScore(game, row.usual)} usual</span>`;
  return standingsPanel(reply.standings, cells, {
    game,
    info: "Ranked by rivals beaten: how often each player beats someone on the same puzzle."
      + (onPhone() ? "" : " The bars are their last seven results."),
  });
}

// The label under a bin, and what it covers in words.
function binText(game, { from, to, lost, more }) {
  if (lost) return ["–", "Not finished"];
  const start = formatScore(game, from), few = hasFewScores(game);
  const short = !few && from >= 10000 ? from / 1000 + "k" : start;
  if (more) return [short + "+", start + " or more"];
  return [short, few ? start : start + "–" + formatScore(game, to)];
}

function spreadPanel(game) {
  const { spread, mine } = reply, played = mine.played > 0;
  const top = Math.max(...spread.flatMap((bin) => [bin.me, bin.all])) || 1;
  const bar = (cls, share) => html`<i class="${cls}" style="height:${share / top * 100}%"></i>`;
  const column = (bin) => {
    const [label, range] = binText(game, bin);
    const you = played && `you ${Math.round(bin.me)}%, `;
    return html`<div data-tip="${range}: ${you}others ${Math.round(bin.all)}%"><span class="pair">
      ${played && bar("mine", bin.me)}${bar("rest", bin.all)}</span><span class="x">${label}</span></div>`;
  };
  const key = [["rest", "Everyone else"]];
  if (played) key.unshift(["mine", coloredName(people.me)]);
  return panel("Spread", html`<div class="histogram">${spread.map(column)}</div>${legend(key)}`, {
    game,
    info: "The share of results at each score" + (GAMES[game].higherWins ? "." : "; lower is better."),
  });
}

// ---------- Recent puzzles ----------

function recentPanel(game, subject) {
  const { rows, footer } = shorten("recent", reply.recent, "puzzle", firstAndMine(7, () => null));
  const whose = isMe(subject) ? "your" : nameOf(subject) + "'s";
  return panel("Recent puzzles", html`<ol class="winners">${rows.map(recentRow)}</ol>`, {
    game, footer, cls: "flush recent",
    info: `Who won each puzzle. On the right, ${whose} score and place.`,
  });
}
// A puzzle: who won, and how the subject did.
function recentRow({ day, players, top, theirs }) {
  const first = theirs && isWin(theirs) && theirs.place === 1 && theirs.field > 1;
  let winner = html`<span class="top">🥇 ${playerLink(top.player)}<b>${resultScore(top)}</b></span>`;
  if (players === 1) winner = html`<span>Only ${playerLink(top.player)} played</span>`;
  else if (!isWin(top)) winner = html`<span>Nobody finished it</span>`;
  const place = theirs && (theirs.field > 1 ? `${ordinal(theirs.place)} of ${theirs.field}` : "alone");
  return html`<li class="${first && "first"}"><span class="when">${formatDay(day)}</span>${winner}
    <span class="theirs">${theirs
      ? html`<b>${resultScore(theirs)}</b><small>${place}</small>`
      : html`<small>didn't play</small>`}</span></li>`;
}

// ---------- Over time ----------

// How many results each point of the line covers.
function smoothing(results) { return results.length > 100 ? 28 : 7; }

function trendPanel(game, subject, wide) {
  const { results, versus } = reply.trend;
  const [average, name] = hasFewScores(game) ? [mean, "average"] : [median, "median"];
  const key = [["mine", coloredName(subject)]];
  if (versus.length) key.push(["versus", coloredName(reply.versus)]);
  const beside = reply.inside && reply.inside.kind === "rounds" && innerWidth > 760;
  const height = beside ? 330 : onPhone() ? 240 : 210;
  const body = results.length < 3 ? html`<p>Needs three results.</p>`
    : html`${chart(height, (w, h) => drawTrend(game, average, w, h))}${legend(key)}`;
  return panel("Over time", body, {
    game, cls: wide && "wide",
    info: `Better is up. Lines are the ${name} of the last ${smoothing(results)} results.`,
    tools: playerDropdown("versus", "Compare with", state.versus, reply.compare, "Compare with…"),
  });
}

// The scores a trend covers, the worst twentieth left off the chart's end.
function trendRange(game, results) {
  const scores = results.map((r) => r.score).sort((a, b) => a - b);
  const strays = scores.length < 20 ? 0 : Math.ceil(scores.length / 20), higher = GAMES[game].higherWins;
  const low = scores[higher ? strays : 0], high = scores[scores.length - 1 - (higher ? 0 : strays)];
  return [low, low === high ? low + 1 : high];
}

function drawTrend(game, average, width, height) {
  const { results, versus } = reply.trend, to = reply.last, window = smoothing(results);
  const [low, high] = trendRange(game, [...results, ...versus]);
  const from = Math.min(to - 1, results[0].day, versus.length ? versus[0].day : to);
  const left = 50;
  const x = (day) => left + (day - from) / (to - from) * (width - left - 8);
  const y = (score) => {
    const t = clamp((score - low) / (high - low), 0, 1);
    return 10 + (GAMES[game].higherWins ? 1 - t : t) * (height - 40);
  };
  const line = (rs, cls) => html`<path class="ink ${cls}" d="${linePath(rs.map((r, i) => {
    const latest = rs.slice(Math.max(0, i - window + 1), i + 1);
    return [x(r.day), y(average(latest.map((other) => other.score)))];
  }))}"/>`;
  const dot = (r, cls, radius, tip) => html`<circle class="${cls}" cx="${x(r.day)}" cy="${y(r.score)}"
    r="${radius}" ${tip && html`data-tip="${tip}"`}/>`;
  const tip = (r) => `${formatDay(r.day)}: ${resultScore(r)}`
    + (r.time == null ? "" : " in " + duration(r.time));
  const ruled = (score) => gridLine(left, width, y(score), formatScore(game, score));
  return html`${[low, (low + high) / 2, high].map(ruled)}
    ${dayLabels(x, width, height, from, to)}
    ${results.map((r) => dot(r, "dot", results.length > 100 ? 2.5 : 3.5))}
    ${versus.length > 0 && line(versus, "versus")}${line(results, "mine")}
    ${results.map((r) => dot(r, "hit", 10, tip(r)))}`;
}

// ---------- Inside the game ----------

// What happened inside the game, by the `kind` of panel its [stats] config
// asks for (src/stats/panel.py): each gives its body and its (i).
const PANELS = { split: splitBody, rounds: roundsBody };

function insidePanel(game, subject) {
  const { inside } = reply;
  if (!inside) return null;
  const [body, info] = PANELS[inside.kind](inside, subject);
  return panel(inside.title, body, { game, info, note: plural(inside.results, "result") });
}

function splitBody({ parts, mine, rest }, subject) {
  // A color of the game's own, or the name of one of the page's shades.
  const colored = parts.map(({ label, color }) => ({
    label, cls: color.startsWith("#") ? "" : color, color: color.startsWith("#") ? color : null,
  }));
  const bar = (whose, shares) => html`<p class="split-name">${whose}</p>
    <div class="split">${colored.map(({ label, cls, color }, i) => shares[i] > 0 && html`<i class="${cls}"
      style="flex:${shares[i]};${color && "--c:" + color}" data-tip="${label}: ${Math.round(shares[i])}%">
      ${shares[i] >= 12 && Math.round(shares[i]) + "%"}</i>`)}</div>`;
  const key = legend(colored.map(({ label, cls, color }) => [cls, label, color]));
  return [html`${bar(coloredName(subject), mine)}${bar("Everyone else", rest)}${key}`];
}

function roundsBody({ rounds }, subject) {
  const row = ({ name, me, all }) => html`<div data-tip="${nameOf(subject)} ${me}%, everyone else ${all}%">
    <span>${name}</span>
    <span class="track"><b style="left:${all}%"></b><b class="mine" style="left:${me}%"></b></span>
    <b>${me}%</b>
    <small class="${me > all ? "up" : me < all && "down"}">
      ${me === all ? "even" : signed(me - all)}</small></div>`;
  return [
    html`<div class="rounds">${rounds.map(row)}</div>`,
    `Filled is ${nameInSentence(subject)}, open is everyone else. Best against them first.`,
  ];
}

// ---------- Records ----------

function recordsPanel(game) {
  const { records, toughest } = reply;
  if (!records.length && !toughest) return null;
  const fact = (title, value, line) => html`<div><div><small>${title}</small><b>${value}</b>
    <span>${line}</span></div></div>`;
  const when = (r) => {
    if (r.day == null) return `, over ${count(r.met)} meetings`;
    return r.live ? ", still going" : ", " + formatDay(r.day);
  };
  const best = toughest && (isWin(toughest.best)
    ? html`best was ${resultScore(toughest.best)} by ${coloredInSentence(toughest.best.player)}`
    : "nobody finished it");
  return panel("Group records", html`<div class="facts narrow">
    ${records.map((r) => fact(RECORDS[r.kind].title, recordValue(r, game),
      html`${playerLink(r.player)}${when(r)}`))}
    ${toughest && fact("Toughest puzzle", formatDay(toughest.day),
      html`${toughest.players} played; ${best}`)}</div>`, { game });
}
