"""A player's page. Their own facts (played, usual, streaks, the calendar)
are the same whoever is picked; what compares them isn't."""

from collections import Counter
from typing import Any

from src.stats.view import View, record_json, result_json


def player_page(view: View, player: str) -> dict[str, Any]:
    """`player` must be among those measured."""
    m = view.m
    mine = m.of(None, player)
    reply: dict[str, Any] = {**view.envelope(), "player": player}
    if not mine:
        return {**reply, "empty": True}
    everyone = m.standings(10)
    row = next(r for r in everyone.rows if r.player == player)
    counts = Counter(r.game for r in mine)
    games = sorted(counts, key=lambda g: (-counts[g], view.games[g].title))
    runs = {g: m.streaks(m.of(g, player), m.today.get(g)) for g in games}
    longest = max(games, key=lambda g: runs[g].longest)

    records = {g: m.records(g) for g in view.games}
    achievements = [
        {"game": g, "records": held}
        for g, found in records.items()
        if (held := [r for r in found if r["player"] == player])
    ]

    table: list[dict[str, Any]] = []
    for game in games:
        rs = m.of(game, player)
        t = m.tally(rs)
        best = m.best(rs)
        table.append(
            {
                "game": game,
                "played": len(rs),
                "streak": runs[game].now,
                "usual": m.usual(rs),
                "best": best and result_json(best),
                "form": [
                    {**result_json(r), "percent": m.percentile(r, rs)} for r in rs[-7:]
                ],
                "share": t.share if t.met >= 5 and t.puzzles >= 3 else None,
                "met": t.met,
            }
        )

    rivals = m.rivals(player)
    by_game = {g: m.rivals(player, g) for g in games}
    duels: list[dict[str, Any]] = [
        {
            "player": other,
            **record_json(t),
            "last": t.last,
            "games": sorted(
                (g for g in games if other in by_game[g]),
                key=lambda g: -by_game[g][other].met,
            ),
        }
        for other, t in sorted(rivals.items(), key=lambda x: -x[1].met)
        if t.met >= 5
    ]
    for duel in duels:
        duel["games"] = [
            {"game": g, **record_json(by_game[g][duel["player"]])}
            for g in duel["games"]
        ]

    own = player == view.viewer
    hours = Counter(r.hour for r in mine) if own else None
    return {
        **reply,
        "since": mine[0].day,
        "favourites": games[:2],
        "against": None if own else record_json(m.versus(view.viewer, player)),
        "share": row.value,
        "rank": row.rank,
        "rated": sum(1 for r in everyone.rows if r.rank),
        "finished": len(mine),
        "firsts": row.firsts,
        "company": sum(r.field_size > 1 for r in mine),
        "longest": {"game": longest, "days": runs[longest].longest},
        "record_count": sum(len(found) for found in records.values()),
        "achievements": achievements,
        "results": [
            {**result_json(r), "percent": m.percentile(r, m.of(r.game, player))}
            for r in mine
        ],
        "games": table,
        "duels": duels,
        "menu": [p for p in m.players if m.of(None, p)],
        # When they play is nobody else's business.
        "hours": None if hours is None else [hours[h] for h in range(24)],
    }
