// How the launcher and the stats pages write names, times and places.
function playerName(id, name) {
  return name || "Player …" + id.slice(-4);
}

function serverName(server) {
  return server.name || "Server …" + server.id.slice(-4);
}

// 1 to 3 as a medal, any other rank as its number.
function medalOrRank(rank) {
  return ["🥇", "🥈", "🥉"][rank - 1] || String(rank);
}

function pad(n) {
  return (n < 10 ? "0" : "") + n;
}

// Seconds as "1:05" or "1:02:03", like the announcements' `duration`.
function formatTime(secs) {
  var total = Math.round(secs);
  var hours = Math.floor(total / 3600), minutes = Math.floor(total / 60) % 60;
  return (hours ? hours + ":" + pad(minutes) : String(minutes)) + ":" + pad(total % 60);
}
