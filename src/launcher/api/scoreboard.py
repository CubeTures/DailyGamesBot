"""The launcher's scoreboard: who is looking, a day's results, streaks."""

from datetime import date
from typing import Any

from fastapi import APIRouter

from src import announce
from src.games.registry import GAMES_BY_NAME
from src.launcher.api.common import Viewer, known_players
from src.store import guilds, results

router = APIRouter()


@router.get("/me")
def get_me(viewer: Viewer) -> dict[str, Any]:
    """{"discord_id", "guilds": [{"id", "name"}], "primary_guild"} of the
    token's player, with the servers they're registered with."""
    return {
        "discord_id": viewer,
        "guilds": [{"id": g.id, "name": g.name} for g in guilds.of_player(viewer)],
        "primary_guild": guilds.primary(viewer),
    }


@router.get("/results")
def get_results(
    viewer: Viewer, day: str = "", guild: str | None = None
) -> list[dict[str, Any]]:
    """That game day's (YYYY-MM-DD) results of the players registered with the
    server `guild`, if the viewer is too, and the viewer's own. `guild=all` takes every server the viewer is
    registered with, and marks the results of their primary server's players
    with "in_primary": true."""
    # The page sends the viewer's local date; fall back to the server's.
    shown = _results_json(
        results.on_day(_parse_day(day) or date.today(), viewer, guild or None),
        known_players(viewer),
    )
    if guild == results.ALL_GUILDS:
        primary = guilds.primary(viewer)
        in_primary: set[str] = guilds.members(primary) if primary else set()
        for row in shown:
            row["in_primary"] = row["discord_id"] in in_primary
    return shown


@router.get("/streaks")
def get_streaks(viewer: Viewer) -> dict[str, Any]:
    """{"streaks": {game: {"days", "last_day"}}}, each game's latest run of game days in a row the player has a result for.
    The page decides whether it's still going from the game's current day."""
    return {
        "streaks": {
            game: {"days": s.days, "last_day": s.last_day.isoformat()}
            for game, s in results.streaks(viewer).items()
        }
    }


def _parse_day(raw: str) -> date | None:
    """A YYYY-MM-DD date, or None if it's missing or invalid."""
    try:
        return date.fromisoformat(raw)
    except ValueError:
        return None


def _results_json(
    day_results: list[results.StoredResult], known: set[str]
) -> list[dict[str, Any]]:
    """The scoreboard's rows: one per result, except that a co-op game's
    results of the day are one row per player, summed (see _coop_day_json),
    in the place of their first."""
    # Each row's results: one, or a player's day of a co-op game.
    groups: dict[object, list[results.StoredResult]] = {}
    for result in day_results:
        game = GAMES_BY_NAME.get(result.game)
        key = (result.game, result.discord_id) if game and game.coop else result.id
        groups.setdefault(key, []).append(result)
    return [
        _coop_day_json(group, known)
        if isinstance(key, tuple)
        else _result_json(group[0])
        for key, group in groups.items()
    ]


def _coop_day_json(own: list[results.StoredResult], known: set[str]) -> dict[str, Any]:
    """A player's day of a co-op game as one row: `score` and `time_secs`
    summed over the shared games they finished, `puzzles` counting them,
    and the announcement of each, ranking only the players the viewer
    knows (see known_players), with `names` of those it mentions: they may
    have no row on the scoreboard shown to take a name from."""
    game = GAMES_BY_NAME[own[0].game]
    latest = own[-1]
    row = _result_json(latest)
    scores = [
        r.data["score"] for r in own if isinstance(r.data.get("score"), int | float)
    ]
    times = [
        r.data["time_secs"]
        for r in own
        if isinstance(r.data.get("time_secs"), int | float)
    ]
    row["data"] = {
        "score": sum(scores) if scores else None,
        "time_secs": sum(times) if times else None,
        "puzzles": len(own),
    }
    shared = [results.of_puzzle(game.name, r.puzzle_id) for r in own]
    row["announcement"] = "\n\n".join(
        announce.render_coop(
            game, results_, game_mention=f"<@&{game.name}>", members=known
        )
        for results_ in shared
    )
    row["names"] = {
        r.discord_id: r.player_name
        for results_ in shared
        for r in results_
        if r.discord_id in known and r.player_name
    }
    return row


def _result_json(result: results.StoredResult) -> dict[str, Any]:
    game = GAMES_BY_NAME.get(result.game)
    return {
        "game": result.game,
        "discord_id": result.discord_id,
        "name": result.player_name,
        "puzzle_id": result.puzzle_id,
        "data": result.data,
        "captured_at": result.captured_at.isoformat(),
        "streak": result.streak,
        # What the bot posts, or None if the game's config is gone. The page
        # has no role IDs, so the role mention carries the game's name instead.
        "announcement": (
            announce.render_result(game, result, game_mention=f"<@&{game.name}>")
            if game
            else None
        ),
    }
