"""The schema from before Alembic.

Creates only the tables that are missing, so it makes a new database and also
adopts one from before Alembic, which may lack the newer tables.

Revision ID: 0001
Revises:
Create Date: 2026-12-22
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | None = None
depends_on: str | None = None

# Columns added to these tables over time, by code that's gone now.
_ADDED_COLUMNS = {
    "results": {"announced", "game_day"},
    "players": {"token", "primary_guild"},
}
_LAST_COMMIT_BEFORE_ALEMBIC = "3aae39f"


def _text(name: str, *, nullable: bool = False) -> sa.Column[str]:
    return sa.Column(name, sa.Text, nullable=nullable)


def _flag(name: str) -> sa.Column[int]:
    return sa.Column(name, sa.Integer, nullable=False, server_default="0")


def _create(name: str, *items: sa.schema.SchemaItem) -> None:
    op.create_table(name, *items, if_not_exists=True)


def upgrade() -> None:
    _check_not_too_old()
    _create(
        "results",
        sa.Column("id", sa.Integer, primary_key=True),
        _text("game"),
        _text("discord_id"),
        _text("puzzle_id"),
        _text("data"),
        _text("trigger"),
        _text("url", nullable=True),
        _text("captured_at"),
        _text("game_day"),
        _flag("announced"),
        sa.UniqueConstraint("game", "discord_id", "puzzle_id"),
    )
    _create(
        "players",
        sa.Column("discord_id", sa.Text, primary_key=True),
        _text("name", nullable=True),
        _flag("name_stale"),
        _text("token", nullable=True),
        _text("primary_guild", nullable=True),
    )
    op.create_index(
        "players_token", "players", ["token"], unique=True, if_not_exists=True
    )
    _create(
        "guilds",
        sa.Column("guild_id", sa.Text, primary_key=True),
        _text("name", nullable=True),
    )
    _create(
        "player_guilds",
        _text("discord_id"),
        _text("guild_id"),
        _text("registered_at"),
        sa.PrimaryKeyConstraint("discord_id", "guild_id"),
    )
    _create(
        "announcements",
        sa.Column("result_id", sa.Integer, nullable=False),
        _text("guild_id"),
        sa.PrimaryKeyConstraint("result_id", "guild_id"),
    )
    _create(
        "starts",
        sa.Column("id", sa.Integer, primary_key=True),
        _text("game"),
        _text("discord_id"),
        _text("puzzle_id"),
        _text("data"),
        _text("url", nullable=True),
        _text("captured_at"),
        _flag("announced"),
        sa.UniqueConstraint("game", "puzzle_id"),
    )
    _create(
        "coop_players",
        _text("game"),
        _text("puzzle_id"),
        _text("player_id"),
        _text("discord_id"),
        sa.PrimaryKeyConstraint("game", "puzzle_id", "player_id"),
    )
    _create(
        "start_announcements",
        sa.Column("start_id", sa.Integer, nullable=False),
        _text("guild_id"),
        sa.PrimaryKeyConstraint("start_id", "guild_id"),
    )
    _create(
        "coop_invites",
        _text("discord_id"),
        _text("game"),
        _text("guilds"),
        sa.PrimaryKeyConstraint("discord_id", "game"),
    )
    _create(
        "subscriptions",
        _text("discord_id"),
        _text("game"),
        sa.Column("subscribed", sa.Integer, nullable=False),
        _flag("synced"),
        sa.PrimaryKeyConstraint("discord_id", "game"),
    )
    _create(
        "hidden_games",
        _text("discord_id"),
        _text("game"),
        _text("level"),
        sa.PrimaryKeyConstraint("discord_id", "game"),
    )
    # Left over from when admins turned games off for everyone.
    op.drop_table("disabled_games", if_exists=True)


def _check_not_too_old() -> None:
    inspector = sa.inspect(op.get_bind())
    for table, added in _ADDED_COLUMNS.items():
        if not inspector.has_table(table):
            continue
        columns = {column["name"] for column in inspector.get_columns(table)}
        if missing := added - columns:
            raise RuntimeError(
                f"this database is too old to upgrade: {table} has no"
                f" {', '.join(sorted(missing))}. Start commit"
                f" {_LAST_COMMIT_BEFORE_ALEMBIC} of this repo on it once, then"
                " this version again."
            )


def downgrade() -> None:
    for table in (
        "hidden_games",
        "subscriptions",
        "coop_invites",
        "start_announcements",
        "coop_players",
        "starts",
        "announcements",
        "player_guilds",
        "guilds",
        "players",
        "results",
    ):
        op.drop_table(table)
