"""The launcher and stats pages as `npm run build` left them in
frontend/build/, filled in with the games, and the page shown instead of them
to visitors without a working /play link."""

import base64
import mimetypes
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from urllib.parse import quote

import jinja2
from jinja2.utils import htmlsafe_json_dumps

from src.games.loader import modes_of
from src.games.models import ICON_MIME_TYPES, Game
from src.games.registry import GAMES_BY_NAME
from src.proxy.capture import ENTER_PATH
from src.settings import FRONTEND_BUILD_DIR, results_channel_ids
from src.stats.load import compared

TEMPLATES_DIR = Path(__file__).with_name("templates")
# Where frontend/src/app.html has what boot_html() makes.
BOOT_PLACEHOLDER = "<!--DGB_BOOT-->"
# Where the launcher's server puts the viewer's token as it sends the page.
TOKEN_PLACEHOLDER = "__DGB_TOKEN__"
_PAGES = ("index.html", "stats.html")


@dataclass(frozen=True)
class Asset:
    content_type: str
    body: bytes


@dataclass(frozen=True)
class Site:
    launcher: str
    stats: str
    # The pages' scripts, styles and favicon, by the path they're served at.
    assets: dict[str, Asset]


def load_site() -> Site:
    """The built pages, kept in memory: a build while the server runs is
    picked up when it restarts."""
    build = FRONTEND_BUILD_DIR
    if not all((build / page).is_file() for page in _PAGES):
        raise SystemExit(
            f"There are no pages in {build}: run `npm ci && npm run build` in frontend/"
        )
    launcher, stats = (_fill((build / page).read_text()) for page in _PAGES)
    assets = {
        "/" + path.relative_to(build).as_posix(): Asset(
            mimetypes.guess_type(path.name)[0] or "application/octet-stream",
            path.read_bytes(),
        )
        for path in build.rglob("*")
        # The pages themselves need a token.
        if path.is_file() and path.suffix != ".html"
    }
    return Site(launcher, stats, assets)


def _fill(page: str) -> str:
    if BOOT_PLACEHOLDER not in page:
        raise SystemExit(
            f"The pages in {FRONTEND_BUILD_DIR} have no {BOOT_PLACEHOLDER}"
        )
    return page.replace(BOOT_PLACEHOLDER, boot_html())


def boot_html() -> str:
    """What the pages read as they start (frontend/src/lib/shared/boot.ts)."""
    return (
        f'<meta name="dgb-token" content="{TOKEN_PLACEHOLDER}">'
        '<script id="dgb-boot" type="application/json">'
        f"{htmlsafe_json_dumps(boot_data())}</script>"
    )


def boot_data() -> dict[str, Any]:
    games = sorted(GAMES_BY_NAME.values(), key=lambda game: game.title.casefold())
    in_stats = compared(GAMES_BY_NAME)
    return {
        "games": {game.name: _game(game, game.name in in_stats) for game in games},
        # A game's modes share one stack of cards, in their order.
        "stacks": [
            [mode.name for mode in modes_of(GAMES_BY_NAME, game)]
            for game in games
            if game.mode_of is None
        ],
        # Game roles live in the results channel's server.
        "rolesEnabled": bool(results_channel_ids()),
    }


def _game(game: Game, in_stats: bool) -> dict[str, Any]:
    return {
        "name": game.name,
        # Every mode's card carries the title of the game they're modes of.
        "title": GAMES_BY_NAME[game.group].title,
        "fullTitle": full_title(game),
        "mode": game.mode,
        "description": game.description or "",
        "icon": _icon_data_uri(game),
        "url": _play_url(game),
        "coop": game.coop,
        "higherWins": game.higher_score_wins,
        "reset": game.reset.js_config(),
        "stats": {
            "scoreSuffix": game.stats.score_suffix,
            "scoreIsPar": game.stats.score_is_par,
        }
        if in_stats
        else None,
    }


def render_locked(expired: bool) -> str:
    """The page for visitors without a token, or with one that's been reset."""
    environment = jinja2.Environment(
        loader=jinja2.FileSystemLoader(TEMPLATES_DIR), autoescape=True
    )
    return environment.get_template("locked.html.j2").render(expired=expired)


def full_title(game: Game) -> str:
    """A mode's title is the title of the game it's a mode of, then its
    mode ("Costcodle Checkout"); any other game's is just its title."""
    if game.mode is None:
        return game.title
    return f"{GAMES_BY_NAME[game.group].title} {game.mode}"


def _play_url(game: Game) -> str:
    """Through /__dgb/enter, which the page tags with the player's token."""
    return f"{game.local_origin}{ENTER_PATH}?to={quote(game.landing_path)}"


def _icon_data_uri(game: Game) -> str | None:
    if game.icon_path is None:
        return None
    mime_type = ICON_MIME_TYPES[game.icon_path.suffix]
    data = base64.b64encode(game.icon_path.read_bytes()).decode()
    return f"data:{mime_type};base64,{data}"
