"""A player's page. Their own facts (played, usual, streaks, the calendar)
are the same whoever is picked; what compares them isn't."""

from collections import Counter
from typing import Any

from src.stats.model import Result, Streaks, Tally
from src.stats.records import records
from src.stats.standings import LEAST_PUZZLES, NEED, NEED_IN_GAME, standings
from src.stats.view import View, form_json, own_json, record_json, result_json

# Meetings needed to be listed as a rival.
_NEED_FOR_DUEL = 5


def player_page(view: View, player: str) -> dict[str, Any]:
    """`player` must be among those measured."""
    m = view.measure
    mine = m.of(None, player)
    reply: dict[str, Any] = {**view.envelope(), "player": player}
    if not mine:
        return {**reply, "empty": True}
    played = Counter(r.game for r in mine)
    games = sorted(played, key=lambda g: (-played[g], view.games[g].title))
    runs = {g: m.streaks(m.of(g, player), m.today(g)) for g in games}
    longest = max(games, key=lambda g: runs[g].longest)
    own = player == view.viewer
    return {
        **reply,
        **_rank(view, player),
        **_achievements(view, player),
        "since": mine[0].day,
        "favourites": games[:2],
        "against": None if own else _against_viewer(view, player),
        "finished": len(mine),
        "company": sum(r.field_size > 1 for r in mine),
        "longest": {"game": longest, "days": runs[longest].longest},
        "results": [own_json(m, r) for r in mine],
        "games": [_game_row(view, player, g, runs[g]) for g in games],
        "duels": _duels(view, player, games),
        "menu": [p for p in m.players if m.of(None, p)],
        # When they play is nobody else's business.
        "hours": _hours(mine) if own else None,
    }


def _rank(view: View, player: str) -> dict[str, Any]:
    table = standings(view.measure, NEED)
    row = table.of(player)
    assert row is not None
    return {
        "share": row.value,
        "rank": row.rank,
        "rated": len(table.ranked),
        "firsts": row.firsts,
    }


def _achievements(view: View, player: str) -> dict[str, Any]:
    """The group records they hold, by game, of how many there are."""
    found = {g: records(view.measure, g) for g in view.games}
    held = {g: [r for r in rs if r["player"] == player] for g, rs in found.items()}
    return {
        "achievements": [{"game": g, "records": rs} for g, rs in held.items() if rs],
        "record_count": sum(map(len, found.values())),
    }


def _against_viewer(view: View, player: str) -> dict[str, Any]:
    """The viewer's record against them."""
    return record_json(view.measure.rivals(view.viewer).get(player) or Tally())


def _game_row(view: View, player: str, game: str, streaks: Streaks) -> dict[str, Any]:
    m = view.measure
    rs = m.of(game, player)
    tally = m.tally(rs)
    best = m.best(rs)
    enough = tally.met >= NEED_IN_GAME and tally.puzzles >= LEAST_PUZZLES
    return {
        "game": game,
        "played": len(rs),
        "streak": streaks.now,
        "usual": m.usual(rs),
        "best": best and result_json(best),
        "form": form_json(m, rs),
        "share": tally.share if enough else None,
        "met": tally.met,
    }


def _duels(view: View, player: str, games: list[str]) -> list[dict[str, Any]]:
    """Their record against each rival, overall and by game, most met first."""
    m = view.measure
    by_game = {g: m.rivals(player, g) for g in games}

    def games_against(rival: str) -> list[dict[str, Any]]:
        shared = [(g, by_game[g][rival]) for g in games if rival in by_game[g]]
        shared.sort(key=lambda x: -x[1].met)
        return [{"game": g, **record_json(t)} for g, t in shared]

    rivals = sorted(m.rivals(player).items(), key=lambda x: -x[1].met)
    return [
        {
            "player": rival,
            **record_json(t),
            "last": t.last,
            "games": games_against(rival),
        }
        for rival, t in rivals
        if t.met >= _NEED_FOR_DUEL
    ]


def _hours(results: list[Result]) -> list[int]:
    """Results by hour of the day."""
    hours = Counter(r.hour for r in results)
    return [hours[h] for h in range(24)]
