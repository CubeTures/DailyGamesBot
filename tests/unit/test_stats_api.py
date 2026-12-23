"""The stats pages' API: who it compares, and who it never shows."""

import json
import urllib.error
import urllib.request
from datetime import date, timedelta
from typing import Any

from src.store import guilds, players, results

PAGES = [
    "people",
    "group?period=all",
    "group?period=week&by=elo&matrix=wordle",
    "player?id=me",
    "game?game=wordle",
]
# Someone who shares no server with the viewer.
STRANGER = "666"


def _get(url: str) -> tuple[int, Any]:
    try:
        with urllib.request.urlopen(url) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as e:
        return e.code, json.load(e)


def _seed() -> str:
    """The viewer "1" with "2" in their primary server "10", "3" in their
    other one, "20", and a stranger in "30"; returns the viewer's token."""
    for discord_id, guild in [("1", "10"), ("2", "10"), ("1", "20"), ("3", "20")]:
        guilds.register(discord_id, guild)
    guilds.register(STRANGER, "30")
    for offset in range(6):
        day = date.today() - timedelta(days=offset)
        for score, discord_id in enumerate(("1", "2", "3", STRANGER)):
            results.save(
                results.NewResult(
                    game="wordle",
                    discord_id=discord_id,
                    puzzle_id=str(day),
                    game_day=day,
                    data={"score": score + 1, "won": True, "time_secs": 60},
                    trigger="t",
                )
            )
    players.set_name(STRANGER, "stranger-name")
    return players.token_for("1")


def _url(launcher: str, token: str, page: str, extra: str = "") -> str:
    page = page.replace("id=me", "id=1")
    sep = "&" if "?" in page else "?"
    return f"{launcher}/api/stats/{page}{sep}token={token}&tz=Europe/Paris{extra}"


def _ranked(launcher: str, token: str, extra: str = "") -> set[str]:
    url = _url(launcher, token, "group?period=all", extra)
    status, body = _get(url)
    assert status == 200
    return {row["player"] for row in body["standings"]["rows"]}


def test_compares_the_primary_server_unless_told(launcher: str) -> None:
    token = _seed()
    assert _ranked(launcher, token) == {"1", "2"}
    assert _ranked(launcher, token, "&guilds=20") == {"1", "3"}
    assert _ranked(launcher, token, "&guilds=10,20") == {"1", "2", "3"}
    assert _ranked(launcher, token, "&people=3") == {"1", "3"}
    # The viewer alone is a pick, not the default.
    assert _ranked(launcher, token, "&people=1") == {"1"}


def test_never_shows_a_stranger(launcher: str) -> None:
    token = _seed()
    asked = f"&guilds=30&people={STRANGER}&versus={STRANGER}&matrix=wordle"
    for page in PAGES:
        for extra in ("", asked):
            status, body = _get(_url(launcher, token, page, extra))
            assert status == 200, page
            text = json.dumps(body)
            assert f'"{STRANGER}"' not in text, page
            assert "stranger-name" not in text, page
    unknown = _get(_url(launcher, token, "player?id=999"))
    assert unknown == (404, {"error": "no such player"})
    assert _get(_url(launcher, token, f"player?id={STRANGER}")) == unknown


def test_a_players_page_compares_them_even_unpicked(launcher: str) -> None:
    token = _seed()
    status, body = _get(_url(launcher, token, "player?id=3", "&people=1"))
    assert status == 200
    assert body["menu"] == ["1", "3"]
    assert body["against"]["won"] == 6
    # When someone plays is only for them.
    assert body["hours"] is None
    mine = _get(_url(launcher, token, "player?id=1"))[1]
    assert sum(mine["hours"]) == 6


def test_a_players_own_facts_do_not_depend_on_the_pick(launcher: str) -> None:
    token = _seed()

    def facts(extra: str) -> list[object]:
        body = _get(_url(launcher, token, "player?id=1", extra))[1]
        [row] = body["games"]
        own = [row[k] for k in ("played", "streak", "usual", "best", "form")]
        for result in [own[3], *own[4]]:
            del result["place"], result["field"]
        return [*own, body["finished"], body["hours"], body["longest"]]

    assert facts("&people=1") == facts("&guilds=10,20")


def test_a_player_and_a_game_with_nothing_to_show(launcher: str) -> None:
    token = _seed()
    guilds.register("4", "10")
    status, body = _get(_url(launcher, token, "player?id=4"))
    assert (status, body["empty"]) == (200, True)
    status, body = _get(_url(launcher, token, "game?game=connections"))
    assert (status, body["empty"]) == (200, True)
    assert _get(_url(launcher, token, "game?game=nope"))[0] == 404
    assert _get(_url(launcher, token, "game?game=crosswithfriends"))[0] == 404


def test_needs_a_working_token(launcher: str) -> None:
    _seed()
    for page in PAGES:
        assert _get(_url(launcher, "x", page))[0] == 401


def test_serves_the_stats_page_only_with_a_token(launcher: str) -> None:
    token = _seed()
    with urllib.request.urlopen(f"{launcher}/stats?token={token}") as response:
        page = response.read().decode()
        assert response.headers["Set-Cookie"].startswith(f"dgb_token={token};")
    assert f'<meta name="dgb-token" content="{token}">' in page
    assert "<title>stats</title>" in page
    try:
        urllib.request.urlopen(f"{launcher}/stats")
    except urllib.error.HTTPError as e:
        assert e.code == 401
        assert "/api/stats" not in e.read().decode()
    else:
        raise AssertionError("served without a token")


def test_counts_results_by_game(launcher: str) -> None:
    _seed()
    assert results.counts_by_game(["1", "2"]) == {"wordle": 12}
    assert results.counts_by_game([]) == {}
