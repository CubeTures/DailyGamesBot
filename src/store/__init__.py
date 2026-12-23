"""The database shared by the proxy, the launcher and the Discord bot.

They run in different processes (the proxy inside mitmdump), so they
coordinate through these tables rather than by calling each other: the proxy
saves results unannounced and marks the player's name stale, the launcher
saves role subscriptions unsynced, and the bot polls for both, acts on them
in Discord and marks them done. The bot also records which servers each
player has registered with (guilds.py) and their names, which the launcher
reads for its server picker.

models.py has the tables, as SQLAlchemy models. The modules named after what
they store are the rest of the app's way in: they take and return plain values
and dataclasses, never models. migrate.py brings the database up to date with
the models (Alembic, migrations/), and sqlite.py holds all that's particular
to SQLite.
"""
