from pathlib import Path

import pytest


@pytest.fixture(autouse=True)
def _own_db(scratch_db: Path) -> None:  # pyright: ignore[reportUnusedFunction]
    """Every unit test gets its own empty results database."""
