"""The bot's /play and /primary commands, and who it registers on startup."""

import asyncio
from types import SimpleNamespace
from typing import Any, cast
from unittest.mock import AsyncMock

import pytest
from discord import app_commands

from src.discord_bot import bot
from src.store import guilds, players
from tests.unit import fake_discord


@pytest.fixture(autouse=True)
def _name_lookup(  # pyright: ignore[reportUnusedFunction]
    monkeypatch: pytest.MonkeyPatch,
) -> AsyncMock:
    lookup = AsyncMock()
    monkeypatch.setattr(bot, "refresh_player_name", lookup)
    return lookup


def _run(command_name: str, server: Any) -> str:
    """Run a command as player 1; returns the reply."""

    async def run() -> AsyncMock:
        client = cast(Any, bot.create_client([]))
        command = client._connection._command_tree.get_command(command_name)
        assert isinstance(command, app_commands.Command)
        response = SimpleNamespace(send_message=AsyncMock())
        await cast(Any, command.callback)(
            SimpleNamespace(user=SimpleNamespace(id=1), guild=server, response=response)
        )
        return response.send_message

    reply = asyncio.run(run())
    reply.assert_awaited_once()
    assert reply.await_args is not None
    # Its link stands in for the player: nobody else may see it.
    assert reply.await_args.kwargs == {"ephemeral": True}
    return reply.await_args.args[0]


def test_play_registers_the_player_and_keeps_their_link(
    _name_lookup: AsyncMock,
) -> None:
    server = fake_discord.guild(10)
    first = _run("play", server)
    link = f"http://localhost:8080/?token={players.token_for('1')}"
    assert link in first
    assert "You've joined Server 10's scoreboard" in first
    assert guilds.of_player("1") == [guilds.PlayerGuild("10", "Server 10")]

    again = _run("play", server)
    assert link in again
    assert "joined" not in again
    _name_lookup.assert_awaited_once()  # only for a new player


def test_play_in_a_direct_message_registers_no_server() -> None:
    assert players.token_for("1") in _run("play", None)
    assert guilds.of_player("1") == []


def test_primary_changes_the_players_server() -> None:
    _run("play", fake_discord.guild(10))
    _run("play", fake_discord.guild(20))
    assert guilds.primary("1") == "10"
    # Also registers them, if they never ran /play there.
    for guild_id in (20, 30):
        assert f"Server {guild_id}" in _run("primary", fake_discord.guild(guild_id))
        assert guilds.primary("1") == str(guild_id)
    assert [g.id for g in guilds.of_player("1")] == ["10", "20", "30"]


def test_players_from_before_servers_are_registered_where_they_are_members() -> None:
    players.add("1")
    players.add("2")
    guilds.register("3", "20")
    servers = [
        fake_discord.guild(10, members={1: fake_discord.forbidden()}),
        fake_discord.guild(20, members={1: object()}),
        fake_discord.guild(30, members={1: object(), 3: object()}),
    ]
    asyncio.run(
        bot._register_unregistered_players(  # pyright: ignore[reportPrivateUsage]
            servers
        )
    )
    assert guilds.primary("1") == "20"
    assert guilds.members("30") == {"1"}
    assert guilds.unregistered_players() == ["2"]
