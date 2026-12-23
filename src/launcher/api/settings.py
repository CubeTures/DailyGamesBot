"""What the launcher saves for a player: the game roles they want, the games
they hide, and the servers they invite others from to co-op games."""

from typing import Annotated, Any

from fastapi import APIRouter, HTTPException
from pydantic import AfterValidator, BaseModel, StrictBool

from src.games.registry import GAMES_BY_NAME
from src.launcher.api.common import Viewer, player_of
from src.store import guilds, hidden_games, invites, subscriptions

router = APIRouter()

_OK = {"ok": True}


def _known_game(name: str) -> str:
    if name not in GAMES_BY_NAME:
        raise ValueError("no such game")
    return name


class _Setting(BaseModel):
    """What a POST has besides the setting: whose it is, and for which game."""

    token: str
    game: Annotated[str, AfterValidator(_known_game)]


class _Subscription(_Setting):
    subscribed: StrictBool


class _Hidden(_Setting):
    level: hidden_games.HideLevel


class _Invites(_Setting):
    guilds: list[str]


@router.get("/subscriptions")
def get_subscriptions(viewer: Viewer) -> dict[str, Any]:
    """The games whose role they want."""
    return {"games": subscriptions.subscribed_games(viewer)}


@router.post("/subscriptions")
def post_subscription(body: _Subscription) -> dict[str, Any]:
    subscriptions.save(
        subscriptions.Subscription(player_of(body.token), body.game, body.subscribed)
    )
    return _OK


@router.get("/hidden")
def get_hidden(viewer: Viewer) -> dict[str, Any]:
    """{game: "card" | "all"} for the games they've hidden."""
    return {"games": hidden_games.levels(viewer)}


@router.post("/hidden")
def post_hidden(body: _Hidden) -> dict[str, Any]:
    hidden_games.set_level(player_of(body.token), body.game, body.level)
    return _OK


@router.get("/invites")
def get_invites(viewer: Viewer) -> dict[str, Any]:
    """{game: [guild ID]}, the servers they picked to invite others from for
    each co-op game they've picked for. A game not listed invites from all
    their servers."""
    return {"games": invites.picks(viewer)}


@router.post("/invites")
def post_invites(body: _Invites) -> dict[str, Any]:
    """For a co-op game; servers they aren't registered with are dropped."""
    viewer = player_of(body.token)
    if not GAMES_BY_NAME[body.game].coop:
        raise HTTPException(400, "not a co-op game")
    registered = {g.id for g in guilds.of_player(viewer)}
    invites.save(viewer, body.game, [g for g in body.guilds if g in registered])
    return _OK
