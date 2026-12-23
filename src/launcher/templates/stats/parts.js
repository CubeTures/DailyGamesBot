// The pieces the pages are built from. Anything with data-tip shows it when
// pointed at; a control with data-set changes that key of `state` (main.js).

function gameIcon(game, size) {
  const { icon, title } = GAMES[game];
  return icon
    ? html`<img class="icon ${size}" src="${icon}" alt="">`
    : html`<span class="icon ${size} mono" aria-hidden="true">${title.charAt(0)}</span>`;
}

function infoButton(text) {
  return html`<button type="button" class="info" aria-label="What is this?" data-tip="${text}">i</button>`;
}

// A titled box. `options`: `game` to tint it, `info` behind an (i), a `note`
// or `tools` at the right of its head, a `footer` below the body, and `cls`:
// "flush" for lists that reach its edges, "wide" for a row of its own.
function panel(title, body, options = {}) {
  const { game, info, note, tools, footer, cls } = options;
  return html`<section class="board panel ${cls}" data-game="${game}">
    <div class="board-head">
      <h3>${title}${info && infoButton(info)}</h3>
      ${note && html`<span class="count">${note}</span>`}${tools}
    </div>
    <div class="panel-body">${body}</div>${footer}
  </section>`;
}
// The same without a head.
function plainPanel(body, game) {
  return html`<section class="board panel" data-game="${game}"><div class="panel-body">${body}</div></section>`;
}
function halves(...panels) { return html`<div class="halves">${panels}</div>`; }

function pageHead(title, details, side, before) {
  return html`<header class="page-head">
    ${before}<div><h1>${title}</h1>${details}</div>
    ${side && html`<div class="controls">${side}</div>`}
  </header>`;
}
function tagline(text) { return html`<p class="tagline">${text}</p>`; }

// ---------- Controls ----------

// One of a few options, as [value, label] pairs.
function segmented(key, label, options) {
  return html`<div class="segmented" role="group" aria-label="${label}">
    ${options.map(([value, text]) => html`<button type="button"
      data-set="${key}" data-value="${value}" aria-pressed="${state[key] === value}">${text}</button>`)}
  </div>`;
}

function dropdown(key, label, value, options) {
  return html`<select class="control" id="pick-${key}" data-set="${key}" aria-label="${label}">
    ${options.map(([option, text]) => html`<option
      value="${option}" ${option === value && html`selected`}>${text}</option>`)}
  </select>`;
}
function playerDropdown(key, label, value, ids, none) {
  const options = ids.slice().sort(byName).map((id) => [id, nameOf(id)]);
  return dropdown(key, label, value, none ? [["", none], ...options] : options);
}

// Steps back through periods or months, `most` at the furthest.
function stepper(key, unit, back, most) {
  const step = (to, allowed, label, sign) => html`<button type="button" class="control"
    data-set="${key}" data-value="${to}" aria-label="${label} ${unit}"
    ${!allowed && html`disabled`}>${sign}</button>`;
  return html`<span class="stepper">
    ${step(back + 1, back < most, "Previous", "‹")}${step(back - 1, back > 0, "Next", "›")}
  </span>`;
}

// ---------- Long lists ----------

// A long list shows only the rows `keep` picks until it's opened: {rows,
// footer}, the footer being the button that opens it, if any are left out.
// `what` is what the rows are.
function shorten(key, all, what, keep) {
  const kept = all.filter(keep), open = state.open === key;
  if (kept.length === all.length) return { rows: all, footer: null };
  const footer = html`<div class="see-all-bar"><button type="button" class="see-all"
    data-set="open" data-value="${key}" aria-expanded="${open}">
    ${open ? "Show fewer" : "See all " + plural(all.length, what)}</button></div>`;
  return { rows: open ? all : kept, footer };
}
// For shorten(): the first `n` and the viewer's own, or all if that would
// save only a row or two.
function firstAndMine(n, playerOf) {
  return (row, i, all) => all.length <= n + 2 || i < n || isMe(playerOf(row));
}

// The standings of a group or game, as a panel. `cells` draws what follows
// a row's name; the server marks those `near` the top or the viewer.
function standingsPanel(table, cells, options) {
  const all = table.rows, ranked = all.filter((r) => r.rank).length;
  const { rows, footer } = shorten("standings", all, "player", (r) => r.near);
  const firstUnranked = ranked && rows.find((r) => !r.rank);
  const tooFew = `Too few meetings to rank: under ${table.least} shared puzzles, or too few rivals`;
  const divider = (row, i) => {
    if (row === firstUnranked) return html`<li class="unranked">Unranked${infoButton(tooFew)}</li>`;
    const skipped = i > 0 && all[all.indexOf(row) - 1] !== rows[i - 1];
    return skipped && html`<li class="gap" aria-hidden="true">⋯</li>`;
  };
  const list = html`<ol class="ranks standings">${rows.map((row, i) => html`${divider(row, i)}
    <li class="${whoClass(row.player)}">
      <a class="row" data-line="${row.player}" href="#player-${row.player}">
        <span class="rank medal">${row.rank && (ranked > 1 ? medalOrRank(row.rank) : row.rank)}</span>
        <span class="name">${nameOf(row.player)}</span>${cells(row)}
      </a>
    </li>`)}</ol>`;
  return panel("Standings", list, { cls: "flush", footer, ...options });
}

// ---------- Small charts ----------

// Headline numbers, as [label, value, detail].
function tiles(items) {
  return html`<dl class="tiles">${items.map(([label, value, detail]) => html`<div>
    <dt>${label}</dt><dd>${value}</dd><small>${detail}</small></div>`)}</dl>`;
}

// Recent results as bars: how good each was by the player's own standards.
function formBars(results) {
  const height = (r) => (isWin(r) ? 18 + r.percent * 0.82 : 12);
  return html`<span class="form" role="img" aria-label="Last ${results.length} results">
    ${results.map((r) => html`<i class="${!isWin(r) && "lost"}" style="height:${height(r)}%"
      data-tip="${formatDay(r.day)}: ${resultScore(r)}"></i>`)}</span>`;
}

// The latest meetings as dots. Each is 1 won, 0.5 tied or 0 lost.
function meetingDots(meetings) {
  const words = meetings.map((got) => (got === 1 ? "won" : got ? "tied" : "lost"));
  return html`<span class="dots" role="img" aria-label="Last meetings: ${words.join(", ")}">
    ${words.map((word) => html`<i class="${word}"></i>`)}</span>`;
}

// A record as a bar split into won, tied and lost.
function recordBar({ won, drawn, lost }) {
  const part = (cls, n) => n > 0 && html`<i class="${cls}" style="flex:${n}"></i>`;
  return html`<span class="record-bar" role="img"
    aria-label="${won} won, ${drawn} tied, ${lost} lost">
    ${part("won", won)}${part("tied", drawn)}${part("lost", lost)}</span>`;
}

function shareBar(share) {
  if (share == null) return html`<span class="share-bar none">too few</span>`;
  return html`<span class="share-bar"><i style="--v:${share / 100}"></i><b>${share}%</b></span>`;
}

// What a chart's colors mean, as [class, label, color].
function legend(items) {
  return html`<p class="note legend">${items.map(([cls, label, color]) => html`<span
    class="${cls}" style="${color && "--c:" + color}">${label}</span>`)}</p>`;
}

// ---------- Records ----------

// A game's group records, by the `kind` the server gives (src/stats/records.py).
const RECORDS = {
  best: { title: "Best score", value: (v, game) => formatScore(game, v.score) },
  fastest: { title: "Fastest", value: (v) => duration(v.time) },
  streak: { title: "Longest streak", value: (v) => plural(v.days, "day") },
  champion: { title: "Champion", value: (v) => v.share + "% beaten" },
};
function recordValue(record, game) { return RECORDS[record.kind].value(record.value, game); }
