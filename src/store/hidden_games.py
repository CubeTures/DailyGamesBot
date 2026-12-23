"""Games each player has hidden on their launcher: just the card, or its
scoreboard too. Only that player's view changes; the game still works and
its results are kept."""

from typing import Literal, TypeGuard, get_args

from sqlalchemy import delete, select

from src.store.db import session
from src.store.models import HiddenGame
from src.store.sqlite import upsert

# "shown" is the default and is stored as no row.
HideLevel = Literal["shown", "card", "all"]
HIDE_LEVELS: tuple[HideLevel, ...] = get_args(HideLevel)


def is_hide_level(value: object) -> TypeGuard[HideLevel]:
    return value in HIDE_LEVELS


def set_level(discord_id: str, game: str, level: HideLevel) -> None:
    with session() as s:
        if level == "shown":
            s.execute(
                delete(HiddenGame).where(
                    HiddenGame.discord_id == discord_id, HiddenGame.game == game
                )
            )
        else:
            upsert(
                s,
                HiddenGame,
                {"discord_id": discord_id, "game": game},
                {"level": level},
            )


def levels(discord_id: str) -> dict[str, HideLevel]:
    """The player's hidden games, by name; games not listed are shown."""
    with session() as s:
        hidden = s.scalars(
            select(HiddenGame).where(HiddenGame.discord_id == discord_id)
        )
        return {row.game: row.level for row in hidden if is_hide_level(row.level)}
