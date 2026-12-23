"""The stats pages' maths (src/stats/measure.py) and what goes into it."""

from datetime import UTC, date, datetime
from typing import Any

from src.games.models import Game
from src.games.registry import GAMES_BY_NAME
from src.stats import view
from src.stats.game import game_page
from src.stats.load import detail
from src.stats.measure import Measure, Result, Rule, round_half_up
from src.store.results import PlayerResult

RULES = {"low": Rule(), "high": Rule(higher_score_wins=True, own_time=True)}


def _result(
    player: str,
    score: float | None,
    game: str = "low",
    day: int = 0,
    puzzle: str | None = None,
    lost: bool = False,
    time: float | None = None,
    captured_at: str = "",
) -> Result:
    return Result(game, player, puzzle or str(day), day, score, lost, time, captured_at)


def _measure(results: list[Result], days: int = 1) -> Measure:
    players = sorted({r.player for r in results})
    return Measure(results, RULES, players, days)


def _places(m: Measure) -> dict[str, tuple[int, int, int, int]]:
    """Each player's (place, beat, tied, fell)."""
    return {r.player: (r.place, r.beat, r.tied, r.fell) for r in m.results}


def test_a_tie_is_the_same_score_and_time_only_places_it() -> None:
    m = _measure(
        [
            _result("slow", 3, time=90),
            _result("fast", 3, time=30),
            _result("worse", 4, time=1),
        ]
    )
    assert _places(m) == {
        "fast": (1, 1, 1, 0),
        "slow": (2, 1, 1, 0),
        "worse": (3, 0, 0, 2),
    }


def test_equal_times_are_placed_by_who_finished_first() -> None:
    m = _measure(
        [
            _result("second", 3, time=30, captured_at="2026-01-01T11:00"),
            _result("first", 3, time=30, captured_at="2026-01-01T10:00"),
        ]
    )
    assert _places(m)["first"][0] == 1


def test_losses_rank_by_score_like_the_scoreboard() -> None:
    m = _measure(
        [
            _result("won", -9, game="high"),
            _result("close", -1, game="high", lost=True),
            _result("far", -4, game="high", lost=True),
            _result("unscored", None, game="high", lost=True),
        ]
    )
    assert _places(m) == {
        "won": (1, 3, 0, 0),
        "close": (2, 2, 0, 1),
        "far": (3, 1, 0, 2),
        "unscored": (4, 0, 0, 3),
    }


def test_rivals_beaten_counts_a_tie_as_half_and_rounds_like_javascript() -> None:
    assert round_half_up(2.5) == 3
    m = _measure([_result("a", 1), _result("b", 1), _result("c", 2)])
    assert m.tally(m.of(None, "a")).share == 75


def test_ranking_needs_enough_meetings_and_shared_puzzles() -> None:
    results = [_result(p, i, day=d) for d in range(3) for i, p in enumerate("ab")]
    results.append(_result("c", 0, day=0))
    standings = _measure(results, days=3).standings(need=2)
    assert [(r.player, r.rank) for r in standings.rows] == [
        ("a", 1),
        ("b", 2),
        ("c", None),
    ]


def test_a_puzzle_over_two_days_rates_both_sides_at_once() -> None:
    m = _measure(
        [_result("a", 1, day=0, puzzle="p"), _result("b", 2, day=1, puzzle="p")],
        days=2,
    )
    assert m.elo() == {"a": [1010, 1010], "b": [990, 990]}


def test_streaks() -> None:
    days = [_result("a", 1, day=d) for d in (0, 1, 2, 4, 5)]
    m = _measure(days, days=8)
    s = m.streaks(m.of(None, "a"), today=6)
    assert (s.now, s.longest, s.end) == (2, 3, 2)
    # Yesterday's keeps it going; the day before's doesn't.
    assert m.streaks(m.of(None, "a"), today=7).now == 0
    # A result can be filed ahead of today.
    assert m.streaks(m.of(None, "a"), today=4).now == 2


def test_fastest_ignores_those_who_knew_the_answer_and_untimed_games() -> None:
    times = [("a", 9, 100), ("b", 5, 2), ("c", 4, 60), ("d", 3, 100)]
    for game, expected in (("high", "c"), ("low", None)):
        m = _measure([_result(p, s, game=game, time=t) for p, s, t in times])
        fastest = [r["player"] for r in m.records(game) if r["what"] == "Fastest"]
        assert fastest == ([expected] if expected else [])


def _labels(name: str, data: dict[str, Any]) -> list[str]:
    game = GAMES_BY_NAME[name]
    assert game.stats.split
    return [game.stats.split.parts[i].label for i in detail(game, data)]


def test_detail_keeps_only_what_is_counted() -> None:
    answers = {"tiers": ["rare", "tooclever"], "answers": ["secret"]}
    assert _labels("krillion", answers) == ["Rare", "Deep cut or rarer"]
    rounds = {"games": [{"name": "Queens", "flawless": True, "time": "0:03"}]}
    assert detail(GAMES_BY_NAME["gauntle"], rounds) == [("Queens", True)]
    rows = [":arrow_down::red_square:", ":white_check_mark:"]
    assert _labels("costcodle", {"rows": rows}) == ["Too high"]
    mixed = ":blue_square::green_square::green_square::green_square:"
    rows = [mixed, ":green_square:" * 4, ":blue_square:" * 4]
    assert _labels("connections", {"rows": rows}) == ["Green"]
    assert detail(GAMES_BY_NAME["wordle"], {"rows": rows}) == []
    assert detail(GAMES_BY_NAME["gauntle"], {"games": "nonsense"}) == []


def _stored(player: str, day: date, score: int) -> PlayerResult:
    return PlayerResult(
        "g", player, str(day), day, {"score": score}, datetime(2026, 1, 1, tzinfo=UTC)
    )


def test_a_game_page_with_one_player_and_one_nobody_picked_played() -> None:
    game = Game.model_validate({"name": "g", "origin": "https://example.com"})
    now = datetime(2026, 1, 3, 12, tzinfo=UTC)

    def page(viewer: str, picked: set[str]) -> dict[str, object]:
        v = view.build(
            [_stored("a", date(2026, 1, 1), 2)],
            {"g": game},
            viewer,
            picked,
            {},
            now,
        )
        return game_page(v, "g", None)

    assert page("b", {"b"})["empty"] is True
    alone = page("a", {"a"})
    assert alone["subject"] == "a"
    assert alone["compare"] == []
    # The viewer hasn't played it: the charts follow whoever has.
    assert page("b", {"a", "b"})["subject"] == "a"
