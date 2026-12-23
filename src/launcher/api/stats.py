"""The stats pages' API.

Each route but /people takes `tz` (the viewer's time zone) and who to compare:
`guilds` and `people`, comma-separated IDs of whole servers and of single
players, defaulting to the viewer's primary server. Whatever is asked for,
only players sharing a server with the viewer are ever read.
"""

from dataclasses import dataclass
from datetime import datetime, tzinfo
from typing import Annotated, Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException

from src.games.registry import GAMES_BY_NAME
from src.launcher.api.common import Viewer, known_players
from src.stats.game import game_page
from src.stats.group import Period, group_page
from src.stats.load import compared
from src.stats.player import player_page
from src.stats.view import View, build
from src.store import guilds, players, results

router = APIRouter()


@dataclass
class _Compared:
    """The parameters every page takes."""

    viewer: Viewer
    guilds: str = ""
    people: str = ""
    tz: str = ""


_Asked = Annotated[_Compared, Depends()]


@router.get("/people")
def get_people(viewer: Viewer) -> dict[str, Any]:
    """{"me", "primary", "servers": [{"id", "name", "members"}], "names"},
    everyone the viewer can pick from, and {"games", "favourite"}, the games
    by how much they're played."""
    known = known_players(viewer)
    games = compared(GAMES_BY_NAME)
    played = results.counts_by_game(known)
    ordered = sorted(
        games, key=lambda g: (-played.get(g, 0), games[g].title.casefold())
    )
    own = results.counts_by_game([viewer])
    return {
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


@router.get("/group")
def get_group(
    asked: _Asked, period: str = "", back: str = "", by: str = "", matrix: str = ""
) -> dict[str, Any]:
    """`period` is week, month or all, `back` how many before the current one,
    `by` share or elo, and `matrix` a game."""
    view = _view(asked)
    shown: Period = period if period in ("week", "all") else "month"
    return group_page(
        view,
        shown,
        int(back) if back.isdecimal() else 0,
        by == "elo",
        matrix if matrix in view.games else None,
    )


@router.get("/player")
def get_player(asked: _Asked, id: str = "") -> dict[str, Any]:
    return player_page(_view(asked, id), id)


@router.get("/game")
def get_game(asked: _Asked, game: str = "", versus: str = "") -> dict[str, Any]:
    """`versus` is the ID of a player to compare with."""
    view = _view(asked)
    if game not in view.games:
        raise HTTPException(404, "no such game")
    return game_page(view, game, versus)


def _view(asked: _Compared, subject: str | None = None) -> View:
    """What a stats page is built from. `subject`, a player whose page it is,
    is compared whether or not they're picked, and one the viewer may not see
    is the same as one who doesn't exist."""
    viewer = asked.viewer
    known = known_players(viewer)
    if subject is not None and subject not in known:
        raise HTTPException(404, "no such player")
    picked = _picked(asked) & known
    picked.add(viewer)
    if subject is not None:
        picked.add(subject)
    return build(
        results.of_players(sorted(known)),
        GAMES_BY_NAME,
        viewer,
        picked,
        players.names(known),
        datetime.now(_zone(asked.tz)),
    )


def _picked(asked: _Compared) -> set[str]:
    if not asked.guilds and not asked.people:
        primary = guilds.primary(asked.viewer)
        return guilds.members(primary) if primary else set()
    picked = set(asked.people.split(","))
    wanted = set(asked.guilds.split(","))
    for guild in guilds.of_player(asked.viewer):
        if guild.id in wanted:
            picked |= guilds.members(guild.id)
    return picked


def _zone(name: str) -> tzinfo:
    """The named IANA time zone, else the server's own."""
    if name:
        try:
            return ZoneInfo(name)
        except (ZoneInfoNotFoundError, ValueError, OSError):
            pass
    local = datetime.now().astimezone().tzinfo
    assert local is not None
    return local
