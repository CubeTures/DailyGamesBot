"""A game's group records, worded by the page (RECORD_TITLES and
recordValue() in frontend/src/lib/stats/stats.svelte.ts)."""

from typing import Any

from src.stats.measure import Measure
from src.stats.model import median
from src.stats.standings import NEED_IN_GAME, standings

# A faster win than this share of the usual time already knew the answer.
_FASTEST_CREDIBLE = 1 / 10


def records(m: Measure, game: str) -> list[dict[str, Any]]:
    """Each record's `kind`, `player` and `value`, and `day` if it has one."""
    found = (_best(m, game), _fastest(m, game), _streak(m, game), _champion(m, game))
    return [record for record in found if record]


def _best(m: Measure, game: str) -> dict[str, Any] | None:
    best = m.best(m.of(game))
    return best and {
        "kind": "best",
        "player": best.player,
        "value": {"score": best.score},
        "day": best.day,
    }


def _fastest(m: Measure, game: str) -> dict[str, Any] | None:
    """In a game that times itself, unless it's the best result too."""
    if not m.rule(game).own_time:
        return None
    rs = m.of(game)
    floor = (median(r.time for r in rs) or 0) * _FASTEST_CREDIBLE
    timed = [
        (r.time, r) for r in rs if r.won and r.time is not None and r.time >= floor
    ]
    if not timed:
        return None
    time, quickest = min(timed, key=lambda t: t[0])
    if quickest is m.best(rs):
        return None
    return {
        "kind": "fastest",
        "player": quickest.player,
        "value": {"time": time},
        "day": quickest.day,
    }


def _streak(m: Measure, game: str) -> dict[str, Any] | None:
    runs = [(m.streaks(m.of(game, p), m.today(game)), p) for p in m.players]
    if not runs:
        return None
    run, player = max(runs, key=lambda x: x[0].longest)
    if run.longest < 2:
        return None
    return {
        "kind": "streak",
        "player": player,
        "value": {"days": run.longest},
        "day": run.end,
        "live": run.now == run.longest,
    }


def _champion(m: Measure, game: str) -> dict[str, Any] | None:
    """Whoever tops the game page's standings."""
    ranked = standings(m, NEED_IN_GAME, game).ranked
    if len(ranked) < 2:
        return None
    return {
        "kind": "champion",
        "player": ranked[0].player,
        "value": {"share": ranked[0].value},
        "met": ranked[0].tally.met,
    }
