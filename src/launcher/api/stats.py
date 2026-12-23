"""The stats pages' API.

Each route takes `token`, `tz` (the viewer's time zone) and who to compare:
`guilds` and `people`, comma-separated IDs of whole servers and of single
players, defaulting to the viewer's primary server. Whatever is asked for,
only players sharing a server with the viewer are ever read.
"""

from datetime import datetime, tzinfo
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from src.games.registry import GAMES_BY_NAME
from src.launcher.api.common import ApiError, Reply, known_players, player_of
from src.stats.game import game_page
from src.stats.group import Period, group_page
from src.stats.load import compared
from src.stats.player import player_page
from src.stats.view import View, build
from src.store import guilds, players, results


def get_people(params: dict[str, str]) -> Reply:
    """GET /api/stats/people: {"me", "primary", "servers": [{"id", "name",
    "members"}], "names"}, everyone the viewer can pick from, and {"games",
    "favourite"}, the games by how much they're played."""
    viewer = player_of(params.get("token"))
    known = known_players(viewer)
    games = compared(GAMES_BY_NAME)
    played = results.counts_by_game(known)
    ordered = sorted(
        games, key=lambda g: (-played.get(g, 0), games[g].title.casefold())
    )
    own = results.counts_by_game([viewer])
    return 200, {
        "games": ordered,
        # Where the "Games" link goes: what the viewer plays most.
        "favourite": max(ordered, key=lambda g: own.get(g, 0), default=None),
        "me": viewer,
        "primary": guilds.primary(viewer),
        "servers": [
            {"id": g.id, "name": g.name, "members": sorted(guilds.members(g.id))}
            for g in guilds.of_player(viewer)
        ],
        "names": players.names(known),
    }


def get_group(params: dict[str, str]) -> Reply:
    """GET /api/stats/group?period=week|month|all&back=N&by=share|elo&matrix=GAME"""
    view = _view(params)
    raw = params.get("period")
    period: Period = raw if raw in ("week", "all") else "month"
    try:
        back = int(params.get("back", "0"))
    except ValueError:
        back = 0
    matrix = params.get("matrix")
    if matrix not in view.games:
        matrix = None
    return 200, group_page(view, period, back, params.get("by") == "elo", matrix)


def get_player(params: dict[str, str]) -> Reply:
    """GET /api/stats/player?id=DISCORD_ID"""
    player = params.get("id", "")
    return 200, player_page(_view(params, player), player)


def get_game(params: dict[str, str]) -> Reply:
    """GET /api/stats/game?game=NAME&versus=DISCORD_ID"""
    game = params.get("game", "")
    view = _view(params)
    if game not in view.games:
        raise ApiError(404, "no such game")
    return 200, game_page(view, game, params.get("versus"))


def _view(params: dict[str, str], subject: str | None = None) -> View:
    """What a stats page is built from. `subject`, a player whose page it is,
    is compared whether or not they're picked, and one the viewer may not see
    is the same as one who doesn't exist."""
    viewer = player_of(params.get("token"))
    known = known_players(viewer)
    if subject is not None and subject not in known:
        raise ApiError(404, "no such player")
    picked = _picked(viewer, params) & known
    picked.add(viewer)
    if subject is not None:
        picked.add(subject)
    return build(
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
