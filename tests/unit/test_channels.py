import asyncio
from types import SimpleNamespace
from typing import Any
from unittest.mock import AsyncMock, Mock

import discord

from src.discord_bot.channels import results_channels
from tests.unit import fake_discord


def _channel(channel_id: int, guild_id: int) -> Any:
    channel = Mock(spec=discord.TextChannel)
    channel.id, channel.guild = channel_id, fake_discord.guild(guild_id)
    return channel


def test_uses_the_first_working_channel_of_each_server() -> None:
    cached, fetched, second = _channel(1, 10), _channel(2, 20), _channel(3, 10)
    direct_message = Mock(spec=discord.DMChannel)

    async def fetch(channel_id: int) -> Any:
        if channel_id == 2:
            return fetched
        raise fake_discord.forbidden()

    client: Any = SimpleNamespace(
        get_channel={1: cached, 3: second, 4: direct_message}.get,
        fetch_channel=AsyncMock(side_effect=fetch),
    )
    found = asyncio.run(results_channels(client, [5, 4, 1, 2, 3]))
    assert found == {10: cached, 20: fetched}
