"""Everything particular to SQLite. The rest of the store is plain SQLAlchemy,
so moving to another database means replacing this file.

The PRAGMAs and BEGINs here are the store's only literal SQL: SQLAlchemy has
no API for them.
"""

import sqlite3
from contextlib import closing
from pathlib import Path
from typing import Any, cast

import sqlalchemy as sa
from sqlalchemy import event
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Session

from src.store.models import Base

# For Alembic's context.configure(). SQLite can't alter most of a table, so
# "batch" migrations rebuild it instead; and Alembic doesn't assume its DDL can
# be rolled back, though it can.
MIGRATION_OPTIONS: dict[str, Any] = {
    "render_as_batch": True,
    "transactional_ddl": True,
}


def create_engine(path: Path, *, migrating: bool = False) -> sa.Engine:
    """An engine for the database file at `path`, made if it doesn't exist.

    For `migrating`, foreign keys aren't enforced, as tables may be dropped to
    be rebuilt (see check_foreign_keys), and a transaction locks out other
    writers from its start, so processes starting together take turns.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = sa.create_engine(sa.URL.create("sqlite", database=str(path)))
    foreign_keys = "OFF" if migrating else "ON"
    begin = "BEGIN IMMEDIATE" if migrating else "BEGIN"

    def on_connect(connection: sqlite3.Connection, _record: object) -> None:
        # Python's sqlite3 would begin transactions only at the first write,
        # and never for DDL; on_begin does it instead.
        connection.isolation_level = None
        connection.execute(f"PRAGMA foreign_keys = {foreign_keys}")

    def on_begin(connection: sa.Connection) -> None:
        connection.exec_driver_sql(begin)

    event.listen(engine, "connect", on_connect)
    event.listen(engine, "begin", on_begin)
    return engine


def insert_new(session: Session, model: type[Base], **values: Any) -> bool:
    """Insert a row unless one with its key is there already; return whether
    it was inserted."""
    key = sa.inspect(model).primary_key
    statement = insert(model).values(**values).on_conflict_do_nothing()
    returning = cast(sa.Executable, statement.returning(*key))
    return session.execute(returning).first() is not None


def upsert(
    session: Session, model: type[Base], key: dict[str, Any], changes: dict[str, Any]
) -> None:
    """Set `changes` on the row with this primary key, inserting it if it's
    not there."""
    session.execute(
        insert(model)
        .values(**key, **changes)
        .on_conflict_do_update(index_elements=list(key), set_=changes)
    )


def check_foreign_keys(connection: sa.Connection) -> None:
    """Raise if any row refers to one that doesn't exist."""
    if broken := connection.exec_driver_sql("PRAGMA foreign_key_check").all():
        tables = ", ".join(sorted({row[0] for row in broken}))
        raise RuntimeError(f"{len(broken)} broken foreign keys, in: {tables}")


def backup(path: Path, to: Path) -> None:
    """Copy the database, even while others are using it."""
    # Under another name until it's whole, so `to` is never half a copy.
    partial = to.with_name(to.name + ".partial")
    partial.unlink(missing_ok=True)
    with (
        closing(sqlite3.connect(path)) as source,
        closing(sqlite3.connect(partial)) as target,
    ):
        source.backup(target)
    partial.replace(to)
