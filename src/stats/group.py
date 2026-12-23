"""The group page: the people picked, compared over a period."""

from collections import Counter
from dataclasses import dataclass
from typing import Any, Literal

from src.stats.measure import Puzzle, Result, Standings, mean, round_half_up
from src.stats.view import View, record_json, result_json

Period = Literal["week", "month", "all"]
_PERIOD_DAYS: dict[Period, int] = {"week": 7, "month": 28}


@dataclass(frozen=True)
class _Span:
    start: int
    end: int
    days: int | None = None  # None: all time


def group_page(
    view: View, period: Period, back: int, by_elo: bool, matrix_game: str | None
) -> dict[str, Any]:
    """`back` counts periods before the current one."""
    m = view.m
    days = _PERIOD_DAYS.get(period)
    most_back = max(0, m.days // days - 1) if days else 0
    back = max(0, min(back, most_back))
    if days:
        end = m.last - back * days
        span = _Span(max(0, end - days + 1), end, days)
    else:
        span = _Span(0, m.last)
    need = 5 if period == "week" else 10
    standings = m.standings(need, start=span.start, end=span.end, by_elo=by_elo)
    rs = m.of(start=span.start, end=span.end)
    return {
        **view.envelope(),
        "period": {
            "from": span.start,
            "to": span.end,
            "back": back,
            "most_back": most_back,
        },
        "players": len({r.player for r in rs}),
        "finished": len(rs),
        "awards": _awards(view, span),
        "standings": {
            "least": standings.least,
            "rows": _rows(view, span, need, standings, by_elo),
        },
        "chart": _chart(view, span, standings, by_elo),
        "champions": _champions(view, span),
        "turnout": _turnout(view, span.end),
        "matrix": _matrix(view, matrix_game),
    }


def _rows(
    view: View, span: _Span, need: int, standings: Standings, by_elo: bool
) -> list[dict[str, Any]]:
    """The standings, each ranked row with how it `moved` since the period
    before: Elo points or places, or "new"."""
    m = view.m
    was: dict[str, int | None] | None = None
    ratings = m.elo()
    if span.days and span.start - span.days >= 0:
        before = span.start - 1
        if by_elo:
            was = {p: ratings[p][before] for p in m.players if p in ratings}
        else:
            previous = m.standings(need, start=span.start - span.days, end=before)
            was = {r.player: r.rank for r in previous.rows}
    rows: list[dict[str, Any]] = []
    for row in standings.rows:
        moved: int | str | None = None
        if row.rank and row.value is not None and was is not None:
            old = was.get(row.player)
            if by_elo:
                moved = None if old is None else row.value - old
            else:
                moved = "new" if old is None else old - row.rank
        rows.append(
            {
                "player": row.player,
                "rank": row.rank,
                "value": row.value,
                "met": row.tally.met,
                "moved": moved,
            }
        )
    return rows


def _awards(view: View, span: _Span) -> list[dict[str, Any]]:
    m = view.m
    puzzles = [p for p in m.puzzles if span.start <= p.day <= span.end]
    rs = m.of(start=span.start, end=span.end)
    out: list[dict[str, Any]] = []
    best = [
        (m.percentile(r, m.of(r.game)), r)
        for r in rs
        if r.won and len(m.of(r.game)) >= 20
    ]
    if best:
        pct, star = min(best, key=lambda x: (-x[0], x[1].day))
        # Rounded up from "better than 99.6%", nothing is better than
        # everything.
        out.append(
            {
                "kind": "best",
                "player": star.player,
                "game": star.game,
                "result": result_json(star),
                "percent": min(99, pct),
            }
        )
    if span.days and (improved := _most_improved(view, span)):
        out.append(improved)
    if upset := _upset(view, span):
        out.append(upset)
    if photo := _photo_finish(view, puzzles):
        out.append(photo)
    broad = [(len({r.game for r in rs if r.player == p}), p) for p in m.players]
    if broad:
        n, player = max(broad, key=lambda x: x[0])
        if n > 2:
            out.append({"kind": "allrounder", "player": player, "games": n})
    if puzzles:
        full = min(puzzles, key=lambda p: (-len(p.results), -p.day))
        if len(full.results) > 2:
            out.append(
                {
                    "kind": "fullest",
                    "game": full.game,
                    "players": len(full.results),
                    "day": full.day,
                    "winner": full.results[0].player,
                }
            )
    return out


def _most_improved(view: View, span: _Span) -> dict[str, Any] | None:
    """Whose results got most better, by their own standards, than in the
    four weeks before."""
    m = view.m

    def level(rs: list[Result], player: str) -> float:
        return mean([m.percentile(r, m.of(r.game, player)) for r in rs]) or 0

    gains: list[tuple[int, str]] = []
    for player in m.players:
        now = m.of(None, player, span.start, span.end)
        then = m.of(None, player, max(0, span.start - 28), span.start - 1)
        if len(now) >= 5 and len(then) >= 8:
            gain = round_half_up(level(now, player) - level(then, player))
            gains.append((gain, player))
    if not gains:
        return None
    gain, player = max(gains, key=lambda x: x[0])
    return {"kind": "improved", "player": player, "points": gain} if gain > 2 else None


def _upset(view: View, span: _Span) -> dict[str, Any] | None:
    """The win over whoever was rated furthest above the winner."""
    m = view.m
    ratings = m.elo()
    biggest = 40
    upset: tuple[Result, Result] | None = None

    def consider(x: Result, y: Result, got: float) -> None:
        nonlocal biggest, upset
        if got != 1:
            return
        gap = (ratings[y.player][x.day - 1] or 0) - (
            ratings[x.player][x.day - 1] or 10000
        )
        if gap > biggest:
            biggest, upset = gap, (x, y)

    # Ratings mean little in the first two weeks.
    m.each(consider, start=max(span.start, 14), end=span.end)
    if upset is None:
        return None
    x, y = upset
    return {
        "kind": "upset",
        "player": x.player,
        "game": x.game,
        "result": result_json(x),
        "other": result_json(y),
    }


def _photo_finish(view: View, puzzles: list[Puzzle]) -> dict[str, Any] | None:
    """The closest win on time, in a game that times itself."""
    m = view.m
    closest: tuple[float, Puzzle] | None = None
    for p in puzzles:
        if len(p.results) < 2 or not m.rule(p.game).own_time:
            continue
        a, b = p.results[0], p.results[1]
        if a.won and a.time and b.time and m.level(a, b) == 0:
            gap = b.time - a.time
            if gap <= 15 and (closest is None or gap < closest[0]):
                closest = (gap, p)
    if closest is None:
        return None
    gap, p = closest
    return {
        "kind": "photo",
        "day": p.day,
        "player": p.results[0].player,
        "game": p.game,
        "other": p.results[1].player,
        "seconds": max(1, round_half_up(gap)),
    }


def _chart(
    view: View, span: _Span, standings: Standings, by_elo: bool
) -> dict[str, Any]:
    """Lines over time for the leaders and those around the viewer: past a
    dozen nobody can follow one. `index` is a line's row in the standings."""
    m = view.m
    rows = standings.rows
    shown = 5 if len(rows) > 14 else 14
    mine = next((i for i, r in enumerate(rows) if r.player == view.viewer), None)

    def near(i: int) -> bool:
        if len(rows) <= shown + 2 or i < shown:
            return True
        if mine is None or mine < shown:
            return False
        adjacent = rows[mine].rank and rows[i].rank and abs(i - mine) == 1
        return bool(i == mine or adjacent)

    start = min(span.start, max(0, span.end - 41))
    ratings = m.elo() if by_elo else None
    lines: list[dict[str, Any]] = []
    for i, row in enumerate(rows):
        if not (row.rank and near(i)):
            continue
        points: list[tuple[int, float]] = []
        for day in range(start, span.end + 1):
            if ratings:
                value: float | None = ratings[row.player][day]
            else:
                # Four weeks at a time, so one good evening doesn't swing it.
                t = m.tally(m.of(None, row.player, day - 27, day))
                value = None if t.met < 8 else t.exact
            if value is not None:
                points.append((day, round(value, 2)))
        lines.append({"player": row.player, "index": i, "points": points})
    return {"start": start, "ranked": len(lines), "lines": lines}


def _champions(view: View, span: _Span) -> list[dict[str, Any]]:
    m = view.m
    out: list[dict[str, Any]] = []
    for game in view.games:
        standings = m.standings(
            3 if span.days == 7 else 5, game=game, start=span.start, end=span.end
        )
        if not standings.rows:
            continue
        rated = [r for r in standings.rows if r.rank]
        mine = next((r for r in rated if r.player == view.viewer), None)
        champion = rated[0] if len(rated) > 1 else None
        out.append(
            {
                "game": game,
                "top": champion
                and {"player": champion.player, "value": champion.value},
                "second": champion and rated[1].player,
                "mine": mine and mine.rank,
                "rated": len(rated),
            }
        )
    return out


def _turnout(view: View, end: int) -> dict[str, Any]:
    """Games a day for four weeks, most active first."""
    m = view.m
    start = max(0, end - 27)
    rows: list[dict[str, Any]] = []
    for player in m.players:
        days = Counter(r.day for r in m.of(None, player, start, end))
        if days:
            rows.append({"player": player, "days": days})
    rows.sort(key=lambda r: -sum(r["days"].values()))
    return {"from": start, "to": end, "rows": rows}


def _matrix(view: View, game: str | None) -> dict[str, Any]:
    """Head to head among those who've met the most: ten, and the viewer."""
    m = view.m
    met = [(m.tally(m.of(game, p)).met, p) for p in m.players]
    folk = [p for n, p in sorted(met, key=lambda x: -x[0]) if n >= (5 if game else 25)]
    shown = [p for i, p in enumerate(folk) if i < 10 or p == view.viewer]
    cells: dict[str, dict[str, Any]] = {}
    for a in shown:
        record = m.rivals(a, game)
        cells[a] = {b: record_json(record[b]) for b in shown if b in record}
    return {"players": shown, "all": len(folk), "cells": cells}
