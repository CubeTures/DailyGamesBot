"""Serves the launcher and stats pages, and their JSON API (api/).

A page is only sent for a working token, from the /play link's ?token= or the
cookie set when it was opened; anyone else gets a page telling them to run
/play. The pages' scripts and styles, which are the same for everyone, are
sent to anyone.
"""

import socket
from collections.abc import Awaitable, Callable, Generator
from contextlib import contextmanager
from threading import Thread
from typing import Annotated
from urllib.parse import quote

import uvicorn
from fastapi import Cookie, FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import (
    FileResponse,
    HTMLResponse,
    JSONResponse,
    RedirectResponse,
)
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from src.games.registry import GAMES_BY_NAME
from src.launcher import api
from src.launcher.pages import TOKEN_PLACEHOLDER, Site, load_site, render_locked
from src.proxy.capture import ENTER_PATH, TOKEN_COOKIE, token_cookie
from src.settings import LAUNCHER_PORT
from src.store import players

# Files with a hash of their contents in their name.
_IMMUTABLE_PREFIX = "/_app/immutable/"
_IMMUTABLE = "public, max-age=31536000, immutable"

_CookieToken = Annotated[str | None, Cookie(alias=TOKEN_COOKIE)]


def create_app(site: Site) -> FastAPI:
    # Without the pages FastAPI makes to document the API.
    app = FastAPI(openapi_url=None)
    app.include_router(api.router)
    app.mount("/_app", StaticFiles(directory=site.build / "_app"))
    app.middleware("http")(_cache_control)
    app.exception_handler(StarletteHTTPException)(_http_error)
    app.exception_handler(RequestValidationError)(_bad_request)

    @app.get("/")
    @app.get("/index.html")
    def launcher(  # pyright: ignore[reportUnusedFunction]
        token: str | None = None, cookie_token: _CookieToken = None
    ) -> Response:
        return _page(site.launcher, token, cookie_token)

    @app.get("/stats")
    @app.get("/stats/")
    def stats(  # pyright: ignore[reportUnusedFunction]
        token: str | None = None, cookie_token: _CookieToken = None
    ) -> Response:
        return _page(site.stats, token, cookie_token)

    @app.get("/favicon.png")
    def favicon() -> Response:  # pyright: ignore[reportUnusedFunction]
        return FileResponse(site.build / "favicon.png")

    @app.get("/join/{game_name}")
    def join(  # pyright: ignore[reportUnusedFunction]
        game_name: str, to: str = "", cookie_token: _CookieToken = None
    ) -> Response:
        """A co-op game's "join them" link (see the bot's announcer.join_url):
        sends a player with a working token cookie into a started game on its
        subdomain, entering with their own token so their result is captured;
        anyone else gets the page telling them to run /play."""
        game = GAMES_BY_NAME.get(game_name)
        if game is None:
            raise HTTPException(404, "not found")
        if cookie_token is None or players.discord_id_for(cookie_token) is None:
            return _page(site.launcher, None, cookie_token)
        return RedirectResponse(
            f"{game.local_origin}{ENTER_PATH}?token={quote(cookie_token)}"
            f"&to={quote(to, safe='')}",
            302,
        )

    return app


def _page(template: str, link_token: str | None, cookie_token: str | None) -> Response:
    """The page for a working token from the link or cookie, else the page
    telling the visitor to run /play."""
    token = link_token or cookie_token
    if token and players.discord_id_for(token) is not None:
        response = HTMLResponse(template.replace(TOKEN_PLACEHOLDER, token))
        # Opened from a /play link: remember it for visits without one.
        if token != cookie_token:
            response.headers["Set-Cookie"] = token_cookie(token)
        return response
    response = HTMLResponse(render_locked(expired=bool(token)), 401)
    # Drop a cookie whose token an admin has reset.
    if cookie_token:
        response.delete_cookie(TOKEN_COOKIE)
    return response


async def _cache_control(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    response = await call_next(request)
    immutable = (
        request.url.path.startswith(_IMMUTABLE_PREFIX) and response.status_code < 400
    )
    response.headers["Cache-Control"] = _IMMUTABLE if immutable else "no-store"
    return response


def _http_error(_request: Request, error: Exception) -> Response:
    assert isinstance(error, StarletteHTTPException)
    return JSONResponse({"error": error.detail}, error.status_code)


def _bad_request(_request: Request, error: Exception) -> Response:
    assert isinstance(error, RequestValidationError)
    problems = [f"{e['loc'][-1]}: {e['msg']}" for e in error.errors()]
    return JSONResponse({"error": "; ".join(problems)}, 400)


@contextmanager
def serve_launcher(port: int = LAUNCHER_PORT) -> Generator[None]:
    """Serve the launcher and stats pages in a background thread, for the proxy
    to pass requests on to."""
    config = uvicorn.Config(
        create_app(load_site()),
        log_config=None,
        log_level="warning",
        access_log=False,
        lifespan="off",
        timeout_graceful_shutdown=1,
    )
    server = uvicorn.Server(config)
    # Opened here, so that a port in use fails at once, and requests made
    # before the thread is ready wait for it.
    with socket.create_server(("127.0.0.1", port)) as listener:
        thread = Thread(target=server.run, args=([listener],), daemon=True)
        thread.start()
        try:
            yield
        finally:
            server.should_exit = True
            thread.join()
