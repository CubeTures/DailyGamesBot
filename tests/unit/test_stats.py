"""The stats pages' maths (src/stats/)."""

import random
from datetime import UTC, date, datetime
from typing import Any, cast

from src.games.models import Game
from src.games.registry import GAMES_BY_NAME
from src.stats import elo, panel, view
from src.stats.awards import awards
from src.stats.game import game_page
from src.stats.measure import Measure
from src.stats.model import Result, Rule, round_half_up
from src.stats.records import records
from src.stats.standings import NEED_IN_GAME, near, standings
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
    table = standings(_measure(results, days=3), need=2)
    assert [(r.player, r.rank) for r in table.rows] == [
        ("a", 1),
        ("b", 2),
        ("c", None),
    ]


def test_a_puzzle_over_two_days_rates_both_sides_at_once() -> None:
    m = _measure(
        [_result("a", 1, day=0, puzzle="p"), _result("b", 2, day=1, puzzle="p")],
        days=2,
    )
    assert elo.rate(m) == {"a": [1010, 1010], "b": [990, 990]}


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
        fastest = [r["player"] for r in records(m, game) if r["kind"] == "fastest"]
        assert fastest == ([expected] if expected else [])


def test_the_champion_record_is_who_tops_the_standings() -> None:
    # Six meetings each: enough for the standings.
    results = [_result(p, i, day=d) for d in range(3) for i, p in enumerate("abc")]
    m = _measure(results, days=3)
    top = standings(m, NEED_IN_GAME, "low").ranked[0]
    [champion] = [r for r in records(m, "low") if r["kind"] == "champion"]
    assert (champion["player"], champion["value"]) == (top.player, {"share": top.value})


def test_a_long_table_shows_the_top_and_those_around_the_player() -> None:
    players = "abcdefgh"
    days = range(3)
    results = [_result(p, i, day=d) for d in days for i, p in enumerate(players)]
    rows = standings(_measure(results, days=3), need=1).rows

    def shown(top: int, player: str) -> str:
        flags = near(rows, top, player)
        return "".join(r.player for r, show in zip(rows, flags, strict=True) if show)

    assert shown(3, "f") == "abcefg"
    assert shown(3, "h") == "abcgh"
    assert shown(3, "a") == "abc"
    assert shown(6, "a") == players


def test_the_biggest_upset_is_found_without_comparing_every_pair() -> None:
    pick = random.Random(1)
    # The later a player's letter, the worse they usually do.
    results = [
        _result(p, pick.randint(0, 4) + i // 2, day=d)
        for d in range(40)
        for i, p in enumerate("abcdefgh")
        if pick.random() < 0.8
    ]
    m = _measure(results, days=40)
    ratings = elo.rate(m)
    span = view.Span(start=0, end=39, days=None)
    [upset] = [a for a in awards(m, span, ratings) if a["kind"] == "upset"]

    def rated(player: str, day: int) -> int:
        return ratings[player][day - 1] or 0

    gaps = [
        rated(loser.player, puzzle.day) - rated(winner.player, puzzle.day)
        for puzzle in m.puzzles
        if puzzle.day >= 14
        for winner in puzzle.results
        for loser in puzzle.results
        if m.level(winner) < m.level(loser)
        and ratings[winner.player][puzzle.day - 1] is not None
        and ratings[loser.player][puzzle.day - 1] is not None
    ]
    day = upset["result"]["day"]
    assert rated(upset["other"]["player"], day) - rated(upset["player"], day) == max(
        gaps
    )


def _award(kind: str, m: Measure, start: int = 0) -> dict[str, Any] | None:
    span = view.Span(start=start, end=m.last, days=m.days - start)
    return next((a for a in awards(m, span, elo.rate(m)) if a["kind"] == kind), None)


def test_most_improved_is_against_ones_own_earlier_results() -> None:
    # Player a gets better in the second half, b was always the best.
    results = [_result("a", 9 if d < 10 else 2, day=d) for d in range(20)]
    results += [_result("b", 1, day=d) for d in range(20)]
    improved = _award("improved", _measure(results, days=20), start=10)
    assert improved is not None and improved["player"] == "a"
    # Too few results before to say.
    assert _award("improved", _measure(results, days=20), start=5) is None


def test_photo_finish_is_the_closest_tie_in_a_game_that_times_itself() -> None:
    def times(game: str, day: int, first: float, second: float) -> list[Result]:
        return [
            _result("a", 5, game=game, day=day, time=first),
            _result("b", 5, game=game, day=day, time=second),
        ]

    close = times("high", 0, 60, 70) + times("high", 1, 63, 60)
    photo = _award("photo", _measure(close + times("low", 2, 60, 61), days=3))
    assert photo is not None
    assert (photo["day"], photo["player"], photo["other"]) == (1, "b", "a")
    assert photo["seconds"] == 3
    # Not when it's won on score, or by too long.
    apart = [_result("a", 6, game="high", time=60), _result("b", 5, "high", time=61)]
    assert _award("photo", _measure(apart)) is None
    assert _award("photo", _measure(times("high", 0, 60, 76))) is None


def test_all_rounder_and_fullest_puzzle_need_three() -> None:
    results = [_result("a", 1, game=g) for g in ("low", "high")]
    results += [_result("b", 2, day=d) for d in range(2)]
    assert _award("allrounder", _measure(results, days=2)) is None
    results = [_result(r.player, r.score, r.game, r.day) for r in results]
    results += [_result("a", 1, game="third"), _result("c", 3)]
    m = _measure(results, days=2)
    assert _award("allrounder", m) == {"kind": "allrounder", "player": "a", "games": 3}
    fullest = _award("fullest", m)
    assert fullest is not None
    assert (fullest["game"], fullest["day"]) == ("low", 0)
    assert (fullest["players"], fullest["winner"]) == (3, "a")


def _labels(name: str, data: dict[str, Any]) -> list[str]:
    game = GAMES_BY_NAME[name]
    assert game.stats.split
    parts = game.stats.split.parts
    return [parts[i].label for i in cast(list[int], panel.read(game, data))]


def test_detail_keeps_only_what_is_counted() -> None:
    answers = {"tiers": ["rare", "tooclever"], "answers": ["secret"]}
    assert _labels("krillion", answers) == ["Rare", "Deep cut or rarer"]
    rounds = {"games": [{"name": "Queens", "flawless": True, "time": "0:03"}]}
    assert panel.read(GAMES_BY_NAME["gauntle"], rounds) == [("Queens", True)]
    rows = [":arrow_down::red_square:", ":white_check_mark:"]
    assert _labels("costcodle", {"rows": rows}) == ["Too high"]
    mixed = ":blue_square::green_square::green_square::green_square:"
    rows = [mixed, ":green_square:" * 4, ":blue_square:" * 4]
    assert _labels("connections", {"rows": rows}) == ["Green"]
    assert panel.read(GAMES_BY_NAME["wordle"], {"rows": rows}) == []
    assert panel.read(GAMES_BY_NAME["gauntle"], {"games": "nonsense"}) == []


def _panel(name: str, mine: dict[str, Any], rest: dict[str, Any]) -> dict[str, Any]:
    game = GAMES_BY_NAME[name]
    sides = [_result("a", 1), _result("b", 1)]
    for result, data in zip(sides, (mine, rest), strict=True):
        result.detail = panel.read(game, data)
    return panel.compare(game, sides[:1], sides[1:]) or {}


def test_panels_compare_a_player_with_everyone_else() -> None:
    split = _panel("krillion", {"tiers": ["rare"]}, {"tiers": ["rare", "tooclever"]})
    assert (split["kind"], split["results"]) == ("split", 1)
    assert [round(share) for share in split["mine"] if share] == [100]
    assert [round(share) for share in split["rest"] if share] == [50, 50]

    def games(**flawless: bool) -> dict[str, Any]:
        return {"games": [{"name": n, "flawless": ok} for n, ok in flawless.items()]}

    rounds = _panel(
        "gauntle", games(Zip=False, Tango=True), games(Zip=True, Tango=True)
    )
    assert (rounds["kind"], rounds["results"]) == ("rounds", 1)
    # Best against everyone else first.
    assert rounds["rounds"] == [
        {"name": "Tango", "me": 100, "all": 100},
        {"name": "Zip", "me": 0, "all": 100},
    ]
    assert _panel("krillion", {"tiers": ["rare"]}, {}) == {}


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
