"""Players ranked, by rivals beaten or by Elo."""

from dataclasses import dataclass

from src.stats.elo import Ratings
from src.stats.measure import Measure
from src.stats.model import Tally, median, round_half_up

# Meetings needed to be ranked: over every game or in one, and less for just a
# week.
NEED = 10
NEED_IN_WEEK = 5
NEED_IN_GAME = 5
NEED_IN_GAME_WEEK = 3
# Shared puzzles needed: this, or a share of what's typical where that's more,
# so one good week in a busy group doesn't top a year of play.
LEAST_PUZZLES = 3
_SHARE_OF_TYPICAL = 1 / 4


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

    @property
    def ranked(self) -> list[Standing]:
        return [r for r in self.rows if r.rank]

    def of(self, player: str) -> Standing | None:
        return next((r for r in self.rows if r.player == player), None)


def standings(
    m: Measure,
    need: int,
    game: str | None = None,
    start: int | None = None,
    end: int | None = None,
    ratings: Ratings | None = None,
) -> Standings:
    """One row per player who played in the period, best first: by rivals
    beaten, or by `ratings` if given. Those with fewer than `need` meetings
    or too few shared puzzles come last, without a value."""
    rows: list[Standing] = []
    for player in m.players:
        rs = m.of(game, player, start, end)
        if rs:
            firsts = sum(r.field_size > 1 and r.place == 1 and r.won for r in rs)
            rows.append(Standing(player, len(rs), m.tally(rs), firsts))
    typical = median(r.tally.puzzles for r in rows) or 0
    least = max(LEAST_PUZZLES, round_half_up(typical * _SHARE_OF_TYPICAL))
    last = m.last if end is None else end
    order: dict[str, float] = {}
    for row in rows:
        if row.tally.met < need or row.tally.puzzles < least:
            continue
        exact = row.tally.exact
        row.value = row.tally.share
        if ratings is not None:
            exact = row.value = ratings[row.player][last]
        order[row.player] = exact or 0
    rows.sort(key=lambda r: (-order.get(r.player, -1), -r.tally.met))
    for i, row in enumerate(rows):
        row.rank = None if row.value is None else i + 1
    return Standings(rows, least)


def near(rows: list[Standing], top: int, player: str) -> list[bool]:
    """Which rows to show of a long table: the `top` first, then `player`
    with whoever is ranked just above and below. All of them if that would
    save only a row or two."""
    if len(rows) <= top + 2:
        return [True] * len(rows)
    shown = [i < top for i in range(len(rows))]
    mine = next((i for i, r in enumerate(rows) if r.player == player), None)
    if mine is not None and mine >= top:
        shown[mine] = True
        if rows[mine].rank:
            for i in (mine - 1, mine + 1):
                if i < len(rows) and rows[i].rank:
                    shown[i] = True
    return shown
