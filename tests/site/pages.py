"""Where things are on the site's pages. Everything the tests know about the
markup is here, so a rewrite of the pages changes this file and not the tests.

It goes by what a player sees or a screen reader says: roles, labels, text.
Past that it relies on four things a rewrite should keep, or change here:
`data-game` on cards and scoreboards, `data-group` on stacks of modes,
`data-streak` on the streak pill, and `data-season` on the month's art, with
`data-month` on the page.
"""

import re

from playwright.sync_api import Locator, Page, expect


def words(text: str) -> re.Pattern[str]:
    """Matches just these words, whatever space the markup has between them."""
    return re.compile(r"^\s*" + r"\s*".join(map(re.escape, text.split())) + r"\s*$")


def expect_pressed(button: Locator, pressed: bool = True) -> None:
    expect(button).to_have_attribute("aria-pressed", str(pressed).lower())


def _section(page: Page, heading: str | re.Pattern[str]) -> Locator:
    return page.locator("section").filter(
        has=page.get_by_role("heading", name=heading, level=2)
    )


class Launcher:
    def __init__(self, page: Page) -> None:
        self.page = page
        self.games = _section(page, "Games")
        self.scores = _section(page, re.compile("scores", re.I))
        self.scores_title = self.scores.get_by_role("heading", level=2)
        self.server = page.get_by_label("Show scores for server")
        self.day = page.get_by_label("Show scores for day")
        self.previous_day = page.get_by_role("button", name="Previous day")
        self.next_day = page.get_by_role("button", name="Next day")
        self.edit = page.get_by_role("button", name="Choose which games you see")
        self.dialog = page.get_by_role("dialog")
        self.dialog_title = self.dialog.get_by_role("heading")

    def home(self, name: str) -> Locator:
        """The button back to today, or tomorrow."""
        return self.scores.get_by_role("button", name=name, exact=True)

    def card(self, game: str) -> Locator:
        return self.games.locator(f'[data-game="{game}"]').filter(
            has=self.page.locator("h3")
        )

    def card_link(self, title: str) -> Locator:
        return self.games.get_by_role("link", name=title, exact=True)

    def streak(self, game: str) -> Locator:
        return self.card(game).locator("[data-streak]")

    def bell(self, title: str) -> Locator:
        name = f"Get pinged in Discord when someone finishes {title}"
        return self.games.get_by_role("button", name=name, exact=True)

    def board(self, game: str) -> Locator:
        return self.scores.locator(f'[data-game="{game}"]').filter(
            has=self.page.locator("h3")
        )

    def rows(self, game: str) -> Locator:
        return self.board(game).get_by_role("listitem")

    def expect_rows(self, game: str, *rows: str) -> None:
        """Each row as "rank name score time"."""
        expect(self.rows(game)).to_have_text([words(row) for row in rows])

    def card_stack(self, group: str) -> Locator:
        return self.games.locator(f'[data-group="{group}"]')

    def board_stack(self, group: str) -> Locator:
        return self.scores.locator(f'[data-group="{group}"]')


def mode_tab(stack: Locator, name: str) -> Locator:
    """A mode's tab on the item in front: those behind are hidden from
    screen readers."""
    return stack.get_by_role("tab", name=re.compile(rf"^{name}(, played)?$"))


def expect_mode(stack: Locator, name: str) -> None:
    expect(mode_tab(stack, name)).to_have_attribute("aria-selected", "true")


class Season:
    """The month's art, which is only there to be looked at."""

    def __init__(self, page: Page) -> None:
        self.root = page.locator("html")
        self.strip = page.locator('[data-season="strip"]')
        self.symbol = page.locator('[data-season="symbol"]')
        self.footer = page.locator('[data-season="footer"]')
        self.cards = page.locator('[data-season="card"]')
        self.particles = page.locator('[data-season="particles"] canvas')
        # The week's.
        self.light = page.locator('[data-season="light"]')
        self.tictactoe = page.locator('[data-season="tictactoe"]')
        self.marks = self.tictactoe.locator("[data-mark]")
        self.end = self.tictactoe.locator("[data-end]")


class Stats:
    def __init__(self, page: Page) -> None:
        self.page = page
        self.title = page.get_by_role("heading", level=1)
        self.nav = page.get_by_role("navigation", name="Pages")
        self.picker = page.locator("#picker")
        self.picker_button = self.picker.get_by_role("button").first
        self.tip = page.get_by_role("status")

    def panel(self, title: str) -> Locator:
        heading = self.page.get_by_role(
            "heading", name=re.compile("^" + re.escape(title)), level=2
        )
        return self.page.locator("section").filter(has=heading)

    def tile(self, label: str) -> Locator:
        """A headline number."""
        term = self.page.get_by_role("term").filter(has_text=words(label))
        return (
            self.page.locator("dl > div")
            .filter(has=term)
            .get_by_role("definition")
            .first
        )

    def standings(self) -> Locator:
        """The standings' rows, which link to the players."""
        return self.panel("Standings").get_by_role("listitem").get_by_role("link")
