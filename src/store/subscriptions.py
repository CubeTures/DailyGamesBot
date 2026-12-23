"""Which games' Discord roles each player wants.

The launcher saves a choice unsynced; the bot gives or takes the role and
marks it synced. This table is the source of truth: roles changed by hand in
Discord aren't reflected back.
"""

from dataclasses import dataclass

from sqlalchemy import select, update

from src.store import models
from src.store.db import session
from src.store.sqlite import upsert


@dataclass(frozen=True)
class Subscription:
    discord_id: str
    game: str
    subscribed: bool


def save(sub: Subscription) -> None:
    with session() as s:
        upsert(
            s,
            models.Subscription,
            {"discord_id": sub.discord_id, "game": sub.game},
            {"subscribed": sub.subscribed, "synced": False},
        )


def subscribed_games(discord_id: str) -> list[str]:
    with session() as s:
        games = s.scalars(
            select(models.Subscription.game).where(
                models.Subscription.discord_id == discord_id,
                models.Subscription.subscribed,
            )
        )
        return list(games)


def unsynced() -> list[Subscription]:
    """Choices the bot hasn't applied in Discord yet."""
    with session() as s:
        subs = s.scalars(select(models.Subscription).where(~models.Subscription.synced))
        return [Subscription(sub.discord_id, sub.game, sub.subscribed) for sub in subs]


def mark_synced(sub: Subscription) -> None:
    """Mark `sub` applied, unless the player has changed it again since."""
    with session() as s:
        s.execute(
            update(models.Subscription)
            .where(
                models.Subscription.discord_id == sub.discord_id,
                models.Subscription.game == sub.game,
                models.Subscription.subscribed == sub.subscribed,
            )
            .values(synced=True)
        )
