# Daily Games Bot

Play daily web games (Wordle, Fermi, Minute Cryptic, Krillion, Cross with
Friends...) through a
local proxy that captures your result, and have a Discord bot post everyone's
scores.

![Logo](frontend/static/favicon.png)

## Commands

- `/play`
    - Get a personal link to register with a server
- `/primary`
    - Set the current server as your primary
- `/announcement` (admin channel only)
    - Post a message as the bot in every server's results channel

## Features

- A simple portal to see what games you've played today
- Automatic posting of your scores in discord
- Opt-in to getting notified when others complete a game
- See everyone's scores ranked
- History of scores for immortal bragging rights
- Stats pages for your group, each player and each game, comparing whoever you
  pick
- Join on multiple servers
- Co-op games (Cross with Friends): a link to join is posted when someone
  starts one, in the servers they pick before playing, and everyone in it
  is ranked by squares filled
- Free and Open Source so anyone can add new games

## Adding games

Games live in `games/<name>/`, one directory each. The easiest way to add one
is the [Claude Code](https://claude.com/claude-code) `/add-game` skill:

```bash
/add-game https://example.com/daily-puzzle
```

It sets up the game's config, opens it in a browser through the proxy, and
asks you to play a round or two. From what the page does, it works out how to
detect a finished game, which result fields to capture, and what the Discord
announcement should say, then checks it all end to end. Once it works, open a
pull request.

## Setup

```sh
uv sync
(cd frontend && npm ci && npm run build)   # the website; needs Node 22.17 or later
cp .env.example .env   # and fill it in
uv run python3 -m src
```

Or with Docker, which needs neither uv nor Node: `docker compose up --build`. To deploy it behind a
Cloudflare Tunnel, see [SETUP.md](SETUP.md).

## Upgrading

Stop the bot, get the new version, build the website again if you don't use
Docker (as in Setup) and start it. It upgrades its database
by itself, after copying it to `results.before-<version>.db` in the same folder
(`data/`). To go back to the old version, put that copy back as `results.db`.

A database last used before November 2026 may be too old, in which case the
bot says so and doesn't start.

## Admins

- Run `uv run python3 -m src.store reset-token <discord id>` to reset someone's token
- Use `DISCORD_ADMIN_CHANNEL_ID` and the `ghcr.io/<repo>-with-tests` image to test and get a report for degradation of any games
- Run `/announcement` in that channel to tell every server about downtime or new features. Anyone who can use commands there can run it, so keep the channel private
