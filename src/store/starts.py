"""Co-op games players have started and who has played in them.

Every player playing a shared game (game, puzzle_id) through the proxy
reports a start, recording the game's own ID for them (`player_id`) so
their squares can be credited to them when anyone reports the solve, even
if they've left by then. The first start of each shared game is also kept
in `starts`, which the bot posts in its starter's servers with a link for
others to join."""

from dataclasses import dataclass
from datetime import datetime
from typing import Any

from sqlalchemy import select, update

from src.store.db import session
from src.store.models import CoopPlayer, Start, StartAnnouncement
from src.store.sqlite import insert_new, upsert


@dataclass(frozen=True)
class NewStart:
    game: str
    discord_id: str
    puzzle_id: str
    data: dict[str, Any]
    url: str | None = None


@dataclass(frozen=True)
class StoredStart:
    id: int
    game: str
    discord_id: str
    puzzle_id: str
    data: dict[str, Any]
    url: str | None
    captured_at: datetime


def save(start: NewStart) -> bool:
    """Record a started game; False if someone already started it."""
    with session() as s:
        return insert_new(
            s,
            Start,
            game=start.game,
            discord_id=start.discord_id,
            puzzle_id=start.puzzle_id,
            data=start.data,
            url=start.url,
        )


def record_player(game: str, puzzle_id: str, player_id: str, discord_id: str) -> None:
    """Note that `player_id` in the shared game is `discord_id` (the latest
    to report it, should a browser change hands)."""
    with session() as s:
        upsert(
            s,
            CoopPlayer,
            {"game": game, "puzzle_id": puzzle_id, "player_id": player_id},
            {"discord_id": discord_id},
        )


def players_of(game: str, puzzle_id: str) -> dict[str, str]:
    """The Discord ID of each game player ID known in the shared game."""
    with session() as s:
        players = s.scalars(
            select(CoopPlayer).where(
                CoopPlayer.game == game, CoopPlayer.puzzle_id == puzzle_id
            )
        )
        return {player.player_id: player.discord_id for player in players}


def unannounced() -> list[StoredStart]:
    """Starts not yet posted to Discord, oldest first."""
    with session() as s:
        starts = s.scalars(
            select(Start).where(~Start.announced).order_by(Start.captured_at)
        )
        return [_stored(start) for start in starts]


def _stored(start: Start) -> StoredStart:
    return StoredStart(
        id=start.id,
        game=start.game,
        discord_id=start.discord_id,
        puzzle_id=start.puzzle_id,
        data=start.data,
        url=start.url,
        captured_at=start.captured_at,
    )


def mark_announced(start_id: int) -> None:
    with session() as s:
        s.execute(update(Start).where(Start.id == start_id).values(announced=True))


def announced_in(start_id: int) -> set[str]:
    """The servers the start has been posted in so far."""
    with session() as s:
        guild_ids = s.scalars(
            select(StartAnnouncement.guild_id).where(
                StartAnnouncement.start_id == start_id
            )
        )
        return set(guild_ids)


def mark_announced_in(start_id: int, guild_id: str) -> None:
    with session() as s:
        insert_new(s, StartAnnouncement, start_id=start_id, guild_id=guild_id)
