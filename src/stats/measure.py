"""Everything the stats pages measure, from a flat list of results.

A "meeting" is two players with a result for the same (game, puzzle); most
measures count those. In a big group there are millions, so they are counted
from each result's place in its puzzle, not listed. Days are counted from the
first one measured, and players and games are whatever IDs the results carry.
"""

import math
from bisect import bisect_left, bisect_right
from collections.abc import Callable, Iterable, Sequence
from dataclasses import dataclass, field
from typing import Any

# K in Elo, split over the opponents in a puzzle.
_K = 20
_START_RATING = 1000.0


@dataclass(frozen=True)
class Rule:
    """What the maths needs to know about a game."""

    higher_score_wins: bool = False
    # Times itself; other games' times are mostly wall clock.
    own_time: bool = False


@dataclass(eq=False)
class Result:
    game: str
    player: str
    puzzle: str
    day: int
    score: float | None
    lost: bool = False
    time: float | None = None
    captured_at: str = ""
    hour: int = 0
    # Fields only this game has; see load.detail().
    detail: list[Any] = field(default_factory=list[Any])
    # Filled in by Measure: where it came in its puzzle (score, then time) and
    # the meetings it won, tied and lost.
    place: int = 0
    field_size: int = 0
    beat: int = 0
    tied: int = 0
    fell: int = 0

    @property
    def won(self) -> bool:
        return not self.lost and self.score is not None


@dataclass(eq=False)
class Puzzle:
    game: str
    puzzle: str
    day: int
    results: list[Result]  # best first


@dataclass
class Tally:
    """A record of meetings."""

    won: int = 0
    drawn: int = 0
    lost: int = 0
    met: int = 0
    puzzles: int = 0
    # The latest meetings, oldest first: 1 won, 0.5 tied, 0 lost.
    last: list[float] = field(default_factory=list[float])

    @property
    def exact(self) -> float | None:
        """Rivals beaten, in percent; a tie counts half."""
        return (self.won + self.drawn / 2) / self.met * 100 if self.met else None

    @property
    def share(self) -> int | None:
        return None if self.exact is None else round_half_up(self.exact)


@dataclass
class Standing:
    player: str
    played: int
    tally: Tally
    firsts: int
    value: int | None = None  # None: too few meetings to rank
    rank: int | None = None


@dataclass(frozen=True)
class Standings:
    rows: list[Standing]
    least: int  # shared puzzles needed to be ranked


@dataclass(frozen=True)
class Streaks:
    now: int
    longest: int
    end: int | None  # the day the longest ended on


def round_half_up(x: float) -> int:
    """JavaScript's Math.round(): Python's round() takes 2.5 to 2."""
    return math.floor(x + 0.5)


def median(values: Iterable[float | None]) -> float | None:
    s = sorted(x for x in values if x is not None)
    if not s:
        return None
    m = len(s) // 2
    return s[m] if len(s) % 2 else (s[m - 1] + s[m]) / 2


def mean(values: Sequence[float]) -> float | None:
    return sum(values) / len(values) if values else None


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
        self.rules = rules
        self.players = list(players)
        self.days = days
        self.last = days - 1
        self.today = today or {}
        self.results = list(results)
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
        self._elo: dict[str | None, dict[str, list[int | None]]] = {}
        self._sorted: dict[int, list[float]] = {}
        self.puzzles = self._rank_puzzles()
        self._puzzle_of = {(p.game, p.puzzle): p for p in self.puzzles}

    def rule(self, game: str) -> Rule:
        return self.rules.get(game) or Rule()

    # ---- Order ----

    def level(self, a: Result, b: Result) -> int:
        """Below 0 if `a` beats `b`, 0 for a tie, as on the launcher's
        scoreboard (compareResults() in app.js): losses last, then no score,
        then by score, losses too. Time doesn't decide it."""
        ka, kb = self._level_key(a), self._level_key(b)
        return (ka > kb) - (ka < kb)

    def _level_key(self, r: Result) -> tuple[bool, bool, float]:
        score = r.score or 0.0
        if self.rule(r.game).higher_score_wins:
            score = -score
        return (r.lost, r.score is None, score)

    def order(self, r: Result) -> tuple[tuple[bool, bool, float], float, str]:
        """For places: level(), then time, then who finished first."""
        time = math.inf if r.time is None else r.time
        return (self._level_key(r), time, r.captured_at)

    def _rank_puzzles(self) -> list[Puzzle]:
        by: dict[tuple[str, str], list[Result]] = {}
        for r in self.results:
            by.setdefault((r.game, r.puzzle), []).append(r)
        puzzles = [
            Puzzle(game, puzzle, rs[0].day, sorted(rs, key=self.order))
            for (game, puzzle), rs in by.items()
        ]
        puzzles.sort(key=lambda p: p.day)
        for p in puzzles:
            rs, n, i = p.results, len(p.results), 0
            while i < n:
                j = i + 1
                while j < n and self.level(rs[i], rs[j]) == 0:
                    j += 1
                for k in range(i, j):
                    r = rs[k]
                    r.place, r.field_size = k + 1, n
                    r.beat, r.tied, r.fell = n - j, j - i - 1, i
                i = j
        return puzzles

    # ---- Queries ----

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

    def each(
        self,
        f: Callable[[Result, Result, float], None],
        game: str | None = None,
        a: str | None = None,
        start: int | None = None,
        end: int | None = None,
    ) -> None:
        """f(mine, theirs, got) for every meeting. got: 1 won, 0.5 tied, 0
        lost."""
        for x in self.of(game, a, start, end):
            for y in self._puzzle_of[x.game, x.puzzle].results:
                if x is not y:
                    c = self.level(x, y)
                    f(x, y, 1.0 if c < 0 else 0.0 if c else 0.5)

    def tally(self, rs: Iterable[Result]) -> Tally:
        """The whole record behind some results."""
        t = Tally()
        for r in rs:
            t.won += r.beat
            t.drawn += r.tied
            t.lost += r.fell
            t.met += r.field_size - 1
            t.puzzles += r.field_size > 1
        return t

    def rivals(self, a: str, game: str | None = None) -> dict[str, Tally]:
        """A player's record against each other player, by their ID."""
        by: dict[str, Tally] = {}

        def add(_: Result, y: Result, got: float) -> None:
            t = by.setdefault(y.player, Tally())
            if got == 1:
                t.won += 1
            elif got:
                t.drawn += 1
            else:
                t.lost += 1
            t.met += 1
            t.puzzles += 1
            t.last.append(got)
            del t.last[:-5]

        self.each(add, game=game, a=a)
        return by

    def versus(self, a: str, b: str, game: str | None = None) -> Tally:
        return self.rivals(a, game).get(b) or Tally()

    # ---- Ratings ----

    def elo(self, game: str | None = None) -> dict[str, list[int | None]]:
        """Each player's rating at the end of each day, None before their
        first meeting. A day's meetings are scored from the ratings it opened
        with, and K is split over the field, so a big puzzle doesn't count
        many times over."""
        if game in self._elo:
            return self._elo[game]
        ids = dict.fromkeys([*self.players, *(r.player for r in self.results)])
        now = dict.fromkeys(ids, _START_RATING)
        met: set[str] = set()
        out: dict[str, list[int | None]] = {p: [] for p in ids}
        # By puzzle, not by result: the odd puzzle is played over two game
        # days, and both sides of a meeting have to count at once.
        puzzles = [
            p
            for p in self.puzzles
            if len(p.results) > 1 and (game is None or p.game == game)
        ]
        i = 0
        for day in range(self.days):
            change = dict.fromkeys(ids, 0.0)
            while i < len(puzzles) and puzzles[i].day == day:
                rs = puzzles[i].results
                for x in rs:
                    expected = 0.0
                    for y in rs:
                        if y is not x:
                            diff = now[y.player] - now[x.player]
                            expected += 1 / (1 + math.pow(10, diff / 400))
                    got = x.beat + x.tied / 2
                    change[x.player] += _K * (got - expected) / (x.field_size - 1)
                    met.add(x.player)
                i += 1
            for p in ids:
                now[p] += change[p]
                out[p].append(round_half_up(now[p]) if p in met else None)
        self._elo[game] = out
        return out

    # ---- Standings ----

    def standings(
        self,
        need: int,
        game: str | None = None,
        start: int | None = None,
        end: int | None = None,
        by_elo: bool = False,
    ) -> Standings:
        """One row per player who played in the period, best first. Those with
        fewer than `need` meetings come last, without a value. They must also
        span enough puzzles: three, or a quarter of what's typical where
        that's more, so one good week in a busy group doesn't top a year of
        play."""
        ratings = self.elo(game) if by_elo else None
        rows: list[Standing] = []
        for player in self.players:
            rs = self.of(game, player, start, end)
            if rs:
                firsts = sum(r.field_size > 1 and r.place == 1 and r.won for r in rs)
                rows.append(Standing(player, len(rs), self.tally(rs), firsts))
        typical = median(r.tally.puzzles for r in rows) or 0
        least = max(3, round_half_up(typical / 4))
        order: dict[str, float] = {}
        for row in rows:
            t = row.tally
            if t.met >= need and t.puzzles >= least:
                if ratings is None:
                    row.value = t.share
                    order[row.player] = t.exact or 0
                else:
                    row.value = ratings[row.player][self.last if end is None else end]
                    order[row.player] = row.value or 0
        rows.sort(key=lambda r: (-order.get(r.player, -1), -r.tally.met))
        for i, row in enumerate(rows):
            row.rank = None if row.value is None else i + 1
        return Standings(rows, least)

    # ---- A player's own ----

    def percentile(self, r: Result, pool: list[Result]) -> int:
        """The share of `pool` (one game's results) that `r` beats, ties
        counting half. `pool` must be a list of()'s, which last as long as
        this does."""
        if not pool:
            return 50
        xs = self._sorted.get(id(pool))
        if xs is None:
            xs = self._sorted[id(pool)] = sorted(self._worth(x) for x in pool)
        v = self._worth(r)
        return round_half_up(
            (bisect_left(xs, v) + bisect_right(xs, v)) / 2 / len(xs) * 100
        )

    def _worth(self, r: Result) -> float:
        """Higher is better in every game."""
        if not r.won or r.score is None:
            return -math.inf
        return r.score if self.rule(r.game).higher_score_wins else -r.score

    def streaks(self, rs: Iterable[Result], today: int | None = None) -> Streaks:
        """Days in a row with a result: the longest run, and the one still
        going if it reached `today` or the day before."""
        days = {r.day for r in rs}
        today = self.last if today is None else today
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

    def usual(self, rs: Iterable[Result]) -> float | None:
        """The median score of wins; a mean would be ruined by one abandoned
        tab."""
        return median(r.score for r in rs if r.won)

    def best(self, rs: Iterable[Result]) -> Result | None:
        return min((r for r in rs if r.won), key=self.order, default=None)

    # ---- A game's records ----

    def records(self, game: str) -> list[dict[str, Any]]:
        """Each record's `what`, `player`, `value` and `day`."""
        rs = self.of(game)
        top = self.best(rs)
        if top is None:
            return []
        out: list[dict[str, Any]] = [
            {
                "what": "Best score",
                "player": top.player,
                "value": {"score": top.score},
                "day": top.day,
            }
        ]
        if self.rule(game).own_time:
            # Under a tenth of the usual time, the answer was already known.
            floor = (median(r.time for r in rs) or 0) / 10
            timed = [
                (r.time, r)
                for r in rs
                if r.won and r.time is not None and r.time >= floor
            ]
            if timed:
                time, quick = min(timed, key=lambda t: t[0])
                if quick is not top:
                    out.append(
                        {
                            "what": "Fastest",
                            "player": quick.player,
                            "value": {"time": time},
                            "day": quick.day,
                        }
                    )
        today = self.today.get(game)
        runs = [(self.streaks(self.of(game, p), today), p) for p in self.players]
        if runs:
            run, player = max(runs, key=lambda x: x[0].longest)
            if run.longest > 1:
                out.append(
                    {
                        "what": "Longest streak",
                        "player": player,
                        "value": {"days": run.longest},
                        "day": run.end,
                        "live": run.now == run.longest,
                    }
                )
        champs = [r for r in self.standings(10, game=game).rows if r.rank]
        if len(champs) > 1:
            out.append(
                {
                    "what": "Champion",
                    "player": champs[0].player,
                    "value": {"share": champs[0].value},
                    "met": champs[0].tally.met,
                }
            )
        return out
