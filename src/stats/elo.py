"""Elo ratings, the group page's other way to rank."""

import math

from src.stats.measure import Measure
from src.stats.model import Result, round_half_up

START_RATING = 1000.0
# Split over the opponents in a puzzle, so a big one doesn't count many times
# over.
_K = 20

# Each player's rating at the end of each day, None before their first meeting.
type Ratings = dict[str, list[int | None]]


def rate(m: Measure) -> Ratings:
    """A day's meetings are scored from the ratings it opened with."""
    players = dict.fromkeys([*m.players, *(r.player for r in m.results)])
    now = dict.fromkeys(players, START_RATING)
    met: set[str] = set()
    ratings: Ratings = {p: [] for p in players}
    # By puzzle, not by result: the odd puzzle is played over two game days,
    # and both sides of a meeting have to count at once.
    by_day: dict[int, list[list[Result]]] = {}
    for puzzle in m.puzzles:
        if len(puzzle.results) > 1:
            by_day.setdefault(puzzle.day, []).append(puzzle.results)
    for day in range(m.days):
        change = dict.fromkeys(players, 0.0)
        for results in by_day.get(day, []):
            for r in results:
                change[r.player] += _change(r, results, now)
                met.add(r.player)
        for p in players:
            now[p] += change[p]
            ratings[p].append(round_half_up(now[p]) if p in met else None)
    return ratings


def _change(r: Result, results: list[Result], now: dict[str, float]) -> float:
    """What a result earns against the others for its puzzle."""
    mine = now[r.player]
    expected = sum(
        1 / (1 + math.pow(10, (now[other.player] - mine) / 400))
        for other in results
        if other is not r
    )
    return _K * (r.beat + r.tied / 2 - expected) / (r.field_size - 1)
