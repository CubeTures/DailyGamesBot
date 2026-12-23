// What the launcher and stats pages both do: hold the player's token, call
// the API with it, and keep settings in the browser.
var page = (function () {
  // The server only sends a page for a working token, from the /play link's
  // ?token= or the cookie it set then, and fills it in here. It stands for the
  // player's Discord ID until an admin resets it (say, after a leak).
  var token = document.querySelector('meta[name="dgb-token"]').content;

  function dropTokenFromUrl() {
    var params = new URLSearchParams(location.search);
    if (!params.has("token")) return;
    params.delete("token");
    var query = params.toString();
    history.replaceState({}, "", location.pathname + (query ? "?" + query : "") + location.hash);
  }
  dropTokenFromUrl();

  // Rejects, with the `status`, unless the server accepted it.
  function check(res) {
    // Reset since the page loaded: the server now sends the "link expired"
    // page instead.
    if (res.status === 401) location.reload();
    if (!res.ok) throw Object.assign(new Error(res.statusText), { status: res.status });
    return res.json();
  }

  function getJson(path, params) {
    var query = new URLSearchParams(Object.assign({ token: token }, params));
    return fetch(path + "?" + query).then(check);
  }

  function postJson(path, body) {
    return fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ token: token }, body)),
    }).then(check);
  }

  // Games run on their own subdomains, which can't read this page's storage
  // or cookies. Their links go through the proxy's /__dgb/enter, which sets
  // the cookie the proxy reads when a game reports a result.
  function gameLink(url) {
    var link = new URL(url);
    link.searchParams.set("token", token);
    return link.toString();
  }

  // Settings kept per browser: a string, or null if there's none or storage
  // is blocked, in which case saving does nothing.
  function recall(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function remember(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* forgotten on reload */ }
  }
  function recallJson(key) {
    try { return JSON.parse(recall(key)); } catch (e) { return null; }
  }
  function rememberJson(key, value) { remember(key, JSON.stringify(value)); }

  return {
    getJson: getJson,
    postJson: postJson,
    gameLink: gameLink,
    recall: recall,
    remember: remember,
    recallJson: recallJson,
    rememberJson: rememberJson,
  };
})();
