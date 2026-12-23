"""The servers each player invites others from when they start a co-op game,
picked per game in the launcher's prompt before they play.

A player who has never picked for a game invites from every server they're
registered with; an empty pick invites from none."""

from sqlalchemy import select

from src.store.db import session
from src.store.models import CoopInvite
from src.store.sqlite import upsert


def save(discord_id: str, game: str, guild_ids: list[str]) -> None:
    with session() as s:
        upsert(
            s,
            CoopInvite,
            {"discord_id": discord_id, "game": game},
            {"guilds": guild_ids},
        )


def picks(discord_id: str) -> dict[str, list[str]]:
    """The servers the player picked for each game they've picked for."""
    with session() as s:
        invites = s.scalars(
            select(CoopInvite).where(CoopInvite.discord_id == discord_id)
        )
        return {invite.game: invite.guilds for invite in invites}


def pick(discord_id: str, game: str) -> list[str] | None:
    """The servers the player picked for the game, or None if they haven't."""
    with session() as s:
        invite = s.get(CoopInvite, (discord_id, game))
        return invite.guilds if invite else None
