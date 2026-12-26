"""Stand-ins for the parts of Discord the bot talks to."""

from types import SimpleNamespace
from typing import Any, cast
from unittest.mock import AsyncMock, Mock

import discord


def forbidden() -> discord.Forbidden:
    return discord.Forbidden(cast(Any, Mock(status=403, reason="")), "Missing Access")


def not_found() -> discord.NotFound:
    return discord.NotFound(cast(Any, Mock(status=404, reason="")), "Unknown")


def role(name: str) -> Any:
    return SimpleNamespace(id=5, name=name, mention=f"<@&{name}>")


def guild(guild_id: int, *roles: Any, members: dict[int, Any] | None = None) -> Any:
    """A server with some roles and members; anyone else isn't found in it."""

    async def fetch_member(discord_id: int) -> Any:
        member = (members or {}).get(discord_id, not_found())
        if isinstance(member, Exception):
            raise member
        return member

    async def create_role(name: str, **_: object) -> Any:
        return role(name)

    return SimpleNamespace(
        id=guild_id,
        name=f"Server {guild_id}",
        roles=list(roles),
        create_role=AsyncMock(side_effect=create_role),
        fetch_member=fetch_member,
    )


def channel(server: Any) -> Any:
    """A results channel in the server."""
    return SimpleNamespace(guild=server, send=AsyncMock())
