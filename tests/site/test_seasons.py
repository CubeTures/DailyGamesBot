"""The launcher's look for each month."""

from datetime import UTC, datetime, timedelta
from typing import Any, Literal, cast

import pytest
from axe_playwright_python.sync_playwright import (  # pyright: ignore[reportMissingTypeStubs]
    Axe,
)
from playwright.sync_api import Page, expect

from tests.site import seed
from tests.site.conftest import PHONE, Site
from tests.site.pages import Launcher, Season, Stats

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


@pytest.mark.seasons
@every_month
def test_a_month_fits_any_screen(site: Site, month: str) -> None:
    seed.crowd()
    page = site.visit(now=_noon(month), motion=True)
    season = _drawn(page, month)
    for width in (320, 390, 601, 700, 761, 1280):
        page.set_viewport_size({"width": width, "height": 800})
        page.wait_for_timeout(100)
        _drawn(page, month)
        assert page.evaluate("document.documentElement.scrollWidth") <= width
        assert season.cards.count() >= 8
        _expect_room_for_the_symbol(page, season, width)


# Whether anything of `them`, as drawn, is over `it`.
OVER = """([them, it]) => {
    const range = document.createRange();
    range.selectNodeContents(it);
    const box = range.getBoundingClientRect();
    return them.flatMap((el) => [...el.querySelectorAll(
        "path, circle, ellipse, rect"
    )]).some((shape) => {
        const { left, right, top, bottom } = shape.getBoundingClientRect();
        return left < box.right && right > box.left
            && top < box.bottom && bottom > box.top;
    });
}"""


def _expect_room_for_the_symbol(page: Page, season: Season, width: int) -> None:
    """It isn't on the tagline or a button, nor a card's decoration on it or the
    edit button."""
    tagline = page.get_by_text("Play today's puzzles").element_handle()
    stats = page.get_by_role("link", name="Stats", exact=True).element_handle()
    edit = Launcher(page).edit.element_handle()
    symbol = season.symbol.element_handle()
    cards = season.cards.element_handles()
    for them, it in (
        ([symbol], tagline),
        ([symbol], stats),
        ([symbol], edit),
        (cards, edit),
        (cards, symbol),
    ):
        assert not page.evaluate(OVER, [them, it]), f"in the way at {width}px"


@pytest.mark.seasons
@every_month
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_a_month_can_be_read(
    site: Site, month: str, theme: Literal["light", "dark"]
) -> None:
    seed.crowd()
    page = site.visit(now=_noon(month), theme=theme, size=PHONE)
    _drawn(page, month)
    _expect_readable(page)


@pytest.mark.seasons
@every_month
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_the_stats_can_be_read_in_any_month(
    site: Site, month: str, theme: Literal["light", "dark"]
) -> None:
    seed.crowd()
    page = site.visit(path="/stats", now=_noon(month), theme=theme, size=PHONE)
    expect(Season(page).root).to_have_attribute("data-month", month)
    expect(Stats(page).title).to_contain_text("The Regulars")
    _expect_readable(page)


def _expect_readable(page: Page) -> None:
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


def test_a_decorated_card_opens_from_anywhere(site: Site) -> None:
    page = site.visit(now=_noon("october"))
    season = _drawn(page, "october")
    # The web in Connections' corner, and the pumpkin standing on Circuits.
    for game in ("connections", "circuits"):
        card = Launcher(page).card(game)
        art = card.locator(season.cards)
        expect(art).to_have_count(1)
        assert art.evaluate("""(art) => [...art.querySelectorAll("*")]
            .every((el) => getComputedStyle(el).pointerEvents === "none")""")
    card = Launcher(page).card("connections")
    box = card.bounding_box()
    assert box
    with page.expect_popup() as game_page:
        card.click(position={"x": box["width"] - 12, "y": 12})
    game_page.value.close()


def _decorated(season: Season) -> list[str]:
    return season.cards.evaluate_all(
        "(all) => all.map((el) => el.closest('[data-game]').dataset.game)"
    )


def test_hiding_games_does_not_leave_the_page_bare(site: Site) -> None:
    page = site.visit()
    season = _drawn(page, "march")
    launcher = Launcher(page)
    before = _decorated(season)
    assert len(before) == 11
    launcher.edit.click()
    # Nothing moves for being looked at.
    assert _decorated(season) == before
    first = before[0]
    with page.expect_response("**/api/hidden"):
        launcher.card(first).get_by_role("button", name="Hide").click()
    # The next card is in its place, and it has none itself.
    expect(launcher.card(first).locator(season.cards)).to_have_count(0)
    editing = _decorated(season)
    assert len(editing) >= 9
    launcher.edit.click()
    assert _decorated(season) == editing
    # Nor does a stack, whose cards move about.
    assert launcher.card_stack("costcodle").locator(season.cards).count() == 0


# How many pixels particles are drawn on, and how many of those are on a card.
DRAWN = """(canvas) => {
    const { width, height } = canvas;
    const pen = new OffscreenCanvas(width, height).getContext("2d");
    const count = () => {
        const { data } = pen.getImageData(0, 0, width, height);
        return data.filter((alpha, i) => i % 4 === 3 && alpha).length;
    };
    pen.drawImage(canvas, 0, 0);
    const all = count();
    pen.globalCompositeOperation = "destination-in";
    pen.beginPath();
    const at = canvas.getBoundingClientRect();
    for (const card of document.querySelectorAll("main .paper")) {
        const box = card.getBoundingClientRect();
        pen.rect(box.x - at.x, box.y - at.y, box.width, box.height);
    }
    pen.fill();
    return [all, count()];
}"""


def _particles(page: Page, season: Season) -> tuple[int, int]:
    """Those on the page once there are some, and those on cards."""
    for _ in range(50):
        if season.particles.count():
            drawn, on_cards = season.particles.evaluate(DRAWN)
            if drawn:
                return drawn, on_cards
        page.wait_for_timeout(100)
    raise AssertionError("no particles were drawn")


@every_month
def test_a_month_has_particles(site: Site, month: str) -> None:
    page = site.visit(now=_noon(month), motion=True)
    season = _drawn(page, month)
    _particles(page, season)


def test_the_stats_have_the_colors_and_particles_alone(site: Site) -> None:
    seed.crowd()
    page = site.visit(path="/stats", now=_noon("april"), motion=True)
    season = Season(page)
    expect(season.root).to_have_attribute("data-month", "april")
    _particles(page, season)
    for part in (season.strip, season.symbol, season.footer, season.cards):
        expect(part).to_have_count(0)


@pytest.mark.parametrize("path", ["/", "/stats"])
def test_doodles_keep_off_the_cards(site: Site, path: str) -> None:
    seed.crowd()
    page = site.visit(path=path, now=_noon("september"), motion=True)
    season = Season(page)
    expect(page.locator("main .paper:visible").first).to_be_visible()
    for _ in range(4):
        _, on_cards = _particles(page, season)
        assert on_cards == 0
        page.wait_for_timeout(500)


def test_particles_are_only_for_who_wants_motion(site: Site) -> None:
    page = site.visit()
    season = _drawn(page, "march")
    page.wait_for_timeout(500)
    expect(season.particles).to_have_count(0)
    page.emulate_media(reduced_motion="no-preference")
    expect(season.particles).to_have_count(1)
    # Drawn anew for the theme, in place of what was there.
    page.emulate_media(reduced_motion="no-preference", color_scheme="dark")
    _particles(page, season)
    expect(season.particles).to_have_count(1)
    page.emulate_media(reduced_motion="reduce")
    expect(season.particles).to_have_count(0)


def test_particles_scroll_with_the_page(site: Site) -> None:
    page = site.visit(now=_noon("september"), motion=True)
    season = _drawn(page, "september")
    _particles(page, season)
    # From the top of the screen.
    top = """(canvas) => {
        const { width, height } = canvas;
        const pen = new OffscreenCanvas(width, height).getContext("2d");
        pen.drawImage(canvas, 0, 0);
        const { data } = pen.getImageData(0, 0, width, height);
        const first = data.findIndex((alpha, i) => i % 4 === 3 && alpha);
        return Math.floor(first / 4 / width) + canvas.getBoundingClientRect().y;
    }"""
    # Nothing more is sketched meanwhile.
    page.clock.pause_at(_noon("september") + timedelta(minutes=1))
    before = season.particles.evaluate(top)
    page.evaluate("scrollTo(0, 100)")
    # At once, without waiting for a frame to be drawn.
    assert abs(season.particles.evaluate(top) - (before - 100)) <= 3
    # Far enough for the canvas to be moved.
    box = season.particles.locator("..")
    placed = box.get_attribute("style")
    page.evaluate("scrollTo(0, 300)")
    page.clock.run_for(50)
    assert box.get_attribute("style") != placed
    assert abs(season.particles.evaluate(top) - (before - 300)) <= 3
