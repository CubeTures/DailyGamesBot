"""Sessions on the store's database.

Several processes write to it at once, so a function that writes should start
with a write, not a read: a transaction that turns from reading to writing
fails at once ("database is locked") if another is doing the same, rather than
waiting for it.
"""

from collections.abc import Generator
from contextlib import contextmanager
from functools import cache
from pathlib import Path

import sqlalchemy as sa
from sqlalchemy.orm import Session

from src.settings import db_path
from src.store import sqlite


@cache
def engine_for(path: Path) -> sa.Engine:
    return sqlite.create_engine(path)


@contextmanager
def session() -> Generator[Session]:
    """A session that commits on success and rolls back on an error."""
    with Session(engine_for(db_path())) as session, session.begin():
        yield session
