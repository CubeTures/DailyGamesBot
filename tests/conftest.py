import os
import shutil
import socket
from collections.abc import Generator
from pathlib import Path

import pytest

from src.launcher import pages, server
from src.store.db import engine_for
from src.store.migrate import upgrade
from tests.browser import FAILED


def pytest_addoption(parser: pytest.Parser) -> None:
    group = parser.getgroup("browser", "tests in a browser (tests/e2e, tests/site)")
    group.addoption("--headed", action="store_true", help="show the browser")
    group.addoption(
        "--keep-artifacts",
        action="store_true",
        help="save traces and screenshots for passing tests too",
    )
    group.addoption(
        "--update-screenshots",
        action="store_true",
        help="record how the site's pages look now, for later runs to compare with",
    )


def pytest_configure() -> None:
    # Until a fixture gives a test a database of its own, using one fails
    # rather than reach the real one: nothing can be made inside a file.
    os.environ["DGB_DB_PATH"] = str(Path(__file__) / "use-the-scratch_db-fixture")


@pytest.hookimpl(wrapper=True)
def pytest_runtest_makereport(
    item: pytest.Item, call: pytest.CallInfo[None]
) -> Generator[None, pytest.TestReport, pytest.TestReport]:
    report = yield
    # Read by the browser fixtures to decide whether to keep artifacts.
    item.stash.setdefault(FAILED, False)
    if report.failed:
        item.stash[FAILED] = True
    return report


@pytest.fixture(scope="session")
def empty_db(tmp_path_factory: pytest.TempPathFactory) -> Path:
    """An empty, up-to-date database to copy: quicker than migrating a new one
    for every test."""
    path = tmp_path_factory.mktemp("empty") / "results.db"
    with pytest.MonkeyPatch.context() as env:
        env.setenv("DGB_DB_PATH", str(path))
        upgrade()
    return path


@pytest.fixture
def scratch_db(
    empty_db: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> Generator[Path]:
    """An empty results database of the test's own."""
    path = tmp_path / "results.db"
    shutil.copy(empty_db, path)
    monkeypatch.setenv("DGB_DB_PATH", str(path))
    yield path
    engine_for(path).dispose()


@pytest.fixture
def frontend_build(tmp_path: Path) -> Path:
    """A stand-in for the built pages, so tests of the server need no Node."""
    build = tmp_path / "build"
    chunk = build / "_app" / "immutable" / "start.abc.js"
    chunk.parent.mkdir(parents=True)
    chunk.write_text("start()")
    (build / "favicon.png").write_bytes(b"png")
    for page in ("index", "stats"):
        (build / f"{page}.html").write_text(
            f"<title>{page}</title>{pages.BOOT_PLACEHOLDER}"
        )
    return build


@pytest.fixture
def launcher(
    scratch_db: Path, frontend_build: Path, monkeypatch: pytest.MonkeyPatch
) -> Generator[str]:
    """The launcher on a free port, serving the pages in `frontend_build`."""
    monkeypatch.setattr(pages, "FRONTEND_BUILD_DIR", frontend_build)
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    with server.serve_launcher(port):
        yield f"http://127.0.0.1:{port}"
