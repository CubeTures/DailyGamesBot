"""The launcher's look for each month."""

from datetime import UTC, datetime
from typing import Any, Literal, cast

import pytest
from axe_playwright_python.sync_playwright import (  # pyright: ignore[reportMissingTypeStubs]
    Axe,
)
from playwright.sync_api import Page, expect

from tests.site import seed
from tests.site.conftest import DESKTOP, PHONE, Site
from tests.site.pages import Launcher, Season

MONTHS = [
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
]
every_month = pytest.mark.parametrize("month", MONTHS)


def _noon(month: str) -> datetime:
    return datetime(2026, MONTHS.index(month) + 1, 18, 16, tzinfo=UTC)


def _drawn(page: Page, month: str) -> Season:
    season = Season(page)
    expect(season.root).to_have_attribute("data-month", month)
    for part in (season.strip, season.symbol, season.footer):
        expect(part.locator("svg, canvas").first).to_be_attached()
    return season


@every_month
def test_a_month_fits_any_screen(site: Site, month: str) -> None:
    seed.crowd()
    page = site.visit(now=_noon(month), motion=True)
    season = _drawn(page, month)
    for width in (320, 390, 601, 761, 1280):
        page.set_viewport_size({"width": width, "height": 800})
        page.wait_for_timeout(100)
        _drawn(page, month)
        assert page.evaluate("document.documentElement.scrollWidth") <= width
        # It isn't on the tagline or the edit button.
        symbol = season.symbol.bounding_box()
        assert symbol
        for text in (page.get_by_text("Play today's puzzles"), Launcher(page).edit):
            box = text.evaluate("""(el) => {
                const range = document.createRange();
                range.selectNodeContents(el);
                return range.getBoundingClientRect().toJSON();
            }""")
            assert (
                symbol["x"] >= box["right"]
                or symbol["x"] + symbol["width"] <= box["left"]
                or symbol["y"] >= box["bottom"]
                or symbol["y"] + symbol["height"] <= box["top"]
            ), f"the symbol is over something at {width}px"


@every_month
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_a_month_can_be_read(
    site: Site, month: str, theme: Literal["light", "dark"]
) -> None:
    seed.crowd()
    page = site.visit(now=_noon(month), theme=theme, size=PHONE)
    _drawn(page, month)
    # Axe passes over text on a gradient or a drawing, so this is on a plain page
    # as strong as the wash is at its top.
    page.add_style_tag(
        content=".season-wash, [data-season] { display: none !important; } body {"
        " background: color-mix(in oklab, var(--wash) 62%, var(--color-page))"
        " !important; }"
    )
    # Even without motion, a change of color takes a moment.
    page.wait_for_timeout(100)
    response = cast(dict[str, Any], Axe().run(page).response)  # pyright: ignore[reportUnknownMemberType]
    problems = [
        f"{rule['help']}: {node['html'][:150]}"
        for rule in response["violations"]
        for node in rule["nodes"]
    ]
    assert not problems, "\n".join(problems)


def test_the_month_changes_at_midnight(site: Site) -> None:
    # A quarter of a minute before April, in New York.
    page = site.visit(now=datetime(2026, 4, 1, 3, 59, 45, tzinfo=UTC))
    season = _drawn(page, "march")
    march = season.footer.inner_html()
    page.clock.fast_forward(31_000)
    _drawn(page, "april")
    expect(season.footer.locator(".a-ripple").first).to_be_attached()
    assert season.footer.inner_html() != march


def test_an_old_scoreboard_does_not_change_the_month(site: Site) -> None:
    page = site.visit(path="/#day=2026-02-10")
    _drawn(page, "march")


def test_the_page_works_without_its_art(site: Site) -> None:
    """Such as when it's from before a new build."""
    page = site.visit()
    page.route("**/_app/immutable/chunks/*", lambda route: route.abort())
    with page.expect_event("requestfailed"):
        page.clock.fast_forward(14 * 24 * 60 * 60 * 1000)
    page.wait_for_timeout(100)
    season = Season(page)
    expect(season.root).to_have_attribute("data-month", "april")
    expect(season.strip).to_have_count(0)
    expect(Launcher(page).card_link("Wordle")).to_be_visible()


def test_the_symbol_makes_room_for_the_edit_mode_help(site: Site) -> None:
    page = site.visit(size=PHONE)
    season = _drawn(page, "march")
    launcher = Launcher(page)
    launcher.edit.click()
    expect(season.symbol).to_have_count(0)
    launcher.edit.click()
    expect(season.symbol).to_be_visible()
    # By the title it's in nothing's way.
    page.set_viewport_size({"width": DESKTOP[0], "height": DESKTOP[1]})
    launcher.edit.click()
    expect(season.symbol).to_be_visible()


def test_what_only_shows_for_a_moment_is_hidden_without_motion(site: Site) -> None:
    """Santa would be out of every chimney at once."""
    page = site.visit(now=_noon("december"))
    santas = _drawn(page, "december").footer.locator(".a-pop")
    assert santas.count() > 5
    # Where he's cut off, below which he's in the chimney.
    out = santas.evaluate_all("""(santas) => santas.filter((santa) => {
        const top = Math.min(...[...santa.querySelectorAll("path, circle")]
            .map((el) => el.getBoundingClientRect().top));
        const chimney = santa.parentElement.parentElement;
        return top < chimney.getBoundingClientRect().top;
    }).length""")
    assert out == 0
