"""Upgrades the database to the latest version of the schema. Every entry point
does this first, before anything uses the store."""

import logging

import sqlalchemy as sa
from alembic import command
from alembic.config import Config
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory

from src.settings import REPO_ROOT, db_path
from src.store import sqlite

log = logging.getLogger(__name__)


def alembic_config() -> Config:
    return Config(REPO_ROOT / "alembic.ini")


def upgrade() -> None:
    """Run the migrations the database hasn't had yet, after copying it to
    `<name>.before-<revision>.db` beside it."""
    config = alembic_config()
    head = ScriptDirectory.from_config(config).get_current_head()
    path = db_path()
    engine = sqlite.create_engine(path, migrating=True)
    try:
        # One transaction for all of it: should several processes start at
        # once, the first upgrades while the others wait, then find it done.
        with engine.begin() as connection:
            current = MigrationContext.configure(connection).get_current_revision()
            if current == head:
                return
            if sa.inspect(connection).get_table_names():
                backup = path.with_name(f"{path.stem}.before-{head}{path.suffix}")
                sqlite.backup(path, backup)
                log.info("Upgrading %s to %s; backup: %s", path, head, backup)
            config.attributes["connection"] = connection
            command.upgrade(config, "head")
    finally:
        engine.dispose()
