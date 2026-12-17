#!/bin/sh -e
set -e
set -x

docker compose down -v
docker compose up -d --build db mailpit adminer proxy backend
docker compose run --rm --no-deps backend bash scripts/prestart.sh

# utilisateur: mock1@example.com / password123
# admin: admin@example.com / changethis
# admin database (localhost:8080): postgres / changethis. serveur=db, bdd=app
