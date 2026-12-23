"""What the launcher saves for a player: the game roles they want, the games
they hide, and the servers they invite others from to co-op games."""

import json
from typing import Any, cast

from src.games.registry import GAMES_BY_NAME
from src.launcher.api.common import ApiError, Reply, error, player_of
from src.store import guilds, hidden_games, invites, subscriptions


def get_subscriptions(params: dict[str, str]) -> Reply:
    """GET /api/subscriptions?token=TOKEN: the games whose role they want."""
    discord_id = player_of(params.get("token"))
    return 200, {"games": subscriptions.subscribed_games(discord_id)}


def post_subscription(body: bytes) -> Reply:
    """POST /api/subscriptions {"token", "game", "subscribed"}."""
    discord_id, game, subscribed = _player_game_value(body, "subscribed")
    if not isinstance(subscribed, bool):
        return error(400, "need token, game and subscribed")
    subscriptions.save(subscriptions.Subscription(discord_id, game, subscribed))
    return 200, {"ok": True}


def get_hidden(params: dict[str, str]) -> Reply:
    """GET /api/hidden?token=TOKEN: {game: "card" | "all"} for the games
    they've hidden."""
    discord_id = player_of(params.get("token"))
    return 200, {"games": hidden_games.levels(discord_id)}


def post_hidden(body: bytes) -> Reply:
    """POST /api/hidden {"token", "game", "level"}, where level is "shown",
    "card" or "all"."""
    discord_id, game, level = _player_game_value(body, "level")
    if not hidden_games.is_hide_level(level):
        return error(400, "level must be shown, card or all")
    hidden_games.set_level(discord_id, game, level)
    return 200, {"ok": True}


def get_invites(params: dict[str, str]) -> Reply:
    """GET /api/invites?token=TOKEN: {"games": {game: [guild ID]}}, the
    servers they picked to invite others from for each co-op game they've
    picked for. A game not listed invites from all their servers."""
    discord_id = player_of(params.get("token"))
    return 200, {"games": invites.picks(discord_id)}


def post_invites(body: bytes) -> Reply:
    """POST /api/invites {"token", "game", "guilds": [guild ID]}, for a co-op
    game; servers they aren't registered with are dropped."""
    discord_id, game, raw = _player_game_value(body, "guilds")
    if not GAMES_BY_NAME[game].coop:
        return error(400, "not a co-op game")
    items = cast(list[Any], raw) if isinstance(raw, list) else None
    if items is None or not all(isinstance(item, str) for item in items):
        return error(400, "guilds must be a list of server IDs")
    registered = {g.id for g in guilds.of_player(discord_id)}
    invites.save(discord_id, game, [g for g in items if g in registered])
    return 200, {"ok": True}


def _player_game_value(body: bytes, key: str) -> tuple[str, str, object]:
    """The player its `token` stands for, `game` and the value of `key` from
    a JSON body."""
    try:
        payload: Any = json.loads(body)
    except ValueError:
        payload = None
    fields = cast(dict[str, Any], payload) if isinstance(payload, dict) else {}
    game = fields.get("game")
    if game not in GAMES_BY_NAME:
        raise ApiError(400, f"need token, game and {key}")
    return player_of(fields.get("token")), cast(str, game), fields.get(key)
