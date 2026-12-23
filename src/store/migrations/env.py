"""Run by Alembic for each of its commands: connects it to the database."""

from typing import Any, Literal

import sqlalchemy as sa
from alembic import context
from alembic.autogenerate.api import AutogenContext

from src.settings import configure_logging, db_path
from src.store import sqlite
from src.store.models import Base
from src.store.types import UtcDateTime


def _render_item(
    type_: str, obj: Any, _autogen_context: AutogenContext
) -> str | Literal[False]:
    """Keep the app's own types out of generated migrations, which have to
    keep working when those change."""
    if type_ == "type" and isinstance(obj, UtcDateTime):
        return "sa.DateTime(timezone=True)"
    return False


def _run_migrations(connection: sa.Connection) -> None:
    context.configure(
        connection=connection,
        target_metadata=Base.metadata,
        render_item=_render_item,
        **sqlite.MIGRATION_OPTIONS,
    )
    with context.begin_transaction():
        context.run_migrations()
        sqlite.check_foreign_keys(connection)


def _run_from_command_line() -> None:
    engine = sqlite.create_engine(db_path(), migrating=True)
    try:
        with engine.connect() as connection:
            _run_migrations(connection)
    finally:
        engine.dispose()


if context.is_offline_mode():
    raise SystemExit("--sql isn't supported: migrations read the data they convert")
configure_logging()
# Given by migrate.upgrade(), in its transaction.
shared: sa.Connection | None = context.config.attributes.get("connection")
if shared is None:
    _run_from_command_line()
else:
    _run_migrations(shared)
