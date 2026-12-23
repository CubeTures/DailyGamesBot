"""What every route is built from: replies, errors and who is asking."""

from typing import Any

from src.store import guilds, players

Reply = tuple[int, Any]


def error(status: int, message: str) -> Reply:
    return status, {"error": message}


class ApiError(Exception):
    """Raised by a route to reply with an error."""

    def __init__(self, status: int, message: str) -> None:
        super().__init__(message)
        self.reply = error(status, message)


def player_of(token: object) -> str:
    """The Discord ID a token from a /play link stands for."""
    discord_id = players.discord_id_for(token) if isinstance(token, str) else None
    if discord_id is None:
        # Never issued, or an admin has reset it since.
        raise ApiError(401, "link expired; run /play for a new one")
    return discord_id


def known_players(discord_id: str) -> set[str]:
    """The viewer and everyone sharing a server with them: the only players
    the stats pages and a co-op game's announcement show them."""
    known = {discord_id}
    for guild in guilds.of_player(discord_id):
        known |= guilds.members(guild.id)
    return known
