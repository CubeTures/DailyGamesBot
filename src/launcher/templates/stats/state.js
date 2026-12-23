// What the files here share. main.js fills in `people` and `reply`, picker.js
// `pick`; the rest only read them.

// Each game's title, icon and how its scores are written, by name (see
// render_stats() in build.py).
const GAMES = JSON.parse(document.getElementById("games").textContent);
const view = document.getElementById("view");

// Who can be picked, from /api/stats/people: {me, primary, servers, names,
// games (most played first), favourite}.
let people = null;
// The server's reply for the page showing (src/stats/), null while loading.
let reply = null;

const state = {
  // What the server is asked for.
  period: "month", back: 0, by: "share", matrix: "", versus: "",
  // What only changes the drawing: the long list opened, the games table's
  // column, and the player page's month, day and rival.
  open: "", sort: "played", month: 0, day: null, rival: null,
};
const ASKED_FOR = ["period", "back", "by", "matrix", "versus"];
// Forgotten on going to another page.
const PAGE_STATE = { day: null, rival: null, month: 0, versus: "", open: "" };

// Phones get fewer columns and lines, not smaller ones.
function onPhone() { return innerWidth <= 600; }
function isMe(id) { return id === people.me; }
