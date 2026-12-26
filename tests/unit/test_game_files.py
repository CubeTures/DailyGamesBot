"""Checks on every game in games/ that loading it can't make."""

import json
import re
from pathlib import Path

import pytest

from src.announce import MONTH_EMOJI
from src.games.loader import ConfigError, load_game
from src.games.registry import GAMES_BY_NAME
from src.games.schema import SCHEMA_PATH, json_schema
from src.settings import REPO_ROOT

SHORTCODES: set[str] = set(
    json.loads(
        (REPO_ROOT / "frontend/src/lib/shared/shortcodes.json").read_text("utf-8")
    )
)


@pytest.mark.parametrize("name", sorted(GAMES_BY_NAME))
def test_the_launcher_knows_every_shortcode_in_a_template(name: str) -> None:
    game = GAMES_BY_NAME[name]
    text = (game.announcement_template or "") + (game.started_template or "")
    used = set(re.findall(r":([a-z][a-z0-9_]*):", text))
    assert used <= SHORTCODES, "add them to frontend/src/lib/shared/shortcodes.json"


def test_the_launcher_knows_every_months_emoji() -> None:
    assert len(MONTH_EMOJI) == 12
    assert {emoji.strip(":") for emoji in MONTH_EMOJI} <= SHORTCODES


def test_a_stats_panel_must_read_a_reported_field(tmp_path: Path) -> None:
    game_dir = tmp_path / "g"
    game_dir.mkdir()
    (game_dir / "config.toml").write_text(
        'name = "g"\norigin = "https://example.com"\n'
        '[stats.rounds]\ntitle = "Rounds"\nfield = "typo"\npassed_key = "ok"\n'
        '[[triggers]]\nname = "t"\ntype = "page"\n'
    )
    (game_dir / "fields.js").write_text(
        "export default { puzzle_id: today(), rounds: [] };\n"
    )
    with pytest.raises(ConfigError, match="typo"):
        load_game(game_dir)


def test_the_schema_is_up_to_date() -> None:
    assert json.loads(SCHEMA_PATH.read_text()) == json_schema(), (
        "run `uv run python3 -m src.games`"
    )
