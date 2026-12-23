"""The launcher's cards: opening games, what they show, and what players set."""

import re
from datetime import timedelta
from urllib.parse import parse_qs, urlsplit

import pytest
from playwright.sync_api import Page, Route, expect

from src.games.registry import GAMES_BY_NAME
from src.launcher.build import full_title
from src.store import guilds, hidden_games, invites, players, subscriptions
from tests.site import seed
from tests.site.conftest import Site
from tests.site.pages import Launcher, expect_mode, expect_pressed, mode_tab
from tests.site.seed import FAMILY, ME, REGULARS, TODAY, TOMORROW, join, play

YESTERDAY = TODAY - timedelta(days=1)
POLL_MS = 31_000


def _refuse_posts(page: Page, path: str) -> None:
    def refuse(route: Route) -> None:
        if route.request.method == "POST":
            route.fulfill(status=500, body="{}")
        else:
            route.fallback()

    page.route(f"**{path}*", refuse)


# ---------- Getting in ----------


def test_the_link_opens_the_page_and_is_remembered(site: Site) -> None:
    page = site.visit(path="/#day=2026-03-16")
    assert page.url == f"{site.url}/#day=2026-03-16"
    page.goto(site.url)
    expect(Launcher(page).card_link("Wordle")).to_be_visible()


def test_without_a_link_there_is_only_how_to_get_one(site: Site) -> None:
    page = site.visit(player=None)
    expect(page.get_by_role("heading", name="Get your link first")).to_be_visible()
    expect(page.get_by_role("link", name="Wordle")).to_have_count(0)


def test_a_reset_link_locks_an_open_page(site: Site) -> None:
    page = site.visit()
    players.reset_token(ME)
    page.clock.fast_forward(POLL_MS)
    expect(page.get_by_role("heading", name="Your link has expired")).to_be_visible()


# ---------- Cards ----------


def test_every_game_has_a_card_that_enters_it_as_the_player(site: Site) -> None:
    launcher = Launcher(site.visit())
    token = players.token_for(ME)
    for game in GAMES_BY_NAME.values():
        # Modes past the first are behind it in their stack.
        if game.mode_of is None:
            expect(launcher.card_link(full_title(game))).to_be_visible()
        link = launcher.card(game.name).locator("a").first
        url = urlsplit(link.get_attribute("href") or "")
        assert f"{url.scheme}://{url.netloc}{url.path}" == (
            f"{game.local_origin}/__dgb/enter"
        )
        assert parse_qs(url.query) == {"to": [game.landing_path], "token": [token]}


def test_a_click_anywhere_on_a_card_opens_its_game(site: Site) -> None:
    page = site.visit()
    launcher = Launcher(page)
    with page.expect_popup() as popup:
        # Its "Play" is under the title's link, which covers the card.
        launcher.card("wordle").get_by_text("Play", exact=True).click(force=True)
    href = launcher.card_link("Wordle").get_attribute("href")
    assert popup.value.url == href


def test_finished_games_are_stamped(site: Site) -> None:
    play(ME, "wordle", 4)
    play(ME, "connections", None)
    play(seed.ANN, "costcodle", 2)
    launcher = Launcher(site.visit())
    for game, score in (("wordle", "4"), ("connections", "---")):
        card = launcher.card(game)
        expect(card.get_by_text("Cleared")).to_be_visible()
        expect(card.get_by_text(score, exact=True)).to_be_visible()
        expect(card.get_by_text("Open", exact=True)).to_be_visible()
    unplayed = launcher.card("costcodle")
    expect(unplayed.get_by_text("Play", exact=True)).to_be_visible()
    expect(unplayed.get_by_text("Cleared")).not_to_be_visible()


def test_a_result_shows_up_while_the_page_is_open(site: Site) -> None:
    page = site.visit()
    launcher = Launcher(page)
    expect(launcher.scores.get_by_text("Be the first!")).not_to_be_visible()
    play(ME, "wordle", 4)
    page.clock.fast_forward(POLL_MS)
    expect(launcher.card("wordle").get_by_text("Cleared")).to_be_visible()
    launcher.expect_rows("wordle", "🥇 Player …0001 4 1:00")


def test_streaks(site: Site) -> None:
    for back in range(3):
        play(ME, "wordle", day=TODAY - timedelta(days=back))
        play(ME, "connections", day=YESTERDAY - timedelta(days=back))
        play(ME, "costcodle", day=YESTERDAY - timedelta(days=back + 1))
    play(ME, "fermi", day=TODAY)
    launcher = Launcher(site.visit())
    expect(launcher.streak("wordle")).to_have_text(re.compile(r"^\s*3\s*$"))
    # Can still be kept going today.
    expect(launcher.streak("connections")).to_be_visible()
    # Over, and only a day long.
    expect(launcher.streak("costcodle")).not_to_be_visible()
    expect(launcher.streak("fermi")).not_to_be_visible()


def test_resets_are_on_the_players_clock(site: Site) -> None:
    launcher = Launcher(site.visit())

    def expect_reset(game: str, at: str) -> None:
        title = re.compile(rf"^New puzzle at {at} your time$")
        expect(launcher.card(game).get_by_title(title)).to_be_visible()

    expect_reset("gauntle", r"5\sPM")
    expect_reset("circuits", r"1\sAM")
    # Midnight for the player too, so there's nothing to say.
    for game in ("wordle", "bracketcity"):
        at = launcher.card(game).get_by_text(re.compile("[AP]M$"))
        expect(at.filter(visible=True)).to_have_count(0)


# ---------- What players set ----------


def test_a_bell_toggles_the_games_role(site: Site) -> None:
    page = site.visit()
    bell = Launcher(page).bell("Wordle")
    expect_pressed(bell, False)
    with page.expect_response("**/api/subscriptions"):
        bell.click()
    expect_pressed(bell)
    assert subscriptions.subscribed_games(ME) == ["wordle"]
    page.reload()
    expect_pressed(bell)
    with page.expect_response("**/api/subscriptions"):
        bell.click()
    expect_pressed(bell, False)
    assert subscriptions.subscribed_games(ME) == []


def test_a_bell_that_could_not_be_saved_goes_back(site: Site) -> None:
    page = site.visit()
    _refuse_posts(page, "/api/subscriptions")
    bell = Launcher(page).bell("Wordle")
    with page.expect_response("**/api/subscriptions"):
        bell.click()
    expect_pressed(bell, False)


def test_hiding_a_game(site: Site) -> None:
    for game in ("wordle", "connections"):
        play(ME, game)
    page = site.visit()
    launcher = Launcher(page)
    card, link = launcher.card("wordle"), launcher.card_link("Wordle")

    def cycle(label: str) -> None:
        with page.expect_response("**/api/hidden"):
            card.get_by_role("button", name=label, exact=True).click()

    launcher.edit.click()
    expect_pressed(launcher.edit)
    cycle("Hide Wordle")
    expect(card.get_by_text("Hidden", exact=True)).to_be_visible()
    launcher.edit.click()
    # Its card is gone but not its scores.
    expect(link).not_to_be_visible()
    expect(launcher.board("wordle")).to_be_visible()
    assert hidden_games.levels(ME) == {"wordle": "card"}

    launcher.edit.click()
    cycle("Hide Wordle's scores too")
    expect(launcher.board("wordle")).to_have_count(0)
    launcher.edit.click()
    page.reload()
    expect(launcher.board("connections")).to_be_visible()
    expect(link).not_to_be_visible()
    expect(launcher.board("wordle")).to_have_count(0)
    site.settle(page)

    launcher.edit.click()
    cycle("Show Wordle")
    launcher.edit.click()
    expect(link).to_be_visible()
    expect(launcher.board("wordle")).to_be_visible()
    assert hidden_games.levels(ME) == {}


def test_while_editing_a_click_on_a_card_hides_it(site: Site) -> None:
    page = site.visit()
    launcher = Launcher(page)
    launcher.edit.click()
    with page.expect_response("**/api/hidden"):
        launcher.card("wordle").click()
    assert hidden_games.levels(ME) == {"wordle": "card"}
    # The game didn't open.
    assert len(page.context.pages) == 1


def test_hiding_that_could_not_be_saved_goes_back(site: Site) -> None:
    page = site.visit()
    _refuse_posts(page, "/api/hidden")
    launcher = Launcher(page)
    launcher.edit.click()
    button = launcher.card("wordle").get_by_role("button", name="Hide Wordle")
    with page.expect_response("**/api/hidden"):
        button.click()
    launcher.edit.click()
    expect(launcher.card_link("Wordle")).to_be_visible()


def test_a_coop_game_asks_which_servers_to_invite(site: Site) -> None:
    join(REGULARS, ME)
    join(FAMILY, ME)
    page = site.visit()
    launcher = Launcher(page)
    link = launcher.card_link("Cross with Friends")
    link.click()
    expect(launcher.dialog_title).to_have_text("Cross with Friends")
    boxes = [
        launcher.dialog.get_by_role("checkbox", name=name)
        for name in ("The Regulars", "Family")
    ]
    for box in boxes:
        expect(box).to_be_checked()
    boxes[0].uncheck()
    # Going back without playing saves nothing.
    launcher.dialog.get_by_role("button", name="Close").click()
    expect(launcher.dialog).not_to_be_visible()
    link.click()
    expect(boxes[0]).to_be_checked()
    boxes[0].uncheck()
    with (
        page.expect_popup() as popup,
        page.expect_response("**/api/invites"),
    ):
        launcher.dialog.get_by_role("link", name="Play").click()
    assert popup.value.url == link.get_attribute("href")
    expect(launcher.dialog).not_to_be_visible()
    assert invites.picks(ME) == {"crosswithfriends": [FAMILY]}

    page.reload()
    site.settle(page)
    link.click()
    expect(boxes[0]).not_to_be_checked()
    expect(boxes[1]).to_be_checked()


def test_a_coop_game_opens_straight_away_without_servers(site: Site) -> None:
    page = site.visit()
    assert guilds.of_player(ME) == []
    with page.expect_popup():
        Launcher(page).card_link("Cross with Friends").click()


# ---------- Modes ----------


def test_switching_modes(site: Site) -> None:
    for game in ("costcodle", "costcodlecheckout"):
        play(ME, game)
    page = site.visit()
    launcher = Launcher(page)
    cards, boards = (
        launcher.card_stack("costcodle"),
        launcher.board_stack("costcodle"),
    )

    def expect_front(name: str) -> None:
        # The cards and the scoreboards switch together.
        expect_mode(cards, name)
        expect_mode(boards, name)
        expect(launcher.card_link("Costcodle " + name)).to_be_visible()

    expect_front("Classic")
    mode_tab(cards, "Checkout").click()
    expect_front("Checkout")
    # A click on the one showing goes on to the next.
    mode_tab(boards, "Checkout").click()
    expect_front("Classic")
    mode_tab(cards, "Classic").focus()
    page.keyboard.press("ArrowRight")
    expect_front("Checkout")
    page.reload()
    expect_front("Checkout")


@pytest.mark.parametrize(
    "motion",
    [
        True,
        pytest.param(
            False,
            marks=pytest.mark.xfail(
                strict=True,
                reason="mode-stack.js leaves focus on the card behind when"
                " the player prefers reduced motion",
            ),
        ),
    ],
)
def test_the_arrow_keys_keep_switching_modes(site: Site, motion: bool) -> None:
    page = site.visit(motion=motion)
    stack = Launcher(page).card_stack("costcodle")
    mode_tab(stack, "Classic").focus()
    page.keyboard.press("ArrowRight")
    expect_mode(stack, "Checkout")
    expect(mode_tab(stack, "Checkout")).to_be_focused()


def test_dragging_a_card_away_switches_modes(site: Site) -> None:
    # With animations, unlike the other tests.
    page = site.visit(motion=True)
    launcher = Launcher(page)
    stack = launcher.card_stack("costcodle")
    text = stack.get_by_text("Guess the price of a Costco product")

    def drag(dx: int) -> None:
        box = text.bounding_box()
        assert box
        x, y = box["x"] + box["width"] / 2, box["y"] + 5
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + dx, y, steps=5)
        page.mouse.up()

    # Not far enough: it springs back.
    drag(-30)
    expect_mode(stack, "Classic")
    drag(-200)
    expect_mode(stack, "Checkout")
    # Neither drag opened the game.
    assert len(page.context.pages) == 1


def test_the_card_behind_comes_forward_on_a_click(site: Site) -> None:
    page = site.visit()
    stack = Launcher(page).card_stack("costcodle")
    behind = stack.locator('[data-game="costcodlecheckout"]').first.bounding_box()
    assert behind
    # The sliver that sticks out.
    page.mouse.click(
        behind["x"] + behind["width"] - 6, behind["y"] + behind["height"] / 2
    )
    expect_mode(stack, "Checkout")
    assert len(page.context.pages) == 1


def test_a_hidden_mode_leaves_its_stack(site: Site) -> None:
    players.add(ME)
    hidden_games.set_level(ME, "costcodle", "card")
    launcher = Launcher(site.visit())
    stack = launcher.card_stack("costcodle")
    expect_mode(stack, "Checkout")
    expect(mode_tab(stack, "Classic")).to_have_count(0)
    launcher.edit.click()
    expect(mode_tab(stack, "Classic")).to_be_visible()


def test_a_game_on_tomorrow_is_done_for_tomorrow(site: Site) -> None:
    play(ME, "gauntle", 90, day=TODAY)
    launcher = Launcher(site.visit(now=seed.NIGHT))
    done = launcher.card("gauntle").get_by_text("Cleared")
    expect(done).not_to_be_visible()
    play(ME, "gauntle", 80, day=TOMORROW)
    launcher.page.clock.fast_forward(POLL_MS)
    expect(done).to_be_visible()
