"""Fixtures for the site's tests: the launcher's server on a scratch database,
and browsers to visit it with, in New York at a set time.

When a test fails, a trace and screenshot of each page it opened are saved in
tests/site/.artifacts/<test>/ (open a trace with
`uv run playwright show-trace trace-0.zip`).
"""

import json
import re
import shutil
import urllib.request
from collections.abc import Generator
from datetime import datetime, tzinfo
from pathlib import Path
from typing import Any, Literal, Self, cast
from urllib.parse import urlencode

import pytest
from playwright.sync_api import Browser, BrowserContext, Page, Request, Response, Route

from src.launcher.api import stats
from src.settings import FRONTEND_BUILD_DIR, REPO_ROOT
from src.store import players
from tests.browser import FAILED, chrome
from tests.site import seed

ARTIFACTS_DIR = Path(__file__).with_name(".artifacts")
# How long a page asks the server nothing before it's taken to be done.
QUIET_MS = 150
DESKTOP = (1280, 900)
PHONE = (390, 844)


@pytest.fixture(scope="package")
def browser(pytestconfig: pytest.Config) -> Generator[Browser]:
    with chrome(headed=bool(pytestconfig.getoption("headed"))) as browser:
        yield browser


@pytest.fixture(scope="session")
def _real_build() -> Path:
    """The pages as built, if that was since their code last changed."""
    frontend = FRONTEND_BUILD_DIR.parent
    page = FRONTEND_BUILD_DIR / "index.html"
    built = page.stat().st_mtime if page.exists() else 0
    code = [p for d in ("src", "static") for p in (frontend / d).rglob("*")]
    code += [REPO_ROOT / "src/games/game_day.js", *frontend.glob("*.[jt]s*")]
    stale = [p for p in code if p.is_file() and p.stat().st_mtime > built]
    if stale:
        pytest.fail(
            f"{stale[0].relative_to(REPO_ROOT)} is newer than the built pages:"
            " run `npm run build` in frontend/",
            pytrace=False,
        )
    return FRONTEND_BUILD_DIR


@pytest.fixture
def frontend_build(_real_build: Path) -> Path:
    return _real_build


class Site:
    def __init__(self, url: str, browser: Browser) -> None:
        self.url = url
        self.pages: list[Page] = []
        self.errors: list[str] = []
        self._browser = browser
        self._asking: dict[Page, set[Request]] = {}
        # Pages whose script has yet to run: it asks for something first thing.
        self._loading: set[Page] = set()

    def visit(
        self,
        player: str | None = seed.ME,
        path: str = "/",
        *,
        now: datetime = seed.NOON,
        size: tuple[int, int] = DESKTOP,
        theme: Literal["light", "dark"] = "light",
        motion: bool = False,
        touch: bool = False,
    ) -> Page:
        """Opens `path` in a new browser, from the player's /play link. With
        `touch` it's a phone's, pressed with a finger."""
        context = self._browser.new_context(
            viewport={"width": size[0], "height": size[1]},
            locale="en-US",
            timezone_id="America/New_York",
            color_scheme=theme,
            reduced_motion="no-preference" if motion else "reduce",
            has_touch=touch,
            is_mobile=touch,
        )
        context.set_default_timeout(5000)
        context.tracing.start(screenshots=True, snapshots=True)
        context.route(re.compile(".*"), self._route)
        page = context.new_page()
        self.pages.append(page)
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        asking = self._asking[page] = set()

        def asked(request: Request) -> None:
            if request.is_navigation_request():
                self._loading.add(page)
            elif "/api/" in request.url:
                self._loading.discard(page)
                asking.add(request)

        def done(request: Request) -> None:
            asking.discard(request)

        def answered(response: Response) -> None:
            done(response.request)
            # The page without a working token has nothing to ask.
            if response.status == 401:
                self._loading.discard(page)

        page.on("request", asked)
        page.on("response", answered)
        page.on("requestfailed", done)
        # Runs on from there, and page.clock.fast_forward() skips ahead.
        page.clock.install(time=now)
        address, _, fragment = path.partition("#")
        if player is not None:
            address += "?" + urlencode({"token": players.token_for(player)})
        page.goto(self.url + address + (f"#{fragment}" if fragment else ""))
        # Every setting has loaded, so nothing replaces what a test clicks.
        self.settle(page)
        return page

    def settle(self, page: Page) -> None:
        """Waits until the page has had its answers from the server.
        (Playwright's "networkidle" never comes if a page doesn't read one,
        such as an error's.)"""
        quiet, waited = 0, 0
        while quiet < QUIET_MS:
            page.wait_for_timeout(50)
            busy = page in self._loading or self._asking[page]
            quiet = 0 if busy else quiet + 50
            waited += 50
            assert waited < 10_000, "the page is still waiting for the server"

    def _route(self, route: Route) -> None:
        """Only the launcher is real: games, which open in other tabs, are a
        stand-in."""
        if route.request.url.startswith((self.url, "data:", "blob:")):
            route.continue_()
        else:
            route.fulfill(content_type="text/html", body="<h1>The game</h1>")

    def api(self, path: str, player: str = seed.ME, **params: str) -> Any:
        """What the server tells the page."""
        query = urlencode({"token": players.token_for(player), **params})
        with urllib.request.urlopen(f"{self.url}/api/{path}?{query}") as response:
            return json.load(response)


class _Noon(datetime):
    @classmethod
    def now(cls, tz: tzinfo | None = None) -> Self:
        return cls.fromtimestamp(seed.NOON.timestamp(), tz)


@pytest.fixture(autouse=True)
def _settings(scratch_db: Path, monkeypatch: pytest.MonkeyPatch) -> None:  # pyright: ignore[reportUnusedFunction]
    # Shows the bells and co-op invites, whatever .env says.
    monkeypatch.setenv("DISCORD_RESULTS_CHANNEL_IDS", "1")
    monkeypatch.setattr(stats, "datetime", _Noon)


@pytest.fixture
def site(
    request: pytest.FixtureRequest, _settings: None, launcher: str, browser: Browser
) -> Generator[Site]:
    """The site, failing the test if any page's script throws."""
    site = Site(launcher, browser)
    yield site
    node = cast(pytest.Item, request.node)
    keep = (
        bool(site.errors)
        or node.stash.get(FAILED, False)
        or bool(request.config.getoption("keep_artifacts"))
    )
    directory = ARTIFACTS_DIR / re.sub(r"[^\w.-]+", "_", node.name)
    shutil.rmtree(directory, ignore_errors=True)
    for i, page in enumerate(site.pages):
        _close(page.context, page, directory if keep else None, i)
    assert not site.errors, "a page's script threw"


def _close(context: BrowserContext, page: Page, directory: Path | None, i: int) -> None:
    if directory:
        directory.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=directory / f"screenshot-{i}.png", full_page=True)
        context.tracing.stop(path=directory / f"trace-{i}.zip")
    context.close()
