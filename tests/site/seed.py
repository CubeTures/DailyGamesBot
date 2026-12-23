"""Players, servers and results for the site's tests, all around one moment."""

import random
from datetime import UTC, date, datetime, time, timedelta
from typing import Any

from src.store import guilds, players
from src.store.db import session
from src.store.models import Result

TODAY = date(2026, 3, 18)  # a Wednesday
TOMORROW = TODAY + timedelta(days=1)
# In New York, where the tests' browsers are (EDT, four hours behind UTC).
NOON = datetime(2026, 3, 18, 16, tzinfo=UTC)
# 10 PM: Gauntle, on UTC+3, is on tomorrow's puzzle.
NIGHT = datetime(2026, 3, 19, 2, tzinfo=UTC)

ME, ANN, BOB, CAT, DAN, EVE = (f"10000000000000000{n}" for n in range(1, 7))
# Shares no server with anyone.
STRANGER = "100000000000000099"
REGULARS, FAMILY = "200000000000000001", "200000000000000002"
SERVER_NAMES = {REGULARS: "The Regulars", FAMILY: "Family"}
NAMES = {ME: "Me", ANN: "Ann", BOB: "Bob", CAT: "Cat", DAN: "Dan", EVE: "Eve"}


def join(server: str, *discord_ids: str) -> None:
    """Registers the players with the server, all of them with names."""
    for discord_id in discord_ids:
        guilds.register(discord_id, server)
        name = NAMES.get(discord_id)
        if name:
            players.set_name(discord_id, name)
    guilds.save_name(server, SERVER_NAMES.get(server, server))


def play(
    discord_id: str,
    game: str,
    score: float | None = 3,
    secs: float | None = 60,
    day: date = TODAY,
    *,
    at: time = time(15),
    **data: Any,
) -> None:
    """Saves a result as if captured at `at` (UTC) on `day`. No score is a
    loss."""
    players.add(discord_id)
    with session() as s:
        s.add(_result(discord_id, game, score, secs, day, at, data))


def _result(
    discord_id: str,
    game: str,
    score: float | None,
    secs: float | None,
    day: date,
    at: time,
    data: dict[str, Any],
) -> Result:
    fields: dict[str, Any] = {
        "puzzle_number": 100,
        "won": score is not None,
        "score": score,
        "time_secs": secs,
        **_EXTRAS.get(game, {}),
        **data,
    }
    return Result(
        game=game,
        discord_id=discord_id,
        puzzle_id=str(fields.pop("puzzle_id", day)),
        game_day=day,
        data=fields,
        trigger="test",
        captured_at=datetime.combine(day, at, UTC),
    )


# What each game's announcement needs besides.
_EXTRAS: dict[str, dict[str, Any]] = {
    "wordle": {"rows": [":yellow_square:" * 5, ":green_square:" * 5]},
    "connections": {
        "groups_found": 4,
        "mistakes": 1,
        "rows": [":yellow_square:" * 4, ":blue_square:" * 4],
    },
    "costcodle": {"rows": [":arrow_up::red_square:", ":white_check_mark:"]},
    "costcodlecheckout": {
        "total_cents": 1234,
        "rating": "Gold star member",
        "rows": [":white_check_mark:"] * 5,
        "items": [{"name": "Kirkland socks", "off_cents": 1234}],
    },
    "gauntle": {
        "total_time": "1:00",
        "game_count": 1,
        "flawless_count": 1,
        "delta_secs": 0,
        "games": [{"name": "Trivia", "time": "0:30", "flawless": True}],
    },
}


CROWD = [ME, ANN, BOB, CAT, DAN, EVE] + [f"1000000000000001{n}" for n in range(10, 18)]


def crowd() -> None:
    """A busy group: fourteen regulars, two of them and someone else as
    family, and seven weeks of results. The same every time."""
    dice = random.Random(7)
    for i, discord_id in enumerate(CROWD[len(NAMES) :]):
        NAMES.setdefault(discord_id, f"Player{i + 7}")
    cousin = "100000000000000200"
    NAMES.setdefault(cousin, "Cousin")
    join(REGULARS, *CROWD)
    join(FAMILY, ME, ANN, cousin)
    rows: list[Result] = []
    for index, discord_id in enumerate([*CROWD, cousin]):
        for back in range(49):
            day = TODAY - timedelta(days=back)
            for game in ("wordle", "connections", "costcodle", "gauntle"):
                if dice.random() > 0.85 - index * 0.03:
                    continue
                skill = dice.gauss(index * 0.12, 1)
                secs = max(20, round(120 + 40 * skill))
                score: float | None = min(6, max(1, round(3 + skill)))
                if game == "connections":
                    score = min(4, max(-4, round(3 - skill)))
                elif game == "gauntle":
                    score = secs
                elif dice.random() < 0.05:
                    score = None
                at = time(dice.randrange(12, 16), dice.randrange(60))
                rows.append(_result(discord_id, game, score, secs, day, at, {}))
    with session() as s:
        s.add_all(rows)
