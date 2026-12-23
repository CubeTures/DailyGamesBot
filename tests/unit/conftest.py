import shutil
import socket
from collections.abc import Generator
from pathlib import Path

import pytest

from src.launcher import build, server
from src.store.db import engine_for
from src.store.migrate import upgrade


@pytest.fixture(scope="session")
def empty_db(tmp_path_factory: pytest.TempPathFactory) -> Path:
    """An empty, up-to-date database to copy: quicker than migrating a new one
    for every test."""
    path = tmp_path_factory.mktemp("empty") / "results.db"
    with pytest.MonkeyPatch.context() as env:
        env.setenv("DGB_DB_PATH", str(path))
        upgrade()
    return path


@pytest.fixture(autouse=True)
def scratch_db(
    empty_db: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> Generator[Path]:
    """Every unit test gets its own empty results database."""
    path = tmp_path / "results.db"
    shutil.copy(empty_db, path)
    monkeypatch.setenv("DGB_DB_PATH", str(path))
    yield path
    engine_for(path).dispose()


@pytest.fixture
def launcher(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Generator[str]:
    """The launcher on a free port, writing its pages to `tmp_path`."""
    monkeypatch.setattr(build, "LAUNCHER_DIR", tmp_path)
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    with server.serve_launcher(port):
        yield f"http://127.0.0.1:{port}"
