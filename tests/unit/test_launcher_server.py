import http.client
import json
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path
from typing import Any

from src.store import guilds, hidden_games, players, results


def _get(url: str) -> tuple[int, Any]:
    try:
        with urllib.request.urlopen(url) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as e:
        return e.code, json.load(e)


def _post(url: str, body: object) -> tuple[int, Any]:
    request = urllib.request.Request(
        url, json.dumps(body).encode(), {"Content-Type": "application/json"}
    )
    try:
        with urllib.request.urlopen(request) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as e:
        return e.code, json.load(e)


def test_results_api(launcher: str) -> None:
    results.save(
        results.NewResult(
            game="wordle",
            discord_id="7",
            puzzle_id="p",
            game_day=date(2026, 10, 8),
            data={"won": True},
            trigger="t",
        )
    )
    token = players.token_for("8")
    guilds.register("7", "g")
    guilds.register("8", "g")
    guilds.register("9", "h")
    assert _get(f"{launcher}/api/results?day=2026-10-08&token={token}") == (200, [])
    assert _get(f"{launcher}/api/results?day=2026-10-08&token={token}&guild=h") == (
        200,
        [],
    )
    status, body = _get(f"{launcher}/api/results?day=2026-10-08&token={token}&guild=g")
    assert status == 200
    [row] = body
    assert row["game"] == "wordle"
    assert row["discord_id"] == "7"
    assert row["announcement"].startswith(":jack_o_lantern:")
    assert _get(f"{launcher}/api/results?day=2026-10-09&token={token}&guild=g") == (
        200,
        [],
    )
    [row] = _get(f"{launcher}/api/results?day=2026-10-08&token={token}&guild=all")[1]
    assert row["in_primary"] is True
    assert "in_primary" not in body[0]
    guilds.set_primary("8", "h")
    [row] = _get(f"{launcher}/api/results?day=2026-10-08&token={token}&guild=all")[1]
    assert row["in_primary"] is False
    assert _get(f"{launcher}/api/results?day=2026-10-08")[0] == 401
    assert _get(f"{launcher}/api/results?day=2026-10-08&token=x")[0] == 401


def test_streaks_api(launcher: str) -> None:
    token = players.token_for("7")
    assert _get(f"{launcher}/api/streaks?token={token}") == (200, {"streaks": {}})
    for day in (8, 9):
        results.save(
            results.NewResult(
                game="wordle",
                discord_id="7",
                puzzle_id=str(day),
                game_day=date(2026, 10, day),
                data={},
                trigger="t",
            )
        )
    assert _get(f"{launcher}/api/streaks?token={token}") == (
        200,
        {"streaks": {"wordle": {"days": 2, "last_day": "2026-10-09"}}},
    )
    [row] = _get(f"{launcher}/api/results?day=2026-10-09&token={token}")[1]
    assert row["streak"] == 2
    assert ":fire: 2" in row["announcement"].splitlines()[0]
    assert _get(f"{launcher}/api/streaks?token=x")[0] == 401


def test_me_api(launcher: str) -> None:
    old = players.token_for("7")
    players.reset_token("7")
    token = players.token_for("7")
    assert _get(f"{launcher}/api/me?token={token}") == (
        200,
        {"discord_id": "7", "guilds": [], "primary_guild": None},
    )
    guilds.register("7", "g1")
    guilds.register("7", "g2")
    guilds.save_name("g2", "Two")
    assert _get(f"{launcher}/api/me?token={token}") == (
        200,
        {
            "discord_id": "7",
            "guilds": [{"id": "g1", "name": None}, {"id": "g2", "name": "Two"}],
            "primary_guild": "g1",
        },
    )
    assert _get(f"{launcher}/api/me?token={old}")[0] == 401
    assert _get(f"{launcher}/api/me")[0] == 401


def test_subscriptions_api(launcher: str) -> None:
    token = players.token_for("7")
    assert _get(f"{launcher}/api/subscriptions?token=x")[0] == 401
    assert _post(f"{launcher}/api/subscriptions", {"token": token})[0] == 400
    sub = {"token": token, "game": "wordle", "subscribed": True}
    assert _post(f"{launcher}/api/subscriptions", {**sub, "subscribed": 1})[0] == 400
    assert _post(f"{launcher}/api/subscriptions", {**sub, "token": "x"})[0] == 401
    assert _post(f"{launcher}/api/subscriptions", sub) == (200, {"ok": True})
    assert _get(f"{launcher}/api/subscriptions?token={token}") == (
        200,
        {"games": ["wordle"]},
    )


def test_hidden_api(launcher: str) -> None:
    token = players.token_for("7")
    hide = {"token": token, "game": "wordle", "level": "all"}
    assert _get(f"{launcher}/api/hidden?token={token}") == (200, {"games": {}})
    assert _post(f"{launcher}/api/hidden", {**hide, "game": "nope"})[0] == 400
    assert _post(f"{launcher}/api/hidden", {**hide, "level": "some"})[0] == 400
    assert _post(f"{launcher}/api/hidden", {**hide, "token": "x"})[0] == 401
    assert _post(f"{launcher}/api/hidden", hide) == (200, {"ok": True})
    assert hidden_games.levels("7") == {"wordle": "all"}
    assert _get(f"{launcher}/api/hidden?token={token}") == (
        200,
        {"games": {"wordle": "all"}},
    )
    assert hidden_games.levels("8") == {}


def test_unknown_post_is_404(launcher: str) -> None:
    assert _post(f"{launcher}/api/nope", {})[0] == 404


def _get_page(url: str, cookie: str | None = None) -> tuple[int, str, str | None]:
    """Status, body and Set-Cookie of a page."""
    request = urllib.request.Request(url, headers={"Cookie": cookie} if cookie else {})
    try:
        with urllib.request.urlopen(request) as response:
            return (
                response.status,
                response.read().decode(),
                response.headers["Set-Cookie"],
            )
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(), e.headers["Set-Cookie"]


def test_serves_the_page_for_a_token_from_the_link(launcher: str) -> None:
    token = players.token_for("7")
    status, page, cookie = _get_page(f"{launcher}/?token={token}")
    assert status == 200
    assert "<title>index</title>" in page
    assert '"wordle"' in page
    assert f'<meta name="dgb-token" content="{token}">' in page
    assert cookie is not None and cookie.startswith(f"dgb_token={token};")
    assert "HttpOnly" in cookie


def test_serves_the_page_for_a_token_from_the_cookie(launcher: str) -> None:
    token = players.token_for("7")
    status, page, cookie = _get_page(f"{launcher}/", f"dgb_token={token}")
    assert status == 200
    assert '"wordle"' in page
    assert cookie is None


def test_withholds_the_page_without_a_token(launcher: str) -> None:
    status, page, cookie = _get_page(f"{launcher}/")
    assert status == 401
    assert "Get your link first" in page
    assert "dgb-boot" not in page
    assert cookie is None
    assert _get_page(f"{launcher}/index.html")[0] == 401
    # Nor is it among the files anyone gets.
    assert _get_page(f"{launcher}/stats.html")[0] == 404
    assert _get(f"{launcher}/locked.html")[0] == 404


def test_withholds_the_page_for_a_reset_token(launcher: str) -> None:
    old = players.token_for("7")
    players.reset_token("7")
    status, page, _ = _get_page(f"{launcher}/?token={old}")
    assert status == 401
    assert "Your link has expired" in page
    assert "dgb-boot" not in page
    status, page, cookie = _get_page(f"{launcher}/", f"dgb_token={old}")
    assert status == 401
    assert "Your link has expired" in page
    assert cookie is not None and "Max-Age=0" in cookie


def test_serves_the_pages_files_to_anyone(launcher: str) -> None:
    chunk = "/_app/immutable/start.abc.js"
    for path, content_type, cache in (
        (
            chunk,
            "text/javascript; charset=utf-8",
            "public, max-age=31536000, immutable",
        ),
        ("/favicon.png", "image/png", "no-store"),
    ):
        with urllib.request.urlopen(launcher + path) as response:
            assert response.headers["Content-Type"] == content_type
            assert response.headers["Cache-Control"] == cache


def test_serves_only_the_pages_files(launcher: str, frontend_build: Path) -> None:
    (frontend_build.parent / "secret.txt").write_text("secret")
    host, port = launcher.removeprefix("http://").split(":")
    for path in (
        "/_app/immutable/gone.js",
        "/../secret.txt",
        "/_app/../../secret.txt",
        "/%2e%2e/secret.txt",
    ):
        # urllib would tidy the path first.
        connection = http.client.HTTPConnection(host, int(port))
        connection.request("GET", path)
        assert connection.getresponse().status == 404
        connection.close()
