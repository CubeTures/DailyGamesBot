"""The group page: the people picked, compared over a period."""

from collections import Counter
from typing import Any, Literal

from src.stats.awards import awards
from src.stats.elo import Ratings, rate
from src.stats.standings import (
    NEED,
    NEED_IN_GAME,
    NEED_IN_GAME_WEEK,
    NEED_IN_WEEK,
    Standing,
    Standings,
    near,
    standings,
)
from src.stats.view import FOUR_WEEKS, Span, View, record_json

Period = Literal["week", "month", "all"]
_PERIOD_DAYS: dict[Period, int] = {"week": 7, "month": FOUR_WEEKS}

# Rows of the standings shown before "Show all".
_TOP_ROWS = 10
# The chart draws a line each up to this many players; past that nobody can
# follow one, so only the leaders and those around the viewer.
_MOST_LINES = 14
_LEADERS = 5
# It covers at least this long, however short the period.
_CHART_DAYS = 6 * 7
# Meetings in the four weeks before a day for it to have a point.
_NEED_FOR_POINT = 8
# Who beats whom: how many players, and the meetings each needs.
_MATRIX_PLAYERS = 10
_NEED_IN_MATRIX = 25
_NEED_IN_GAME_MATRIX = 5


def group_page(
    view: View, period: Period, back: int, by_elo: bool, matrix_game: str | None
) -> dict[str, Any]:
    """`back` counts periods before the current one."""
    m = view.measure
    span, back, most_back = _span(view, period, back)
    need = NEED_IN_WEEK if period == "week" else NEED
    ratings = rate(m)
    ranked_by = ratings if by_elo else None
    table = standings(m, need, start=span.start, end=span.end, ratings=ranked_by)
    results = m.of(start=span.start, end=span.end)
    return {
        **view.envelope(),
        "period": {
            "from": span.start,
            "to": span.end,
            "back": back,
            "most_back": most_back,
        },
        "players": len({r.player for r in results}),
        "finished": len(results),
        "awards": awards(m, span, ratings),
        "standings": {
            "least": table.least,
            "rows": _rows(view, span, need, table, ranked_by),
        },
        "chart": _chart(view, span, table, ranked_by),
        "champions": _champions(view, span),
        "turnout": _turnout(view, span.end),
        "matrix": _matrix(view, matrix_game),
    }


def _span(view: View, period: Period, back: int) -> tuple[Span, int, int]:
    """The days covered, with `back` as far as it can go, and that limit."""
    last = view.measure.last
    days = _PERIOD_DAYS.get(period)
    if not days:
        return Span(0, last), 0, 0
    most_back = max(0, view.measure.days // days - 1)
    back = max(0, min(back, most_back))
    end = last - back * days
    return Span(max(0, end - days + 1), end, days), back, most_back


def _rows(
    view: View, span: Span, need: int, table: Standings, ratings: Ratings | None
) -> list[dict[str, Any]]:
    """The standings, each ranked row with how it `moved` since the period
    before: Elo points or places, or "new"."""
    before = _values_before(view, span, need, ratings)

    def moved(row: Standing) -> int | str | None:
        if before is None or row.rank is None or row.value is None:
            return None
        old = before.get(row.player)
        if ratings:
            return None if old is None else row.value - old
        return "new" if old is None else old - row.rank

    shown = near(table.rows, _TOP_ROWS, view.viewer)
    return [
        {
            "player": row.player,
            "rank": row.rank,
            "value": row.value,
            "met": row.tally.met,
            "moved": moved(row),
            "near": is_near,
        }
        for row, is_near in zip(table.rows, shown, strict=True)
    ]


def _values_before(
    view: View, span: Span, need: int, ratings: Ratings | None
) -> dict[str, int | None] | None:
    """Each player's rating, or else rank, at the end of the period before;
    None if there wasn't a whole one."""
    if not span.days or span.start < span.days:
        return None
    m = view.measure
    end = span.start - 1
    if ratings:
        return {p: ratings[p][end] for p in m.players}
    previous = standings(m, need, start=span.start - span.days, end=end)
    return {r.player: r.rank for r in previous.rows}


def _chart(
    view: View, span: Span, table: Standings, ratings: Ratings | None
) -> dict[str, Any]:
    """Lines over time. `index` is a line's row in the standings; `cut` says
    whether some ranked players were left out."""
    m = view.measure
    start = min(span.start, max(0, span.end - _CHART_DAYS + 1))

    def value(player: str, day: int) -> float | None:
        if ratings:
            return ratings[player][day]
        tally = m.tally(m.of(None, player, day - FOUR_WEEKS + 1, day))
        return None if tally.met < _NEED_FOR_POINT else tally.exact

    top = _LEADERS if len(table.rows) > _MOST_LINES else _MOST_LINES
    shown = near(table.rows, top, view.viewer)
    lines = [
        {
            "player": row.player,
            "index": i,
            "points": [
                (day, round(v, 2))
                for day in range(start, span.end + 1)
                if (v := value(row.player, day)) is not None
            ],
        }
        for i, row in enumerate(table.rows)
        if row.rank and shown[i]
    ]
    return {"start": start, "cut": len(lines) < len(table.ranked), "lines": lines}


def _champions(view: View, span: Span) -> list[dict[str, Any]]:
    need = NEED_IN_GAME_WEEK if span.days == _PERIOD_DAYS["week"] else NEED_IN_GAME
    out: list[dict[str, Any]] = []
    for game in view.games:
        table = standings(view.measure, need, game, span.start, span.end)
        if not table.rows:
            continue
        ranked = table.ranked
        mine = table.of(view.viewer)
        champion = ranked[0] if len(ranked) > 1 else None
        out.append(
            {
                "game": game,
                "top": champion
                and {"player": champion.player, "value": champion.value},
                "second": champion and ranked[1].player,
                "mine": mine and mine.rank,
                "rated": len(ranked),
            }
        )
    return out


def _turnout(view: View, end: int) -> dict[str, Any]:
    """Games a day for four weeks, most active first."""
    m = view.measure
    start = max(0, end - FOUR_WEEKS + 1)
    rows: list[dict[str, Any]] = []
    for player in m.players:
        days = Counter(r.day for r in m.of(None, player, start, end))
        if days:
            rows.append({"player": player, "days": days})
    rows.sort(key=lambda r: -sum(r["days"].values()))
    return {"from": start, "to": end, "rows": rows}


def _matrix(view: View, game: str | None) -> dict[str, Any]:
    """Head to head among those who've met the most, and the viewer."""
    m = view.measure
    need = _NEED_IN_GAME_MATRIX if game else _NEED_IN_MATRIX
    met = [(m.tally(m.of(game, p)).met, p) for p in m.players]
    everyone = [p for n, p in sorted(met, key=lambda x: -x[0]) if n >= need]
    shown = [
        p for i, p in enumerate(everyone) if i < _MATRIX_PLAYERS or p == view.viewer
    ]
    cells: dict[str, dict[str, Any]] = {}
    for player in shown:
        records = m.rivals(player, game)
        cells[player] = {p: record_json(records[p]) for p in shown if p in records}
    return {"players": shown, "all": len(everyone), "cells": cells}
