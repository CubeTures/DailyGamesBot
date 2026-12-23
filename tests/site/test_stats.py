"""The stats pages: getting around, and that they draw what the server says.
The numbers themselves are tested in tests/unit/test_stats*.py."""

import re
from datetime import timedelta
from pathlib import Path
from typing import Any

import pytest
from playwright.sync_api import Locator, Page, expect

from tests.site import seed
from tests.site.conftest import Site
from tests.site.pages import Stats, expect_pressed
from tests.site.seed import ANN, BOB, FAMILY, ME, NAMES, REGULARS, STRANGER, TODAY

ZONE = "America/New_York"


@pytest.fixture
def crowd(scratch_db: Path) -> None:
    seed.crowd()


def _name(discord_id: str) -> str:
    return "You" if discord_id == ME else NAMES[discord_id]


def _expect_standings(stats: Stats, reply: Any, unit: str) -> None:
    """The rows the server marks as near, in order, with their values."""
    near = [row for row in reply["standings"]["rows"] if row["near"]]
    assert near
    expect(stats.standings()).to_have_text(
        [
            re.compile(
                rf"{_name(row['player'])}.*"
                + (f"{row['value']}{unit}" if row["value"] is not None else "–"),
                re.S,
            )
            for row in near
        ]
    )


def _button(within: Page | Locator, name: str) -> Locator:
    return within.get_by_role("button", name=name, exact=True)


# ---------- Getting around ----------


@pytest.mark.usefixtures("crowd")
def test_getting_around(site: Site) -> None:
    page = site.visit()
    page.get_by_role("link", name="Stats").click()
    stats = Stats(page)
    expect(stats.title).to_contain_text("The Regulars")
    current = stats.nav.locator("[aria-current=page]")
    expect(current).to_have_text("Group")
    stats.nav.get_by_role("link", name="You").click()
    expect(stats.title).to_have_text("You")
    expect(current).to_have_text("You")
    stats.nav.get_by_role("link", name="Games").click()
    expect(page.get_by_role("navigation", name="Games")).to_be_visible()
    page.get_by_role("link", name="Connections", exact=True).first.click()
    expect(stats.title).to_have_text("Connections")
    expect(page).to_have_title("Connections – Daily Games stats")
    page.go_back()
    page.go_back()
    expect(stats.title).to_have_text("You")
    page.get_by_role("link", name="Daily Games").click()
    expect(page.get_by_role("heading", name="Daily Games", level=1)).to_be_visible()


def test_pages_that_do_not_exist(site: Site) -> None:
    seed.join(REGULARS, ME)
    seed.play(STRANGER, "wordle")
    page = site.visit(path=f"/stats#player-{STRANGER}")
    expect(page.get_by_text("There's no such page.")).to_be_visible()
    # An unknown game is the group's page.
    page.evaluate("location.hash = '#game-nope'")
    expect(Stats(page).title).to_contain_text("The Regulars")


def test_a_server_that_cannot_be_reached(site: Site) -> None:
    seed.join(REGULARS, ME)
    page = site.visit(path="/stats")
    page.route("**/api/stats/*", lambda route: route.abort())
    Stats(page).nav.get_by_role("link", name="You").click()
    expect(page.get_by_text("Couldn't load the stats.")).to_be_visible()


def test_before_anyone_has_played(site: Site) -> None:
    seed.join(REGULARS, ME)
    page = site.visit(path="/stats")
    stats = Stats(page)
    expect(stats.title).to_contain_text("The Regulars")
    page.evaluate(f"location.hash = '#player-{ME}'")
    expect(page.get_by_text("You haven't finished a puzzle yet.")).to_be_visible()
    page.evaluate("location.hash = '#game-wordle'")
    expect(page.get_by_text("Nobody picked has played Wordle yet.")).to_be_visible()


# ---------- The group ----------


def test_a_small_group_worked_out_by_hand(site: Site) -> None:
    seed.join(REGULARS, ME, ANN, BOB)
    for back in range(12):
        day = TODAY - timedelta(days=back)
        # Ann beats the viewer nine times of the twelve, and both always beat Bob.
        seed.play(BOB, "wordle", 5, day=day)
        seed.play(ANN, "wordle", 3, day=day)
        seed.play(ME, "wordle", 4 if back < 9 else 2, day=day)
    stats = Stats(site.visit(path="/stats"))
    expect(stats.page.get_by_text("3 players finished 36 puzzles")).to_be_visible()
    expect(stats.standings()).to_have_text(
        [
            re.compile("Ann.*88%.*24 met", re.S),
            re.compile("You.*63%.*24 met", re.S),
            re.compile("Bob.*0%.*24 met", re.S),
        ]
    )
    matrix = stats.panel("Who beats whom")
    # Over all games it takes more meetings than this.
    expect(matrix.get_by_text("Too few meetings.")).to_be_visible()
    matrix.get_by_label("Game").select_option("Wordle")
    expect(matrix.get_by_role("cell", name="75", exact=True)).to_be_visible()
    expect(matrix.get_by_role("cell", name="25", exact=True)).to_be_visible()


@pytest.mark.usefixtures("crowd")
def test_the_groups_controls(site: Site) -> None:
    page = site.visit(path="/stats")
    stats = Stats(page)

    def reply(**params: str) -> Any:
        return site.api("stats/group", tz=ZONE, **params)

    for title in ("Awards", "Champions", "Turnout", "Who beats whom"):
        expect(stats.panel(title)).to_be_visible()
    expect_pressed(_button(page, "4 weeks"))
    month = reply(period="month")
    _expect_standings(stats, month, "%")
    expect(page.locator("header")).to_contain_text(f"{month['finished']:,} puzzles")

    _button(page, "Week").click()
    expect_pressed(_button(page, "Week"))
    _expect_standings(stats, reply(period="week"), "%")
    expect(_button(page, "Next week")).to_be_disabled()
    _button(page, "Previous week").click()
    _expect_standings(stats, reply(period="week", back="1"), "%")
    # Focus stays on a control through the redraw.
    expect(_button(page, "Previous week")).to_be_focused()
    _button(page, "Next week").click()
    _expect_standings(stats, reply(period="week"), "%")

    _button(page, "All time").click()
    expect(_button(page, "Previous week")).to_have_count(0)
    _expect_standings(stats, reply(period="all"), "%")
    _button(page, "Elo").click()
    _expect_standings(stats, reply(period="all", by="elo"), "")
    expect(stats.panel("Elo over time")).to_be_visible()


@pytest.mark.usefixtures("crowd")
def test_long_standings_open(site: Site) -> None:
    stats = Stats(site.visit(path="/stats"))
    panel = stats.panel("Standings")
    rows = site.api("stats/group", tz=ZONE)["standings"]["rows"]
    near = sum(row["near"] for row in rows)
    assert near < len(rows)
    expect(stats.standings()).to_have_count(near)
    _button(panel, f"See all {len(rows)} players").click()
    expect(stats.standings()).to_have_count(len(rows))
    _button(panel, "Show fewer").click()
    expect(stats.standings()).to_have_count(near)


@pytest.mark.usefixtures("crowd")
def test_who_beats_whom_in_one_game(site: Site) -> None:
    stats = Stats(site.visit(path="/stats"))
    panel = stats.panel("Who beats whom")
    panel.get_by_label("Game").select_option("Connections")
    matrix = site.api("stats/group", tz=ZONE, matrix="connections")["matrix"]
    first, second = matrix["players"][:2]
    row = panel.get_by_role("row").nth(1)
    expect(row.get_by_role("link")).to_have_text(_name(first))
    share = str(matrix["cells"][first][second]["share"])
    expect(row.get_by_role("cell").nth(1)).to_have_text(share)
    expect(panel.get_by_label("Game")).to_have_value("connections")


@pytest.mark.usefixtures("crowd")
def test_pointing_at_things_explains_them(site: Site) -> None:
    page = site.visit(path="/stats")
    stats = Stats(page)
    info = stats.panel("Champions").get_by_role("button", name="What is this?")
    # Scrolling hides it.
    info.scroll_into_view_if_needed()
    page.wait_for_timeout(100)
    info.hover()
    expect(stats.tip).to_have_text("Who has beaten the most rivals in each game.")
    page.mouse.move(2, 2)
    expect(stats.tip).not_to_be_visible()
    info.focus()
    expect(stats.tip).to_be_visible()


# ---------- A player ----------


@pytest.mark.usefixtures("crowd")
def test_a_players_page(site: Site) -> None:
    page = site.visit(path=f"/stats#player-{ME}")
    stats = Stats(page)
    reply = site.api("stats/player", tz=ZONE, id=ME)
    finished = page.get_by_role("definition").nth(1)
    expect(finished).to_have_text(f"{reply['finished']:,}")
    expect(stats.panel("When you play")).to_be_visible()

    games = stats.panel("Games").get_by_role("row")
    expect(games).to_have_count(len(reply["games"]) + 1)
    most = max(reply["games"], key=lambda g: g["played"])
    expect(games.nth(1).get_by_role("cell").nth(1)).to_have_text(str(most["played"]))
    by_title = re.compile(r"^Game\b")
    stats.panel("Games").get_by_role("button", name=by_title).click()
    expect(games.nth(1)).to_contain_text("Connections")

    page.get_by_label("Player", exact=True).select_option("Ann")
    expect(stats.title).to_have_text("Ann")
    assert page.url.endswith(f"#player-{ANN}")
    expect(page.get_by_text("You against Ann")).to_be_visible()
    # Only the player sees their own hours.
    expect(stats.panel("When you play")).to_have_count(0)


def test_the_calendar(site: Site) -> None:
    seed.join(REGULARS, ME)
    seed.play(ME, "wordle", 2, day=TODAY)
    seed.play(ME, "connections", 4, day=TODAY)
    seed.play(ME, "wordle", 5, day=TODAY - timedelta(days=30))
    page = site.visit(path=f"/stats#player-{ME}")
    stats = Stats(page)
    calendar = stats.panel("March 2026")
    expect_pressed(_button(calendar, "Today, 2 games"))
    expect(stats.panel("Today").get_by_role("listitem")).to_have_count(2)
    _button(calendar, "Previous month").click()
    february = stats.panel("February 2026")
    expect(_button(february, "Previous month")).to_be_disabled()
    _button(february, "Feb 16, 1 game").click()
    day = stats.panel("Feb 16")
    expect(day.get_by_role("listitem")).to_have_text(re.compile("Wordle.*5", re.S))


@pytest.mark.usefixtures("crowd")
def test_rivals(site: Site) -> None:
    stats = Stats(site.visit(path=f"/stats#player-{ME}"))
    duels = site.api("stats/player", tz=ZONE, id=ME)["duels"]
    rival = duels[1]
    name = _name(rival["player"])
    stats.panel("Head to head").get_by_role("button", name=name).first.click()
    duel = stats.panel(f"You and {name}")
    expect(duel).to_contain_text(f"{rival['won']}–{rival['lost']}")
    duel.get_by_role("link", name="See their page").click()
    expect(stats.title).to_have_text(name)


# ---------- A game ----------


@pytest.mark.usefixtures("crowd")
def test_a_games_page(site: Site) -> None:
    page = site.visit(path="/stats#game-connections")
    stats = Stats(page)
    reply = site.api("stats/game", tz=ZONE, game="connections")
    _expect_standings(stats, reply, "%")
    for title in ("Spread", "First group found", "Over time", "Group records"):
        expect(stats.panel(title)).to_be_visible()
    recent = stats.panel("Recent puzzles")
    expect(recent.get_by_role("listitem")).to_have_count(7)
    _button(recent, f"See all {len(reply['recent'])} puzzles").click()
    expect(recent.get_by_role("listitem")).to_have_count(len(reply["recent"]))

    trend = stats.panel("Over time")
    trend.get_by_label("Compare with").select_option("Ann")
    expect(trend.locator("p").get_by_text("Ann")).to_be_visible()


def test_a_game_not_played_yet_links_to_it(site: Site) -> None:
    seed.join(REGULARS, ME, ANN)
    for back in range(6):
        seed.play(ANN, "wordle", day=TODAY - timedelta(days=back))
    page = site.visit(path="/stats#game-wordle")
    expect(page.get_by_text("You haven't played Wordle yet.")).to_be_visible()
    with page.expect_popup() as popup:
        page.get_by_role("link", name=re.compile(r"^Play\b")).click()
    assert "/__dgb/enter" in popup.value.url and "token=" in popup.value.url


def test_names_are_never_markup(site: Site) -> None:
    evil = '<img src=x onerror="window.pwned=1">'
    mallory = "100000000000000066"
    NAMES[mallory] = evil
    seed.join(REGULARS, ME, mallory)
    for back in range(12):
        for discord_id in (ME, mallory):
            seed.play(discord_id, "wordle", day=TODAY - timedelta(days=back))
    page = site.visit(path="/stats")
    for fragment in ("", f"player-{mallory}", f"player-{ME}", "game-wordle"):
        page.evaluate("(to) => { location.hash = to; }", fragment)
        site.settle(page)
        expect(page.get_by_text(evil).first).to_be_attached()
        assert page.evaluate("window.pwned") is None


# ---------- Who is compared ----------


@pytest.mark.usefixtures("crowd")
def test_picking_who_is_compared(site: Site) -> None:
    page = site.visit(path="/stats")
    stats = Stats(page)
    picker, button = stats.picker, stats.picker_button
    everyone = picker.get_by_role("checkbox", name="The Regulars")
    ann = picker.get_by_role("checkbox", name="Ann").first
    family = picker.get_by_role("checkbox", name="Family")

    expect(button).to_contain_text("The Regulars")
    button.click()
    expect(everyone).to_be_checked()
    # Ann is in both, so half of the family is in.
    expect(family).to_be_checked(indeterminate=True)
    ann.uncheck()
    expect(button).to_contain_text("13 people")
    expect(everyone).to_be_checked(indeterminate=True)
    expect(stats.title).to_contain_text("13 people")
    ann.check()
    expect(button).to_contain_text("The Regulars")

    _button(picker, "Only Family").click()
    expect(stats.title).to_contain_text("Family")
    _expect_standings(stats, site.api("stats/group", tz=ZONE, guilds=FAMILY), "%")
    page.reload()
    expect(stats.title).to_contain_text("Family")
    button.click()
    _button(picker, "Everyone").click()
    expect(stats.title).to_contain_text("All your servers")

    search = picker.get_by_role("searchbox", name="Find someone")
    search.fill("cous")
    expect(picker.get_by_role("checkbox", name="Cousin")).to_be_visible()
    expect(ann).not_to_be_visible()
    page.keyboard.press("Escape")
    expect(search).not_to_be_visible()
    expect(button).to_be_focused()
