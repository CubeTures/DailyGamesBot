"""The group page's awards for a period, worded by the page (AWARDS in
AwardFact.svelte). To add one, write a function here and list it in _AWARDS."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from src.stats.elo import Ratings
from src.stats.measure import Measure
from src.stats.model import Puzzle, Result, mean, round_half_up
from src.stats.view import FOUR_WEEKS, Span, result_json

type Award = dict[str, Any]


@dataclass(frozen=True)
class _Period:
    m: Measure
    span: Span
    ratings: Ratings
    results: list[Result]
    puzzles: list[Puzzle]


def awards(m: Measure, span: Span, ratings: Ratings) -> list[Award]:
    period = _Period(
        m,
        span,
        ratings,
        m.of(start=span.start, end=span.end),
        [p for p in m.puzzles if span.start <= p.day <= span.end],
    )
    return [award for give in _AWARDS if (award := give(period))]


def _best_result(period: _Period) -> Award | None:
    """Better than the most of its game's results, ever."""
    enough = 20  # results in the game, for a percentile to mean much
    m = period.m
    ranked = [
        (m.percentile(r), r)
        for r in period.results
        if r.won and len(m.of(r.game)) >= enough
    ]
    if not ranked:
        return None
    percent, best = min(ranked, key=lambda x: (-x[0], x[1].day))
    return {
        "kind": "best",
        "player": best.player,
        "game": best.game,
        "result": result_json(best),
        # Rounded up from "better than 99.6%", nothing is better than
        # everything.
        "percent": min(99, percent),
    }


def _most_improved(period: _Period) -> Award | None:
    """Whose results got most better, by their own standards, than in the
    four weeks before."""
    m, span = period.m, period.span
    if not span.days:
        return None
    enough_now, enough_before, least_gain = 5, 8, 3

    def standard(results: list[Result]) -> float:
        return mean([m.percentile(r, r.player) for r in results]) or 0

    gains: list[tuple[int, str]] = []
    for player in m.players:
        now = m.of(None, player, span.start, span.end)
        before = m.of(None, player, max(0, span.start - FOUR_WEEKS), span.start - 1)
        if len(now) >= enough_now and len(before) >= enough_before:
            gains.append((round_half_up(standard(now) - standard(before)), player))
    gain, player = max(gains, key=lambda x: x[0], default=(0, ""))
    if gain < least_gain:
        return None
    return {"kind": "improved", "player": player, "points": gain}


def _upset(period: _Period) -> Award | None:
    """The win over whoever was rated furthest above the winner."""
    first_rated_day = 14  # ratings mean little in the first two weeks
    biggest = 40  # the least gap that counts
    upset: tuple[Result, Result] | None = None
    for puzzle in period.puzzles:
        if puzzle.day < first_rated_day:
            continue
        opened = {
            r.player: rating
            for r in puzzle.results
            if (rating := period.ratings[r.player][puzzle.day - 1]) is not None
        }
        favorites = _favorites(puzzle.results, opened)
        for winner in puzzle.results:
            beaten = favorites[len(puzzle.results) - winner.beat]
            if beaten is None or winner.player not in opened:
                continue
            gap = opened[beaten.player] - opened[winner.player]
            if gap > biggest:
                biggest, upset = gap, (winner, beaten)
    if upset is None:
        return None
    winner, beaten = upset
    return {
        "kind": "upset",
        "player": winner.player,
        "game": winner.game,
        "result": result_json(winner),
        "other": result_json(beaten),
    }


def _favorites(ranked: list[Result], opened: dict[str, int]) -> list[Result | None]:
    """The highest rated player from each place down, so that a puzzle's
    meetings needn't be listed; the last, past the end, is None."""
    favorites: list[Result | None] = [None]
    favorite: Result | None = None
    for r in reversed(ranked):
        if r.player in opened and (
            favorite is None or opened[r.player] > opened[favorite.player]
        ):
            favorite = r
        favorites.append(favorite)
    return favorites[::-1]


def _photo_finish(period: _Period) -> Award | None:
    """The closest win on time, in a game that times itself."""
    most_seconds = 15
    m = period.m
    closest: tuple[float, Puzzle] | None = None
    for puzzle in period.puzzles:
        if len(puzzle.results) < 2 or not m.rule(puzzle.game).own_time:
            continue
        first, second = puzzle.results[:2]
        if first.won and first.tied and first.time and second.time:
            gap = second.time - first.time
            if gap <= most_seconds and (closest is None or gap < closest[0]):
                closest = (gap, puzzle)
    if closest is None:
        return None
    gap, puzzle = closest
    return {
        "kind": "photo",
        "day": puzzle.day,
        "player": puzzle.results[0].player,
        "game": puzzle.game,
        "other": puzzle.results[1].player,
        "seconds": max(1, round_half_up(gap)),
    }


def _all_rounder(period: _Period) -> Award | None:
    """Who played the most different games."""
    least = 3
    span = period.span
    played = [
        (len({r.game for r in period.m.of(None, p, span.start, span.end)}), p)
        for p in period.m.players
    ]
    games, player = max(played, key=lambda x: x[0], default=(0, ""))
    if games < least:
        return None
    return {"kind": "allrounder", "player": player, "games": games}


def _fullest_puzzle(period: _Period) -> Award | None:
    """The puzzle most played, the latest of equals."""
    least = 3
    if not period.puzzles:
        return None
    fullest = min(period.puzzles, key=lambda p: (-len(p.results), -p.day))
    if len(fullest.results) < least:
        return None
    return {
        "kind": "fullest",
        "game": fullest.game,
        "players": len(fullest.results),
        "day": fullest.day,
        "winner": fullest.results[0].player,
    }


# In the order shown.
_AWARDS: list[Callable[[_Period], Award | None]] = [
    _best_result,
    _most_improved,
    _upset,
    _photo_finish,
    _all_rounder,
    _fullest_puzzle,
]
