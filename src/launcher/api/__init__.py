"""The JSON API of the launcher and stats pages, one function per route.

Players are identified by the token from their /play link, which the store
maps to their Discord ID (see store/players.py). A GET takes it as a parameter,
a POST in its body. Errors are answered as {"error": message} (see server.py).
"""

from fastapi import APIRouter

from src.launcher.api import scoreboard, settings, stats

router = APIRouter(prefix="/api")
router.include_router(scoreboard.router)
router.include_router(settings.router)
router.include_router(stats.router, prefix="/stats")
