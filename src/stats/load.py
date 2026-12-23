"""Stored results as the list measure.py works on."""

import re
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
            detail=detail(games[r.game], r.data),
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


def detail(game: Game, data: dict[str, Any]) -> list[Any]:
    """The part of a result that the game page's own panel counts, by the
    game's [stats]: for a split, the index of each part matched; for rounds,
    (name, passed) pairs. Nothing else in `data` leaves the server (Krillion
    keeps players' answers there)."""
    if split := game.stats.split:
        found: list[Any] = []
        for item in _list(data.get(split.field)):
            if not isinstance(item, str):
                continue
            part = next(
                (i for i, p in enumerate(split.parts) if re.search(p.match, item)),
                None,
            )
            if part is not None:
                found.append(part)
                if split.first_only:
                    break
        return found
    if rounds := game.stats.rounds:
        items = [
            cast(dict[str, Any], x)
            for x in _list(data.get(rounds.field))
            if isinstance(x, dict)
        ]
        return [
            (name, x.get(rounds.passed_key) is True)
            for x in items
            if isinstance(name := x.get(rounds.name_key), str)
        ]
    return []
