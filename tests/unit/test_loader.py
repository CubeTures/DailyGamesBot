import re
from pathlib import Path

import pytest

from src.games.loader import ConfigError, check_modes, load_game, modes_of
from src.games.models import Game


def _game(name: str, **config: str) -> Game:
    return Game.model_validate(
        {"name": name, "origin": "https://example.com", **config}
    )


def _games(*games: Game) -> dict[str, Game]:
    return {game.name: game for game in games}


def test_modes_stack_under_the_game_they_are_modes_of() -> None:
    games = _games(
        _game("zeta", mode="Classic"),
        _game("beta", mode="Speed", mode_of="zeta"),
        _game("alpha", mode="Hard", mode_of="zeta"),
        _game("solo"),
    )
    check_modes(games)
    expected = ["zeta", "alpha", "beta"]
    assert [g.name for g in modes_of(games, games["beta"])] == expected
    assert [g.name for g in modes_of(games, games["zeta"])] == expected
    assert [g.name for g in modes_of(games, games["solo"])] == ["solo"]
    assert games["alpha"].group == "zeta"
    assert games["solo"].group == "solo"


@pytest.mark.parametrize(
    "games",
    [
        # mode_of names no game, or itself
        [_game("a", mode="X", mode_of="nope")],
        [_game("a", mode="X", mode_of="a")],
        # a mode of a mode
        [
            _game("a", mode="X"),
            _game("b", mode="Y", mode_of="a"),
            _game("c", mode="Z", mode_of="b"),
        ],
        # a missing mode, on either side
        [_game("a"), _game("b", mode="Y", mode_of="a")],
        [_game("a", mode="X"), _game("b", mode_of="a")],
        # a mode with nothing to stack with
        [_game("a", mode="X")],
        # the same mode twice
        [_game("a", mode="X"), _game("b", mode="X", mode_of="a")],
    ],
)
def test_check_modes_rejects(games: list[Game]) -> None:
    with pytest.raises(ConfigError):
        check_modes(_games(*games))


_CONFIG = 'name = "g"\norigin = "https://example.com"\n'
_TRIGGER = '[[triggers]]\nname = "t"\ntype = "page"\n'
_FIELDS = "export default { puzzle_id: 1 };\n"


def _write(tmp_path: Path, files: dict[str, str]) -> Path:
    game_dir = tmp_path / "g"
    game_dir.mkdir()
    for name, text in files.items():
        (game_dir / name).write_text(text)
    return game_dir


def test_loads_a_game(tmp_path: Path) -> None:
    files = {
        "config.toml": _CONFIG + 'icon = "icon.png"\n' + _TRIGGER,
        "vars.js": "const x = 1;",
        "fields.js": _FIELDS,
        "announcement.j2": "{{ player }}",
        "icon.png": "",
    }
    game_dir = _write(tmp_path, files)
    game = load_game(game_dir)
    assert (game.vars_js, game.fields_js) == ("const x = 1;", _FIELDS)
    assert game.announcement_template == "{{ player }}"
    assert game.icon_path == game_dir / "icon.png"


@pytest.mark.parametrize(
    ("files", "error"),
    [
        ({}, "missing config.toml"),
        ({"config.toml": "name ="}, "g/config.toml: "),
        ({"config.toml": _CONFIG + "typo = 1"}, "typo: "),
        ({"config.toml": _CONFIG.replace('"g"', '"h"')}, "match the directory"),
        ({"config.toml": _CONFIG, "field.js": ""}, "unexpected field.js"),
        ({"config.toml": _CONFIG + 'icon = "i.png"'}, "i.png doesn't exist"),
        ({"config.toml": _CONFIG + _TRIGGER}, "triggers but no fields.js"),
        ({"config.toml": _CONFIG, "fields.js": _FIELDS}, "but no triggers"),
        (
            {"config.toml": _CONFIG + _TRIGGER, "fields.js": "({ puzzle_id: 1 })"},
            "export default",
        ),
        (
            {"config.toml": _CONFIG + _TRIGGER, "fields.js": "export default {};"},
            "must include puzzle_id",
        ),
        (
            {"config.toml": _CONFIG, "announcement.j2": "{% if %}"},
            "g/announcement.j2: ",
        ),
        ({"config.toml": _CONFIG, "started.j2": "hi"}, "isn't coop"),
    ],
)
def test_load_game_rejects(tmp_path: Path, files: dict[str, str], error: str) -> None:
    with pytest.raises(ConfigError, match=re.escape(error)):
        load_game(_write(tmp_path, files))
