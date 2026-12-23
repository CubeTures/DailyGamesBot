"""The JSON API of the launcher and stats pages, one function per route.

Players are identified by the token from their /play link, which the store
maps to their Discord ID (see store/players.py). A GET takes it as a parameter,
a POST in its body.
"""

from collections.abc import Callable

from src.launcher.api import scoreboard, settings, stats
from src.launcher.api.common import ApiError, Reply

GET_ROUTES: dict[str, Callable[[dict[str, str]], Reply]] = {
    "/api/me": scoreboard.get_me,
    "/api/results": scoreboard.get_results,
    "/api/streaks": scoreboard.get_streaks,
    "/api/subscriptions": settings.get_subscriptions,
    "/api/hidden": settings.get_hidden,
    "/api/invites": settings.get_invites,
    "/api/stats/people": stats.get_people,
    "/api/stats/group": stats.get_group,
    "/api/stats/player": stats.get_player,
    "/api/stats/game": stats.get_game,
}
POST_ROUTES: dict[str, Callable[[bytes], Reply]] = {
    "/api/subscriptions": settings.post_subscription,
    "/api/hidden": settings.post_hidden,
    "/api/invites": settings.post_invites,
}


def answer[T](route: Callable[[T], Reply], request: T) -> Reply:
    try:
        return route(request)
    except ApiError as e:
        return e.reply
