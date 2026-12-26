import asyncio
from datetime import date
from types import SimpleNamespace
from typing import Any
from unittest.mock import AsyncMock

import pytest

from src.discord_bot.player_names import refresh_stale_names
from src.store import players, results
from tests.unit import fake_discord


def _finish_a_game() -> None:
    """A new result is what marks its player's name for a lookup."""
    results.save(
        results.NewResult("wordle", "1", "p", date(2026, 10, 8), {}, trigger="t")
    )


def _refresh(outcome: Any) -> AsyncMock:
    """Refresh names, with every lookup returning or raising `outcome`."""
    fetch_user = AsyncMock(side_effect=[outcome])
    client: Any = SimpleNamespace(fetch_user=fetch_user)
    asyncio.run(refresh_stale_names(client))
    return fetch_user


def test_saves_the_names_that_need_a_lookup() -> None:
    _finish_a_game()
    _refresh(SimpleNamespace(name="ann")).assert_awaited_once_with(1)
    assert players.names(["1"]) == {"1": "ann"}
    _refresh(SimpleNamespace(name="bob")).assert_not_awaited()


@pytest.mark.parametrize(
    ("error", "retried"),
    [(fake_discord.not_found(), False), (fake_discord.forbidden(), True)],
    ids=["deleted-account", "failed-lookup"],
)
def test_only_a_failed_lookup_is_retried(error: Exception, retried: bool) -> None:
    _finish_a_game()
    _refresh(error)
    assert players.stale_name_ids() == (["1"] if retried else [])
