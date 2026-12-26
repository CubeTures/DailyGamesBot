from datetime import UTC, date, datetime, timedelta, timezone

import pytest
from sqlalchemy.dialects import sqlite
from sqlalchemy.exc import IntegrityError

from src.store import guilds, hidden_games, players, results, subscriptions
from src.store.types import UtcDateTime


def _result(puzzle_id: str = "p1", discord_id: str = "1") -> results.NewResult:
    return results.NewResult(
        game="wordle",
        discord_id=discord_id,
        puzzle_id=puzzle_id,
        game_day=date(2026, 10, 8),
        data={"score": 3},
        trigger="t",
    )


def test_save_keeps_first_capture_and_marks_name_stale() -> None:
    assert results.save(_result())
    assert not results.save(_result())
    assert players.stale_name_ids() == ["1"]
    players.set_name("1", "alice")
    assert players.stale_name_ids() == []
    [stored] = results.on_day(date(2026, 10, 8), "1", None)
    assert stored.player_name == "alice"
    assert results.on_day(date(2026, 10, 9), "1", None) == []


def _played(game: str, day: int, discord_id: str = "1") -> None:
    results.save(
        results.NewResult(
            game=game,
            discord_id=discord_id,
            puzzle_id=f"{game}-{day}",
            game_day=date(2026, 10, day),
            data={},
            trigger="t",
        )
    )


def test_streaks_count_game_days_in_a_row() -> None:
    for day in (1, 3, 4, 5):
        _played("wordle", day)
    _played("wordle", 4, discord_id="2")
    _played("chess", 2)
    by_day = {
        r.game_day.day: r.streak
        for r in results.unannounced()
        if r.game == "wordle" and r.discord_id == "1"
    }
    assert by_day == {1: 1, 3: 1, 4: 2, 5: 3}
    assert results.streaks("1") == {
        "wordle": results.Streak(3, date(2026, 10, 5)),
        "chess": results.Streak(1, date(2026, 10, 2)),
    }
    assert results.streaks("2") == {"wordle": results.Streak(1, date(2026, 10, 4))}
    assert results.streaks("3") == {}


def test_announcing() -> None:
    results.save(_result("a"))
    results.save(_result("b"))
    first, second = results.unannounced()
    results.mark_announced(first.id)
    assert [r.id for r in results.unannounced()] == [second.id]


def test_announcing_per_server() -> None:
    results.save(_result())
    [result] = results.unannounced()
    assert results.announced_in(result.id) == set()
    guilds.save_name("g1", "Server one")
    results.mark_announced_in(result.id, "g1")
    results.mark_announced_in(result.id, "g1")
    assert results.announced_in(result.id) == {"g1"}


def test_first_server_is_primary_until_changed() -> None:
    assert guilds.primary("1") is None
    assert guilds.register("1", "g1")
    assert not guilds.register("1", "g1")
    assert guilds.register("1", "g2")
    assert guilds.primary("1") == "g1"
    guilds.set_primary("1", "g3")
    assert guilds.primary("1") == "g3"
    guilds.save_name("g1", "Old name")
    guilds.save_name("g1", "Server one")
    assert guilds.of_player("1") == [
        guilds.PlayerGuild("g1", "Server one"),
        guilds.PlayerGuild("g2", None),
        guilds.PlayerGuild("g3", None),
    ]
    assert guilds.is_registered("1", "g2")
    assert not guilds.is_registered("2", "g2")


def test_scoreboard_shows_only_a_shared_servers_players() -> None:
    day = date(2026, 10, 8)
    for discord_id in ("me", "friend", "stranger", "outsider"):
        results.save(_result(discord_id=discord_id))
    guilds.register("me", "g1")
    guilds.register("friend", "g1")
    guilds.register("stranger", "g2")
    guilds.register("outsider", "g2")

    def players_shown(viewer: str, guild_id: str | None) -> set[str]:
        return {r.discord_id for r in results.on_day(day, viewer, guild_id)}

    assert players_shown("me", "g1") == {"me", "friend"}
    assert players_shown("me", None) == {"me"}
    # Not registered there, so only their own results.
    assert players_shown("me", "g2") == {"me"}
    assert players_shown("stranger", "g2") == {"stranger", "outsider"}
    assert players_shown("me", results.ALL_GUILDS) == {"me", "friend"}
    guilds.register("me", "g2")
    assert players_shown("me", results.ALL_GUILDS) == {
        "me",
        "friend",
        "stranger",
        "outsider",
    }
    assert players_shown("friend", results.ALL_GUILDS) == {"me", "friend"}


def test_players() -> None:
    assert players.add("1")
    assert not players.add("1")
    players.set_name("1", None)
    assert players.all_ids() == ["1"]


def test_tokens_last_until_reset() -> None:
    assert players.add("1")
    token = players.token_for("1")
    assert players.token_for("1") == token
    assert players.discord_id_for(token) == "1"
    assert players.reset_token("1")
    assert not players.reset_token("1")
    assert players.discord_id_for(token) is None
    new = players.token_for("1")
    assert new != token
    assert players.discord_id_for(new) == "1"
    assert players.discord_id_for("") is None
    assert players.token_for("2") != new
    assert players.all_ids() == ["1", "2"]


def test_subscriptions_sync_only_the_latest_choice() -> None:
    players.add("1")
    on = subscriptions.Subscription("1", "wordle", True)
    subscriptions.save(on)
    assert subscriptions.subscribed_games("1") == ["wordle"]
    assert subscriptions.unsynced() == [on]
    subscriptions.save(subscriptions.Subscription("1", "wordle", False))
    subscriptions.mark_synced(on)  # stale: the player changed it since
    assert subscriptions.unsynced() == [
        subscriptions.Subscription("1", "wordle", False)
    ]
    assert subscriptions.subscribed_games("1") == []


def test_hidden_games_are_per_player() -> None:
    players.add("1")
    hidden_games.set_level("1", "wordle", "card")
    hidden_games.set_level("1", "wordle", "all")
    hidden_games.set_level("1", "connections", "card")
    assert hidden_games.levels("1") == {"wordle": "all", "connections": "card"}
    assert hidden_games.levels("2") == {}
    hidden_games.set_level("1", "wordle", "shown")
    assert hidden_games.levels("1") == {"connections": "card"}


def test_rows_must_refer_to_ones_that_exist() -> None:
    with pytest.raises(IntegrityError):
        hidden_games.set_level("nobody", "wordle", "card")
    results.save(_result())
    [result] = results.unannounced()
    with pytest.raises(IntegrityError):
        results.mark_announced_in(result.id, "no such server")


def test_times_need_a_timezone_and_come_back_in_utc() -> None:
    column, dialect = UtcDateTime(), sqlite.dialect()
    noon = datetime(2026, 1, 1, 12)
    with pytest.raises(ValueError, match="without a timezone"):
        column.process_bind_param(noon, dialect)
    eastern = noon.replace(tzinfo=timezone(timedelta(hours=-5)))
    stored = column.process_bind_param(eastern, dialect)
    assert stored is not None and stored.hour == 17
    # SQLite gives it back without its timezone.
    read = column.process_result_value(stored.replace(tzinfo=None), dialect)
    assert read is not None and read == eastern and read.tzinfo is UTC
