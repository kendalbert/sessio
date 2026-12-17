#!/bin/sh -e
set -e
set -x

docker compose down -v
docker compose up -d --wait db mailpit
docker compose build backend
docker compose run --rm backend bash scripts/prestart.sh
docker compose up -d --wait backend

# utilisateur: mock1@example.com / password123
# admin: admin@example.com / changethis
# admin database (localhost:8080): postgres / changethis. serveur=db, bdd=app
