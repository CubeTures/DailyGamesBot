"""Serves the launcher and stats pages and their JSON API: the player's
servers, the results its scoreboard reads, their streaks, the role
subscriptions its bells toggle, the games each player has hidden, the servers
they invite others from to their co-op games, and the stats pages' numbers.

Players are identified by the token from their /play link, which the store
maps to their Discord ID (see store/players.py). A page is only sent for a
working token, from the link's ?token= or the cookie set when it was opened;
anyone else gets a page telling them to run /play. The API takes the token as
a parameter.
"""

import json
from collections import Counter
from collections.abc import Callable, Generator
from contextlib import contextmanager
from datetime import date, datetime, tzinfo
from functools import partial
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from typing import Any, cast
from urllib.parse import parse_qs, quote, urlsplit
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from src import announce
from src.games.registry import GAMES_BY_NAME
from src.launcher.build import (
    TOKEN_PLACEHOLDER,
    render_locked,
    write_launcher,
    write_stats,
)
from src.proxy.capture import ENTER_PATH, TOKEN_COOKIE, token_cookie
from src.settings import LAUNCHER_PORT
from src.stats import view as stats_view
from src.stats.game import game_page
from src.stats.group import Period, group_page
from src.stats.load import compared
from src.stats.player import player_page
from src.store import (
    guilds,
    hidden_games,
    invites,
    players,
    results,
    subscriptions,
)

Reply = tuple[int, Any]


def _get_results(params: dict[str, str]) -> Reply:
    """GET /api/results?day=YYYY-MM-DD&token=TOKEN&guild=ID: that game day's
    results of the players registered with server ID, if the viewer is too,
    and the viewer's own. `guild=all` takes every server the viewer is
    registered with, and marks the results of their primary server's players
    with "in_primary": true."""
    discord_id = _player(params.get("token"))
    # The page sends the viewer's local date; fall back to the server's.
    day = _parse_day(params.get("day")) or date.today()
    guild_id = params.get("guild") or None
    shown = _results_json(
        results.on_day(day, discord_id, guild_id), _known_players(discord_id)
    )
    if guild_id == results.ALL_GUILDS:
        primary = guilds.primary(discord_id)
        in_primary: set[str] = guilds.members(primary) if primary else set()
        for row in shown:
            row["in_primary"] = row["discord_id"] in in_primary
    return 200, shown


def _get_me(params: dict[str, str]) -> Reply:
    """GET /api/me?token=TOKEN: {"discord_id", "guilds": [{"id", "name"}],
    "primary_guild"} of the token's player, with the servers they're
    registered with."""
    discord_id = _player(params.get("token"))
    return 200, {
        "discord_id": discord_id,
        "guilds": [{"id": g.id, "name": g.name} for g in guilds.of_player(discord_id)],
        "primary_guild": guilds.primary(discord_id),
    }


def _get_streaks(params: dict[str, str]) -> Reply:
    """GET /api/streaks?token=TOKEN: {"streaks": {game: {"days", "last_day"}}},
    each game's latest run of game days in a row the player has a result for.
    The page decides whether it's still going from the game's current day."""
    discord_id = _player(params.get("token"))
    return 200, {
        "streaks": {
            game: {"days": s.days, "last_day": s.last_day.isoformat()}
            for game, s in results.streaks(discord_id).items()
        }
    }


def _get_subscriptions(params: dict[str, str]) -> Reply:
    """GET /api/subscriptions?token=TOKEN: the games whose role they want."""
    discord_id = _player(params.get("token"))
    return 200, {"games": subscriptions.subscribed_games(discord_id)}


def _get_hidden(params: dict[str, str]) -> Reply:
    """GET /api/hidden?token=TOKEN: {game: "card" | "all"} for the games
    they've hidden."""
    discord_id = _player(params.get("token"))
    return 200, {"games": hidden_games.levels(discord_id)}


def _get_invites(params: dict[str, str]) -> Reply:
    """GET /api/invites?token=TOKEN: {"games": {game: [guild ID]}}, the
    servers they picked to invite others from for each co-op game they've
    picked for. A game not listed invites from all their servers."""
    discord_id = _player(params.get("token"))
    return 200, {"games": invites.picks(discord_id)}


# ---- Stats ----
#
# Each takes `token`, `tz` (the viewer's time zone) and who to compare:
# `guilds` and `people`, comma-separated IDs of whole servers and of single
# players, defaulting to the viewer's primary server. Whatever is asked for,
# only players sharing a server with the viewer are ever read.


def _get_stats_people(params: dict[str, str]) -> Reply:
    """GET /api/stats/people: {"me", "primary", "servers": [{"id", "name",
    "members"}], "names"}, everyone the viewer can pick from, and {"games",
    "favourite"}, the games by how much they're played."""
    viewer = _player(params.get("token"))
    known = _known_players(viewer)
    games = compared(GAMES_BY_NAME)
    stored = [r for r in results.of_players(sorted(known)) if r.game in games]
    played = Counter(r.game for r in stored)
    ordered = sorted(games, key=lambda g: (-played[g], games[g].title.casefold()))
    own = Counter(r.game for r in stored if r.discord_id == viewer)
    return 200, {
        "games": ordered,
        # Where the "Games" link goes: what the viewer plays most.
        "favourite": max(ordered, key=lambda g: own[g], default=None),
        "me": viewer,
        "primary": guilds.primary(viewer),
        "servers": [
            {"id": g.id, "name": g.name, "members": sorted(guilds.members(g.id))}
            for g in guilds.of_player(viewer)
        ],
        "names": players.names(known),
    }


def _get_stats_group(params: dict[str, str]) -> Reply:
    """GET /api/stats/group?period=week|month|all&back=N&by=share|elo&matrix=GAME"""
    view = _stats_view(params)
    raw = params.get("period")
    period: Period = raw if raw in ("week", "all") else "month"
    try:
        back = int(params.get("back", "0"))
    except ValueError:
        back = 0
    matrix = params.get("matrix")
    return 200, group_page(
        view,
        period,
        back,
        params.get("by") == "elo",
        matrix if matrix in view.games else None,
    )


def _get_stats_player(params: dict[str, str]) -> Reply:
    """GET /api/stats/player?id=DISCORD_ID"""
    player = params.get("id", "")
    return 200, player_page(_stats_view(params, player), player)


def _get_stats_game(params: dict[str, str]) -> Reply:
    """GET /api/stats/game?game=NAME&versus=DISCORD_ID"""
    game = params.get("game", "")
    view = _stats_view(params)
    if game not in compared(GAMES_BY_NAME):
        return _error(404, "no such game")
    return 200, game_page(view, game, params.get("versus"))


def _stats_view(params: dict[str, str], subject: str | None = None) -> stats_view.View:
    """What a stats page is built from. `subject`, a player whose page it is,
    is compared whether or not they're picked, and one the viewer may not see
    is the same as one who doesn't exist."""
    viewer = _player(params.get("token"))
    known = _known_players(viewer)
    if subject is not None and subject not in known:
        raise _ApiError(404, "no such player")
    picked = _picked(viewer, params) & known
    picked.add(viewer)
    if subject is not None:
        picked.add(subject)
    return stats_view.build(
        results.of_players(sorted(known)),
        GAMES_BY_NAME,
        viewer,
        picked,
        players.names(known),
        datetime.now(_zone(params.get("tz"))),
    )


def _picked(viewer: str, params: dict[str, str]) -> set[str]:
    if "guilds" not in params and "people" not in params:
        primary = guilds.primary(viewer)
        return guilds.members(primary) if primary else set()
    picked = set(params.get("people", "").split(","))
    wanted = set(params.get("guilds", "").split(","))
    for guild in guilds.of_player(viewer):
        if guild.id in wanted:
            picked |= guilds.members(guild.id)
    return picked


def _zone(name: str | None) -> tzinfo:
    """The named IANA time zone, else the server's own."""
    if name:
        try:
            return ZoneInfo(name)
        except (ZoneInfoNotFoundError, ValueError, OSError):
            pass
    local = datetime.now().astimezone().tzinfo
    assert local is not None
    return local


def _post_subscription(body: bytes) -> Reply:
    """POST /api/subscriptions {"token", "game", "subscribed"}."""
    discord_id, game, subscribed = _player_game_value(body, "subscribed")
    if not isinstance(subscribed, bool):
        return _error(400, "need token, game and subscribed")
    subscriptions.save(subscriptions.Subscription(discord_id, game, subscribed))
    return 200, {"ok": True}


def _post_hidden(body: bytes) -> Reply:
    """POST /api/hidden {"token", "game", "level"}, where level is "shown",
    "card" or "all"."""
    discord_id, game, level = _player_game_value(body, "level")
    if not hidden_games.is_hide_level(level):
        return _error(400, "level must be shown, card or all")
    hidden_games.set_level(discord_id, game, level)
    return 200, {"ok": True}


def _post_invites(body: bytes) -> Reply:
    """POST /api/invites {"token", "game", "guilds": [guild ID]}, for a co-op
    game; servers they aren't registered with are dropped."""
    discord_id, game, raw = _player_game_value(body, "guilds")
    if not GAMES_BY_NAME[game].coop:
        return _error(400, "not a co-op game")
    items = cast(list[Any], raw) if isinstance(raw, list) else None
    if items is None or not all(isinstance(item, str) for item in items):
        return _error(400, "guilds must be a list of server IDs")
    registered = {g.id for g in guilds.of_player(discord_id)}
    invites.save(discord_id, game, [g for g in items if g in registered])
    return 200, {"ok": True}


_GET_ROUTES: dict[str, Callable[[dict[str, str]], Reply]] = {
    "/api/me": _get_me,
    "/api/results": _get_results,
    "/api/streaks": _get_streaks,
    "/api/subscriptions": _get_subscriptions,
    "/api/hidden": _get_hidden,
    "/api/invites": _get_invites,
    "/api/stats/people": _get_stats_people,
    "/api/stats/group": _get_stats_group,
    "/api/stats/player": _get_stats_player,
    "/api/stats/game": _get_stats_game,
}
_POST_ROUTES: dict[str, Callable[[bytes], Reply]] = {
    "/api/subscriptions": _post_subscription,
    "/api/hidden": _post_hidden,
    "/api/invites": _post_invites,
}


_LAUNCHER_PATHS = {"/", "/index.html"}
_STATS_PATHS = {"/stats", "/stats/"}
# /join/<game>?to=PATH: a co-op game's "join them" link (see the bot's
# announcer.join_url).
_JOIN_PREFIX = "/join/"


class _LauncherRequestHandler(BaseHTTPRequestHandler):
    def __init__(
        self, *args: Any, launcher_page: str, stats_page: str, **kwargs: Any
    ) -> None:
        self.launcher_page = launcher_page
        self.stats_page = stats_page
        super().__init__(*args, **kwargs)

    def do_GET(self) -> None:
        url = urlsplit(self.path)
        params = {key: values[0] for key, values in parse_qs(url.query).items()}
        route = _GET_ROUTES.get(url.path)
        if route is not None:
            self._send_json(*_answer(route, params))
        elif url.path in _LAUNCHER_PATHS:
            self._send_page(self.launcher_page, params.get("token"))
        elif url.path in _STATS_PATHS:
            self._send_page(self.stats_page, params.get("token"))
        elif url.path.startswith(_JOIN_PREFIX):
            self._join(url.path.removeprefix(_JOIN_PREFIX), params.get("to", ""))
        else:
            self._send_json(*_error(404, "not found"))

    def do_POST(self) -> None:
        route = _POST_ROUTES.get(urlsplit(self.path).path)
        if route is None:
            self._send_json(*_error(404, "not found"))
            return
        length = int(self.headers.get("Content-Length") or 0)
        self._send_json(*_answer(route, self.rfile.read(length)))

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
            self._send_json(*_error(404, "not found"))
        elif token is None or players.discord_id_for(token) is None:
            self._send_page(self.launcher_page, None)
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
    handler = partial(
        _LauncherRequestHandler,
        launcher_page=write_launcher(),
        stats_page=write_stats(),
    )
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        yield
    finally:
        server.shutdown()


def _known_players(discord_id: str) -> set[str]:
    """The viewer and everyone sharing a server with them: the only players
    a co-op game's announcement shows them."""
    known = {discord_id}
    for guild in guilds.of_player(discord_id):
        known |= guilds.members(guild.id)
    return known


def _results_json(
    day_results: list[results.StoredResult], known: set[str]
) -> list[dict[str, Any]]:
    """The scoreboard's rows: one per result, except that a co-op game's
    results of the day are one row per player, summed (see _coop_day_json),
    in the place of their first."""
    # Each row's results: one, or a player's day of a co-op game.
    groups: dict[object, list[results.StoredResult]] = {}
    for result in day_results:
        game = GAMES_BY_NAME.get(result.game)
        key = (result.game, result.discord_id) if game and game.coop else result.id
        groups.setdefault(key, []).append(result)
    return [
        _coop_day_json(group, known)
        if isinstance(key, tuple)
        else _result_json(group[0])
        for key, group in groups.items()
    ]


def _coop_day_json(own: list[results.StoredResult], known: set[str]) -> dict[str, Any]:
    """A player's day of a co-op game as one row: `score` and `time_secs`
    summed over the shared games they finished, `puzzles` counting them,
    and the announcement of each, ranking only the players the viewer
    knows (see _known_players), with `names` of those it mentions: they may
    have no row on the scoreboard shown to take a name from."""
    game = GAMES_BY_NAME[own[0].game]
    latest = own[-1]
    row = _result_json(latest)
    scores = [
        r.data["score"] for r in own if isinstance(r.data.get("score"), int | float)
    ]
    times = [
        r.data["time_secs"]
        for r in own
        if isinstance(r.data.get("time_secs"), int | float)
    ]
    row["data"] = {
        "score": sum(scores) if scores else None,
        "time_secs": sum(times) if times else None,
        "puzzles": len(own),
    }
    shared = [results.of_puzzle(game.name, r.puzzle_id) for r in own]
    row["announcement"] = "\n\n".join(
        announce.render_coop(
            game, results_, game_mention=f"<@&{game.name}>", members=known
        )
        for results_ in shared
    )
    row["names"] = {
        r.discord_id: r.player_name
        for results_ in shared
        for r in results_
        if r.discord_id in known and r.player_name
    }
    return row


def _result_json(result: results.StoredResult) -> dict[str, Any]:
    game = GAMES_BY_NAME.get(result.game)
    return {
        "game": result.game,
        "discord_id": result.discord_id,
        "name": result.player_name,
        "puzzle_id": result.puzzle_id,
        "data": result.data,
        "captured_at": result.captured_at.isoformat(),
        "streak": result.streak,
        # What the bot posts, or None if the game's config is gone. The page
        # has no role IDs, so the role mention carries the game's name instead.
        "announcement": (
            announce.render_result(game, result, game_mention=f"<@&{game.name}>")
            if game
            else None
        ),
    }


def _player(token: object) -> str:
    """The Discord ID a token from a /play link stands for."""
    discord_id = players.discord_id_for(token) if isinstance(token, str) else None
    if discord_id is None:
        # Never issued, or an admin has reset it since.
        raise _ApiError(401, "link expired; run /play for a new one")
    return discord_id


def _player_game_value(body: bytes, key: str) -> tuple[str, str, object]:
    """The player its `token` stands for, `game` and the value of `key` from
    a JSON body."""
    try:
        payload: Any = json.loads(body)
    except ValueError:
        payload = None
    fields = cast(dict[str, Any], payload) if isinstance(payload, dict) else {}
    game = fields.get("game")
    if game not in GAMES_BY_NAME:
        raise _ApiError(400, f"need token, game and {key}")
    return _player(fields.get("token")), cast(str, game), fields.get(key)


def _parse_day(raw: str | None) -> date | None:
    """A YYYY-MM-DD date, or None if it's missing or invalid."""
    try:
        return date.fromisoformat(raw or "")
    except ValueError:
        return None


def _error(status: int, message: str) -> Reply:
    return status, {"error": message}


class _ApiError(Exception):
    """Raised by a route to reply with an error."""

    def __init__(self, status: int, message: str) -> None:
        super().__init__(message)
        self.reply = _error(status, message)


def _answer[T](route: Callable[[T], Reply], request: T) -> Reply:
    try:
        return route(request)
    except _ApiError as e:
        return e.reply
