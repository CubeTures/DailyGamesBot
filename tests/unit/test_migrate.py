import os
import subprocess
import sys
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Any

import pytest
import sqlalchemy as sa
from alembic import command
from sqlalchemy.orm import Session

from src.settings import REPO_ROOT
from src.store import guilds, invites, players, results, sqlite, starts
from src.store.db import engine_for
from src.store.migrate import alembic_config, upgrade
from src.store.models import Registration, Result

OLD_RESULT: dict[str, Any] = {
    "id": 7,
    "game": "wordle",
    "discord_id": "1",
    "puzzle_id": "p1",
    "data": '{"score": 3, "grid": ["\\u2b1b"]}',
    "trigger": "t",
    "url": "http://x/",
    # As isoformat() gives it, here without microseconds.
    "captured_at": "2026-01-02T23:00:00+00:00",
    "game_day": "2026-01-03",
    "announced": 1,
}


@pytest.fixture
def old_db(scratch_db: Path) -> Path:
    """A database from before Alembic, without the newest table."""
    scratch_db.unlink()
    command.upgrade(alembic_config(), "0001")
    rows: dict[str, list[dict[str, Any]]] = {
        "players": [
            {"discord_id": "1", "name": "alice", "token": "tok", "primary_guild": "g1"}
        ],
        "guilds": [{"guild_id": "g1", "name": "Server one"}],
        "player_guilds": [
            {
                "discord_id": "1",
                "guild_id": "g1",
                "registered_at": "2026-01-01T00:00:00.123456+00:00",
            }
        ],
        "results": [
            OLD_RESULT,
            # From a player who isn't in `players`.
            {**OLD_RESULT, "id": 9, "discord_id": "2", "announced": 0},
        ],
        "announcements": [
            {"result_id": 7, "guild_id": "g1"},
            {"result_id": 7, "guild_id": "unnamed"},
            {"result_id": 8, "guild_id": "g1"},  # no such result
        ],
        "starts": [
            {
                "id": 1,
                "game": "coop",
                "discord_id": "1",
                "puzzle_id": "c1",
                "data": "{}",
                "captured_at": "2026-01-02T12:00:00.5+00:00",
            }
        ],
    }
    engine, tables = _reflect(scratch_db)
    with engine.begin() as connection:
        for name, values in rows.items():
            connection.execute(sa.insert(tables[name]), values)
        for name in ("alembic_version", "coop_invites"):
            tables[name].drop(connection)
    engine.dispose()
    return scratch_db


def _reflect(path: Path) -> tuple[sa.Engine, dict[str, sa.Table]]:
    engine = sqlite.create_engine(path)
    metadata = sa.MetaData()
    metadata.reflect(engine)
    return engine, dict(metadata.tables)


def _contents(path: Path) -> dict[str, list[Any]]:
    engine, tables = _reflect(path)
    with engine.connect() as connection:
        found = {
            name: [tuple(row) for row in connection.execute(sa.select(table))]
            for name, table in tables.items()
        }
    engine.dispose()
    return found


def test_migrations_match_the_models() -> None:
    command.check(alembic_config())


def test_upgrades_a_database_from_before_alembic(old_db: Path) -> None:
    before = _contents(old_db)
    upgrade()

    with Session(engine_for(old_db)) as session:
        result = session.get_one(Result, 7)
        assert result.data == {"score": 3, "grid": ["\u2b1b"]}
        assert result.captured_at == datetime(2026, 1, 2, 23, tzinfo=UTC)
        assert result.game_day == date(2026, 1, 3)
        assert (result.trigger, result.url) == ("t", "http://x/")
        assert result.announced
        registration = session.get_one(Registration, ("1", "g1"))
        assert registration.registered_at == datetime(
            2026, 1, 1, microsecond=123456, tzinfo=UTC
        )
    assert players.discord_id_for("tok") == "1"
    assert guilds.primary("1") == "g1"
    assert guilds.of_player("1") == [guilds.PlayerGuild("g1", "Server one")]
    # The unknown player is added, to have their name looked up.
    assert [r.id for r in results.unannounced()] == [9]
    assert players.stale_name_ids() == ["2"]
    assert results.announced_in(7) == {"g1", "unnamed"}
    assert results.announced_in(8) == set()
    [start] = starts.unannounced()
    assert start.captured_at == datetime(2026, 1, 2, 12, microsecond=500000, tzinfo=UTC)
    invites.save("1", "coop", [])
    assert invites.pick("1", "coop") == []

    [backup] = old_db.parent.glob("*.before-*")
    assert _contents(backup) == before


def test_upgrading_again_changes_nothing(old_db: Path) -> None:
    upgrade()
    before = _contents(old_db)
    upgrade()
    assert _contents(old_db) == before


def test_refuses_a_database_too_old_to_upgrade(old_db: Path) -> None:
    engine, tables = _reflect(old_db)
    tables["results"].drop(engine)
    results_table = sa.Table(
        "results", sa.MetaData(), sa.Column("id", sa.Integer, primary_key=True)
    )
    results_table.create(engine)
    engine.dispose()
    with pytest.raises(RuntimeError, match="results has no announced, game_day"):
        upgrade()


def test_a_failed_upgrade_changes_nothing(
    old_db: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    before = _contents(old_db)

    def fail(_connection: sa.Connection) -> None:
        raise RuntimeError("at the very end")

    with monkeypatch.context() as patch:
        patch.setattr(sqlite, "check_foreign_keys", fail)
        with pytest.raises(RuntimeError, match="at the very end"):
            upgrade()
    assert _contents(old_db) == before
    upgrade()
    assert players.names(["1"]) == {"1": "alice"}


def test_processes_can_upgrade_at_once(old_db: Path) -> None:
    code = "from src.store.migrate import upgrade; upgrade()"
    processes = [
        subprocess.Popen(
            [sys.executable, "-c", code],
            cwd=REPO_ROOT,
            env={**os.environ, "DGB_DB_PATH": str(old_db)},
            stderr=subprocess.PIPE,
            text=True,
        )
        for _ in range(3)
    ]
    for process in processes:
        _, stderr = process.communicate(timeout=60)
        assert process.returncode == 0, stderr
    assert [r.id for r in results.unannounced()] == [9]


def test_foreign_keys_are_checked(scratch_db: Path) -> None:
    engine = sqlite.create_engine(scratch_db, migrating=True)
    with engine.connect() as connection:
        connection.execute(
            sa.insert(Registration).values(discord_id="no", guild_id="no")
        )
        with pytest.raises(RuntimeError, match="2 broken foreign keys"):
            sqlite.check_foreign_keys(connection)
    engine.dispose()
