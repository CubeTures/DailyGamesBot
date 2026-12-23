"""Real column types, and foreign keys between the tables.

Rebuilds every table. The rows are converted here rather than by altering the
columns, as SQLite's cast from text to a date keeps only the year.

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-22
"""

import json
from collections.abc import Callable
from datetime import UTC, date, datetime
from typing import Any

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | None = None
depends_on: str | None = None

_Row = dict[str, Any]


def _moment(text: str) -> datetime:
    # Without its timezone (always UTC), for databases that don't store one.
    return datetime.fromisoformat(text).astimezone(UTC).replace(tzinfo=None)


# How to convert each column whose type changes, whichever table it's in.
_CONVERT: dict[str, Callable[[Any], Any]] = {
    "captured_at": _moment,
    "registered_at": _moment,
    "game_day": date.fromisoformat,
    "data": json.loads,
    "guilds": json.loads,
    "announced": bool,
    "name_stale": bool,
    "subscribed": bool,
    "synced": bool,
}

# Tables after the ones they refer to.
_TABLES = (
    "guilds",
    "players",
    "player_guilds",
    "results",
    "announcements",
    "starts",
    "start_announcements",
    "coop_players",
    "coop_invites",
    "subscriptions",
    "hidden_games",
)


def upgrade() -> None:
    connection = op.get_bind()
    old = sa.MetaData()
    old.reflect(connection, only=_TABLES)
    rows: dict[str, list[_Row]] = {
        name: [
            _convert(dict(row))
            for row in connection.execute(sa.select(old.tables[name])).mappings()
        ]
        for name in _TABLES
    }
    _fix_references(rows)
    for name in reversed(_TABLES):
        op.drop_table(name)
    for table in _create_tables():
        if rows[table.name]:
            op.bulk_insert(table, rows[table.name])


def _convert(row: _Row) -> _Row:
    return {
        column: _CONVERT[column](value) if column in _CONVERT else value
        for column, value in row.items()
    }


def _fix_references(rows: dict[str, list[_Row]]) -> None:
    """Add the players and servers that rows refer to but aren't there, and
    drop the announcements of results and starts that are gone."""
    for announcements, column, announced in (
        ("announcements", "result_id", "results"),
        ("start_announcements", "start_id", "starts"),
    ):
        ids = {row["id"] for row in rows[announced]}
        rows[announcements] = [r for r in rows[announcements] if r[column] in ids]

    players = {row["discord_id"] for row in rows["players"]}
    guilds = {row["guild_id"] for row in rows["guilds"]}
    used_players: set[str] = set()
    used_guilds: set[str] = set()
    for table in rows.values():
        for row in table:
            used_players.add(row.get("discord_id") or "")
            used_guilds |= {row.get("guild_id") or "", row.get("primary_guild") or ""}
    rows["players"] += [
        {
            "discord_id": discord_id,
            "name": None,
            # Has the bot look their name up.
            "name_stale": True,
            "token": None,
            "primary_guild": None,
        }
        for discord_id in sorted(used_players - players - {""})
    ]
    rows["guilds"] += [
        {"guild_id": guild_id, "name": None}
        for guild_id in sorted(used_guilds - guilds - {""})
    ]


def _text(name: str, *, nullable: bool = False) -> sa.Column[str]:
    return sa.Column(name, sa.String(), nullable=nullable)


def _flag(name: str) -> sa.Column[bool]:
    return sa.Column(name, sa.Boolean(), nullable=False, server_default=sa.false())


def _moment_column(name: str) -> sa.Column[datetime]:
    return sa.Column(name, sa.DateTime(timezone=True), nullable=False)


def _player_key(table: str) -> sa.ForeignKeyConstraint:
    return sa.ForeignKeyConstraint(
        ["discord_id"],
        ["players.discord_id"],
        name=f"fk_{table}_discord_id_players",
    )


def _guild_key(table: str, column: str = "guild_id") -> sa.ForeignKeyConstraint:
    return sa.ForeignKeyConstraint(
        [column], ["guilds.guild_id"], name=f"fk_{table}_{column}_guilds"
    )


def _create_tables() -> list[sa.Table]:
    """Create the tables, in the order of _TABLES."""
    return [
        op.create_table(
            "guilds",
            _text("guild_id"),
            _text("name", nullable=True),
            sa.PrimaryKeyConstraint("guild_id", name="pk_guilds"),
        ),
        op.create_table(
            "players",
            _text("discord_id"),
            _text("name", nullable=True),
            _flag("name_stale"),
            _text("token", nullable=True),
            _text("primary_guild", nullable=True),
            _guild_key("players", "primary_guild"),
            sa.PrimaryKeyConstraint("discord_id", name="pk_players"),
            sa.UniqueConstraint("token", name="uq_players_token"),
        ),
        op.create_table(
            "player_guilds",
            _text("discord_id"),
            _text("guild_id"),
            _moment_column("registered_at"),
            _player_key("player_guilds"),
            _guild_key("player_guilds"),
            sa.PrimaryKeyConstraint("discord_id", "guild_id", name="pk_player_guilds"),
        ),
        op.create_table(
            "results",
            sa.Column("id", sa.Integer(), nullable=False),
            _text("game"),
            _text("discord_id"),
            _text("puzzle_id"),
            sa.Column("data", sa.JSON(), nullable=False),
            _text("trigger"),
            _text("url", nullable=True),
            _moment_column("captured_at"),
            sa.Column("game_day", sa.Date(), nullable=False),
            _flag("announced"),
            _player_key("results"),
            sa.PrimaryKeyConstraint("id", name="pk_results"),
            sa.UniqueConstraint(
                "game",
                "discord_id",
                "puzzle_id",
                name="uq_results_game_discord_id_puzzle_id",
            ),
        ),
        op.create_table(
            "announcements",
            sa.Column("result_id", sa.Integer(), nullable=False),
            _text("guild_id"),
            sa.ForeignKeyConstraint(
                ["result_id"],
                ["results.id"],
                name="fk_announcements_result_id_results",
                ondelete="CASCADE",
            ),
            _guild_key("announcements"),
            sa.PrimaryKeyConstraint("result_id", "guild_id", name="pk_announcements"),
        ),
        op.create_table(
            "starts",
            sa.Column("id", sa.Integer(), nullable=False),
            _text("game"),
            _text("discord_id"),
            _text("puzzle_id"),
            sa.Column("data", sa.JSON(), nullable=False),
            _text("url", nullable=True),
            _moment_column("captured_at"),
            _flag("announced"),
            _player_key("starts"),
            sa.PrimaryKeyConstraint("id", name="pk_starts"),
            sa.UniqueConstraint("game", "puzzle_id", name="uq_starts_game_puzzle_id"),
        ),
        op.create_table(
            "start_announcements",
            sa.Column("start_id", sa.Integer(), nullable=False),
            _text("guild_id"),
            sa.ForeignKeyConstraint(
                ["start_id"],
                ["starts.id"],
                name="fk_start_announcements_start_id_starts",
                ondelete="CASCADE",
            ),
            _guild_key("start_announcements"),
            sa.PrimaryKeyConstraint(
                "start_id", "guild_id", name="pk_start_announcements"
            ),
        ),
        op.create_table(
            "coop_players",
            _text("game"),
            _text("puzzle_id"),
            _text("player_id"),
            _text("discord_id"),
            _player_key("coop_players"),
            sa.PrimaryKeyConstraint(
                "game", "puzzle_id", "player_id", name="pk_coop_players"
            ),
        ),
        op.create_table(
            "coop_invites",
            _text("discord_id"),
            _text("game"),
            sa.Column("guilds", sa.JSON(), nullable=False),
            _player_key("coop_invites"),
            sa.PrimaryKeyConstraint("discord_id", "game", name="pk_coop_invites"),
        ),
        op.create_table(
            "subscriptions",
            _text("discord_id"),
            _text("game"),
            sa.Column("subscribed", sa.Boolean(), nullable=False),
            _flag("synced"),
            _player_key("subscriptions"),
            sa.PrimaryKeyConstraint("discord_id", "game", name="pk_subscriptions"),
        ),
        op.create_table(
            "hidden_games",
            _text("discord_id"),
            _text("game"),
            _text("level"),
            _player_key("hidden_games"),
            sa.PrimaryKeyConstraint("discord_id", "game", name="pk_hidden_games"),
        ),
    ]


def downgrade() -> None:
    raise NotImplementedError(
        "can't go back to before Alembic; restore the backup made beside the"
        " database when it was upgraded (*.before-*.db)"
    )
