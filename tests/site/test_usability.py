"""Whether the pages are easy to use, whoever is using them: from a keyboard,
with a thumb or a screen reader, on any screen, and when the server is away.
What the pages do is in the other files."""

import re
from collections.abc import Callable
from datetime import timedelta
from typing import Any, cast

import pytest
from axe_playwright_python.sync_playwright import (  # pyright: ignore[reportMissingTypeStubs]
    Axe,
)
from playwright.sync_api import Locator, Page, Route, expect

from src.store import guilds, players
from tests.site import seed
from tests.site.conftest import DESKTOP, PHONE, Site
from tests.site.pages import Launcher, Stats, expect_pressed
from tests.site.seed import ANN, ME, REGULARS, TODAY, join, play

POLL_MS = 31_000
YESTERDAY = TODAY - timedelta(days=1)
STATS = ["/stats", f"/stats#player-{ME}", "/stats#game-connections"]


def _as_is(page: Page) -> None:
    pass


def _announcement(page: Page) -> None:
    Launcher(page).rows("wordle").first.get_by_role("button").click()


def _everyone(page: Page) -> None:
    board = Launcher(page).board("wordle")
    board.get_by_role("button", name=re.compile("^See all")).click()


def _invite(page: Page) -> None:
    Launcher(page).card_link("Cross with Friends").click()


def _edit(page: Page) -> None:
    Launcher(page).edit.click()


def _open_picker(page: Page) -> None:
    Stats(page).picker_button.click()


# By name: the page, and what to do on it first.
VIEWS: dict[str, tuple[str, Callable[[Page], None]]] = {
    "launcher": ("/", _as_is),
    "editing": ("/", _edit),
    "announcement": ("/", _announcement),
    "everyone": ("/", _everyone),
    "invite": ("/", _invite),
    "group": (STATS[0], _as_is),
    "picker": (STATS[0], _open_picker),
    "player": (STATS[1], _as_is),
    "game": (STATS[2], _as_is),
}


# ---------- For everyone ----------


# What a thumb would miss: whatever can be pressed should be under the finger
# in a square of 24px around its middle (WCAG 2.5.8). What's behind an open
# dialog or menu can't be, nor a card's link while a click on the card hides it.
MISSED = """() => {
    const over = document.querySelector("dialog[open], #picker-menu:not([hidden])");
    const missed = [];
    for (const el of (over ?? document).querySelectorAll("a, button, input, select")) {
        if (!el.checkVisibility({ visibilityProperty: true })) continue;
        if (el.closest("[aria-hidden=true], [data-depth]:not([data-depth='0'])")) continue;
        if (getComputedStyle(el).pointerEvents === "none") continue;
        el.scrollIntoView({ block: "center", inline: "center" });
        const box = el.getBoundingClientRect();
        const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
        const hits = [[-11, 0], [11, 0], [0, -11], [0, 11]].every(([dx, dy]) => {
            const hit = document.elementFromPoint(x + dx, y + dy);
            return hit && (el.contains(hit) || el.closest("label")?.contains(hit));
        });
        const name = el.getAttribute("aria-label") ?? el.textContent.trim();
        if (!hits) missed.push(`${name} (${box.width | 0}x${box.height | 0})`);
    }
    return missed;
}"""


@pytest.mark.parametrize("view", VIEWS)
def test_works_for_a_thumb_and_a_screen_reader(site: Site, view: str) -> None:
    """Names, roles, structure and contrast, by axe's rules, in both themes."""
    seed.crowd()
    path, prepare = VIEWS[view]
    page = site.visit(path=path, size=PHONE, touch=True)
    prepare(page)
    site.settle(page)
    problems: list[str] = []
    for theme in ("light", "dark"):
        page.emulate_media(color_scheme=theme, reduced_motion="reduce")
        # Colors fade over to the theme's.
        page.wait_for_timeout(350)
        response = cast(dict[str, Any], Axe().run(page).response)  # pyright: ignore[reportUnknownMemberType]
        problems += [
            f"{theme}: {rule['help']}: {node['html'][:150]}"
            for rule in response["violations"]
            for node in rule["nodes"]
        ]
    assert not problems, "\n".join(problems)
    assert page.evaluate(MISSED) == []


@pytest.mark.parametrize("path", ["/", *STATS])
def test_fits_any_screen(site: Site, path: str) -> None:
    """From a small phone, or a page zoomed to 400%, to a desktop, with a name
    as long as Discord allows."""
    seed.crowd()
    players.set_name(ANN, "Wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww")
    guilds.save_name(REGULARS, "The Extremely Regular Regulars Of The Round Table")
    page = site.visit(path=path)
    for width in (320, 390, 601, 761, 1280):
        page.set_viewport_size({"width": width, "height": 800})
        page.wait_for_timeout(50)
        assert page.evaluate("document.documentElement.scrollWidth") <= width


@pytest.mark.parametrize("path", ["/", *STATS])
def test_names_that_fit_are_not_cut_short(site: Site, path: str) -> None:
    """Firefox ends a name in "…" if anything in it sticks out, even unseen."""
    seed.crowd()
    page = site.visit(path=path)
    for size in (DESKTOP, PHONE):
        page.set_viewport_size({"width": size[0], "height": size[1]})
        page.wait_for_timeout(50)
        cut = page.evaluate("""() => [...document.querySelectorAll("main *")]
            .filter((el) => getComputedStyle(el).textOverflow === "ellipsis"
                && el.tagName !== "SELECT" && el.scrollWidth > el.clientWidth)
            .map((el) => el.textContent.trim())""")
        assert cut == []


def test_nothing_moves_for_who_asked_for_less_motion(site: Site) -> None:
    seed.crowd()
    page = site.visit()
    launcher = Launcher(page)
    launcher.previous_day.click()
    _announcement(page)
    expect(launcher.dialog).to_be_visible()
    moving = "document.getAnimations().filter((a) => a.effect.getTiming().duration > 1)"
    assert page.evaluate(f"{moving}.length") == 0


# ---------- From the keyboard ----------


def _tab_to(page: Page, target: Locator, most: int = 80) -> None:
    """Tabs there as a player would, who has to see where they are."""
    for _ in range(most):
        page.keyboard.press("Tab")
        # A card's link is outlined as the whole card, a checkbox as its row.
        # In a date, the browser marks the part.
        assert page.evaluate("""() => {
            const outlined = (el) => el && getComputedStyle(el).outlineStyle !== "none";
            const el = document.activeElement;
            return el === document.body || el.type === "date" || outlined(el)
                || outlined(el.closest("label, [data-game]"));
        }"""), page.evaluate("document.activeElement.outerHTML")
        if target.evaluate("(el) => el === document.activeElement"):
            return
    pytest.fail(f"{target} can't be reached with Tab")


def test_the_launcher_from_the_keyboard(site: Site) -> None:
    join(REGULARS, ME, ANN)
    play(ANN, "wordle", 4)
    page = site.visit()
    launcher = Launcher(page)

    _tab_to(page, launcher.card_link("Wordle"))
    with page.expect_popup() as game:
        page.keyboard.press("Enter")
    game.value.close()

    # Its bell comes right after it.
    _tab_to(page, launcher.bell("Wordle"), most=1)
    page.keyboard.press("Space")
    expect_pressed(launcher.bell("Wordle"))

    row = launcher.rows("wordle").get_by_role("button")
    _tab_to(page, row)
    page.keyboard.press("Enter")
    expect(launcher.dialog).to_be_visible()
    # Tab stays in the dialog, which gives the focus back.
    for _ in range(4):
        page.keyboard.press("Tab")
        assert page.evaluate(
            "document.activeElement === document.body"
            " || !!document.activeElement.closest('dialog')"
        )
    page.keyboard.press("Escape")
    expect(launcher.dialog).not_to_be_visible()
    expect(row).to_be_focused()


def test_back_from_an_announcement_to_the_row_it_was_opened_from(site: Site) -> None:
    seed.crowd()
    page = site.visit()
    launcher = Launcher(page)
    _everyone(page)
    row = launcher.dialog.get_by_role("listitem").last.get_by_role("button")
    row.press("Enter")
    launcher.dialog.get_by_role("button", name="Back to all scores").press("Enter")
    expect(row).to_be_focused()
    expect(row).to_be_in_viewport()


def test_the_stats_from_the_keyboard(site: Site) -> None:
    seed.crowd()
    page = site.visit(path="/stats")
    stats = Stats(page)

    _tab_to(page, stats.picker_button)
    page.keyboard.press("Enter")
    ann = stats.picker.get_by_role("checkbox", name="Ann").first
    _tab_to(page, ann)
    page.keyboard.press("Space")
    expect(stats.picker_button).to_contain_text("13 people")
    page.keyboard.press("Escape")
    expect(stats.picker_button).to_be_focused()

    info = stats.panel("Champions").get_by_role("button", name="What is this?")
    _tab_to(page, info)
    expect(stats.tip).to_have_text("Who has beaten the most rivals in each game.")

    bob = stats.standings().filter(has_text="Bob")
    _tab_to(page, bob)
    page.keyboard.press("Enter")
    expect(stats.title).to_contain_text("Bob")


# ---------- With a finger ----------


def test_a_tap_explains_things(site: Site) -> None:
    seed.crowd()
    page = site.visit(path="/stats", size=PHONE, touch=True)
    stats = Stats(page)
    info = stats.panel("Champions").get_by_role("button", name="What is this?")
    info.scroll_into_view_if_needed()
    page.wait_for_timeout(100)
    info.tap()
    expect(stats.tip).to_be_visible()
    expect(stats.tip).to_be_in_viewport(ratio=1)
    stats.title.tap()
    expect(stats.tip).not_to_be_visible()


# ---------- Keeping one's place ----------


def test_back_and_reload_keep_the_place(site: Site) -> None:
    seed.crowd()
    page = site.visit(path="/stats")
    stats = Stats(page)
    stats.standings().filter(has_text="Ann").click()
    expect(stats.title).to_contain_text("Ann")
    # A new page starts at its top.
    assert page.evaluate("scrollY") == 0
    page.reload()
    expect(stats.title).to_contain_text("Ann")
    page.go_back()
    expect(stats.title).to_contain_text("The Regulars")


# ---------- When the server is away ----------


def _cut_off(page: Page, path: str) -> Callable[[], None]:
    """Fails what the page asks at `path`, until the function returned is
    called."""

    def refuse(route: Route) -> None:
        route.abort()

    page.route(path, refuse)
    return lambda: page.unroute(path, refuse)


def test_scores_stay_while_the_server_is_away(site: Site) -> None:
    join(REGULARS, ME, ANN)
    play(ANN, "wordle", 4)
    page = site.visit()
    launcher = Launcher(page)
    back = _cut_off(page, "**/api/**")
    play(ME, "wordle", 3)
    page.clock.fast_forward(POLL_MS)
    site.settle(page)
    launcher.expect_rows("wordle", "🥇 Ann 4 1:00")
    back()
    page.clock.fast_forward(POLL_MS)
    launcher.expect_rows("wordle", "🥇 Me 3 1:00", "🥈 Ann 4 1:00")


def test_a_day_that_could_not_load_is_tried_again(site: Site) -> None:
    join(REGULARS, ME, ANN)
    play(ANN, "wordle", 4, day=YESTERDAY)
    page = site.visit()
    launcher = Launcher(page)
    back = _cut_off(page, "**/api/results?*")
    launcher.previous_day.click()
    site.settle(page)
    expect(launcher.board("wordle")).to_have_count(0)
    back()
    page.clock.fast_forward(POLL_MS)
    launcher.expect_rows("wordle", "🥇 Ann 4 1:00")


def test_opening_while_the_server_is_away(site: Site) -> None:
    join(REGULARS, ME, ANN)
    play(ANN, "wordle", 4)
    page = site.visit()
    launcher = Launcher(page)
    back = _cut_off(page, "**/api/**")
    page.reload()
    site.settle(page)
    # There are still games to play.
    expect(launcher.card_link("Wordle")).to_be_visible()
    back()
    page.clock.fast_forward(POLL_MS)
    launcher.expect_rows("wordle", "🥇 Ann 4 1:00")
    expect(launcher.bell("Wordle")).to_be_visible()


# ---------- From start to finish ----------


def test_a_new_players_first_day(site: Site) -> None:
    """From the link /play gives, through a first game, to the stats."""
    join(REGULARS, ME, ANN)
    page = site.visit(size=PHONE, touch=True)
    launcher = Launcher(page)
    expect(launcher.scores).to_contain_text("Be the first!")

    with page.expect_popup() as game:
        launcher.card_link("Wordle").tap()
    expect(game.value.get_by_role("heading")).to_have_text("The game")
    play(ME, "wordle", 3)
    game.value.close()
    page.clock.fast_forward(POLL_MS)

    expect(launcher.card("wordle")).to_contain_text("Cleared")
    launcher.expect_rows("wordle", "🥇 Me 3 1:00")
    launcher.rows("wordle").get_by_role("button").tap()
    expect(launcher.dialog).to_contain_text("@Me")
    launcher.dialog.get_by_role("button", name="Close").tap()

    page.get_by_role("link", name="Stats").tap()
    stats = Stats(page)
    expect(stats.title).to_contain_text("The Regulars")
    stats.nav.get_by_role("link", name="You").tap()
    expect(stats.panel("Today")).to_contain_text("Wordle")
    page.get_by_role("link", name="Daily Games").tap()
    expect(launcher.card("wordle")).to_be_visible()
