"""What every stats page is built from: the results the viewer may see,
measured among the people picked."""

from collections.abc import Collection, Sequence
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any

from src.games.models import Game
from src.stats.load import compared, load, rules
from src.stats.measure import Measure, Result, Tally
from src.store.results import PlayerResult


@dataclass(frozen=True)
class View:
    viewer: str
    m: Measure  # over the people picked
    games: dict[str, Game]
    first: date  # day 0
    today: int  # the viewer's
    scales: dict[str, dict[str, float]]  # see _scales()

    def envelope(self) -> dict[str, Any]:
        """The part every page's reply has. Days in it count from `first`."""
        return {
            "first": self.first.isoformat(),
            "today": self.today,
            "last": self.m.last,
            "scales": self.scales,
        }


def build(
    stored: Sequence[PlayerResult],
    games: dict[str, Game],
    viewer: str,
    picked: Collection[str],
    names: dict[str, str],
    now: datetime,
) -> View:
    """`stored` holds the results of everyone the viewer may see, of whom
    `picked` are compared. `now` is aware, in the viewer's time zone."""
    games = compared(games)
    stored = [r for r in stored if r.game in games]
    local_today = now.date()
    days = [r.game_day for r in stored]
    first = min([*days, local_today])
    last = max([*days, local_today])
    zone = now.tzinfo
    assert zone is not None
    results = load(stored, games, first.toordinal(), zone)
    on = set(picked)
    players = sorted(on, key=lambda p: (names.get(p, "").casefold(), p))
    today = {
        name: _game_day(game, now).toordinal() - first.toordinal()
        for name, game in games.items()
    }
    measure = Measure(
        [r for r in results if r.player in on],
        rules(games),
        players,
        (last - first).days + 1,
        today,
    )
    return View(
        viewer,
        measure,
        games,
        first,
        (local_today - first).days,
        _scales(results, games),
    )


def _game_day(game: Game, now: datetime) -> date:
    """Like currentGameDay() in app.js: a "local" reset is the viewer's."""
    if game.reset.zone_name:
        return game.reset.day_at(now)
    return (now - timedelta(minutes=game.reset.minutes)).date()


def _scales(
    results: list[Result], games: dict[str, Game]
) -> dict[str, dict[str, float]]:
    """Each game's range of winning scores, for its charts and how its scores
    are written. From everyone the viewer may see, so picking people doesn't
    change it."""
    scores: dict[str, list[float]] = {name: [] for name in games}
    for r in results:
        if r.won and r.score is not None:
            scores[r.game].append(r.score)
    out: dict[str, dict[str, float]] = {}
    for name, xs in scores.items():
        xs.sort()
        # A stray result (a Gauntle left running for 16 hours) mustn't set
        # the scale.
        top = xs[-1 - len(xs) // 40] if xs else 1
        whole = all(float(x).is_integer() for x in xs)
        out[name] = {"lo": xs[0] if xs else 0, "top": top, "step": 1 if whole else 0.1}
    return out


def result_json(r: Result) -> dict[str, Any]:
    return {
        "game": r.game,
        "player": r.player,
        "day": r.day,
        "score": r.score,
        "lost": r.lost,
        "time": r.time,
        "place": r.place,
        "field": r.field_size,
    }


def record_json(t: Tally) -> dict[str, Any]:
    return {
        "won": t.won,
        "drawn": t.drawn,
        "lost": t.lost,
        "met": t.met,
        "share": t.share,
    }
