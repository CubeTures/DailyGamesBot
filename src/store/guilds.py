"""The Discord servers players are registered with.

A player registers with a server by running /play in it. Their results are
announced in each of their servers that has a results channel, and the
launcher's scoreboard for a server shows only the players registered with it.
The first server a player registers with is their primary one, which the
scoreboard opens on, until they pick another with /primary. Players are never
unregistered.
"""

from dataclasses import dataclass

from sqlalchemy import select, update
from sqlalchemy.orm import joinedload

from src.store.db import session
from src.store.models import Guild, Player, Registration
from src.store.sqlite import insert_new, upsert


@dataclass(frozen=True)
class PlayerGuild:
    id: str
    name: str | None


def save_name(guild_id: str, name: str) -> None:
    with session() as s:
        upsert(s, Guild, {"guild_id": guild_id}, {"name": name})


def register(discord_id: str, guild_id: str) -> bool:
    """Register the player with a server, making it their primary one if they
    have none yet; return False if they were already registered with it."""
    with session() as s:
        # Its name comes later, from the bot.
        insert_new(s, Guild, guild_id=guild_id)
        insert_new(s, Player, discord_id=discord_id)
        is_new = insert_new(s, Registration, discord_id=discord_id, guild_id=guild_id)
        s.execute(
            update(Player)
            .where(Player.discord_id == discord_id, Player.primary_guild.is_(None))
            .values(primary_guild=guild_id)
        )
        return is_new


def set_primary(discord_id: str, guild_id: str) -> None:
    """Make a server the player's primary one, registering them with it."""
    register(discord_id, guild_id)
    with session() as s:
        s.execute(
            update(Player)
            .where(Player.discord_id == discord_id)
            .values(primary_guild=guild_id)
        )


def primary(discord_id: str) -> str | None:
    with session() as s:
        player = s.get(Player, discord_id)
        return player.primary_guild if player else None


def of_player(discord_id: str) -> list[PlayerGuild]:
    """The servers the player is registered with, in the order they joined."""
    with session() as s:
        registrations = s.scalars(
            select(Registration)
            .where(Registration.discord_id == discord_id)
            .order_by(Registration.registered_at, Registration.guild_id)
            .options(joinedload(Registration.guild))
        )
        return [PlayerGuild(r.guild_id, r.guild.name) for r in registrations]


def members(guild_id: str) -> set[str]:
    """The players registered with a server."""
    with session() as s:
        discord_ids = s.scalars(
            select(Registration.discord_id).where(Registration.guild_id == guild_id)
        )
        return set(discord_ids)


def is_registered(discord_id: str, guild_id: str) -> bool:
    with session() as s:
        return s.get(Registration, (discord_id, guild_id)) is not None


def unregistered_players() -> list[str]:
    """Players with no server, e.g. from before servers were tracked."""
    with session() as s:
        discord_ids = s.scalars(
            select(Player.discord_id).where(~Player.registrations.any())
        )
        return list(discord_ids)
