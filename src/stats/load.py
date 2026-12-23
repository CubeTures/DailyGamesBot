"""Stored results as the list measure.py works on."""

from collections.abc import Iterable
from datetime import tzinfo
from typing import Any, cast

from src.games.models import Game
from src.stats.measure import Result, Rule
from src.store.results import PlayerResult


def compared(games: dict[str, Game]) -> dict[str, Game]:
    """The games the stats pages cover: co-op games have no winner."""
    return {name: game for name, game in games.items() if not game.coop}


def rules(games: dict[str, Game]) -> dict[str, Rule]:
    return {
        name: Rule(game.higher_score_wins, game.own_time)
        for name, game in games.items()
    }


def load(
    stored: Iterable[PlayerResult],
    games: dict[str, Game],
    first_day: int,
    zone: tzinfo,
) -> list[Result]:
    """The results of the games in `games`; `first_day` (a date's ordinal) is
    day 0, and hours of the day are in `zone`."""
    return [
        Result(
            game=r.game,
            player=r.discord_id,
            puzzle=r.puzzle_id,
            day=r.game_day.toordinal() - first_day,
            score=_number(r.data.get("score")),
            lost=r.data.get("won") is False,
            time=_number(r.data.get("time_secs")),
            captured_at=r.captured_at.isoformat(),
            hour=r.captured_at.astimezone(zone).hour,
            detail=detail(r.game, r.data),
        )
        for r in stored
        if r.game in games
    ]


def _number(value: object) -> float | None:
    if isinstance(value, bool) or not isinstance(value, int | float):
        return None
    return value


def _list(value: object) -> list[Any]:
    return cast(list[Any], value) if isinstance(value, list) else []


def detail(game: str, data: dict[str, Any]) -> list[Any]:
    """The part of a result that the game page's own panel uses: the tiers,
    sides or groups it counts, or Gauntle's [round, flawless] pairs. Nothing
    else in `data` leaves the server (Krillion keeps players' answers there)."""
    if game == "gauntle":
        rounds = [cast(dict[str, Any], g) for g in _list(data.get("games"))
                  if isinstance(g, dict)]  # fmt: skip
        return [
            (g["name"], g.get("flawless") is True)
            for g in rounds
            if isinstance(g.get("name"), str)
        ]
    if game == "krillion":
        return _strings(data.get("tiers"))
    if game == "fermi":
        return _strings(data.get("sides"))
    rows = _strings(data.get("rows"))
    if game == "costcodle" and rows:
        first = rows[0]
        if "arrow_up" in first:
            return ["low"]
        return ["high"] if "arrow_down" in first else ["exact"]
    if game == "connections":
        # The color of the first row that's all one color: ":yellow_square:…".
        for row in rows:
            squares = row.replace("::", ": :").split()
            if squares and len(set(squares)) == 1:
                return [squares[0].strip(":").split("_")[0]]
    return []


def _strings(value: object) -> list[str]:
    return [x for x in _list(value) if isinstance(x, str)]
