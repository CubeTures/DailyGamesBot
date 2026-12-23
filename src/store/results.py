"""Captured game results: one row per (game, player, puzzle).

The first capture of a puzzle wins; later ones (e.g. the game re-showing its
finished state on reload) are ignored. Each result is filed under its game
day, so a scoreboard day holds the same puzzles for every viewer whatever
their timezone and whenever they played.
"""

from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any

from sqlalchemy import ColumnElement, and_, func, or_, select, update
from sqlalchemy.orm import Session, aliased, joinedload

from src.store.db import session
from src.store.models import Player, Registration, Result, ResultAnnouncement
from src.store.sqlite import insert_new


@dataclass(frozen=True)
class NewResult:
    game: str
    discord_id: str
    puzzle_id: str
    game_day: date
    data: dict[str, Any]
    trigger: str
    url: str | None = None


@dataclass(frozen=True)
class StoredResult:
    id: int
    game: str
    discord_id: str
    player_name: str | None
    puzzle_id: str
    data: dict[str, Any]
    captured_at: datetime
    game_day: date
    # Game days in a row the player had a result for this game, ending on
    # this one's.
    streak: int


@dataclass(frozen=True)
class PlayerResult:
    """A result as the stats pages read it: many players' whole histories at
    once, so without StoredResult's name and streak."""

    game: str
    discord_id: str
    puzzle_id: str
    game_day: date
    data: dict[str, Any]
    captured_at: datetime


@dataclass(frozen=True)
class Streak:
    days: int  # game days in a row with a result
    last_day: date  # the latest of them


def save(result: NewResult) -> bool:
    """Insert a result and mark its player's name for a lookup; return False
    if this puzzle was already recorded."""
    with session() as s:
        insert_new(s, Player, discord_id=result.discord_id)
        is_new = insert_new(
            s,
            Result,
            game=result.game,
            discord_id=result.discord_id,
            puzzle_id=result.puzzle_id,
            game_day=result.game_day,
            data=result.data,
            trigger=result.trigger,
            url=result.url,
        )
        if is_new:
            s.execute(
                update(Player)
                .where(Player.discord_id == result.discord_id)
                .values(name_stale=True)
            )
        return is_new


# The `guild_id` of on_day() for every server the viewer is registered with.
# Discord IDs are numeric, so it can't name a real server.
ALL_GUILDS = "all"


def on_day(day: date, viewer_id: str, guild_id: str | None) -> list[StoredResult]:
    """Results for the puzzles of game day `day` that the viewer may see:
    their own, plus, if they're registered with server `guild_id`, those of
    everyone registered with it. `ALL_GUILDS` gives those of everyone who
    shares any server with them."""
    me = aliased(Registration)
    if guild_id == ALL_GUILDS:
        theirs = (
            select(Registration.discord_id)
            .join(me, me.guild_id == Registration.guild_id)
            .where(me.discord_id == viewer_id)
        )
    else:
        viewer_is_in_it = (
            select(me)
            .where(me.discord_id == viewer_id, me.guild_id == guild_id)
            .exists()
        )
        theirs = select(Registration.discord_id).where(
            Registration.guild_id == guild_id, viewer_is_in_it
        )
    return _select(
        and_(
            Result.game_day == day,
            or_(Result.discord_id == viewer_id, Result.discord_id.in_(theirs)),
        )
    )


def of_puzzle(game: str, puzzle_id: str) -> list[StoredResult]:
    """Every player's result for one puzzle, e.g. a co-op game's shared game."""
    return _select(and_(Result.game == game, Result.puzzle_id == puzzle_id))


def of_players(discord_ids: Sequence[str]) -> list[PlayerResult]:
    """Every result of the given players, oldest first."""
    with session() as s:
        # Columns, not whole Results: this reads the most rows of all.
        rows = s.execute(
            select(
                Result.game,
                Result.discord_id,
                Result.puzzle_id,
                Result.game_day,
                Result.data,
                Result.captured_at,
            )
            .where(Result.discord_id.in_(discord_ids))
            .order_by(Result.captured_at, Result.id)
        )
        return [PlayerResult(*row) for row in rows]


def counts_by_game(discord_ids: Iterable[str]) -> dict[str, int]:
    """How many results the given players have in each game with any."""
    with session() as s:
        counts = s.execute(
            select(Result.game, func.count())
            .where(Result.discord_id.in_(list(discord_ids)))
            .group_by(Result.game)
        )
        return {game: count for game, count in counts}


def unannounced() -> list[StoredResult]:
    """Results not yet posted to Discord, oldest first."""
    return _select(~Result.announced)


def mark_announced(result_id: int) -> None:
    """Mark the result done with: posted in all its player's servers, or
    skipped."""
    with session() as s:
        s.execute(update(Result).where(Result.id == result_id).values(announced=True))


def announced_in(result_id: int) -> set[str]:
    """The servers the result has been posted in so far."""
    with session() as s:
        guild_ids = s.scalars(
            select(ResultAnnouncement.guild_id).where(
                ResultAnnouncement.result_id == result_id
            )
        )
        return set(guild_ids)


def mark_announced_in(result_id: int, guild_id: str) -> None:
    with session() as s:
        insert_new(s, ResultAnnouncement, result_id=result_id, guild_id=guild_id)


def streaks(discord_id: str) -> dict[str, Streak]:
    """Each game's latest streak of the player's: the game days in a row
    ending on the last one they have a result for. Whether it's still going
    depends on the game's current game day, which the caller knows."""
    with session() as s:
        days = _days_played(s, [discord_id])
    return {
        game: Streak(_streak(played, max(played)), max(played))
        for (game, _), played in days.items()
    }


def _days_played(
    s: Session, discord_ids: Sequence[str]
) -> dict[tuple[str, str], set[date]]:
    """The game days each of the players has a result on, by (game, player)."""
    rows = s.execute(
        select(Result.game, Result.discord_id, Result.game_day)
        .where(Result.discord_id.in_(discord_ids))
        .distinct()
    )
    days: dict[tuple[str, str], set[date]] = {}
    for game, discord_id, game_day in rows:
        days.setdefault((game, discord_id), set()).add(game_day)
    return days


def _streak(played: set[date], through: date) -> int:
    """How many game days in a row up to `through` are in `played`."""
    days = 0
    while through - timedelta(days=days) in played:
        days += 1
    return days


def _select(where: ColumnElement[bool]) -> list[StoredResult]:
    with session() as s:
        found = s.scalars(
            select(Result)
            .where(where)
            .order_by(Result.captured_at)
            .options(joinedload(Result.player))
        ).all()
        played = _days_played(s, sorted({result.discord_id for result in found}))
        return [
            StoredResult(
                id=result.id,
                game=result.game,
                discord_id=result.discord_id,
                player_name=result.player.name,
                puzzle_id=result.puzzle_id,
                data=result.data,
                captured_at=result.captured_at,
                game_day=result.game_day,
                streak=_streak(played[result.game, result.discord_id], result.game_day),
            )
            for result in found
        ]
