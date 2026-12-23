"""A game's own panel, from its [stats] config: what happened inside the game,
for one player against everyone else.

A kind of panel is a config model (src/games/models.py), a function here
reading what it counts from a result, one comparing players on that, and its
drawing on the page (PANELS in game.js).
"""

import re
from typing import Any, cast

from src.games.models import Game, Rounds, Split
from src.stats.model import Detail, Result, mean, round_half_up


def read(game: Game, data: dict[str, Any]) -> Detail:
    """The part of a result its game's panel counts. Nothing else in `data`
    leaves the server (Krillion keeps players' answers there)."""
    match game.stats.panel:
        case Split() as split:
            return _read_split(split, _list(data.get(split.field)))
        case Rounds() as rounds:
            return _read_rounds(rounds, _list(data.get(rounds.field)))
        case None:
            return []


def compare(
    game: Game, mine: list[Result], rest: list[Result]
) -> dict[str, Any] | None:
    """The panel's part of the page's reply, None without results to compare."""
    mine = [r for r in mine if r.detail]
    rest = [r for r in rest if r.detail]
    if not mine or not rest:
        return None
    match game.stats.panel:
        case Split() as split:
            body = _compare_split(split, mine, rest)
        case Rounds() as rounds:
            body = _compare_rounds(rounds, mine, rest)
        case None:
            return None
    return {**body, "results": len(mine)}


def _list(value: object) -> list[Any]:
    return cast(list[Any], value) if isinstance(value, list) else []


# ---- Split ----


def _read_split(split: Split, items: list[Any]) -> list[int]:
    found = [
        index
        for item in items
        if isinstance(item, str)
        for index in [_part_of(split, item)]
        if index is not None
    ]
    return found[:1] if split.first_only else found


def _part_of(split: Split, item: str) -> int | None:
    matches = (i for i, p in enumerate(split.parts) if re.search(p.match, item))
    return next(matches, None)


def _compare_split(
    split: Split, mine: list[Result], rest: list[Result]
) -> dict[str, Any]:
    def shares(results: list[Result]) -> list[float]:
        found = [i for r in results for i in cast(list[int], r.detail)]
        return [found.count(i) / len(found) * 100 for i in range(len(split.parts))]

    return {
        "kind": "split",
        "title": split.title,
        "parts": [{"label": p.label, "color": p.color} for p in split.parts],
        "mine": shares(mine),
        "rest": shares(rest),
    }


# ---- Rounds ----


def _read_rounds(rounds: Rounds, items: list[Any]) -> list[tuple[str, bool]]:
    found = [cast(dict[str, Any], item) for item in items if isinstance(item, dict)]
    return [
        (name, item.get(rounds.passed_key) is True)
        for item in found
        if isinstance(name := item.get(rounds.name_key), str)
    ]


def _compare_rounds(
    rounds: Rounds, mine: list[Result], rest: list[Result]
) -> dict[str, Any]:
    me, everyone = _pass_rates(mine), _pass_rates(rest)
    # Best against everyone first.
    names = [name for name in me if name in everyone]
    names.sort(key=lambda name: everyone[name] - me[name])
    return {
        "kind": "rounds",
        "title": rounds.title,
        "rounds": [{"name": n, "me": me[n], "all": everyone[n]} for n in names],
    }


def _pass_rates(results: list[Result]) -> dict[str, int]:
    """How often each round was passed, in percent."""
    passed: dict[str, list[bool]] = {}
    for r in results:
        for name, ok in cast(list[tuple[str, bool]], r.detail):
            passed.setdefault(name, []).append(ok)
    return {name: round_half_up((mean(oks) or 0) * 100) for name, oks in passed.items()}
