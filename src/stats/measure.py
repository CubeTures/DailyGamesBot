"""Everything the stats pages measure starts here: a flat list of results,
indexed, and each told its place in its puzzle.

A "meeting" is two players with a result for the same (game, puzzle); most
measures count those. In a big group there are millions, so they are counted
from each result's place in its puzzle, not listed. Days are counted from the
first one measured, and players and games are whatever IDs the results carry.
"""

import math
from bisect import bisect_left, bisect_right
from collections.abc import Iterable, Sequence

from src.stats.model import (
    Puzzle,
    Result,
    Rule,
    Streaks,
    Tally,
    median,
    round_half_up,
)

# How many of the latest meetings Tally.last keeps.
_LAST_MEETINGS = 5

type _Level = tuple[bool, bool, float]


class Measure:
    def __init__(
        self,
        results: Iterable[Result],
        rules: dict[str, Rule],
        players: Sequence[str],
        days: int,
        today: dict[str, int] | None = None,
    ) -> None:
        """`players` orders equal rows; `today` is each game's current day,
        the last one for games not given. Each result is told its place here,
        so a result can only be in one Measure."""
        self.players = list(players)
        self.days = days
        self.last = days - 1
        self.results = list(results)
        self._rules = rules
        self._today = today or {}
        # Results by game and player (None for any), in day order.
        self._index: dict[tuple[str | None, str | None], list[Result]] = {}
        for r in sorted(self.results, key=lambda r: r.day):
            for key in (
                (r.game, r.player),
                (r.game, None),
                (None, r.player),
                (None, None),
            ):
                self._index.setdefault(key, []).append(r)
        # Each game's scores in order, by game and player, for percentiles.
        self._worths: dict[tuple[str, str | None], list[float]] = {}
        self.puzzles = self._rank_puzzles()
        self._puzzle_of = {(p.game, p.puzzle): p for p in self.puzzles}

    def rule(self, game: str) -> Rule:
        return self._rules.get(game) or Rule()

    def today(self, game: str) -> int:
        return self._today.get(game, self.last)

    # ---- Order ----

    def level(self, r: Result) -> _Level:
        """Sorts results as the launcher's scoreboard does (rank() in
        frontend/src/lib/launcher/results.ts): losses last, then no score, then by score, losses too.
        The same level is a tie: time doesn't decide it."""
        score = r.score or 0.0
        if self.rule(r.game).higher_score_wins:
            score = -score
        return (r.lost, r.score is None, score)

    def order(self, r: Result) -> tuple[_Level, float, str]:
        """For places: level(), then time, then who finished first."""
        time = math.inf if r.time is None else r.time
        return (self.level(r), time, r.captured_at)

    def _rank_puzzles(self) -> list[Puzzle]:
        by_puzzle: dict[tuple[str, str], list[Result]] = {}
        for r in self.results:
            by_puzzle.setdefault((r.game, r.puzzle), []).append(r)
        puzzles = [
            Puzzle(game, puzzle, rs[0].day, sorted(rs, key=self.order))
            for (game, puzzle), rs in by_puzzle.items()
        ]
        puzzles.sort(key=lambda p: p.day)
        for p in puzzles:
            self._place(p.results)
        return puzzles

    def _place(self, ranked: list[Result]) -> None:
        """Tell a puzzle's results, best first, how each did."""
        size = len(ranked)
        first = 0  # of those tied
        while first < size:
            end = first + 1
            while end < size and self.level(ranked[end]) == self.level(ranked[first]):
                end += 1
            for i in range(first, end):
                r = ranked[i]
                r.place, r.field_size = i + 1, size
                r.beat, r.tied, r.fell = size - end, end - first - 1, first
            first = end

    # ---- Results and meetings ----

    def of(
        self,
        game: str | None = None,
        player: str | None = None,
        start: int | None = None,
        end: int | None = None,
    ) -> list[Result]:
        """Results in day order. Don't change the list: a query for the whole
        time gets the index's own."""
        rs = self._index.get((game, player), [])
        if start is None and end is None:
            return rs
        lo = 0 if start is None else bisect_left(rs, start, key=lambda r: r.day)
        hi = len(rs) if end is None else bisect_right(rs, end, key=lambda r: r.day)
        return rs[lo:hi]

    def tally(self, results: Iterable[Result]) -> Tally:
        """The whole record behind some results."""
        t = Tally()
        for r in results:
            t.won += r.beat
            t.drawn += r.tied
            t.lost += r.fell
            t.met += r.field_size - 1
            t.puzzles += r.field_size > 1
        return t

    def rivals(self, player: str, game: str | None = None) -> dict[str, Tally]:
        """A player's record against each other player, by their ID."""
        records: dict[str, Tally] = {}
        for mine in self.of(game, player):
            level = self.level(mine)
            for theirs in self._puzzle_of[mine.game, mine.puzzle].results:
                if theirs is mine:
                    continue
                t = records.setdefault(theirs.player, Tally())
                other = self.level(theirs)
                won, lost = level < other, level > other
                t.won += won
                t.lost += lost
                t.drawn += not (won or lost)
                t.met += 1
                t.puzzles += 1
                t.last.append(1.0 if won else 0.0 if lost else 0.5)
                del t.last[:-_LAST_MEETINGS]
        return records

    # ---- A player's own ----

    def percentile(self, r: Result, among: str | None = None) -> int:
        """The share of the game's results that `r` beats, ties counting
        half: everyone's, or only those of the player `among`."""
        key = (r.game, among)
        worths = self._worths.get(key)
        if worths is None:
            worths = self._worths[key] = sorted(map(self._worth, self.of(*key)))
        worth = self._worth(r)
        below = (bisect_left(worths, worth) + bisect_right(worths, worth)) / 2
        return round_half_up(below / len(worths) * 100)

    def _worth(self, r: Result) -> float:
        """Higher is better in every game."""
        if not r.won or r.score is None:
            return -math.inf
        return r.score if self.rule(r.game).higher_score_wins else -r.score

    def streaks(self, results: Iterable[Result], today: int) -> Streaks:
        """Days in a row with a result: the longest run, and the one still
        going if it reached `today` or the day before."""
        days = {r.day for r in results}
        run = longest = 0
        end = previous = None
        for day in sorted(days):
            run = run + 1 if previous == day - 1 else 1
            previous = day
            if run > longest:
                longest, end = run, day
        now = 0
        if days:
            # A result can already be filed ahead of today.
            day = max(days) if max(days) >= today else today - 1
            while day in days:
                now += 1
                day -= 1
        return Streaks(now, longest, end)

    def usual(self, results: Iterable[Result]) -> float | None:
        """The median score of wins; a mean would be ruined by one abandoned
        tab."""
        return median(r.score for r in results if r.won)

    def best(self, results: Iterable[Result]) -> Result | None:
        return min((r for r in results if r.won), key=self.order, default=None)
