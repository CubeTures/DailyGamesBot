// The stats pages: #group, #player-<Discord ID> and #game-<name>. The server
// does the maths (src/stats/) on the people picked here; this draws it.
(function () {
  var GAMES = JSON.parse(document.getElementById("games").textContent);
  var DAY_MS = 864e5;
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var view = document.getElementById("view"), nav = document.getElementById("nav");
  var tipBox = document.getElementById("tip"), picker = document.getElementById("picker");
  var token = rememberToken();
  var zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";

  // Who can be picked, from /api/stats/people: {me, primary, servers, names,
  // games (most played first), favourite}. The viewer's ID.
  var people, ME;
  var servers = [];
  // The picked servers, whole, and people from others: {guilds, people}. IDs
  // of servers, not their members, so whoever joins one later is included.
  var pick;
  // The reply for the page showing, what the server was asked for it, and the
  // route it belongs to.
  var data = null, here = null, asked = 0;
  var state = {
    // What the server is asked for.
    period: "month", back: 0, by: "share", matrix: "", versus: "",
    // What only changes the drawing.
    open: "", sort: "played", month: 0, day: null, rival: null
  };
  var FETCHED = ["period", "back", "by", "matrix", "versus"];
  var TINTS = {};
  // Puts focus back on a control once the page is drawn again.
  var refocus = null;

  // Phones get fewer columns and lines, not smaller ones.
  function small() { return innerWidth <= 600; }

  // As in app.js: the server fills the token in; drop it from the URL.
  function rememberToken() {
    var value = document.querySelector('meta[name="dgb-token"]').content;
    var params = new URLSearchParams(location.search);
    if (params.has("token")) {
      params.delete("token");
      var query = params.toString();
      history.replaceState({}, "", location.pathname + (query ? "?" + query : "") + location.hash);
    }
    return value;
  }

  // ---------- Text ----------

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function map(xs, f) { return xs.map(f).join(""); }
  function scale(game) { return data.scales[game] || { lo: 0, top: 1, step: 1 }; }
  function few(game) { var s = scale(game); return s.top - s.lo <= 12; }
  // A score of `game`, or an average of some.
  function num(game, n) {
    if (n == null) return "–";
    if (game === "minutecryptic") return n === 0 ? "par" : (n > 0 ? "+" : "−") + Math.abs(Math.round(n * 10) / 10);
    var s = scale(game), v = s.step < 1 || s.top <= 10 ? Math.round(n * 10) / 10 : Math.round(n);
    return (v < 0 ? "−" + Math.abs(v) : v.toLocaleString("en-US")) + (game === "fermi" ? "×" : "");
  }
  function won(r) { return !r.lost && r.score != null; }
  // A loss is "–", as on the launcher.
  function score(r) { return won(r) ? num(r.game, r.score) : "–"; }
  function time(s) { return s == null ? "–" : formatTime(s); }
  // Days in a reply count from its `first`.
  function utc(d) { return new Date(Date.parse(data.first) + d * DAY_MS); }
  function date(d) {
    if (d === data.today) return "Today";
    var year = utc(d).getUTCFullYear() === utc(data.today).getUTCFullYear() ? undefined : "numeric";
    return utc(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: year, timeZone: "UTC" });
  }
  function range(from, to) { return from === to ? date(from) : date(from) + " – " + date(to); }
  function plain(i) { return i === ME ? "You" : playerName(i, people.names[i]); }
  function name(i) { return esc(plain(i)); }
  function whom(i) { return i === ME ? "you" : name(i); }
  // A name as shown on the page: blue for the viewer, red for the primary
  // server's players where there are others to tell them from.
  function nameClass(i) { return i === ME ? "is-me" : marked(i) ? "prim" : ""; }
  function span(cls, s) { return cls ? '<span class="' + cls + '">' + s + "</span>" : s; }
  function tagged(i) { return span(nameClass(i), name(i)); }
  // The same, mid-sentence.
  function mention(i) { return span(nameClass(i), whom(i)); }
  // For a row about one player, as on the launcher's scoreboard.
  function rowClass(i) { return i === ME ? "me" : marked(i) ? "primary" : ""; }
  function ordinal(n) { var t = n % 100; return n + (t > 10 && t < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"); }
  function plural(n, w) { return count(n) + " " + w + (n === 1 ? "" : "s"); }
  function count(n) { return n.toLocaleString("en-US"); }
  function record(t) { return count(t.won) + "–" + count(t.lost); }
  function signed(n) { return (n > 0 ? "+" : "−") + Math.abs(n); }
  function title(game) { return esc(GAMES[game].title); }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function median(xs) {
    var s = xs.slice().sort(function (a, b) { return a - b; }), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function mean(xs) { return xs.reduce(function (a, b) { return a + b; }, 0) / xs.length; }

  // ---------- Pieces ----------

  function tip(t) { return ' data-tip="' + t.replace(/"/g, "&quot;") + '"'; }
  function tint(game) { return TINTS[game] ? ' style="--tint:' + TINTS[game] + '"' : ""; }
  function icon(game, size) {
    var g = GAMES[game], cls = "icon " + (size || "small");
    return g.icon ? '<img class="' + cls + '" src="' + g.icon + '" alt="">' : '<span class="' + cls + ' mono" aria-hidden="true">' + esc(g.title.charAt(0)) + "</span>";
  }
  function who(i, cls) { return '<a class="who ' + (cls || "") + " " + nameClass(i) + '" href="#player-' + i + '">' + name(i) + "</a>"; }
  function info(t) { return '<button type="button" class="info" aria-label="What is this?"' + tip(t) + ">i</button>"; }
  function panel(heading, body, o) {
    o = o || {};
    return '<section class="board panel ' + (o.cls || "") + '"' + (o.game ? tint(o.game) : "") + '><div class="board-head"><h3>' + heading + (o.info ? info(o.info) : "") + "</h3>" + (o.note ? '<span class="count">' + o.note + "</span>" : "") + (o.tools || "") + '</div><div class="panel-body">' + body + "</div></section>";
  }
  function seg(key, options, label) {
    return '<div class="seg" role="group" aria-label="' + label + '">' + map(options, function (o) { return '<button type="button" data-set="' + key + '" data-value="' + o[0] + '" aria-pressed="' + (String(state[key]) === o[0]) + '">' + o[1] + "</button>"; }) + "</div>";
  }
  function select(key, value, options, label) {
    return '<select id="pick-' + key + '" data-set="' + key + '" aria-label="' + label + '">' + map(options, function (o) { return '<option value="' + o[0] + '"' + (String(value) === String(o[0]) ? " selected" : "") + ">" + o[1] + "</option>"; }) + "</select>";
  }
  function arrows(key, back, most, label) {
    return '<span class="arrows"><button type="button" data-set="' + key + '" data-value="' + (back + 1) + '"' + (back >= most ? " disabled" : "") + ' aria-label="Previous ' + label + '">‹</button><button type="button" data-set="' + key + '" data-value="' + (back - 1) + '"' + (back <= 0 ? " disabled" : "") + ' aria-label="Next ' + label + '">›</button></span>';
  }
  function tiles(items) {
    return '<dl class="tiles">' + map(items, function (t) { return "<div><dt>" + t[0] + "</dt><dd>" + t[1] + "</dd><small>" + (t[2] || "") + "</small></div>"; }) + "</dl>";
  }
  // Recent results as bars: how good each was by the player's own standards.
  function form(rs) {
    return '<span class="form" role="img" aria-label="Last ' + rs.length + ' results">' + map(rs, function (r) {
      return '<i class="' + (won(r) ? "" : "lost") + '" style="height:' + (won(r) ? 18 + r.percent * 0.82 : 12) + '%"' + tip(date(r.day) + ": " + score(r)) + "></i>";
    }) + "</span>";
  }
  function pips(last) {
    return '<span class="pips" role="img" aria-label="Last meetings: ' + last.map(function (g) { return g === 1 ? "won" : g ? "tied" : "lost"; }).join(", ") + '">' + map(last, function (g) { return '<i class="' + (g === 1 ? "w" : g ? "d" : "l") + '"></i>'; }) + "</span>";
  }
  function wdl(t) {
    function part(c, n) { return n ? '<i class="' + c + '" style="flex:' + n + '"></i>' : ""; }
    return '<span class="wdl" role="img" aria-label="' + t.won + " won, " + t.drawn + " tied, " + t.lost + ' lost">' + part("w", t.won) + part("d", t.drawn) + part("l", t.lost) + "</span>";
  }
  function shareBar(v) { return v == null ? '<span class="sharebar none">too few</span>' : '<span class="sharebar"><i style="--v:' + v / 100 + '"></i><b>' + v + "%</b></span>"; }
  function medal(rank, of) { return rank && rank < 4 && of > 1 ? ["🥇", "🥈", "🥉"][rank - 1] : rank || ""; }
  // Long lists show the first few and the viewer, until opened.
  function shorten(key, rows, n, player) {
    if (state.open === key || rows.length <= n + 2) return rows;
    return rows.filter(function (r, i) { return i < n || player(r) === ME; });
  }
  function more(key, rows, n, what) {
    if (rows.length <= n + 2) return "";
    var open = state.open === key;
    return '<button type="button" class="showall" data-set="open" data-value="' + key + '" aria-expanded="' + open + '">' + (open ? "Show fewer" : "Show all " + plural(rows.length, what || "player")) + "</button>";
  }
  // The top of the table, and the viewer with whoever is just above and below.
  function nearby(key, rows, n) {
    if (state.open === key || rows.length <= n + 2) return rows;
    var mine = rows.findIndex(function (r) { return r.player === ME; });
    return rows.filter(function (r, i) { return i < n || (mine >= n && (i === mine || (rows[mine].rank && r.rank && Math.abs(i - mine) === 1))); });
  }
  function ranking(key, table, n, cells) {
    var rows = table.rows, rated = rows.filter(function (r) { return r.rank; }).length, last = -1, cut = false;
    return '<ol class="ranks standing">' + map(nearby(key, rows, n), function (r) {
      var i = rows.indexOf(r), gap = i > last + 1, head = "";
      last = i;
      if (!r.rank && rated && !cut) { cut = true; head = '<li class="cut">Unranked' + info("Too few meetings to rank: under " + table.least + " shared puzzles, or too few rivals") + "</li>"; }
      else if (gap) head = '<li class="gap" aria-hidden="true">⋯</li>';
      return head + '<li class="' + rowClass(r.player) + '"><a class="row" data-line="' + r.player + '" href="#player-' + r.player + '"><span class="rank medal">' + medal(r.rank, rated) + '</span><span class="name">' + name(r.player) + "</span>" + cells(r) + "</a></li>";
    }) + "</ol>" + more(key, rows, n);
  }

  // SVG charts are drawn after the page is, at their real width.
  var charts = [];
  function chart(height, draw) { charts.push(draw); return '<svg class="chart" height="' + height + '" data-chart="' + (charts.length - 1) + '"></svg>'; }
  function drawCharts() {
    view.querySelectorAll("[data-chart]").forEach(function (svg) { svg.innerHTML = charts[svg.dataset.chart](svg.clientWidth, svg.height.baseVal.value); });
  }
  // A name cut to fit, as measured: 16 letters can be 60 or 200 pixels.
  var pen = document.createElement("canvas").getContext("2d");
  function wide(s) { pen.font = "700 12px " + getComputedStyle(document.body).fontFamily; return pen.measureText(s).width; }
  function fit(s, px) { if (wide(s) <= px) return s; while (s && wide(s + "…") > px) s = s.slice(0, -1); return s + "…"; }
  function path(ps) { return ps.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(""); }
  function text(x, y, anchor, s) { return '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '">' + s + "</text>"; }
  function days(x, h, w, from) {
    var last = data.last;
    var at = w < 460 ? [from, last] : [from, Math.round(from + (last - from) / 3), Math.round(from + (last - from) * 2 / 3), last];
    return map(at, function (d) { return text(x(d), h - 4, d === last ? "end" : d === from ? "start" : "middle", date(d)); });
  }

  // ---------- People ----------

  function serverName(s) { return s.name || "Server …" + s.id.slice(-4); }
  function primary() { return servers.find(function (s) { return s.id === people.primary; }); }
  function others(s) { return s.members.filter(function (id) { return id !== ME; }); }
  // The viewer and everyone the saved pick stands for, as a set.
  function picked() {
    var on = new Set([ME].concat(pick.people));
    servers.forEach(function (s) { if (pick.guilds.indexOf(s.id) >= 0) s.members.forEach(function (id) { on.add(id); }); });
    return on;
  }
  function known() { var all = new Set([ME]); servers.forEach(function (s) { s.members.forEach(function (id) { all.add(id); }); }); return all; }
  // The server picked with nobody else, if the pick is one.
  function wholeServer() {
    var on = picked();
    return servers.find(function (s) { return others(s).length === on.size - 1 && others(s).every(function (id) { return on.has(id); }); });
  }
  function crowdName() {
    var s = wholeServer(), n = picked().size;
    return s ? serverName(s) : n === 1 ? "Just you" : n === known().size ? "All your servers" : count(n) + " people";
  }
  // Worth marking only beside people from elsewhere.
  function marked(id) {
    var p = primary();
    if (!p || id === ME || p.members.indexOf(id) < 0) return false;
    var listed = Array.from(picked()).concat(data && data.player ? [data.player] : []);
    return listed.some(function (x) { return p.members.indexOf(x) < 0; });
  }

  // What was saved, less what the viewer no longer shares; the primary server
  // if nothing was.
  function loadPick() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem("stats_pick")); } catch (e) { /* as if unsaved */ }
    if (!saved || !Array.isArray(saved.guilds) || !Array.isArray(saved.people)) {
      var home = primary() || servers[0];
      return { guilds: home ? [home.id] : [], people: [] };
    }
    var all = known();
    return {
      guilds: saved.guilds.filter(function (g) { return servers.some(function (s) { return s.id === g; }); }),
      people: saved.people.filter(function (id) { return id !== ME && all.has(id); })
    };
  }
  // Saves the people in `on`. A server stays (or, if `chosen`, becomes) a
  // whole one while all its members are in it.
  function repick(on, chosen) {
    var whole = servers.filter(function (s) {
      return (pick.guilds.indexOf(s.id) >= 0 || chosen.indexOf(s.id) >= 0) && others(s).every(function (id) { return on.has(id); });
    });
    var covered = new Set([ME]);
    whole.forEach(function (s) { s.members.forEach(function (id) { covered.add(id); }); });
    pick = {
      guilds: whole.map(function (s) { return s.id; }),
      people: Array.from(on).filter(function (id) { return !covered.has(id); })
    };
    try { localStorage.setItem("stats_pick", JSON.stringify(pick)); } catch (e) { /* forgotten on reload */ }
    syncPicker();
    load();
  }

  function buildPicker() {
    picker.hidden = !servers.length;
    picker.innerHTML = '<button type="button" class="pick-open" aria-expanded="false" aria-controls="pick-menu"><span></span> <small>▾</small></button><div id="pick-menu" class="pick-menu" hidden>'
      + '<div class="pick-top"><input type="search" placeholder="Find someone" aria-label="Find someone"><button type="button" data-pick="all">Everyone</button></div><div class="pick-list">'
      + map(servers, function (s, i) {
        var folk = others(s).sort(function (a, b) { return plain(a).localeCompare(plain(b)); });
        return '<section class="pick-server" data-server="' + i + '"><div class="pick-head"><label><input type="checkbox" data-whole="' + i + '"><b>' + esc(serverName(s)) + "</b>" + (s === primary() ? '<span class="pill">Primary</span>' : "") + '</label><button type="button" data-pick="' + i + '" aria-label="Only ' + esc(serverName(s)) + '">Only</button><button type="button" class="pick-fold" aria-expanded="' + (i === 0) + '" aria-label="People in ' + esc(serverName(s)) + '"><small></small> <i>▾</i></button></div><div class="pick-folk"' + (i ? " hidden" : "") + ">"
          + map(folk, function (id) { return '<label><input type="checkbox" data-person="' + id + '"><span>' + name(id) + "</span></label>"; }) + "</div></section>";
      }) + '</div><p class="note">You\'re always included.</p></div>';
    syncPicker();
  }
  function syncPicker() {
    if (picker.hidden) return;
    var on = picked();
    picker.querySelector(".pick-open span").textContent = crowdName();
    picker.querySelectorAll("[data-person]").forEach(function (b) { b.checked = on.has(b.dataset.person); });
    picker.querySelectorAll("[data-whole]").forEach(function (b) {
      var s = servers[b.dataset.whole], all = others(s), n = all.filter(function (id) { return on.has(id); }).length;
      b.checked = all.length ? n === all.length : pick.guilds.indexOf(s.id) >= 0;
      b.indeterminate = n > 0 && n < all.length;
      b.closest(".pick-server").querySelector(".pick-fold small").textContent = n + "/" + all.length;
    });
  }
  function openPicker(open) {
    var menu = picker.querySelector(".pick-menu");
    if (!menu) return;
    menu.hidden = !open;
    picker.querySelector(".pick-open").setAttribute("aria-expanded", open);
  }
  picker.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.classList.contains("pick-open")) openPicker(b.getAttribute("aria-expanded") !== "true");
    else if (b.classList.contains("pick-fold")) { var open = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", open); b.closest(".pick-server").querySelector(".pick-folk").hidden = !open; }
    else {
      var chosen = b.dataset.pick === "all" ? servers : [servers[b.dataset.pick]];
      var on = new Set([ME]);
      chosen.forEach(function (s) { s.members.forEach(function (id) { on.add(id); }); });
      pick = { guilds: [], people: [] };
      repick(on, chosen.map(function (s) { return s.id; }));
    }
  });
  picker.addEventListener("change", function (e) {
    var d = e.target.dataset, server = d.whole && servers[d.whole];
    var ids = d.person ? [d.person] : server ? others(server) : null;
    if (!ids) return;
    var on = picked();
    ids.forEach(function (id) { if (e.target.checked) on.add(id); else on.delete(id); });
    // Ticking the last of a server picks the server.
    var chosen = !e.target.checked ? [] : server ? [server.id]
      : servers.filter(function (s) { return s.members.indexOf(d.person) >= 0; }).map(function (s) { return s.id; });
    if (server && !e.target.checked) pick.guilds = pick.guilds.filter(function (g) { return g !== server.id; });
    repick(on, chosen);
  });
  picker.addEventListener("input", function (e) {
    if (e.target.type !== "search") return;
    var q = e.target.value.trim().toLowerCase();
    picker.querySelectorAll(".pick-server").forEach(function (s) {
      var hits = 0;
      s.querySelectorAll(".pick-folk label").forEach(function (l) { var hit = l.textContent.toLowerCase().indexOf(q) >= 0; l.hidden = !hit; if (hit) hits++; });
      s.hidden = q && !hits;
      s.querySelector(".pick-folk").hidden = q ? false : s.querySelector(".pick-fold").getAttribute("aria-expanded") !== "true";
    });
  });
  document.addEventListener("pointerdown", function (e) { if (!picker.contains(e.target)) openPicker(false); });
  document.addEventListener("keydown", function (e) {
    var menu = picker.querySelector(".pick-menu");
    if (e.key === "Escape" && menu && !menu.hidden) { openPicker(false); picker.querySelector(".pick-open").focus(); }
  });

  // ---------- Group ----------

  var MEASURES = {
    share: "How often you beat someone who finished the same puzzle. 50% is even. Each point covers the four weeks before it.",
    elo: "A running score that starts at 1000. Beating someone rated above you earns more than beating someone below."
  };
  function award(a) {
    var line, what, day = a.result ? a.result.day : a.day;
    if (a.kind === "best") { what = "Best result"; line = score(a.result) + ", better than " + a.percent + "% of all results"; }
    else if (a.kind === "improved") { what = "Most improved"; line = "Results up " + a.points + " points on " + (a.player === ME ? "your" : "their") + " previous four weeks"; }
    else if (a.kind === "upset") { what = "Biggest upset"; line = "Beat " + mention(a.other.player) + " " + score(a.result) + " to " + score(a.other); }
    else if (a.kind === "photo") { what = "Photo finish"; line = "Same score as " + mention(a.other) + ", " + plural(a.seconds, "second") + " faster"; }
    else if (a.kind === "allrounder") { what = "All-rounder"; line = "Played " + a.games + " different games"; }
    else { what = "Fullest puzzle"; line = a.players + " of you played; " + mention(a.winner) + " won"; }
    var mark = a.game ? '<a href="#game-' + a.game + '" aria-label="' + title(a.game) + '">' + icon(a.game, "mid") + "</a>" : '<span class="icon mid seal" aria-hidden="true">' + (a.kind === "allrounder" ? "◎" : "▲") + "</span>";
    return "<div>" + mark + "<span><small>" + what + (day == null ? "" : " · " + date(day)) + "</small><b>" + (a.player == null ? title(a.game) : who(a.player)) + "</b><span>" + line + "</span></span></div>";
  }
  function rankChart() {
    var c = data.chart, to = data.period.to, elo = state.by === "elo";
    if (!c.ranked) return '<p class="quiet">Nobody has enough meetings yet.</p>';
    var lines = c.lines.filter(function (l) { return (!small() || l.index < 4 || l.player === ME) && l.points.length > 1; });
    if (!lines.length) return '<p class="quiet">Not enough history before this date.</p>';
    var rows = data.standings.rows.length;
    return chart(innerWidth <= 760 ? 300 : clamp(rows * 35 - 60, 280, 440), function (w, h) {
      var all = [].concat.apply([], lines.map(function (l) { return l.points.map(function (p) { return p[1]; }); }));
      var step = elo ? 50 : 20, lo = Math.floor(Math.min.apply(null, all) / step) * step, hi = Math.ceil(Math.max.apply(null, all) / step) * step;
      if (lo === hi) hi = lo + step;
      var room = Math.min(w < 460 ? 90 : 116, Math.max.apply(null, lines.map(function (l) { return wide(plain(l.player)); }))) + 1, right = 14 + room, left = elo ? 40 : 38;
      function x(d) { return left + (d - c.start) / Math.max(1, to - c.start) * (w - left - right); }
      function y(v) { return 8 + (hi - v) / (hi - lo) * (h - 38); }
      var ends = lines.map(function (l) { return { l: l, y: y(l.points[l.points.length - 1][1]) }; }).sort(function (a, b) { return a.y - b.y; });
      ends.forEach(function (e, i) { e.at = i ? Math.max(e.y, ends[i - 1].at + 17) : e.y; });
      for (var i = ends.length - 1; i >= 0; i--) ends[i].at = Math.min(ends[i].at, h - 32 - (ends.length - 1 - i) * 17);
      var ticks = []; for (var t = lo; t <= hi; t += step) ticks.push(t);
      return map(ticks, function (t) { return '<line class="grid' + (t === (elo ? 1000 : 50) ? " even" : "") + '" x1="' + left + '" x2="' + (w - right) + '" y1="' + y(t) + '" y2="' + y(t) + '"/>' + text(left - 8, y(t) + 4, "end", t + (elo ? "" : "%")); })
        + text(x(c.start), h - 4, "start", date(c.start)) + text(x(to), h - 4, "end", date(to))
        + map(ends.sort(function (a, b) { return (a.l.player === ME) - (b.l.player === ME); }), function (e) {
          var id = e.l.player, ps = e.l.points.map(function (p) { return [x(p[0]), y(p[1])]; }), end = ps[ps.length - 1], v = Math.round(e.l.points[e.l.points.length - 1][1]);
          return '<g class="line' + (id === ME ? " me" : marked(id) ? " primary" : "") + '" data-line="' + id + '"' + tip(name(id) + ": " + v + (elo ? "" : "%")) + '><path class="hitline" d="' + path(ps) + '"/><path class="ink" d="' + path(ps) + '"/><path class="lead" d="' + path([end, [w - right + 8, e.at]]) + '"/>' + text(w - right + 12, e.at + 4, "start", esc(fit(plain(id), room))) + "</g>";
        });
    });
  }
  function turnout() {
    var t = data.turnout, to = t.to, from = small() ? Math.max(t.from, to - 13) : t.from, cols = [], most = 1;
    for (var d = from; d <= to; d++) cols.push(d);
    var rows = t.rows.map(function (r) {
      var n = 0;
      cols.forEach(function (d) { var x = r.days[d] || 0; n += x; most = Math.max(most, x); });
      return { p: r.player, per: r.days, n: n };
    }).filter(function (r) { return r.n; }).sort(function (a, b) { return b.n - a.n; });
    var shown = shorten("turnout", rows, 12, function (r) { return r.p; });
    return '<div class="scroll"><table class="turnout"><thead><tr><th></th>' + map(cols, function (d) { return "<th>" + (utc(d).getUTCDay() === 1 ? "<span>" + date(d) + "</span>" : "") + "</th>"; }) + "<th></th></tr></thead><tbody>"
      + map(shown, function (r) { return '<tr class="' + rowClass(r.p) + '"><th>' + who(r.p) + "</th>" + map(cols, function (d) { var n = r.per[d] || 0; return "<td" + tip(name(r.p) + ", " + date(d) + ": " + plural(n, "game")) + '><i style="--v:' + (n ? 22 + n / most * 78 : 0) + '%"></i></td>'; }) + '<td class="total">' + count(r.n) + "</td></tr>"; }) + "</tbody></table></div>" + more("turnout", rows, 12);
  }
  function champions() {
    var held = data.champions.filter(function (c) { return c.top; }), open = data.champions.filter(function (c) { return !c.top; });
    return (held.length ? '<div class="champs">' + map(shorten("champs", held, 9, function (c) { return c.top.player; }), function (c) {
      return '<a href="#game-' + c.game + '"' + tint(c.game) + ">" + icon(c.game, "mid") + "<span><small>" + title(c.game) + "</small><b>" + tagged(c.top.player) + "</b><small>" + c.top.value + "% of rivals beaten" + (c.top.player === ME ? "; " + tagged(c.second) + " is next" : c.mine ? "; you're " + ordinal(c.mine) + " of " + c.rated : "") + "</small></span></a>";
    }) + "</div>" + more("champs", held, 9, "game") : "<p>No game has two ranked players in this period.</p>") + (open.length && held.length ? '<p class="note">Up for grabs, with too few meetings: ' + open.map(function (c) { return '<a href="#game-' + c.game + '">' + title(c.game) + "</a>"; }).join(", ") + ".</p>" : "");
  }
  function matrixFolk() {
    var most = small() ? 5 : 10;
    return data.matrix.players.filter(function (id, i) { return i < most || id === ME; });
  }
  function matrix() {
    var m = data.matrix, need = 3, folk = matrixFolk();
    if (folk.length < 2) return "<p>Too few meetings" + (state.matrix ? " in this game" : "") + ".</p>";
    return '<div class="scroll"><table class="matrix"><thead><tr><th></th>' + map(folk, function (p) { return '<th class="' + rowClass(p) + '"><span>' + name(p) + "</span></th>"; }) + "</tr></thead><tbody>" + map(folk, function (a) {
      return '<tr class="' + rowClass(a) + '"><th>' + who(a) + "</th>" + map(folk, function (b) {
        if (a === b) return '<td class="self"></td>';
        var t = m.cells[a][b];
        if (!t || t.met < need) return '<td class="few"' + tip(plural(t ? t.met : 0, "meeting")) + ">·</td>";
        return '<td class="' + (t.share > 50 ? "up" : t.share < 50 ? "down" : "") + '" style="--v:' + Math.min(64, Math.abs(t.share - 50) * 1.7) + '%"' + tip(name(a) + " against " + whom(b) + ": won " + t.won + ", tied " + t.drawn + ", lost " + t.lost) + ">" + t.share + "</td>";
      }) + "</tr>";
    }) + '</tbody></table></div>';
  }
  function groupPage() {
    var p = data.period, elo = state.by === "elo";
    function moved(r) {
      var m = r.moved;
      if (m == null) return "<span></span>";
      if (m === "new") return '<span class="move new"' + tip("Not ranked the period before") + ">new</span>";
      return '<span class="move ' + (m > 0 ? "up" : m < 0 ? "down" : "") + '"' + tip(m ? (elo ? "Points" : "Places") + " since the period before" : "No change since the period before") + ">" + (m ? (m > 0 ? "▲" : "▼") + Math.abs(m) : "–") + "</span>";
    }
    var whole = wholeServer();
    return '<header class="hero"><div><h1>' + esc(crowdName()) + (whole && whole === primary() ? '<span class="pill">Primary server</span>' : "") + '</h1><p class="tagline">' + plural(data.players, "player") + " finished " + plural(data.finished, "puzzle") + ", " + (state.period === "all" ? "since " + date(0) : range(p.from, p.to)) + '</p></div><div class="controls">'
      + seg("period", [["week", "Week"], ["month", "4 weeks"], ["all", "All time"]], "Period") + (state.period === "all" ? "" : arrows("back", p.back, p.most_back, state.period === "week" ? "week" : "four weeks")) + "</div></header>"
      + (data.awards.length ? panel("Awards", '<div class="awards">' + map(data.awards, award) + "</div>", { note: state.period === "all" ? "All time" : range(p.from, p.to) }) : "")
      + '<div class="halves">' + panel("Standings", ranking("standings", data.standings, 10, function (r) { return moved(r) + '<span class="score">' + (r.value == null ? "–" : r.value + (elo ? "" : "%")) + '</span><span class="time">' + count(r.met) + " met</span>"; }), { cls: "flush", tools: seg("by", [["share", "Rivals beaten"], ["elo", "Elo"]], "Rank by") })
      + panel(elo ? "Elo over time" : "Rivals beaten over time", rankChart(), { info: MEASURES[state.by] + (data.standings.rows.length > (small() ? 5 : 14) ? " Only the leaders and " + (small() ? "you" : "those around you") + " are drawn." : "") }) + "</div>"
      + panel("Champions", champions(), { info: "Who has beaten the most rivals in each game." })
      + panel("Turnout", turnout(), { info: "Games finished each day over " + (small() ? 2 : 4) + " weeks. Darker is more." })
      + panel("Who beats whom", matrix(), { info: "How often the player on the left beats the one above. Blue is winning, orange losing." + (data.matrix.all > matrixFolk().length ? " Only those who've met the most are shown." : ""), tools: select("matrix", state.matrix, [["", "All games"]].concat(people.games.map(function (g) { return [g, title(g)]; })), "Game") });
  }

  // ---------- Player ----------

  // The player's results by day.
  function byDay(rs) {
    var out = {};
    rs.forEach(function (r) { (out[r.day] = out[r.day] || []).push(r); });
    return out;
  }
  function calendar(on) {
    var end = utc(data.last), start = utc(0);
    var first = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - state.month, 1)), y = first.getUTCFullYear(), m = first.getUTCMonth();
    var index = function (n) { return Math.round((Date.UTC(y, m, n) - Date.parse(data.first)) / DAY_MS); }, length = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), cells = [];
    for (var i = 0; i < (first.getUTCDay() + 6) % 7; i++) cells.push("<span></span>");
    for (var n = 1; n <= length; n++) {
      var d = index(n), rs = on[d] || [], top = rs.filter(function (r) { return r.field > 1 && r.place === 1 && won(r); }).length;
      cells.push(rs.length ? '<button type="button" data-set="day" data-value="' + d + '" aria-pressed="' + (state.day === d) + '" aria-label="' + date(d) + ", " + plural(rs.length, "game") + '"' + tip(plural(rs.length, "game") + (top ? ", " + plural(top, "first place") : "")) + "><small>" + n + '</small><b class="' + (top ? "won" : "") + '" style="rotate:' + ((d * 37) % 23 - 11) + 'deg">' + rs.length + "</b></button>" : '<span class="' + (d > data.last || d < 0 ? "off" : "") + '"><small>' + n + "</small></span>");
    }
    var most = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
    return panel(first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }), '<div class="cal">' + map([1, 2, 3, 4, 5, 6, 0], function (i) { return '<span class="dow">' + DOW[i].slice(0, 2) + "</span>"; }) + cells.join("") + '</div>', { info: "Games played each day. A double ring is a day with a first place. Pick a day to see it.", tools: arrows("month", state.month, most, "month") });
  }
  function dayPanel(id, on) {
    var rs = (on[state.day] || []).slice().sort(function (a, b) { return a.place / a.field - b.place / b.field; }), theirs = id === ME ? "your" : "their";
    return panel(date(state.day), '<ol class="ranks day">' + map(rs, function (r) {
      return '<li><a class="row" href="#game-' + r.game + '">' + icon(r.game) + '<span class="name">' + title(r.game) + '</span><span class="score">' + score(r) + '</span><span class="sub">' + (r.field > 1 ? medal(r.place, r.field) + (r.place > 3 ? "th" : "") + " of " + r.field : "alone") + '</span><span class="gauge"' + tip("Better than " + Math.min(99, r.percent) + "% of " + theirs + " own results, ties counting half") + '><i style="width:' + r.percent + '%"></i></span></a></li>';
    }) + '</ol>', { cls: "flush", info: small() ? "" : "The bar is how good each result was by " + theirs + " own standards.", note: plural(rs.length, "game") });
  }
  var COLUMNS = [["title", "Game"], ["played", "Played"], ["streak", "Streak"], ["usual", "Usual"], ["best", "Best"], ["form", "Last 7"], ["share", "Rivals beaten"]];
  function gamesTable() {
    var rows = data.games.slice();
    function value(r) { return r[state.sort] == null ? -1 : r[state.sort]; }
    rows.sort(function (a, b) { return state.sort === "title" ? GAMES[a.game].title.localeCompare(GAMES[b.game].title) : value(b) - value(a) || b.played - a.played; });
    return panel("Games", '<div class="scroll"><table class="games-table"><thead><tr>' + map(COLUMNS, function (c) {
      var can = ["title", "played", "streak", "share"].indexOf(c[0]) >= 0;
      return '<th class="c-' + c[0] + '"' + (state.sort === c[0] ? ' aria-sort="' + (c[0] === "title" ? "ascending" : "descending") + '"' : "") + ">" + (can ? '<button type="button" data-set="sort" data-value="' + c[0] + '">' + c[1] + "</button>" : c[1]) + "</th>";
    }) + "</tr></thead><tbody>" + map(rows, function (r) {
      var usual = num(r.game, r.usual), best = r.best ? score(r.best) : "–";
      return '<tr><td class="c-title"><a href="#game-' + r.game + '">' + icon(r.game) + "<span>" + title(r.game) + "<small>usual " + usual + ", best " + best + "</small></span></a></td><td>" + count(r.played) + '</td><td class="c-streak">' + (r.streak > 1 ? '<span class="fire">' + r.streak + "</span>" : "–") + '</td><td class="c-usual">' + usual + '</td><td class="c-best">' + best + '</td><td class="c-form">' + form(r.form) + '</td><td class="c-share"' + tip(plural(r.met, "meeting")) + ">" + shareBar(r.share) + "</td></tr>";
    }) + "</tbody></table></div>", { cls: "flush", note: plural(rows.length, "game") });
  }
  function byName(a, b) { return (b === ME) - (a === ME) || plain(a).localeCompare(plain(b)); }
  function duels(id) {
    var list = data.duels;
    if (!list.length) return panel("Head to head", "<p>Nobody has met " + whom(id) + " five times yet.</p>", { cls: "wide" });
    var chosen = list.find(function (x) { return x.player === state.rival; }) || list.find(function (x) { return x.player === ME; }) || list[0];
    var shown = list.filter(function (x, i) { return i < 10 || x === chosen; });
    var left = panel("Head to head", '<div class="duels' + (list[0].met >= 1000 ? " thousands" : "") + '">' + map(shown, function (x) {
      return '<button type="button" class="' + rowClass(x.player) + '" data-set="rival" data-value="' + x.player + '" aria-pressed="' + (x === chosen) + '"><span class="name">' + name(x.player) + "</span>" + pips(x.last) + wdl(x) + "<b>" + record(x) + "</b></button>";
    }) + '</div><p class="note legend"><span class="w">Won</span><span class="d">Tied</span><span class="l">Lost</span></p>', { info: "The dots are the last five meetings. Pick a rival to compare game by game.", tools: list.length > 11 ? select("rival", chosen.player, list.map(function (x) { return x.player; }).sort(byName).map(function (p) { return [p, name(p)]; }), "Rival") : "" });
    var games = chosen.games, lead = chosen.won - chosen.lost, ties = chosen.drawn ? " with " + plural(chosen.drawn, "tie") : "";
    var line = (id === ME ? "You" : "They") + (lead ? (lead > 0 ? " lead " : " trail ") + record(chosen) : "\u2019re level at " + record(chosen)) + ties + ".";
    return left + panel((id === ME ? name(id) : tagged(id)) + " and " + (chosen.player === ME ? whom(ME) : tagged(chosen.player)), '<p class="lede">' + line + '</p><div class="duels by-game">' + map(state.open === "duels" || games.length <= 12 ? games : games.slice(0, 10), function (x) { return "<div>" + icon(x.game) + '<span class="name">' + title(x.game) + "</span>" + wdl(x) + "<b>" + record(x) + "</b></div>"; }) + "</div>" + more("duels", games, 10, "game"), { tools: '<a class="more" href="#player-' + chosen.player + '">See ' + (chosen.player === ME ? "your" : "their") + " page</a>" });
  }
  function recordValue(game, v) { return v.score != null ? num(game, v.score) : v.time != null ? time(v.time) : v.days ? plural(v.days, "day") : v.share + "% beaten"; }
  function playerPage() {
    var id = data.player;
    var menu = function (ids) { return select("player", id, ids.slice().sort(byName).map(function (p) { return [p, name(p)]; }), "Player"); };
    if (data.empty) return '<header class="hero"><div><h1>' + tagged(id) + "</h1></div></header>" + panel("", "<p>" + (id === ME ? "You haven't" : name(id) + " hasn't") + " finished a puzzle yet.</p>", { cls: "bare" });
    var on = byDay(data.results), vs = data.against;
    if (state.day == null || !on[state.day]) state.day = Math.max.apply(null, data.results.map(function (r) { return r.day; }));
    var held = data.achievements.reduce(function (n, x) { return n + x.records.length; }, 0);
    var trophies = panel("Achievements", held ? '<div class="trophies">' + map(data.achievements, function (x) {
      return '<a href="#game-' + x.game + '">' + icon(x.game) + "<span><b>" + title(x.game) + "</b>" + map(x.records, function (r) { return "<small>" + r.what + " <em>" + recordValue(x.game, r.value) + "</em></small>"; }) + "</span></a>";
    }) + "</div>" : "<p>None yet.</p>", { info: "The group records " + (id === ME ? "you hold" : "they hold") + ".", cls: id === ME ? "" : "wide" });
    var hours = data.hours, peak = hours ? Math.max.apply(null, hours) : 0;
    var when = hours ? panel("When you play", '<div class="hist hours">' + map(hours, function (n, i) { return "<div" + tip(i + ":00, " + plural(n, "puzzle")) + '><i style="height:' + (n ? Math.max(3, n / peak * 100) : 0) + '%"></i><span class="x">' + (i % 6 ? "" : i + ":00") + "</span></div>"; }) + "</div>", { info: "The hours you finish puzzles. Only you see this." }) : "";
    return '<header class="hero"><div><h1>' + tagged(id) + '</h1><p class="tagline">' + (data.since ? "Playing since " + date(data.since) : "Here from the start") + ", mostly " + data.favourites.map(title).join(" and ") + "</p>"
      + (vs && vs.won + vs.lost ? '<p class="against"><span>You against ' + tagged(id) + "</span>" + wdl(vs) + "<b>" + record(vs) + "</b></p>" : "") + '</div><div class="controls">' + menu(data.menu) + "</div></header>"
      + panel("", tiles([
        ["Rivals beaten", data.share == null ? "–" : data.share + "%", data.rank ? ordinal(data.rank) + " of " + data.rated + " ranked" : "not enough puzzles yet"],
        ["Puzzles finished", count(data.finished), "on " + plural(Object.keys(on).length, "day")],
        ["First places", count(data.firsts), "of " + count(data.company) + " with company"],
        ["Longest streak", plural(data.longest.days, "day"), title(data.longest.game)],
        ["Achievements", held, "of " + data.record_count + " group records"]
      ]), { cls: "bare" })
      + '<div class="halves">' + calendar(on) + dayPanel(id, on) + "</div>" + gamesTable() + '<div class="halves">' + duels(id) + "</div>"
      + (when ? '<div class="halves">' + trophies + when + "</div>" : trophies);
  }

  // ---------- Game ----------

  function spread(game) {
    var rows = data.spread, mine = data.mine.played > 0;
    var top = Math.max.apply(null, rows.map(function (r) { return Math.max(r.me, r.all); })) || 1;
    return '<div class="hist pair">' + map(rows, function (r) {
      var label = "–", range = "Not finished";
      if (!r.lost) {
        label = (!few(game) && r.from >= 10000 ? r.from / 1000 + "k" : num(game, r.from)) + (r.more ? "+" : "");
        range = r.more ? num(game, r.from) + " or more" : few(game) ? num(game, r.from) : num(game, r.from) + "–" + num(game, r.to);
      }
      return "<div" + tip(range + ": " + (mine ? "you " + Math.round(r.me) + "%, " : "") + "others " + Math.round(r.all) + "%") + '><span class="cols">' + (mine ? '<i class="mine" style="height:' + r.me / top * 100 + '%"></i>' : "") + '<i class="rest" style="height:' + r.all / top * 100 + '%"></i></span><span class="x">' + label + "</span></div>";
    }) + '</div><p class="note legend">' + (mine ? '<span class="mine is-me">You</span>' : "") + '<span class="rest">Everyone else</span></p>';
  }
  // A line per puzzle: who won, and how you did.
  function recent(game, id) {
    var ps = data.recent, shown = state.open === "recent" ? ps : ps.slice(0, 7);
    return panel("Recent puzzles", '<ol class="winners">' + map(shown, function (p) {
      var top = p.top, r = p.theirs, first = r && won(r) && r.place === 1 && r.field > 1;
      return '<li class="' + (first ? "won" : "") + '"><span class="when">' + date(p.day) + "</span>"
        + (p.players === 1 ? "<span>Only " + who(top.player) + " played</span>" : !won(top) ? "<span>Nobody finished it</span>" : '<span class="top">🥇 ' + who(top.player) + "<b>" + score(top) + "</b></span>")
        + '<span class="mine">' + (!r ? "<small>didn't play</small>" : "<b>" + score(r) + "</b><small>" + (r.field > 1 ? ordinal(r.place) + " of " + r.field : "alone") + "</small>") + "</span></li>";
    }) + '</ol>' + (ps.length > 9 ? '<button type="button" class="showall" data-set="open" data-value="recent" aria-expanded="' + (state.open === "recent") + '">' + (state.open === "recent" ? "Show fewer" : "Show all " + ps.length + " puzzles") + "</button>" : ""), { game: game, cls: "flush recent", info: "Who won each puzzle. On the right, " + (id === ME ? "your" : name(id) + "'s") + " score and place." });
  }
  // How many results each point of a line over time covers.
  function smoothing(rs) { return rs.length > 100 ? 28 : 7; }
  function trend(game, id) {
    var a = data.trend.results, b = data.trend.versus, higher = GAMES[game].higherWins;
    if (a.length < 3) return "<p>Needs three results.</p>";
    // Averages suit games with few possible scores; a median elsewhere, so
    // one stray result doesn't drag the line for a week.
    var smooth = few(game) ? mean : median, lately = smoothing(a), last = data.last;
    return chart(game === "gauntle" && innerWidth > 760 ? 330 : small() ? 240 : 210, function (w, h) {
      var from = Math.min(a[0].day, b.length ? b[0].day : last), vals = a.concat(b).map(function (r) { return r.score; }).sort(function (x, y) { return x - y; }), cut = vals.length < 20 ? 0 : Math.ceil(vals.length / 20);
      var lo = vals[higher ? cut : 0], hi = vals[vals.length - 1 - (higher ? 0 : cut)], left = 50;
      if (lo === hi) hi = lo + 1;
      if (from === last) from--;
      function x(d) { return left + (d - from) / (last - from) * (w - left - 8); }
      function y(v) { var t = clamp((v - lo) / (hi - lo), 0, 1); return 10 + (higher ? 1 - t : t) * (h - 40); }
      function line(rs, cls) { return '<path class="' + cls + '" d="' + path(rs.map(function (r, i) { return [x(r.day), y(smooth(rs.slice(Math.max(0, i - lately + 1), i + 1).map(function (q) { return q.score; })))]; })) + '"/>'; }
      return map([lo, (lo + hi) / 2, hi], function (v) { return '<line class="grid" x1="' + left + '" x2="' + w + '" y1="' + y(v) + '" y2="' + y(v) + '"/>' + text(left - 8, y(v) + 4, "end", num(game, v)); }) + days(x, h, w, from)
        + map(a, function (r) { return '<circle class="dot" cx="' + x(r.day) + '" cy="' + y(r.score) + '" r="' + (a.length > 100 ? 2.5 : 3.5) + '"/>'; }) + (b.length ? line(b, "ink rest") : "") + line(a, "ink mine")
        + map(a, function (r) { return '<circle class="hit" cx="' + x(r.day) + '" cy="' + y(r.score) + '" r="10"' + tip(date(r.day) + ": " + score(r) + (r.time == null ? "" : " in " + time(r.time))) + "/>"; });
    }) + '<p class="note legend"><span class="mine">' + tagged(id) + "</span>" + (b.length ? '<span class="rest">' + tagged(data.versus) + "</span>" : "") + "</p>";
  }

  // What happened inside the game, from the fields only it has.
  var SPLITS = {
    krillion: ["Answers by rarity", [["s1", "Miss"], ["s2", "Plankton"], ["s3", "Schooler"], ["s4", "Rare"], ["s5", "Deep cut or rarer"]]],
    connections: ["First group found", [["yellow", "Yellow"], ["green", "Green"], ["blue", "Blue"], ["purple", "Purple"]]],
    costcodle: ["First guess", [["s2", "Too low"], ["s5", "Exact"], ["s3", "Too high"]]],
    fermi: ["Estimates", [["s2", "Too low"], ["s5", "Exact"], ["s3", "Too high"]]]
  };
  function inside(game, id) {
    var x = data.inside;
    if (!x) return "";
    var note = plural(x.results, "result");
    if (SPLITS[game]) {
      var list = SPLITS[game][1], bar = function (label, shares) {
        return '<p class="partname">' + label + '</p><div class="parts">' + map(list, function (part, i) { var v = shares[i]; return v ? '<i class="' + part[0] + '" style="flex:' + v + '"' + tip(part[1] + ": " + Math.round(v) + "%") + ">" + (v >= 12 ? Math.round(v) + "%" : "") + "</i>" : ""; }) + "</div>";
      };
      return panel(SPLITS[game][0], bar(tagged(id), x.mine) + bar("Everyone else", x.rest) + '<p class="note legend">' + map(list, function (part) { return '<span class="' + part[0] + '">' + part[1] + "</span>"; }) + "</p>", { game: game, note: note });
    }
    return panel("Flawless rounds", '<div class="rounds">' + map(x.rounds, function (r) { var round = esc(r.name); return "<div" + tip(name(id) + " " + r.me + "%, everyone else " + r.all + "%") + "><span>" + round + '</span><span class="track"><b style="left:' + r.all + '%"></b><b class="me" style="left:' + r.me + '%"></b></span><b>' + r.me + '%</b><small class="' + (r.me > r.all ? "up" : r.me < r.all ? "down" : "") + '">' + (r.me === r.all ? "even" : signed(r.me - r.all)) + "</small></div>"; }) + '</div>', { game: game, note: note, info: "Filled is " + whom(id) + ", open is everyone else. Best against them first." });
  }
  function playLink(game) {
    var url = new URL(GAMES[game].url);
    url.searchParams.set("token", token);
    return '<a class="play-btn" target="_blank" rel="noopener" href="' + esc(url.toString()) + '">Play</a>';
  }
  function gameStrip(game) {
    return '<nav class="gamestrip" aria-label="Games">' + map(people.games, function (g) { return '<a href="#game-' + g + '"' + (g === game ? ' aria-current="page"' : "") + ' aria-label="' + title(g) + '"' + tip(title(g)) + ">" + icon(g) + "</a>"; }) + "</nav>";
  }
  function gamePage() {
    var game = data.game, g = GAMES[game];
    var head = gameStrip(game) + '<header class="hero">' + icon(game, "big") + "<div><h1>" + title(game) + '</h1><p class="tagline">' + esc(g.description) + "</p></div>";
    if (data.empty) return head + "</header>" + panel("", "<p>Nobody picked has played " + title(game) + " yet.</p>", { cls: "bare", game: game });
    var mine = data.mine, today = mine.today, rows = data.standings.rows, subject = data.subject;
    var row = rows.find(function (r) { return r.player === ME; }), rated = rows.filter(function (r) { return r.rank; }).length;
    var lead = rows.find(function (r) { return r.player === subject; });
    var extra = inside(game, subject), over = panel("Over time", trend(game, subject), { game: game, info: "Better is up. Lines are the " + (few(game) ? "average" : "median") + " of the last " + smoothing(data.trend.results) + " results.", tools: select("versus", state.versus, [["", "Compare with…"]].concat(data.compare.slice().sort(byName).map(function (p) { return [p, name(p)]; })), "Compare with"), cls: extra ? "" : "wide" });
    var records = map(data.records, function (r) { return "<div><span><small>" + r.what + "</small><b>" + recordValue(game, r.value) + "</b><span>" + who(r.player) + (r.day == null ? ", over " + count(r.met) + " meetings" : r.live ? ", still going" : ", " + date(r.day)) + "</span></span></div>"; });
    var hard = data.toughest;
    if (hard) records += "<div><span><small>Toughest puzzle</small><b>" + date(hard.day) + "</b><span>" + hard.players + " played; " + (won(hard.best) ? "best was " + score(hard.best) + " by " + mention(hard.best.player) : "nobody finished it") + "</span></span></div>";
    return head + '<p class="today">' + (today ? "<small>Today</small><b>" + score(today) + "</b><small>" + (today.field > 1 ? ordinal(today.place) + " of " + today.field + " so far" : "first to play") + "</small>" : playLink(game) + "<small>" + (mine.streak > 1 ? "to keep your " + mine.streak + "-day streak" : "not played today") + "</small>") + "</p></header>"
      + panel("", mine.played ? tiles([
        ["Your usual", num(game, mine.usual), "everyone else: " + num(game, data.others.usual)], ["Your best", mine.best ? score(mine.best) : "–", mine.best ? date(mine.best.day) : ""],
        ["Rivals beaten", row.value == null ? "–" : row.value + "%", row.rank ? ordinal(row.rank) + " of " + rated + " ranked" : "not enough puzzles yet"],
        ["Usual time", time(mine.time), "everyone else: " + time(data.others.time)],
        ["Streak", mine.streak, "longest " + mine.longest], ["Played", count(mine.played), "of " + count(data.total) + " in the group"]
      ]) : "<p>You haven't played " + title(game) + " yet. Here's how the group does; the charts follow " + tagged(subject) + (lead && lead.rank ? ", who tops the standings" : "") + ".</p>", { cls: "bare", game: game })
      + '<div class="halves">' + panel("Standings", ranking("standings", data.standings, 8, function (r) { return form(r.form) + '<span class="score">' + (r.value == null ? "–" : r.value + "%") + '</span><span class="time">' + num(game, r.usual) + " usual</span>"; }), { game: game, cls: "flush", info: "Ranked by rivals beaten: how often each player beats someone on the same puzzle." + (small() ? "" : " The bars are their last seven results.") }) + panel("Spread", spread(game), { game: game, info: "The share of results at each score" + (g.higherWins ? "." : "; lower is better.") }) + "</div>"
      + recent(game, subject)
      + '<div class="halves">' + extra + over + "</div>"
      + (records ? panel("Group records", '<div class="awards records">' + records + "</div>", { game: game }) : "");
  }

  // ---------- Page ----------

  // #group, #player-3 or #game-wordle.
  function route() {
    var h = location.hash.slice(1), p = h.match(/^player-(\d+)$/), g = h.match(/^game-(\w+)$/);
    return p ? { page: "player", id: p[1] } : g && Object.prototype.hasOwnProperty.call(GAMES, g[1]) ? { page: "game", id: g[1] } : { page: "group" };
  }
  function drawNav() {
    var r = route(), links = [["group", "#group", "Group"], ["player", "#player-" + ME, r.page === "player" && r.id !== ME ? "Players" : "You"], ["game", "#game-" + (r.page === "game" ? r.id : people.favourite), "Games"]];
    nav.innerHTML = map(links, function (n) { return '<a href="' + n[1] + '"' + (r.page === n[0] ? ' aria-current="page"' : "") + ">" + n[2] + "</a>"; });
  }

  function getJson(path, params) {
    var query = new URLSearchParams(Object.assign({ token: token, tz: zone }, params));
    return fetch(path + "?" + query).then(function (res) {
      // Reset by an admin since the page loaded: the server now sends the
      // "link expired" page instead.
      if (res.status === 401) location.reload();
      if (!res.ok) throw Object.assign(new Error(res.statusText), { status: res.status });
      return res.json();
    });
  }
  function fail(error) {
    data = null;
    view.innerHTML = '<p class="empty">' + (error.status === 404 ? "There's no such page." : "Couldn't load the stats. Check your connection and reload.") + "</p>";
  }

  // Asks the server for the page showing and draws it. The one before stays
  // up meanwhile if it's the same page.
  function load() {
    var r = route(), key = r.page + (r.id || ""), ask = ++asked;
    if (here !== key) {
      Object.assign(state, { day: null, rival: null, month: 0, versus: "", open: "" });
      data = null;
      view.innerHTML = '<p class="empty loading">Loading…</p>';
    }
    drawNav();
    var params = { guilds: pick.guilds.join(","), people: pick.people.concat(ME).join(",") };
    if (r.page === "group") Object.assign(params, { period: state.period, back: state.back, by: state.by, matrix: state.matrix });
    if (r.page === "player") params.id = r.id;
    if (r.page === "game") Object.assign(params, { game: r.id, versus: state.versus });
    getJson("/api/stats/" + r.page, params).then(function (reply) {
      if (ask !== asked) return;
      var moved = here !== key;
      data = reply;
      here = key;
      if (r.page === "group") state.back = reply.period.back;
      draw();
      if (moved) scrollTo(0, 0);
    }).catch(function (error) {
      if (ask !== asked) return;
      here = null;
      fail(error);
    });
  }

  function draw() {
    if (!data) return;
    var r = route();
    charts = []; tipBox.hidden = true;
    view.className = "page-" + r.page;
    view.innerHTML = r.page === "group" ? groupPage() : r.page === "player" ? playerPage() : gamePage();
    document.title = (r.page === "group" ? "Group" : r.page === "player" ? plain(r.id) : GAMES[r.id].title) + " – Daily Games stats";
    view.querySelectorAll(".scroll").forEach(function (s) { if (s.querySelector(".turnout")) s.scrollLeft = s.scrollWidth; });
    var on = view.querySelector(".gamestrip [aria-current]");
    if (on) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.clientWidth / 2;
    drawCharts();
    if (refocus) { refocus(); refocus = null; }
  }

  function set(key, value) {
    if (key === "open") value = state.open === value ? "" : value;
    if (key === "player") { location.hash = "player-" + value; return; }
    state[key] = ["back", "month", "day"].indexOf(key) >= 0 ? +value : value;
    if (key === "period") state.back = 0;
    if (FETCHED.indexOf(key) >= 0) load(); else draw();
  }
  view.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-set]");
    if (!b) return;
    var key = b.dataset.set, value = b.dataset.value, label = b.getAttribute("aria-label");
    // The button will be redrawn: put focus back on the same one.
    refocus = function () {
      var same = Array.from(view.querySelectorAll('button[data-set="' + key + '"]'));
      var next = same.find(function (x) { return key === "back" || key === "month" ? x.getAttribute("aria-label") === label : x.dataset.value === value; });
      if (next) next.focus({ preventScroll: true });
    };
    set(key, value);
  });
  view.addEventListener("change", function (e) {
    if (!e.target.dataset.set) return;
    var id = e.target.id;
    refocus = function () { var again = document.getElementById(id); if (again) again.focus({ preventScroll: true }); };
    set(e.target.dataset.set, e.target.value);
  });
  function hover(e) {
    var t = e.target.closest && e.target.closest("[data-tip]"), l = e.target.closest && e.target.closest("[data-line]");
    // Pointing at a player in the standings picks out their line, and back.
    view.querySelectorAll(".lit").forEach(function (n) { n.classList.remove("lit"); });
    if (l) view.querySelectorAll('[data-line="' + l.dataset.line + '"]').forEach(function (n) { n.classList.add("lit"); });
    if (!t) { tipBox.hidden = true; return; }
    // The attribute's entities are already decoded: names stay text.
    tipBox.textContent = t.dataset.tip; tipBox.hidden = false;
    var r = t.getBoundingClientRect(), w = tipBox.offsetWidth, line = t.tagName === "g" && e.clientX != null;
    tipBox.style.left = clamp((line ? e.clientX : r.left + r.width / 2) - w / 2, 8, document.documentElement.clientWidth - w - 8) + "px";
    var y = (line ? e.clientY : r.top) - tipBox.offsetHeight - 8;
    tipBox.style.top = (y < 8 ? r.bottom + 8 : y) + "px";
  }
  document.addEventListener("pointerover", hover);
  document.addEventListener("focusin", hover);
  addEventListener("scroll", function () { tipBox.hidden = true; }, { passive: true });
  var width = innerWidth;
  addEventListener("resize", function () { if (innerWidth !== width) { width = innerWidth; draw(); } });

  function tintGames() {
    Object.keys(GAMES).forEach(function (game) {
      if (!GAMES[game].icon) return;
      var img = new Image();
      img.onload = function () {
        var color = iconColor.dominant(img);
        if (color) { TINTS[game] = color; draw(); }
      };
      img.src = GAMES[game].icon;
    });
  }

  getJson("/api/stats/people", {}).then(function (reply) {
    people = reply;
    ME = reply.me;
    servers = reply.servers.slice().sort(function (a, b) { return (b.id === reply.primary) - (a.id === reply.primary); });
    pick = loadPick();
    buildPicker();
    addEventListener("hashchange", function () { openPicker(false); load(); });
    load();
    tintGames();
  }).catch(fail);
})();
