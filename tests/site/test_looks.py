"""How the pages look, against screenshots recorded earlier on this computer
with --update-screenshots. Fonts differ between computers, so the screenshots
aren't committed; without one its test is skipped."""

import re
import shutil
from collections.abc import Callable
from pathlib import Path
from typing import Literal

import pytest
from PIL import Image, ImageChops
from playwright.sync_api import Page, expect

from src.store import subscriptions
from tests.site import seed
from tests.site.conftest import ARTIFACTS_DIR, DESKTOP, PHONE, Site
from tests.site.pages import Launcher
from tests.site.seed import ME

SCREENSHOTS_DIR = Path(__file__).with_name(".screenshots")
# How far a color channel (of 255) may be off, and for how many pixels.
CLOSE_ENOUGH = 8
STRAY_PIXELS = 20

Theme = Literal["light", "dark"]
SIZES = {"desktop": DESKTOP, "phone": PHONE}


def _as_is(page: Page) -> None:
    pass


def _edit(page: Page) -> None:
    launcher = Launcher(page)
    launcher.edit.click()
    for label in ("Hide Wordle", "Hide Fermi", "Hide Fermi's scores too"):
        launcher.games.get_by_role("button", name=label, exact=True).click()


def _all_servers(page: Page) -> None:
    Launcher(page).server.select_option("All Servers")


def _announcement(page: Page) -> None:
    Launcher(page).rows("wordle").first.get_by_role("button").click()


def _everyone(page: Page) -> None:
    board = Launcher(page).board("wordle")
    board.get_by_role("button", name=re.compile("^See all")).click()


def _invite(page: Page) -> None:
    Launcher(page).card_link("Cross with Friends").click()


def _open_picker(page: Page) -> None:
    page.locator("#picker").get_by_role("button").first.click()


# By name: the page, and what to do on it first.
VIEWS: dict[str, tuple[str, Callable[[Page], None]]] = {
    "launcher": ("/", _as_is),
    "launcher-editing": ("/", _edit),
    "launcher-all-servers": ("/", _all_servers),
    "launcher-announcement": ("/", _announcement),
    "launcher-everyone": ("/", _everyone),
    "launcher-invite": ("/", _invite),
    "locked": ("/", _as_is),
    "stats-group": ("/stats", _as_is),
    "stats-picker": ("/stats", _open_picker),
    "stats-player": (f"/stats#player-{ME}", _as_is),
    "stats-game": ("/stats#game-connections", _as_is),
}


def _shoot(site: Site, view: str, size: str, theme: Theme) -> Page:
    seed.crowd()
    seed.play(ME, "fermi", 3)
    # So the viewer has a streak, a stamp and a game still to play.
    seed.play(ME, "tightrope", 5)
    subscriptions.save(subscriptions.Subscription(ME, "wordle", True))
    path, prepare = VIEWS[view]
    # Without a /play link there's only the page saying to get one.
    player = None if view == "locked" else ME
    page = site.visit(player, path, size=SIZES[size], theme=theme)
    prepare(page)
    site.settle(page)
    page.mouse.move(0, 0)
    page.evaluate("scrollTo(0, 0)")
    page.evaluate("document.fonts.ready.then(() => null)")
    return page


@pytest.mark.parametrize("theme", ["light", "dark"])
@pytest.mark.parametrize("size", SIZES)
@pytest.mark.parametrize("view", VIEWS)
def test_looks_the_same(
    site: Site,
    view: str,
    size: str,
    theme: Theme,
    pytestconfig: pytest.Config,
    tmp_path: Path,
) -> None:
    name = f"{view}-{size}-{theme}"
    before = SCREENSHOTS_DIR / f"{name}.png"
    update = bool(pytestconfig.getoption("update_screenshots"))
    if not update and not before.exists():
        pytest.skip("nothing to compare with; see --update-screenshots")
    page = _shoot(site, view, size, theme)
    after = tmp_path / f"{name}.after.png"
    # A dialog covers the screen, not the page.
    whole = page.get_by_role("dialog").count() == 0
    page.screenshot(path=after, full_page=whole, animations="disabled")
    if update:
        SCREENSHOTS_DIR.mkdir(exist_ok=True)
        shutil.copy(after, before)
        return
    diff = tmp_path / f"{name}.diff.png"
    problem = _difference(before, after, diff)
    if problem:
        out = ARTIFACTS_DIR / "looks"
        out.mkdir(parents=True, exist_ok=True)
        shutil.copy(before, out / f"{name}.before.png")
        for path in (after, diff):
            if path.exists():
                shutil.copy(path, out)
        pytest.fail(f"{problem}; see {out}/{name}.*.png")


def _difference(before: Path, after: Path, diff: Path) -> str | None:
    """How the screenshots differ, if they do, with the pixels that do in
    white in `diff`."""
    old, new = (Image.open(path).convert("RGB") for path in (before, after))
    if old.size != new.size:
        return f"was {old.size[0]}x{old.size[1]}, now {new.size[0]}x{new.size[1]}"
    bands = ImageChops.difference(old, new).split()
    worst = ImageChops.lighter(ImageChops.lighter(bands[0], bands[1]), bands[2])
    changed = worst.point([0] * (CLOSE_ENOUGH + 1) + [255] * (255 - CLOSE_ENOUGH))
    pixels = changed.histogram()[255]
    if pixels <= STRAY_PIXELS:
        return None
    changed.save(diff)
    return f"{pixels:,} pixels changed, within {changed.getbbox()}"


@pytest.mark.parametrize(
    "path", ["/", "/stats", f"/stats#player-{ME}", "/stats#game-connections"]
)
def test_a_phone_never_scrolls_sideways(site: Site, path: str) -> None:
    seed.crowd()
    page = site.visit(path=path, size=PHONE)
    expect(page.get_by_role("heading", level=1)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth") <= PHONE[0]
