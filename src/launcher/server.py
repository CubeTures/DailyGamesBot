"""Serves the launcher and stats pages, and their JSON API (api/).

A page is only sent for a working token, from the /play link's ?token= or the
cookie set when it was opened; anyone else gets a page telling them to run
/play.
"""

import json
from collections.abc import Generator
from contextlib import contextmanager
from functools import partial
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from typing import Any
from urllib.parse import parse_qs, quote, urlsplit

from src.games.registry import GAMES_BY_NAME
from src.launcher.api import GET_ROUTES, POST_ROUTES, answer
from src.launcher.api.common import error
from src.launcher.build import TOKEN_PLACEHOLDER, Pages, render_locked, write_pages
from src.proxy.capture import ENTER_PATH, TOKEN_COOKIE, token_cookie
from src.settings import LAUNCHER_PORT
from src.store import players

_LAUNCHER_PATHS = {"/", "/index.html"}
_STATS_PATHS = {"/stats", "/stats/"}
# /join/<game>?to=PATH: a co-op game's "join them" link (see the bot's
# announcer.join_url).
_JOIN_PREFIX = "/join/"


class _LauncherRequestHandler(BaseHTTPRequestHandler):
    def __init__(self, *args: Any, pages: Pages, **kwargs: Any) -> None:
        self.pages = pages
        super().__init__(*args, **kwargs)

    def do_GET(self) -> None:
        url = urlsplit(self.path)
        params = {key: values[0] for key, values in parse_qs(url.query).items()}
        route = GET_ROUTES.get(url.path)
        if route is not None:
            self._send_json(*answer(route, params))
        elif url.path in _LAUNCHER_PATHS:
            self._send_page(self.pages.launcher, params.get("token"))
        elif url.path in _STATS_PATHS:
            self._send_page(self.pages.stats, params.get("token"))
        elif url.path.startswith(_JOIN_PREFIX):
            self._join(url.path.removeprefix(_JOIN_PREFIX), params.get("to", ""))
        else:
            self._send_json(*error(404, "not found"))

    def do_POST(self) -> None:
        route = POST_ROUTES.get(urlsplit(self.path).path)
        if route is None:
            self._send_json(*error(404, "not found"))
            return
        length = int(self.headers.get("Content-Length") or 0)
        self._send_json(*answer(route, self.rfile.read(length)))

    def _send_page(self, template: str, link_token: str | None) -> None:
        """The page for a working token from the link or cookie, else the
        page telling the visitor to run /play."""
        cookie_token = self._cookie_token()
        token = link_token or cookie_token
        if token is not None and players.discord_id_for(token) is not None:
            # Opened from a /play link: remember it for visits without one.
            cookie = token_cookie(token) if token != cookie_token else None
            page = template.replace(TOKEN_PLACEHOLDER, token)
            self._send(200, "text/html; charset=utf-8", page.encode(), cookie)
        else:
            # Drop a cookie whose token an admin has reset.
            cookie = f"{TOKEN_COOKIE}=; Path=/; Max-Age=0" if cookie_token else None
            page = render_locked(expired=token is not None)
            self._send(401, "text/html; charset=utf-8", page.encode(), cookie)

    def _join(self, game_name: str, to: str) -> None:
        """Send a player with a working token cookie into a started game on
        its subdomain, entering with their own token so their result is
        captured; anyone else gets the page telling them to run /play."""
        game = GAMES_BY_NAME.get(game_name)
        token = self._cookie_token()
        if game is None:
            self._send_json(*error(404, "not found"))
        elif token is None or players.discord_id_for(token) is None:
            self._send_page(self.pages.launcher, None)
        else:
            location = (
                f"{game.local_origin}{ENTER_PATH}?token={quote(token)}"
                f"&to={quote(to, safe='')}"
            )
            self.send_response(302)
            self.send_header("Location", location)
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", "0")
            self.end_headers()

    def _cookie_token(self) -> str | None:
        try:
            cookies = SimpleCookie(self.headers.get("Cookie") or "")
        except CookieError:
            return None
        morsel = cookies.get(TOKEN_COOKIE)
        return morsel.value if morsel else None

    def _send_json(self, status: int, body: Any) -> None:
        self._send(status, "application/json", json.dumps(body).encode())

    def _send(
        self,
        status: int,
        content_type: str,
        body: bytes,
        set_cookie: str | None = None,
    ) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        if set_cookie:
            self.send_header("Set-Cookie", set_cookie)
        self.end_headers()
        self.wfile.write(body)


@contextmanager
def serve_launcher(port: int = LAUNCHER_PORT) -> Generator[None]:
    """Regenerate the launcher and stats pages and serve them in a background
    thread, for the proxy to pass requests on to."""
    handler = partial(_LauncherRequestHandler, pages=write_pages())
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        yield
    finally:
        server.shutdown()
