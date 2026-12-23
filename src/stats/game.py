"""A game's page: its standings, spread, recent puzzles and records, seen
from the viewer."""

import math
from typing import Any

from src.stats.measure import Result, Standing, mean, median, round_half_up
from src.stats.view import View, result_json

# Fields counted by the panel only some games have (see load.detail()).
_SPLITS: dict[str, list[list[str]]] = {
    "krillion": [["miss"], ["plankton"], ["schooler"], ["rare"],
                 ["deepcut", "krillion", "tooclever"]],
    "connections": [["yellow"], ["green"], ["blue"], ["purple"]],
    "costcodle": [["low"], ["exact"], ["high"]],
    "fermi": [["low"], ["exact"], ["high"]],
}  # fmt: skip
_BIN_WIDTHS = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2500, 5000]


def game_page(view: View, game: str, versus: str | None) -> dict[str, Any]:
    """`versus` is who the chart over time compares with."""
    m = view.m
    viewer = view.viewer
    every = m.of(game)
    mine = m.of(game, viewer)
    rest = [r for r in every if r.player != viewer]
    standings = m.standings(5, game=game)
    reply: dict[str, Any] = {**view.envelope(), "game": game}
    if not standings.rows:
        return {**reply, "empty": True}
    others = [r for r in standings.rows if r.player != viewer]
    subject = viewer if mine or not others else others[0].player
    compare = [r.player for r in others if r.player != subject and r.played > 2]
    if versus not in compare:
        versus = None
    today = m.today.get(game, m.last)
    streak = m.streaks(mine, today)
    best = m.best(mine)
    todays = next((r for r in mine if r.day == today), None)

    def won_json(player: str) -> list[dict[str, Any]]:
        return [result_json(r) for r in m.of(game, player) if r.won]

    def standing(row: Standing) -> dict[str, Any]:
        rs = m.of(game, row.player)
        return {
            "player": row.player,
            "rank": row.rank,
            "value": row.value,
            "usual": m.usual(rs),
            "form": [
                {**result_json(r), "percent": m.percentile(r, rs)} for r in rs[-7:]
            ],
        }

    return {
        **reply,
        "mine": {
            "usual": m.usual(mine),
            "best": best and result_json(best),
            "time": median(r.time for r in mine),
            "streak": streak.now,
            "longest": streak.longest,
            "played": len(mine),
            "today": todays and result_json(todays),
        },
        "others": {
            "usual": m.usual(rest),
            "time": median(r.time for r in rest),
        },
        "total": len(every),
        "standings": {
            "least": standings.least,
            "rows": [standing(r) for r in standings.rows],
        },
        "subject": subject,
        "versus": versus,
        "compare": compare,
        "spread": _spread(view, game, mine, rest),
        "recent": _recent(view, game, subject),
        "trend": {
            "results": won_json(subject),
            "versus": won_json(versus) if versus else [],
        },
        "inside": _inside(view, game, subject),
        "records": m.records(game),
        "toughest": _toughest(view, game),
    }


def _bins(view: View, game: str, rs: list[Result]) -> list[dict[str, Any]]:
    """One bin of scores per score where there are few, otherwise up to nine
    round ones; `to` None for no upper end, and `lost` for losses."""
    scale = view.scales[game]
    lo, top = scale["lo"], scale["top"]
    few = scale["step"] == 1 and top - lo <= 12
    width = 1
    if not few:
        fits = (w for w in _BIN_WIDTHS if (top - lo) / w <= 9)
        width = next(fits, _BIN_WIDTHS[-1])
    bins: list[dict[str, Any]] = []
    start = math.floor(lo / width) * width
    while start <= top:
        bins.append({"from": start, "to": start + width, "lost": False, "more": False})
        start += width
    if not bins:
        return []
    end = bins[-1]
    if few:
        end["to"] = None
    elif any(r.won and (r.score or 0) >= end["to"] for r in rs):
        end["to"], end["more"] = None, True
    if any(not r.won for r in rs):
        bins.append({"from": None, "to": None, "lost": True, "more": False})
    return bins


def _spread(
    view: View, game: str, mine: list[Result], others: list[Result]
) -> list[dict[str, Any]]:
    """The share of the viewer's results and of everyone else's in each bin."""
    bins = _bins(view, game, mine + others)

    def has(i: int, b: dict[str, Any], r: Result) -> bool:
        if b["lost"] or not r.won or r.score is None:
            return b["lost"] and not r.won
        # The first bin also takes anything under it.
        above = r.score >= b["from"] or i == 0
        return above and (b["to"] is None or r.score < b["to"])

    def share(i: int, b: dict[str, Any], rs: list[Result]) -> float:
        return sum(has(i, b, r) for r in rs) / len(rs) * 100 if rs else 0

    rows = [
        {**b, "me": share(i, b, mine), "all": share(i, b, others)}
        for i, b in enumerate(bins)
    ]
    while (
        len(rows) > 4 and not rows[0]["lost"] and not (rows[0]["me"] or rows[0]["all"])
    ):
        rows.pop(0)
    return rows


def _recent(view: View, game: str, subject: str) -> list[dict[str, Any]]:
    """The last two weeks of puzzles, latest first: who won, and how
    `subject` did."""
    puzzles = [p for p in view.m.puzzles if p.game == game][-14:]
    out: list[dict[str, Any]] = []
    for p in reversed(puzzles):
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


def _inside(view: View, game: str, subject: str) -> dict[str, Any] | None:
    """What happened inside the game, for `subject` against everyone else."""
    m = view.m
    mine = [r for r in m.of(game, subject) if r.detail]
    rest = [r for r in m.of(game) if r.player != subject and r.detail]
    if not mine or not rest:
        return None
    if game in _SPLITS:

        def parts(rs: list[Result]) -> list[float]:
            values = [x for r in rs for x in r.detail]
            return [
                sum(v in group for v in values) / len(values) * 100
                for group in _SPLITS[game]
            ]

        return {"results": len(mine), "mine": parts(mine), "rest": parts(rest)}
    if game != "gauntle":
        return None

    def flawless(rs: list[Result], name: str) -> int | None:
        xs = [ok for r in rs for n, ok in r.detail if n == name]
        return round_half_up((mean(xs) or 0) * 100) if xs else None

    rounds: list[dict[str, Any]] = []
    for name in dict.fromkeys(n for r in mine for n, _ in r.detail):
        me, everyone = flawless(mine, name), flawless(rest, name)
        if me is not None and everyone is not None:
            rounds.append({"name": name, "me": me, "all": everyone})
    rounds.sort(key=lambda x: x["all"] - x["me"])
    return {"results": len(mine), "rounds": rounds}


def _toughest(view: View, game: str) -> dict[str, Any] | None:
    """The puzzle everyone did worst on, by their own standards."""
    m = view.m

    def standard(rs: list[Result]) -> float:
        return mean([m.percentile(r, m.of(game, r.player)) for r in rs]) or 0

    puzzles = [p for p in m.puzzles if p.game == game and len(p.results) > 3]
    if not puzzles:
        return None
    hard = min(puzzles, key=lambda p: standard(p.results))
    return {
        "day": hard.day,
        "players": len(hard.results),
        "best": result_json(hard.results[0]),
    }
