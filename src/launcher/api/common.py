"""What the routes share: who is asking, and whom they may see."""

from typing import Annotated

from fastapi import Depends, HTTPException

from src.store import guilds, players


def player_of(token: str = "") -> str:
    """The Discord ID a token from a /play link stands for."""
    discord_id = players.discord_id_for(token)
    if discord_id is None:
        # Never issued, or an admin has reset it since.
        raise HTTPException(401, "link expired; run /play for a new one")
    return discord_id


# The player whose token a GET has as its `token` parameter.
Viewer = Annotated[str, Depends(player_of)]


def known_players(discord_id: str) -> set[str]:
    """The viewer and everyone sharing a server with them: the only players
    the stats pages and a co-op game's announcement show them."""
    known = {discord_id}
    for guild in guilds.of_player(discord_id):
        known |= guilds.members(guild.id)
    return known
