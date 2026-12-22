"""Mineracer: the board is built in the page from the day's seed, so its mines
can be read there. The site has one public leaderboard, so rather than post a
bot's clear on it every day the driver loses: the opening, one safe cell, the
flags around a number and a chord on it, then a mine. The fields only a clear
has (clear_time, top_percent) stay null.
"""

import re
import time
from typing import Any

from playwright.sync_api import expect

from tests.e2e.expect import ALL, between, where
from tests.e2e.harness import Driver, Expected, Player, Solution
from tests.e2e.solutions import game_day

# An unopened cell that is (or isn't) a mine, by index; the numbered cells
# are picked so a safe one opens alone.
UNOPENED = """mine => myBoard.cells.findIndex(
  c => !c.isRevealed && !c.isFlagged && c.isMine === mine && (mine || c.adj > 0))"""

# An opened number with safe cells left to open around it, and its mines.
CHORD = """() => myBoard.cells
  .filter(c => c.isRevealed && c.adj > 0)
  .map(c => ({ cell: c.index, around: myBoard._neighbors(c.index).map(i => myBoard.cells[i]) }))
  .filter(({ around }) => around.some(c => !c.isRevealed && !c.isMine))
  .map(({ cell, around }) => ({ cell, mines: around.filter(c => c.isMine).map(c => c.index) }))
  .sort((a, b) => a.mines.length - b.mines.length)[0]"""


def play(player: Player, _solution: Solution) -> Expected:
    page = player.page
    page.locator("#dl-cta-primary", has_text="Play").click()
    grid = page.locator("#my-grid")
    opened = grid.locator(".cell.rev")
    # The run starts with a click on the cell the game marks.
    grid.locator(".click-start-cell").click()
    started = time.monotonic()
    opened.first.wait_for()
    page.wait_for_timeout(1000)

    before = opened.count()
    safe: int = page.evaluate(UNOPENED, False)
    grid.locator(f'.cell[data-i="{safe}"]').click()
    expect(opened).to_have_count(before + 1)
    page.wait_for_timeout(500)

    chord: dict[str, Any] = page.evaluate(CHORD)
    flags: list[int] = chord["mines"]
    for index in flags:
        grid.locator(f'.cell[data-i="{index}"]').click(button="right")
        page.wait_for_timeout(200)
    grid.locator(f'.cell[data-i="{chord["cell"]}"]').click()
    expect(opened).not_to_have_count(before + 1)
    page.wait_for_timeout(500)
    cells = opened.count()

    mine: int = page.evaluate(UNOPENED, True)
    grid.locator(f'.cell[data-i="{mine}"]').click()
    elapsed = time.monotonic() - started
    page.get_by_text("BOOM").wait_for()

    total = grid.locator(".cell").count()
    mines: int = page.evaluate("myBoard.mines")
    return {
        "puzzle_id": game_day(player.game).isoformat(),
        "puzzle_number": between(188, 100_000),
        "won": False,
        "score": total - mines - cells,
        "time_secs": between(1, elapsed + 1),
        "clear_time": None,
        "replay_url": where(
            "a replay link",
            lambda url: bool(re.fullmatch(r"https://mineracer\.com/replay/\w+", url)),
        ),
        "cells": cells,
        "safe_cells": total - mines,
        "top_percent": None,
        "clicks": 4 + len(flags),
        "opens": 3,  # the opening, the safe cell and the mine
        "chords": 1,
        "flags": len(flags),
        "efficiency": between(1, 200),
        ALL: where(
            "a rank within the day's players",
            lambda f: 1 <= f["rank"] <= f["players_total"],
        ),
    }


DRIVER = Driver(name="mineracer", play=play)
