FROM oven/bun:1 AS frontend-build

WORKDIR /app

COPY package.json bun.lock /app/
COPY frontend/package.json /app/frontend/

WORKDIR /app/frontend

RUN bun install

COPY ./frontend /app/frontend

ARG VITE_API_URL=

RUN bun run build


FROM python:3.14

ENV PYTHONUNBUFFERED=1

# Install uv
# Ref: https://docs.astral.sh/uv/guides/integration/docker/#installing-uv
COPY --from=ghcr.io/astral-sh/uv:0.9.26 /uv /uvx /bin/

# Compile bytecode
# Ref: https://docs.astral.sh/uv/guides/integration/docker/#compiling-bytecode
ENV UV_COMPILE_BYTECODE=1

# uv Cache
# Ref: https://docs.astral.sh/uv/guides/integration/docker/#caching
ENV UV_LINK_MODE=copy

# Keep dependency downloads resilient on slow or unstable VPS networks.
ENV UV_HTTP_TIMEOUT=300 \
    UV_HTTP_RETRIES=5 \
    UV_CONCURRENT_DOWNLOADS=4

# Optional PyPI-compatible mirror, e.g. https://pypi.org/simple
ARG UV_INDEX_URL=

WORKDIR /app/

# Place executables in the environment at the front of the path
# Ref: https://docs.astral.sh/uv/guides/integration/docker/#using-the-environment
ENV PATH="/app/.venv/bin:$PATH"

# Resolve a lock only when a checked-in lock is not available.
# The bind mount is read-only; the lock generated here stays in the image.
COPY pyproject.toml /app/pyproject.toml
COPY backend/pyproject.toml /app/backend/pyproject.toml
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=.,target=/source \
    if [ -z "${UV_INDEX_URL:-}" ]; then unset UV_INDEX_URL; fi && \
    if [ -f /source/uv.lock ]; then cp /source/uv.lock /app/uv.lock; uv lock --check; else uv lock; fi && \
    uv sync --frozen --no-install-workspace --package app

COPY ./backend/scripts /app/backend/scripts

COPY ./backend/pyproject.toml ./backend/alembic.ini /app/backend/

COPY ./backend/app /app/backend/app

COPY --from=frontend-build /app/backend/app/frontend /app/backend/app/frontend

# Sync against the lock already copied/generated above.
RUN --mount=type=cache,target=/root/.cache/uv \
    if [ -z "${UV_INDEX_URL:-}" ]; then unset UV_INDEX_URL; fi && \
    uv sync --frozen --package app

WORKDIR /app/backend/

CMD ["fastapi", "run", "--workers", "1"]
