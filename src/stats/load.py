"""Stored results as the list measure.py works on."""

from collections.abc import Iterable
from datetime import tzinfo

from src.games.models import Game
from src.stats import panel
from src.stats.model import Result, Rule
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
            detail=panel.read(games[r.game], r.data),
        )
        for r in stored
        if r.game in games
    ]


def _number(value: object) -> float | None:
    if isinstance(value, bool) or not isinstance(value, int | float):
        return None
    return value
