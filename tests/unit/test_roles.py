"""Game roles: made once, then given and taken as players pick them."""

import asyncio
from typing import Any
from unittest.mock import AsyncMock

from src.discord_bot.roles import game_role, sync_subscriptions
from src.games.registry import GAMES_BY_NAME
from src.store import guilds, subscriptions
from src.store.subscriptions import Subscription
from tests.unit import fake_discord

WORDLE = GAMES_BY_NAME["wordle"]
ROLE = fake_discord.role(WORDLE.title)


def _pick(discord_id: str, game: str = "wordle", subscribed: bool = True) -> None:
    guilds.register(discord_id, "10")
    subscriptions.save(Subscription(discord_id, game, subscribed))


def _sync(*servers: Any) -> None:
    asyncio.run(sync_subscriptions(list(servers)))


def test_a_role_is_made_only_if_the_server_lacks_it() -> None:
    has_it = fake_discord.guild(10, ROLE)
    assert asyncio.run(game_role(has_it, WORDLE)) is ROLE
    has_it.create_role.assert_not_awaited()

    lacks_it = fake_discord.guild(20)
    made = asyncio.run(game_role(lacks_it, WORDLE))
    assert made is not None and made.name == "Wordle"
    assert lacks_it.create_role.await_args.kwargs["mentionable"] is True


def test_no_role_without_permission_to_make_it() -> None:
    server = fake_discord.guild(10)
    server.create_role.side_effect = fake_discord.forbidden()
    assert asyncio.run(game_role(server, WORDLE)) is None


def test_picks_give_and_take_the_role() -> None:
    member = AsyncMock()
    server = fake_discord.guild(10, ROLE, members={1: member})
    _pick("1")
    _sync(server)
    member.add_roles.assert_awaited_once()
    assert member.add_roles.await_args.args == (ROLE,)
    member.remove_roles.assert_not_awaited()
    assert subscriptions.unsynced() == []

    _pick("1", subscribed=False)
    _sync(server)
    member.add_roles.assert_awaited_once()
    assert member.remove_roles.await_args.args == (ROLE,)
    assert subscriptions.unsynced() == []


def test_picks_apply_only_in_the_players_servers() -> None:
    here, elsewhere = AsyncMock(), AsyncMock()
    _pick("1")
    _sync(
        fake_discord.guild(10, ROLE, members={1: here}),
        fake_discord.guild(20, ROLE, members={1: elsewhere}),
    )
    here.add_roles.assert_awaited_once()
    elsewhere.add_roles.assert_not_awaited()


def test_a_failed_pick_is_retried() -> None:
    member = AsyncMock()
    member.add_roles.side_effect = fake_discord.forbidden()
    server = fake_discord.guild(10, ROLE, members={1: member})
    _pick("1")
    _sync(server)
    assert len(subscriptions.unsynced()) == 1
    member.add_roles.side_effect = None
    _sync(server)
    assert subscriptions.unsynced() == []


def test_picks_that_can_never_apply_are_not_retried() -> None:
    _pick("1", "a-game-since-removed")
    _pick("2")  # has left the server
    _sync(fake_discord.guild(10, ROLE))
    assert subscriptions.unsynced() == []


def test_a_failed_pick_does_not_hold_up_the_rest() -> None:
    refused, member = AsyncMock(), AsyncMock()
    refused.add_roles.side_effect = fake_discord.forbidden()
    _pick("1")
    _pick("2")
    _sync(fake_discord.guild(10, ROLE, members={1: refused, 2: member}))
    member.add_roles.assert_awaited_once()
    assert [sub.discord_id for sub in subscriptions.unsynced()] == ["1"]
