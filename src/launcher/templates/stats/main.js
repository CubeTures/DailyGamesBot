// Which page shows, asking the server for it, and what happens on it.

const PAGES = {
  group: {
    draw: groupPage,
    title: () => "Group",
    params: () => ({ period: state.period, back: state.back, by: state.by, matrix: state.matrix }),
  },
  player: { draw: playerPage, title: nameOf, params: (id) => ({ id }) },
  game: {
    draw: gamePage,
    title: (game) => GAMES[game].title,
    params: (game) => ({ game, versus: state.versus }),
  },
};

// #group, #player-<Discord ID> or #game-<name>, as {page, id}.
function route() {
  const [, page, id] = /^#(player|game)-(\w+)$/.exec(location.hash) || [];
  if (page === "player" || (page === "game" && Object.hasOwn(GAMES, id))) return { page, id };
  return { page: "group", id: "" };
}

function drawNav() {
  const { page, id } = route();
  const links = [
    ["group", "#group", "Group"],
    ["player", "#player-" + people.me, page === "player" && !isMe(id) ? "Players" : "You"],
    ["game", "#game-" + (page === "game" ? id : people.favourite), "Games"],
  ];
  document.getElementById("nav").innerHTML = html`${links.map(([to, href, label]) => html`<a
    href="${href}" ${page === to && html`aria-current="page"`}>${label}</a>`)}`;
}

// ---------- Loading ----------

// The route `reply` is for, and how many times the server has been asked.
let shownHash = null, asked = 0;

// Asks the server for the page and draws it. The one before stays up
// meanwhile if it's the same page.
function load() {
  const { page: name, id } = route(), hash = name + id, ask = ++asked;
  if (shownHash !== hash) {
    Object.assign(state, PAGE_STATE);
    reply = null;
    view.innerHTML = html`<p class="empty loading">Loading…</p>`;
  }
  drawNav();
  const params = { tz: timeZone, ...pickParams(), ...PAGES[name].params(id) };
  page.getJson("/api/stats/" + name, params).then((answer) => {
    if (ask !== asked) return;
    const moved = shownHash !== hash;
    reply = answer;
    shownHash = hash;
    // It may not go back as far as asked.
    if (name === "group") state.back = reply.period.back;
    draw();
    if (moved) scrollTo(0, 0);
  }).catch((error) => {
    if (ask !== asked) return;
    shownHash = null;
    showError(error);
  });
}

function showError(error) {
  reply = null;
  view.innerHTML = html`<p class="empty">${error.status === 404
    ? "There's no such page."
    : "Couldn't load the stats. Check your connection and reload."}</p>`;
}

function draw() {
  if (!reply) return;
  const { page: name, id } = route();
  charts = [];
  hideTip();
  view.className = "page-" + name;
  view.innerHTML = PAGES[name].draw();
  document.title = PAGES[name].title(id) + " – Daily Games stats";
  scrollIntoPlace();
  drawCharts();
  if (refocus) refocus();
  refocus = null;
}

// Turnout opens on its latest days, the strip of games on the one showing.
function scrollIntoPlace() {
  const turnout = view.querySelector(".turnout"), current = view.querySelector(".game-strip [aria-current]");
  if (turnout) turnout.parentNode.scrollLeft = turnout.parentNode.scrollWidth;
  if (!current) return;
  const strip = current.parentNode;
  strip.scrollLeft = current.offsetLeft - strip.clientWidth / 2;
}

// ---------- Controls ----------

// Puts focus back on a control, once drawing has replaced it.
let refocus = null;

function set(key, value) {
  if (key === "player") {
    location.hash = "player-" + value;
    return;
  }
  if (key === "open" && state.open === value) value = "";
  state[key] = ["back", "month", "day"].includes(key) ? Number(value) : value;
  if (key === "period") state.back = 0;
  if (ASKED_FOR.includes(key)) load(); else draw();
}

view.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-set]");
  if (!button) return;
  const { set: key, value } = button.dataset, label = button.getAttribute("aria-label");
  // A stepper's buttons change value: tell them by their label.
  const isSame = (other) => (button.closest(".stepper")
    ? other.getAttribute("aria-label") === label : other.dataset.value === value);
  refocus = () => {
    const again = [...view.querySelectorAll(`button[data-set="${key}"]`)].find(isSame);
    if (again) again.focus({ preventScroll: true });
  };
  set(key, value);
});
view.addEventListener("change", (e) => {
  const { id, dataset, value } = e.target;
  if (!dataset.set) return;
  refocus = () => {
    const again = document.getElementById(id);
    if (again) again.focus({ preventScroll: true });
  };
  set(dataset.set, value);
});

// ---------- Pointing at things ----------

const tipBox = document.getElementById("tip");
function hideTip() { tipBox.hidden = true; }

function showTip(target, e) {
  tipBox.textContent = target.dataset.tip;
  tipBox.hidden = false;
  const box = target.getBoundingClientRect(), width = tipBox.offsetWidth;
  // A line is all over the chart: go by the pointer.
  const byPointer = target.tagName === "g" && e.clientX != null;
  const middle = byPointer ? e.clientX : box.left + box.width / 2;
  const top = (byPointer ? e.clientY : box.top) - tipBox.offsetHeight - 8;
  const furthest = document.documentElement.clientWidth - width - 8;
  tipBox.style.left = clamp(middle - width / 2, 8, furthest) + "px";
  tipBox.style.top = (top < 8 ? box.bottom + 8 : top) + "px";
}

// Pointing at a player in the standings picks out their line, and back.
function lightLine(player) {
  view.querySelectorAll("[data-line]").forEach((node) => {
    node.classList.toggle("lit", node.dataset.line === player);
  });
}

function pointAt(e) {
  const near = (selector) => e.target.closest && e.target.closest(selector);
  const tipped = near("[data-tip]"), line = near("[data-line]");
  lightLine(line ? line.dataset.line : null);
  if (tipped) showTip(tipped, e); else hideTip();
}
document.addEventListener("pointerover", pointAt);
document.addEventListener("focusin", pointAt);
addEventListener("scroll", hideTip, { passive: true });

let drawnWidth = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === drawnWidth) return;
  drawnWidth = innerWidth;
  draw();
});

// ---------- Start ----------

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";

Object.entries(GAMES).forEach(([game, { icon }]) => {
  if (icon) iconColor.tint(game, Object.assign(new Image(), { src: icon }));
});

page.getJson("/api/stats/people").then((answer) => {
  people = answer;
  // The primary server first.
  people.servers.sort((a, b) => (b.id === people.primary) - (a.id === people.primary));
  setUpPicker();
  addEventListener("hashchange", () => {
    openPicker(false);
    load();
  });
  load();
}).catch(showError);
