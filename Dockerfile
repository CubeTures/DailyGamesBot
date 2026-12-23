# The launcher and stats pages, as files.
FROM node:24-slim AS frontend

WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend ./
COPY src/games/game_day.js /app/src/games/
RUN npm run check && npm test && npm run build

FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim

WORKDIR /app

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PYTHONUNBUFFERED=1

COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project

COPY . .
COPY --from=frontend /app/frontend/build frontend/build
RUN uv sync --locked --no-dev

EXPOSE 8080

CMD ["uv", "run", "--no-sync", "python3", "-m", "src"]
