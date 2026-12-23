// How the launcher and the stats pages write players' names and times.
function playerName(id, name) {
  return name || "Player …" + id.slice(-4);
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
