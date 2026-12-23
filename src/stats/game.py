"""A game's page: its standings, spread, recent puzzles and records, seen
from the viewer."""

import math
from dataclasses import dataclass
from typing import Any

from src.stats import panel
from src.stats.model import Result, mean, median
from src.stats.records import records
from src.stats.standings import NEED_IN_GAME, Standings, near, standings
from src.stats.view import View, form_json, result_json

# Rows of the standings shown before "Show all".
_TOP_ROWS = 8
# Results someone needs for the chart to compare with them.
_NEED_TO_COMPARE = 3
_RECENT_PUZZLES = 14
# The toughest puzzle is one at least this many played.
_NEED_FOR_TOUGHEST = 4
# The spread has a bin per score up to this range of whole ones, otherwise at
# most _MOST_BINS of one of these widths.
_FEW_SCORES = 12
_MOST_BINS = 9
_BIN_WIDTHS = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2500, 5000]
# Empty bins are dropped from the start of a spread longer than this.
_LEAST_BINS = 4


def game_page(view: View, game: str, versus: str | None) -> dict[str, Any]:
    """`versus` is who the chart over time compares with."""
    m = view.measure
    viewer = view.viewer
    everyone = m.of(game)
    table = standings(m, NEED_IN_GAME, game)
    reply: dict[str, Any] = {**view.envelope(), "game": game}
    if not table.rows:
        return {**reply, "empty": True}
    mine = m.of(game, viewer)
    rest = [r for r in everyone if r.player != viewer]
    # Who the charts follow: whoever leads until the viewer has played.
    others = [r for r in table.rows if r.player != viewer]
    subject = viewer if mine or not others else others[0].player
    compare = [
        r.player for r in others if r.player != subject and r.played >= _NEED_TO_COMPARE
    ]
    if versus not in compare:
        versus = None
    return {
        **reply,
        "mine": _mine(view, game, mine),
        "others": {
            "usual": m.usual(rest),
            "time": median(r.time for r in rest),
        },
        "total": len(everyone),
        "standings": _standings(view, game, table),
        "subject": subject,
        "versus": versus,
        "compare": compare,
        "spread": _spread(view, game, mine, rest),
        "recent": _recent(view, game, subject),
        "trend": {
            "results": _wins(view, game, subject),
            "versus": _wins(view, game, versus) if versus else [],
        },
        "inside": panel.compare(
            view.games[game],
            m.of(game, subject),
            [r for r in everyone if r.player != subject],
        ),
        "records": records(m, game),
        "toughest": _toughest(view, game),
    }


def _mine(view: View, game: str, mine: list[Result]) -> dict[str, Any]:
    m = view.measure
    today = m.today(game)
    streak = m.streaks(mine, today)
    best = m.best(mine)
    todays = next((r for r in mine if r.day == today), None)
    return {
        "usual": m.usual(mine),
        "best": best and result_json(best),
        "time": median(r.time for r in mine),
        "streak": streak.now,
        "longest": streak.longest,
        "played": len(mine),
        "today": todays and result_json(todays),
    }


def _standings(view: View, game: str, table: Standings) -> dict[str, Any]:
    m = view.measure
    rows: list[dict[str, Any]] = []
    shown = near(table.rows, _TOP_ROWS, view.viewer)
    for row, is_near in zip(table.rows, shown, strict=True):
        rs = m.of(game, row.player)
        rows.append(
            {
                "player": row.player,
                "rank": row.rank,
                "value": row.value,
                "usual": m.usual(rs),
                "form": form_json(m, rs),
                "near": is_near,
            }
        )
    return {"least": table.least, "rows": rows}


def _wins(view: View, game: str, player: str) -> list[dict[str, Any]]:
    return [result_json(r) for r in view.measure.of(game, player) if r.won]


@dataclass(frozen=True)
class _Bin:
    """Scores from `start` up to `end`, or with no upper end; or, without a
    `start`, losses."""

    start: float | None
    end: float | None = None
    # Its open end takes in more than one bin's worth of scores.
    more: bool = False

    def holds(self, r: Result) -> bool:
        if self.start is None or not r.won or r.score is None:
            return self.start is None and not r.won
        return self.start <= r.score and (self.end is None or r.score < self.end)


def _bins(view: View, game: str, results: list[Result]) -> list[_Bin]:
    """One bin per score where there are few, otherwise round ones."""
    scale = view.scales[game]
    lo, top = scale["lo"], scale["top"]
    few = scale["step"] == 1 and top - lo <= _FEW_SCORES
    width = 1
    if not few:
        fits = (w for w in _BIN_WIDTHS if (top - lo) / w <= _MOST_BINS)
        width = next(fits, _BIN_WIDTHS[-1])
    first, last = math.floor(lo / width) * width, math.floor(top / width) * width
    bins = [_Bin(s, s + width) for s in range(first, last + 1, width)]
    beyond = any(r.won and (r.score or 0) >= last + width for r in results)
    if few:
        bins[-1] = _Bin(last)
    elif beyond:
        bins[-1] = _Bin(last, more=True)
    if any(not r.won for r in results):
        bins.append(_Bin(None))
    return bins


def _spread(
    view: View, game: str, mine: list[Result], others: list[Result]
) -> list[dict[str, Any]]:
    """The share of the viewer's results and of everyone else's in each bin."""

    def share(b: _Bin, results: list[Result]) -> float:
        return sum(map(b.holds, results)) / len(results) * 100 if results else 0

    rows = [
        {
            "from": b.start,
            "to": b.end,
            "lost": b.start is None,
            "more": b.more,
            "me": share(b, mine),
            "all": share(b, others),
        }
        for b in _bins(view, game, mine + others)
    ]
    while len(rows) > _LEAST_BINS and not (
        rows[0]["lost"] or rows[0]["me"] or rows[0]["all"]
    ):
        rows.pop(0)
    return rows


def _recent(view: View, game: str, subject: str) -> list[dict[str, Any]]:
    """The latest puzzles, newest first: who won, and how `subject` did."""
    puzzles = [p for p in view.measure.puzzles if p.game == game]
    out: list[dict[str, Any]] = []
    for p in reversed(puzzles[-_RECENT_PUZZLES:]):
        theirs = next((r for r in p.results if r.player == subject), None)
        out.append(
            {
                "day": p.day,
                "players": len(p.results),
                "top": result_json(p.results[0]),
                "theirs": theirs and result_json(theirs),
            }
        )
    return out


def _toughest(view: View, game: str) -> dict[str, Any] | None:
    """The puzzle everyone did worst on, by their own standards."""
    m = view.measure

    def standard(results: list[Result]) -> float:
        return mean([m.percentile(r, r.player) for r in results]) or 0

    puzzles = [
        p for p in m.puzzles if p.game == game and len(p.results) >= _NEED_FOR_TOUGHEST
    ]
    if not puzzles:
        return None
    toughest = min(puzzles, key=lambda p: standard(p.results))
    return {
        "day": toughest.day,
        "players": len(toughest.results),
        "best": result_json(toughest.results[0]),
    }
