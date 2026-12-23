"""What the stats pages' maths works on, and a few sums it shares."""

import math
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field

# What a game's own panel counts in a result (panel.py): for a split, the
# index of each part matched; for rounds, (name, passed) pairs.
type Detail = list[int] | list[tuple[str, bool]]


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
    detail: Detail = field(default_factory=list[int])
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


@dataclass(frozen=True)
class Streaks:
    now: int
    longest: int
    end: int | None  # the day the longest ended on


def round_half_up(x: float) -> int:
    """Python's round() takes 2.5 to 2."""
    return math.floor(x + 0.5)


def median(values: Iterable[float | None]) -> float | None:
    s = sorted(x for x in values if x is not None)
    if not s:
        return None
    middle = len(s) // 2
    return s[middle] if len(s) % 2 else (s[middle - 1] + s[middle]) / 2


def mean(values: Sequence[float]) -> float | None:
    return sum(values) / len(values) if values else None
