"""Players: their Discord usernames for the scoreboard, and the tokens that
stand in for their Discord IDs in /play links."""

import uuid
from collections.abc import Iterable

from sqlalchemy import select, update

from src.store.db import session
from src.store.models import Player
from src.store.sqlite import insert_new


def add(discord_id: str) -> bool:
    """Register a player; return False if they were already known."""
    with session() as s:
        return insert_new(s, Player, discord_id=discord_id)


def token_for(discord_id: str) -> str:
    """The token for the player's /play link, made on their first /play and
    kept until an admin resets it."""
    with session() as s:
        insert_new(s, Player, discord_id=discord_id)
        s.execute(
            update(Player)
            .where(Player.discord_id == discord_id, Player.token.is_(None))
            .values(token=str(uuid.uuid4()))
        )
        token = s.scalars(
            select(Player.token).where(Player.discord_id == discord_id)
        ).one()
        assert token is not None  # just set
        return token


def reset_token(discord_id: str) -> bool:
    """Make the player's link stop working, for when it has leaked; their
    next /play gets a new one. Returns False if they had no token."""
    with session() as s:
        reset = s.scalars(
            update(Player)
            .where(Player.discord_id == discord_id, Player.token.is_not(None))
            .values(token=None)
            .returning(Player.discord_id)
        )
        return reset.first() is not None


def discord_id_for(token: str) -> str | None:
    """Whose token this is, or None if it's unknown or was reset."""
    if not token:
        return None
    with session() as s:
        return s.scalar(select(Player.discord_id).where(Player.token == token))


def names(discord_ids: Iterable[str]) -> dict[str, str]:
    """The known usernames of the given players."""
    with session() as s:
        players = s.scalars(
            select(Player).where(Player.discord_id.in_(list(discord_ids)))
        )
        return {player.discord_id: player.name for player in players if player.name}


def all_ids() -> list[str]:
    with session() as s:
        return list(s.scalars(select(Player.discord_id)))


def stale_name_ids() -> list[str]:
    """Players whose name should be looked up again."""
    with session() as s:
        return list(s.scalars(select(Player.discord_id).where(Player.name_stale)))


def set_name(discord_id: str, name: str | None) -> None:
    """Store a looked-up name (None keeps the old one) and clear the stale flag."""
    changes = (
        {"name_stale": False} if name is None else {"name_stale": False, "name": name}
    )
    with session() as s:
        s.execute(update(Player).where(Player.discord_id == discord_id).values(changes))
