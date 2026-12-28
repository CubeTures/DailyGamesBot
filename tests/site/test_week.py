"""What the launcher has for the day of the week."""

import base64
import calendar
from datetime import UTC, datetime, timedelta
from typing import Literal

import pytest
from playwright.sync_api import expect

from tests.site.conftest import DESKTOP, PHONE, Site
from tests.site.pages import Season

DAY_MS = 24 * 60 * 60 * 1000
MONDAY = datetime(2026, 3, 16, 16, tzinfo=UTC)


def _marks(season: Season) -> list[str]:
    return season.marks.evaluate_all(
        "(all) => all.map((el) => el.dataset.mark + el.getAttribute('d'))"
    )


def test_a_game_is_played_over_the_week(site: Site) -> None:
    page = site.visit(now=MONDAY)
    season = Season(page)
    before: list[str] = []
    for day in range(1, 8):
        expect(season.marks).to_have_count(day)
        marks = _marks(season)
        # Yesterday's are where they were.
        assert marks[:-1] == before
        assert day == 1 or marks[-1][0] != marks[-2][0]
        expect(season.end).to_have_count(1 if day == 7 else 0)
        before = marks
        page.clock.fast_forward(DAY_MS)
    # And another the week after.
    expect(season.marks).to_have_count(1)
    expect(season.end).to_have_count(0)


def test_games_end_in_wins_and_ties(site: Site) -> None:
    page = site.visit(now=MONDAY + timedelta(days=6))
    season = Season(page)
    ends: set[str | None] = set()
    for _ in range(12):
        expect(season.marks).to_have_count(7)
        ends.add(season.end.get_attribute("data-end"))
        page.clock.fast_forward(7 * DAY_MS)
        page.wait_for_timeout(50)
    assert ends == {"win", "tie"}


def test_an_old_scoreboard_does_not_change_the_day(site: Site) -> None:
    page = site.visit(path="/#day=2026-03-13", now=MONDAY)
    expect(Season(page).marks).to_have_count(1)


def test_the_title_is_read_without_the_game(site: Site) -> None:
    page = site.visit()
    title = page.get_by_role("heading", level=1, name="Daily Games", exact=True)
    expect(title).to_be_visible()


@pytest.mark.parametrize("width", [320, 360, 390, 761, 1280])
def test_the_game_is_beside_the_title(site: Site, width: int) -> None:
    page = site.visit(size=(width, 800))
    title = page.evaluate("""() => {
        const range = document.createRange();
        range.selectNode(document.querySelector("h1").firstChild);
        const { top, bottom, right } = range.getBoundingClientRect();
        return { top, bottom, right };
    }""")
    game = Season(page).tictactoe.bounding_box()
    assert game
    assert game["x"] >= title["right"]
    assert title["top"] < game["y"] + game["height"] / 2 < title["bottom"]


def test_the_stats_are_without_the_week(site: Site) -> None:
    season = Season(site.visit(path="/stats"))
    expect(season.root).to_have_attribute("data-month", "march")
    expect(season.light).to_have_count(0)
    expect(season.tictactoe).to_have_count(0)


# The least contrast of a color on the pixels of a picture.
CONTRAST = """async ([png, color]) => {
    const image = new Image();
    image.src = "data:image/png;base64," + png;
    await image.decode();
    const pen = new OffscreenCanvas(image.width, image.height).getContext("2d");
    const light = ([r, g, b]) => [r, g, b].map((v) => v / 255)
        .map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    pen.fillStyle = color;
    pen.fillRect(0, 0, 1, 1);
    const text = light(pen.getImageData(0, 0, 1, 1).data);
    pen.drawImage(image, 0, 0);
    const { data } = pen.getImageData(0, 0, image.width, image.height);
    let least = 21;
    for (let i = 0; i < data.length; i += 4) {
        const [a, b] = [text, light(data.subarray(i, i + 3))].sort((a, b) => a - b);
        least = Math.min(least, (b + 0.05) / (a + 0.05));
    }
    return least;
}"""


# Leaves just what's behind the tagline, but for the month's drawings.
BARE = """
header p { color: transparent !important; width: fit-content; }
.season-art { display: none; }
"""


@pytest.mark.seasons
@pytest.mark.parametrize("month", range(1, 13))
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_the_tagline_can_be_read_in_any_light(
    site: Site, month: int, theme: Literal["light", "dark"]
) -> None:
    """Axe passes over text on a gradient, so this goes by the pixels."""
    first = datetime(2026, month, 1, 17, tzinfo=UTC)
    monday = first + timedelta(days=-first.weekday() % 7)
    page = site.visit(now=monday, theme=theme)
    season = Season(page)
    expect(season.light).to_have_count(1)
    tagline = page.get_by_text("Play today's puzzles")
    color = tagline.evaluate("(el) => getComputedStyle(el).color")
    page.add_style_tag(content=BARE)
    page.wait_for_timeout(200)
    # A week at each size.
    for width, height in (DESKTOP, PHONE):
        page.set_viewport_size({"width": width, "height": height})
        for weekday in range(7):
            expect(season.marks).to_have_count(weekday + 1)
            png = base64.b64encode(tagline.screenshot()).decode()
            contrast = page.evaluate(CONTRAST, [png, color])
            assert contrast >= 4.5, f"{contrast:.2f} on day {weekday} at {width}px"
            page.clock.fast_forward(DAY_MS)


# The biggest change of a color from one row of a picture to the next, by the
# rows' averages.
STEP = """async (png) => {
    const image = new Image();
    image.src = "data:image/png;base64," + png;
    await image.decode();
    const { width, height } = image;
    const pen = new OffscreenCanvas(width, height).getContext("2d");
    pen.drawImage(image, 0, 0);
    const { data } = pen.getImageData(0, 0, width, height);
    const rows = Array.from({ length: height }, () => [0, 0, 0]);
    for (let i = 0; i < data.length; i++)
        if (i % 4 < 3) rows[Math.floor(i / 4 / width)][i % 4] += data[i] / width;
    return Math.max(...rows.slice(1).flatMap((row, y) =>
        row.map((v, c) => Math.abs(v - rows[y][c]))));
}"""

# Leaves just the page's color, the wash and the light.
BACKDROP = """
body * { visibility: hidden !important; }
.season-wash, .season-light { visibility: visible !important; }
"""


@pytest.mark.seasons
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_the_colors_fade_out_without_an_edge(
    site: Site, theme: Literal["light", "dark"]
) -> None:
    page = site.visit(now=MONDAY, theme=theme)
    page.add_style_tag(content=BACKDROP)
    # But September, which is ruled all the way down.
    for month in (*calendar.month_name[1:9], *calendar.month_name[10:]):
        page.evaluate(
            "(month) => { document.documentElement.dataset.month = month; }",
            month.lower(),
        )
        picture = page.screenshot(clip={"x": 200, "y": 0, "width": 200, "height": 900})
        png = base64.b64encode(picture).decode()
        step = page.evaluate(STEP, png)
        assert step < 2, f"a step of {step:.1f} in {month}"
