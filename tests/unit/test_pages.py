"""What the server fills into the built pages."""

import json
import re
from pathlib import Path
from typing import Any

import pytest

from src.games.models import Game
from src.launcher import pages


def _game(name: str, **config: Any) -> Game:
    return Game.model_validate(
        {"name": name, "origin": "https://example.com", **config}
    )


@pytest.fixture(autouse=True)
def games(monkeypatch: pytest.MonkeyPatch) -> None:
    games = [
        _game("zeta", title="Zeta", mode="Classic"),
        _game("zetafast", title="Zeta Fast", mode="Speed", mode_of="zeta"),
        _game("solo", title="Solo", description="</script><script>alert(1)"),
        _game("both", title="Both", coop=True),
    ]
    monkeypatch.setattr(pages, "GAMES_BY_NAME", {game.name: game for game in games})


def _boot(html: str) -> dict[str, Any]:
    match = re.search(
        r'<script id="dgb-boot" type="application/json">(.*?)</script>', html
    )
    assert match
    return json.loads(match.group(1))


def test_full_title() -> None:
    assert pages.full_title(pages.GAMES_BY_NAME["zeta"]) == "Zeta Classic"
    assert pages.full_title(pages.GAMES_BY_NAME["zetafast"]) == "Zeta Speed"
    assert pages.full_title(pages.GAMES_BY_NAME["solo"]) == "Solo"


def test_modes_share_a_stack_and_a_title() -> None:
    boot = _boot(pages.boot_html())
    assert boot["stacks"] == [["both"], ["solo"], ["zeta", "zetafast"]]
    fast = boot["games"]["zetafast"]
    assert (fast["title"], fast["fullTitle"], fast["mode"]) == (
        "Zeta",
        "Zeta Speed",
        "Speed",
    )


def test_coop_games_are_left_out_of_the_stats() -> None:
    games = _boot(pages.boot_html())["games"]
    assert games["both"]["stats"] is None
    assert games["solo"]["stats"] == {"scoreSuffix": "", "scoreIsPar": False}


def test_a_config_cannot_end_the_script_its_in() -> None:
    html = pages.boot_html()
    assert html.count("</script>") == 1
    solo = _boot(html)["games"]["solo"]
    assert solo["description"] == "</script><script>alert(1)"


def test_pages_that_are_not_built_say_how(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(pages, "FRONTEND_BUILD_DIR", tmp_path)
    with pytest.raises(SystemExit, match="npm run build"):
        pages.load_site()
