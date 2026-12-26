"""Posting ordinary results (co-op games' are in test_coop.py)."""

import asyncio
from datetime import date, timedelta
from typing import Any, cast

import pytest

from src.discord_bot import announcer
from src.discord_bot.channels import ResultsChannels
from src.games.models import Game
from src.games.registry import GAMES_BY_NAME
from src.store import guilds, results
from tests.unit import fake_discord

ROLE = fake_discord.role("Wordle")


def _save(game: str = "wordle") -> None:
    guilds.register("1", "10")
    guilds.register("1", "20")
    results.save(
        results.NewResult(
            game=game,
            discord_id="1",
            puzzle_id="p",
            game_day=date(2026, 10, 8),
            data={"won": True, "score": 3},
            trigger="t",
        )
    )


def _channels() -> dict[int, Any]:
    return {i: fake_discord.channel(fake_discord.guild(i, ROLE)) for i in (10, 20, 30)}


def _announce(channels: dict[int, Any]) -> list[int]:
    """Run one poll; returns how many messages each channel has been sent."""
    asyncio.run(announcer.announce_pending_results(cast(ResultsChannels, channels)))
    return [channel.send.await_count for channel in channels.values()]


def test_posts_once_in_each_of_the_players_servers() -> None:
    _save()
    channels = _channels()
    assert _announce(channels) == [1, 1, 0]
    assert _announce(channels) == [1, 1, 0]
    assert results.unannounced() == []


def test_a_failed_post_is_retried_without_repeating_the_rest() -> None:
    _save()
    channels = _channels()
    channels[10].send.side_effect = fake_discord.forbidden()
    assert _announce(channels) == [1, 1, 0]
    assert len(results.unannounced()) == 1
    channels[10].send.side_effect = None
    assert _announce(channels) == [2, 1, 0]
    assert results.unannounced() == []


def test_old_results_and_those_of_removed_games_are_dropped(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _save("a-game-since-removed")
    assert _announce(_channels()) == [0, 0, 0]
    assert results.unannounced() == []

    monkeypatch.setattr(announcer, "MAX_ANNOUNCE_AGE", timedelta(seconds=-1))
    _save()
    assert _announce(_channels()) == [0, 0, 0]
    assert results.unannounced() == []


def test_pings_the_games_role_but_never_the_player() -> None:
    _save()
    channels = _channels()
    _announce(channels)
    [text] = channels[10].send.await_args.args
    assert "<@1>" in text and ROLE.mention in text
    mentions = channels[10].send.await_args.kwargs["allowed_mentions"]
    assert (mentions.everyone, mentions.users, mentions.roles) == (False, False, [ROLE])


def test_pings_nobody_without_a_role() -> None:
    _save()
    channels = _channels()
    channels[10].guild.roles.clear()
    channels[10].guild.create_role.side_effect = fake_discord.forbidden()
    _announce(channels)
    assert "**Wordle**" in channels[10].send.await_args.args[0]
    mentions = channels[10].send.await_args.kwargs["allowed_mentions"]
    assert mentions.to_dict() == {"parse": []}


def test_the_ping_is_added_to_a_message_without_the_title(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    game = Game.model_validate(
        {
            "name": "wordle",
            "title": "Wordle",
            "origin": "https://example.com",
            "announcement_template": "{{ 'x' * 3000 }}",
        }
    )
    monkeypatch.setitem(GAMES_BY_NAME, "wordle", game)
    _save()
    channels = _channels()
    _announce(channels)
    [text] = channels[10].send.await_args.args
    assert text.endswith(f"\n-# {ROLE.mention}")
    assert len(text) <= 2000
