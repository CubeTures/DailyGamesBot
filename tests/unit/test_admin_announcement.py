import asyncio
from types import SimpleNamespace
from typing import Any, cast
from unittest.mock import AsyncMock, Mock

import discord
from discord import app_commands

from src.discord_bot.admin_announcement import (
    AnnouncementForm,
    add_announcement_command,
    post_everywhere,
)
from src.discord_bot.channels import ResultsChannels

ADMIN_CHANNEL_ID = 42


def _channel(guild_id: int, name: str, error: Exception | None = None) -> Any:
    return SimpleNamespace(
        guild=SimpleNamespace(id=guild_id, name=name), send=AsyncMock(side_effect=error)
    )


def _forbidden() -> discord.Forbidden:
    return discord.Forbidden(cast(Any, Mock(status=403, reason="")), "Missing Access")


def test_posts_in_every_channel_despite_a_failure() -> None:
    a, b, c = _channel(1, "A"), _channel(2, "B", _forbidden()), _channel(3, "C")
    channels = cast(ResultsChannels, {1: a, 2: b, 3: c})

    summary = asyncio.run(post_everywhere(channels, "Down\nat noon"))

    for channel in (a, b, c):
        channel.send.assert_awaited_once()
        assert channel.send.await_args.args == ("Down\nat noon",)
        mentions = channel.send.await_args.kwargs["allowed_mentions"]
        assert mentions.to_dict() == {"parse": []}
    failed, posted = summary.split("**Posted in**")
    assert "- B: " in failed and "Missing Access" in failed
    assert posted.split() == ["-", "A", "-", "C"]


async def _run_command(channel_id: int, channels: dict[int, Any]) -> Any:
    """Register the command, run it in a channel; returns the response mock."""
    client = discord.Client(intents=discord.Intents.none())
    tree = app_commands.CommandTree(client)
    tree.sync = AsyncMock()
    guild = discord.Object(7)
    admin = cast(
        Any, SimpleNamespace(id=ADMIN_CHANNEL_ID, guild=guild, mention="<#42>")
    )
    # Twice, as after a reconnect.
    for _ in range(2):
        await add_announcement_command(tree, admin, cast(ResultsChannels, channels))
    assert tree.get_command("announcement") is None  # Not in other servers.
    command = tree.get_command("announcement", guild=guild)
    assert isinstance(command, app_commands.Command)
    response = SimpleNamespace(send_message=AsyncMock(), send_modal=AsyncMock())
    interaction = SimpleNamespace(channel_id=channel_id, response=response)
    await cast(Any, command.callback)(interaction)
    return response


def test_command_opens_the_form_in_the_admin_channel() -> None:
    response = asyncio.run(_run_command(ADMIN_CHANNEL_ID, {1: _channel(1, "A")}))
    form = response.send_modal.await_args.args[0]
    assert isinstance(form, AnnouncementForm)
    assert form.to_dict()["title"] == "Announcement"


def test_command_refuses_other_channels() -> None:
    response = asyncio.run(_run_command(1, {1: _channel(1, "A")}))
    response.send_modal.assert_not_awaited()
    assert "<#42>" in response.send_message.await_args.args[0]


def test_command_without_results_channels() -> None:
    response = asyncio.run(_run_command(ADMIN_CHANNEL_ID, {}))
    response.send_modal.assert_not_awaited()
    response.send_message.assert_awaited_once()
