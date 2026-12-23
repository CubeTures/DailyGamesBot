"""The launcher's scoreboard: ranks, days, servers and announcements."""

import re
from datetime import time, timedelta
from typing import Any

from playwright.sync_api import Route, expect

from tests.site.conftest import Site
from tests.site.pages import Launcher, words
from tests.site.seed import (
    ANN,
    BOB,
    CAT,
    DAN,
    EVE,
    FAMILY,
    ME,
    NAMES,
    NIGHT,
    REGULARS,
    TODAY,
    TOMORROW,
    join,
    play,
)

YESTERDAY = TODAY - timedelta(days=1)
POLL_MS = 31_000
EMPTY_TODAY = "Nobody has finished a game yet today. Be the first!"


# ---------- Ranks ----------


def test_ranks_by_score_then_time_then_who_was_first(site: Site) -> None:
    join(REGULARS, ME, ANN, BOB, CAT, DAN, EVE)
    play(ANN, "wordle", None, 30)
    play(BOB, "wordle", 4, 3723)
    play(ME, "wordle", 4, 65)
    play(CAT, "wordle", 2, 300)
    play(DAN, "wordle", 4, None)
    play(ANN, "connections", 1, 60)
    play(BOB, "connections", 4, 60, at=time(15, 30))
    play(CAT, "connections", 4, 60, at=time(15, 0))
    launcher = Launcher(site.visit())
    # Fewest guesses, and a loss last.
    launcher.expect_rows(
        "wordle",
        "🥇 Cat 2 5:00",
        "🥈 Me 4 1:05",
        "🥉 Bob 4 1:02:03",
        "4 Dan 4",
        "💀 Ann – 0:30",
    )
    # Most points.
    launcher.expect_rows(
        "connections", "🥇 Cat 4 1:00", "🥈 Bob 4 1:00", "🥉 Ann 1 1:00"
    )


def _seven_players() -> None:
    """Six others better than the viewer."""
    zoe = "100000000000000007"
    NAMES[zoe] = "Zoe"
    ids = [ANN, BOB, CAT, DAN, EVE, zoe, ME]
    join(REGULARS, *ids)
    for i, discord_id in enumerate(ids):
        play(discord_id, "wordle", 2, 60 + i)


def test_a_long_board_is_cut_but_keeps_the_viewer(site: Site) -> None:
    _seven_players()
    launcher = Launcher(site.visit())
    launcher.expect_rows(
        "wordle",
        "🥇 Ann 2 1:00",
        "🥈 Bob 2 1:01",
        "🥉 Cat 2 1:02",
        "4 Dan 2 1:03",
        "7 Me 2 1:06",
    )
    launcher.board("wordle").get_by_role("button", name="See all 7").click()
    expect(launcher.dialog_title).to_have_text("Wordle · 7 players")
    everyone = launcher.dialog.get_by_role("listitem")
    expect(everyone).to_have_count(7)
    expect(everyone.nth(5)).to_have_text(words("6 Zoe 2 1:05"))
    # Into someone's announcement and back to where they were.
    everyone.nth(5).get_by_role("button").click()
    expect(launcher.dialog_title).to_have_text("Wordle · Zoe")
    launcher.dialog.get_by_role("button", name="Back to all scores").click()
    expect(everyone.nth(5).get_by_role("button")).to_be_focused()


# ---------- Announcements ----------


def test_a_row_shows_its_announcement_as_discord_would(site: Site) -> None:
    join(REGULARS, ME, ANN)
    play(ANN, "costcodlecheckout", 12.34, 95)
    launcher = Launcher(site.visit())
    launcher.rows("costcodlecheckout").get_by_role("button").click()
    dialog = launcher.dialog
    expect(launcher.dialog_title).to_have_text("Costcodle Checkout · Ann")
    expect(dialog.get_by_text("@Ann")).to_be_visible()
    expect(dialog).to_contain_text("🏅 Gold star member")
    expect(dialog).to_contain_text("✅" * 5)
    expect(dialog).to_contain_text("$12.34 off in 1:35")
    spoiler = dialog.get_by_role("button", name=re.compile("Kirkland|spoiler"))
    spoiler.click()
    expect(spoiler).to_have_count(0)
    expect(dialog.get_by_text("Kirkland socks")).to_be_visible()


def test_a_spoiler_opens_from_the_keyboard(site: Site) -> None:
    play(ME, "costcodlecheckout", 12.34)
    launcher = Launcher(site.visit())
    launcher.rows("costcodlecheckout").get_by_role("button").click()
    spoiler = launcher.dialog.get_by_role("button", name=re.compile("Kirkland|spoiler"))
    spoiler.press("Enter")
    expect(spoiler).to_have_count(0)


def test_ways_to_close_the_dialog(site: Site) -> None:
    play(ME, "wordle")
    page = site.visit()
    launcher = Launcher(page)
    ways = [
        lambda: launcher.dialog.get_by_role("button", name="Close").click(),
        lambda: page.keyboard.press("Escape"),
        lambda: page.mouse.click(5, 5),
    ]
    for close in ways:
        launcher.rows("wordle").get_by_role("button").click()
        expect(launcher.dialog).to_be_visible()
        close()
        expect(launcher.dialog).not_to_be_visible()


def test_names_are_never_markup(site: Site) -> None:
    evil = '<img src=x onerror="window.pwned=1">'
    mallory = "100000000000000066"
    NAMES[mallory] = evil
    join(REGULARS, ME, mallory)
    play(mallory, "wordle")
    page = site.visit()
    launcher = Launcher(page)
    row = launcher.rows("wordle")
    expect(row).to_contain_text(evil)
    row.get_by_role("button").click()
    expect(launcher.dialog_title).to_contain_text(evil)
    expect(launcher.dialog.get_by_text("@" + evil)).to_be_visible()
    assert page.evaluate("window.pwned") is None


def test_a_coop_game_is_a_row_per_player_for_the_day(site: Site) -> None:
    join(REGULARS, ME, ANN)
    roster: list[dict[str, Any]] = [
        {"id": "a", "name": "Raven", "score": 18},
        {"id": "b", "name": "Marten", "score": 5},
    ]
    for puzzle in ("g1", "g2"):
        for discord_id, player in ((ME, roster[0]), (ANN, roster[1])):
            play(
                discord_id,
                "crosswithfriends",
                player["score"],
                60,
                puzzle_id=puzzle,
                title="Mini " + puzzle,
                player_id=player["id"],
                players=roster,
            )
    launcher = Launcher(site.visit())
    launcher.expect_rows("crosswithfriends", "🥇 Me 36 2:00", "🥈 Ann 10 2:00")
    launcher.rows("crosswithfriends").first.get_by_role("button").click()
    for text in ("Mini g1", "Mini g2", "@Me", "@Ann"):
        expect(launcher.dialog).to_contain_text(text)


# ---------- Days ----------


def test_going_through_the_days(site: Site) -> None:
    join(REGULARS, ME)
    play(ME, "wordle", 2, day=TODAY)
    play(ME, "wordle", 5, day=YESTERDAY)
    page = site.visit()
    launcher = Launcher(page)
    expect(launcher.scores_title).to_have_text("Today's Scores")
    expect(launcher.next_day).to_be_disabled()
    expect(launcher.home("Today")).not_to_be_visible()
    launcher.expect_rows("wordle", "🥇 Me 2 1:00")

    launcher.previous_day.click()
    expect(launcher.scores_title).to_have_text("Scores · Tue, Mar 17")
    launcher.expect_rows("wordle", "🥇 Me 5 1:00")
    assert page.url.endswith("#day=2026-03-17")
    page.reload()
    launcher.expect_rows("wordle", "🥇 Me 5 1:00")

    launcher.next_day.click()
    expect(launcher.scores_title).to_have_text("Today's Scores")
    assert "#" not in page.url

    launcher.day.fill("2026-03-02")
    expect(launcher.scores_title).to_have_text("Scores · Mon, Mar 2")
    nobody = launcher.scores.get_by_text("Nobody finished a game that day.")
    expect(nobody).to_be_visible()
    launcher.home("Today").click()
    launcher.expect_rows("wordle", "🥇 Me 2 1:00")
    expect(launcher.day).to_have_value("2026-03-18")


def test_a_day_can_be_linked(site: Site) -> None:
    play(ME, "wordle", 5, day=YESTERDAY)
    page = site.visit(path="/#day=2026-03-17")
    launcher = Launcher(page)
    launcher.expect_rows("wordle", "🥇 Player …0001 5 1:00")
    page.evaluate("location.hash = '#day=2026-03-16'")
    expect(launcher.scores_title).to_have_text("Scores · Mon, Mar 16")


def test_a_slow_answer_for_a_day_already_left_is_dropped(site: Site) -> None:
    join(REGULARS, ME)
    play(ME, "wordle", 5, day=YESTERDAY)
    play(ME, "wordle", 6, day=YESTERDAY - timedelta(days=1))
    page = site.visit()
    launcher = Launcher(page)
    held: list[Route] = []
    page.route("**/api/results?*day=2026-03-17*", lambda route: held.append(route))
    launcher.previous_day.click()
    launcher.previous_day.click()
    launcher.expect_rows("wordle", "🥇 Me 6 1:00")
    [late] = held
    with page.expect_response("**/api/results?*day=2026-03-17*") as answer:
        late.fallback()
    answer.value.finished()
    page.evaluate("new Promise((done) => requestAnimationFrame(done))")
    launcher.expect_rows("wordle", "🥇 Me 6 1:00")


def test_moves_on_to_tomorrow_with_the_viewer(site: Site) -> None:
    join(REGULARS, ME, ANN)
    play(ANN, "gauntle", 90, 90, day=TOMORROW)
    page = site.visit(now=NIGHT)
    launcher = Launcher(page)
    # Someone else being on tomorrow's doesn't move it, but it can be seen.
    expect(launcher.scores.get_by_text(EMPTY_TODAY)).to_be_visible()
    launcher.next_day.click()
    expect(launcher.scores_title).to_have_text("Tomorrow's Scores")
    expect(launcher.next_day).to_be_disabled()
    launcher.home("Today").click()
    expect(launcher.scores_title).to_have_text("Today's Scores")

    play(ME, "gauntle", 80, 80, day=TOMORROW)
    page.clock.fast_forward(POLL_MS)
    expect(launcher.scores_title).to_have_text("Tomorrow's Scores")
    launcher.expect_rows("gauntle", "🥇 Me 80 1:20", "🥈 Ann 90 1:30")
    launcher.previous_day.click()
    expect(launcher.scores_title).to_have_text("Today's Scores")
    launcher.home("Tomorrow").click()
    expect(launcher.scores_title).to_have_text("Tomorrow's Scores")


# ---------- Servers ----------


def test_picking_a_server(site: Site) -> None:
    join(REGULARS, ME, ANN)
    join(FAMILY, ME, BOB)
    play(ANN, "wordle", 2)
    play(BOB, "wordle", 3)
    page = site.visit()
    launcher = Launcher(page)
    expect(launcher.server.get_by_role("option")).to_have_text(
        ["All Servers", "The Regulars", "Family"]
    )
    # Opens on the primary one.
    launcher.expect_rows("wordle", "🥇 Ann 2 1:00")
    launcher.server.select_option("Family")
    launcher.expect_rows("wordle", "🥇 Bob 3 1:00")
    page.reload()
    launcher.expect_rows("wordle", "🥇 Bob 3 1:00")
    launcher.server.select_option("All Servers")
    launcher.expect_rows("wordle", "🥇 Ann 2 1:00", "🥈 Bob 3 1:00")


def test_without_a_choice_of_servers(site: Site) -> None:
    launcher = Launcher(site.visit())
    expect(launcher.server).not_to_be_visible()
    expect(
        launcher.scores.get_by_text("Run /play in a Discord server to see")
    ).to_be_visible()
    join(REGULARS, ANN)
    launcher = Launcher(site.visit(ANN))
    expect(launcher.server).not_to_be_visible()
    expect(launcher.scores.get_by_text(EMPTY_TODAY)).to_be_visible()
