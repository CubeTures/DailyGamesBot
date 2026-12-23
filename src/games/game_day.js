// Which game day a puzzle belongs to, shared by the capture script
// (src/proxy/capture/runtime.js, which it's pasted into without the "export"s)
// and the site's pages (frontend/src/lib/shared/game-day.ts). The Python twin
// is Reset.day_at in src/games/models.py.

/**
 * `date` as YYYY-MM-DD in the local timezone.
 * @param {Date} date
 * @returns {string}
 */
export function isoDate(date) {
  /** @param {number} n */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
}

/**
 * The current game day as YYYY-MM-DD: the date, in reset.timezone (the
 * player's own if null), of reset.minutes before now.
 * @param {{ minutes: number, timezone: string | null }} reset
 * @returns {string}
 */
export function gameDay(reset) {
  var shifted = new Date(Date.now() - reset.minutes * 60000);
  if (!reset.timezone) return isoDate(shifted);
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: reset.timezone, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(shifted);
}
