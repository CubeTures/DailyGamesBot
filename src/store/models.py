"""The store's tables. After changing one, add a migration for it:
`uv run alembic revision --autogenerate -m "what changed"`."""

from datetime import UTC, date, datetime
from typing import Any

import sqlalchemy as sa
from sqlalchemy import ForeignKey, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

from src.store.types import UtcDateTime


def _now() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    # Named, so migrations can refer to them.
    metadata = sa.MetaData(
        naming_convention={
            "ix": "ix_%(table_name)s_%(column_0_N_name)s",
            "uq": "uq_%(table_name)s_%(column_0_N_name)s",
            "fk": "fk_%(table_name)s_%(column_0_N_name)s_%(referred_table_name)s",
            "pk": "pk_%(table_name)s",
        }
    )
    type_annotation_map = {
        datetime: UtcDateTime,
        dict[str, Any]: sa.JSON,
        list[str]: sa.JSON,
    }


class Guild(Base):
    """A Discord server."""

    __tablename__ = "guilds"

    guild_id: Mapped[str] = mapped_column(primary_key=True)
    # For the launcher's server picker; kept by the bot.
    name: Mapped[str | None]


class Player(Base):
    __tablename__ = "players"

    discord_id: Mapped[str] = mapped_column(primary_key=True)
    name: Mapped[str | None]
    # Whether the bot should look the name up again.
    name_stale: Mapped[bool] = mapped_column(default=False, server_default=sa.false())
    # In their /play link; see players.token_for.
    token: Mapped[str | None] = mapped_column(unique=True)
    # The server their scoreboard opens on.
    primary_guild: Mapped[str | None] = mapped_column(ForeignKey("guilds.guild_id"))

    registrations: Mapped[list["Registration"]] = relationship(back_populates="player")


class Registration(Base):
    """A player's registration with a server."""

    __tablename__ = "player_guilds"

    discord_id: Mapped[str] = mapped_column(
        ForeignKey("players.discord_id"), primary_key=True
    )
    guild_id: Mapped[str] = mapped_column(
        ForeignKey("guilds.guild_id"), primary_key=True
    )
    registered_at: Mapped[datetime] = mapped_column(default=_now)

    player: Mapped[Player] = relationship(back_populates="registrations")
    guild: Mapped[Guild] = relationship()


class Result(Base):
    __tablename__ = "results"
    __table_args__ = (UniqueConstraint("game", "discord_id", "puzzle_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    game: Mapped[str]
    discord_id: Mapped[str] = mapped_column(ForeignKey("players.discord_id"))
    puzzle_id: Mapped[str]
    # The trigger's fields.
    data: Mapped[dict[str, Any]]
    trigger: Mapped[str]
    url: Mapped[str | None]
    captured_at: Mapped[datetime] = mapped_column(default=_now)
    # By the game's [reset].
    game_day: Mapped[date]
    announced: Mapped[bool] = mapped_column(default=False, server_default=sa.false())

    player: Mapped[Player] = relationship()
    announcements: Mapped[list["ResultAnnouncement"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True
    )


class ResultAnnouncement(Base):
    """A server a result was posted in."""

    __tablename__ = "announcements"

    result_id: Mapped[int] = mapped_column(
        ForeignKey("results.id", ondelete="CASCADE"), primary_key=True
    )
    guild_id: Mapped[str] = mapped_column(
        ForeignKey("guilds.guild_id"), primary_key=True
    )


class Start(Base):
    """A co-op game started: one row per shared game, from whoever reported
    it first (see starts.py)."""

    __tablename__ = "starts"
    __table_args__ = (UniqueConstraint("game", "puzzle_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    game: Mapped[str]
    discord_id: Mapped[str] = mapped_column(ForeignKey("players.discord_id"))
    puzzle_id: Mapped[str]
    # The trigger's fields.
    data: Mapped[dict[str, Any]]
    # The page it was started on.
    url: Mapped[str | None]
    captured_at: Mapped[datetime] = mapped_column(default=_now)
    announced: Mapped[bool] = mapped_column(default=False, server_default=sa.false())

    announcements: Mapped[list["StartAnnouncement"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True
    )


class StartAnnouncement(Base):
    """A server a start was posted in."""

    __tablename__ = "start_announcements"

    start_id: Mapped[int] = mapped_column(
        ForeignKey("starts.id", ondelete="CASCADE"), primary_key=True
    )
    guild_id: Mapped[str] = mapped_column(
        ForeignKey("guilds.guild_id"), primary_key=True
    )


class CoopPlayer(Base):
    """Who's who in a co-op shared game: the game's own ID for a player (e.g.
    Cross with Friends' dfac-id), recorded when they play in it through the
    proxy, so whoever reports the solve can credit everyone."""

    __tablename__ = "coop_players"

    game: Mapped[str] = mapped_column(primary_key=True)
    puzzle_id: Mapped[str] = mapped_column(primary_key=True)
    player_id: Mapped[str] = mapped_column(primary_key=True)
    discord_id: Mapped[str] = mapped_column(ForeignKey("players.discord_id"))


class CoopInvite(Base):
    """The servers a player invites others from when they start a co-op game
    (see invites.py)."""

    __tablename__ = "coop_invites"

    discord_id: Mapped[str] = mapped_column(
        ForeignKey("players.discord_id"), primary_key=True
    )
    game: Mapped[str] = mapped_column(primary_key=True)
    # Their IDs. A list, not rows of its own, as picking none isn't the same
    # as never having picked.
    guilds: Mapped[list[str]]


class Subscription(Base):
    __tablename__ = "subscriptions"

    discord_id: Mapped[str] = mapped_column(
        ForeignKey("players.discord_id"), primary_key=True
    )
    game: Mapped[str] = mapped_column(primary_key=True)
    subscribed: Mapped[bool]
    # Whether the bot has applied it in Discord.
    synced: Mapped[bool] = mapped_column(default=False, server_default=sa.false())


class HiddenGame(Base):
    __tablename__ = "hidden_games"

    discord_id: Mapped[str] = mapped_column(
        ForeignKey("players.discord_id"), primary_key=True
    )
    game: Mapped[str] = mapped_column(primary_key=True)
    # "card", or "all" to hide its scoreboard too.
    level: Mapped[str]
