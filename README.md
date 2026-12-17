# Sessio

Application de pauses actives individuelles et collectives, basée sur le Full Stack FastAPI Template.

[![Test Docker Compose](../../actions/workflows/test-docker-compose.yml/badge.svg)](../../actions/workflows/test-docker-compose.yml)
[![Test Backend](../../actions/workflows/test-backend.yml/badge.svg)](../../actions/workflows/test-backend.yml)

## Démarrage rapide — Sessio

### Prérequis

- Git.
- Docker Desktop (Windows/macOS) ou Docker Engine avec Docker Compose v2 (Linux).
- Bun pour développer le frontend localement.
- uv et Python 3.14 pour développer le backend hors Docker ou exécuter les contrôles Python localement.

Docker suffit, avec Git, pour lancer l'application complète sans installer Python ni Bun sur la machine.

### 1. Récupérer le dépôt

```bash
git clone https://github.com/kendalbert/sessio.git
cd sessio
```

Les commandes suivantes sont à exécuter depuis la racine du dépôt, sauf indication contraire.

Démarrer Docker Desktop si nécessaire et vérifier :

```bash
docker compose version
docker info
```

### 2. Vérifier la configuration locale

Le fichier `.env` à la racine doit contenir la configuration de développement. Vérifier notamment `PROJECT_NAME`, `SECRET_KEY`, `POSTGRES_PASSWORD`, `DATABASE_URL`, `FIRST_SUPERUSER` et `FIRST_SUPERUSER_PASSWORD`.

Si le fichier manque, récupérer la configuration de développement auprès de l'équipe ou créer un `.env` local à partir de cet exemple :

```dotenv
FASTAPI_ENV=development
PROJECT_NAME=Sessio
SECRET_KEY=local-development-only-change-this-secret-key
FIRST_SUPERUSER=admin@example.com
FIRST_SUPERUSER_PASSWORD=LocalDevPassword123
POSTGRES_PASSWORD=localdevpassword
DATABASE_URL=postgresql://postgres:localdevpassword@localhost:5432/app
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_TLS=false
EMAILS_FROM_EMAIL=admin@example.com
```

Cet exemple est réservé à une base de développement neuve. Pour une base existante, conserver le mot de passe PostgreSQL déjà configuré. Ne jamais publier de véritables identifiants ni réutiliser ces valeurs en production.

Pour le frontend local, vérifier que `frontend/.env` contient :

```dotenv
VITE_API_URL=http://localhost:8000
MAILPIT_HOST=http://localhost:8025
```

Vérifier la configuration Compose :

```bash
docker compose config --quiet
```

### 3. Premier démarrage : initialiser la base et lancer le backend

```bash
docker compose up -d --wait db mailpit
docker compose build backend
docker compose run --rm backend bash scripts/prestart.sh
docker compose up -d --wait backend
```

Le script `prestart.sh` applique les migrations Alembic (`upgrade head`), crée le compte administrateur initial et charge les données de démonstration en mode développement. Il doit être exécuté avant de lancer le backend sur une base neuve. Attendre la fin de chaque commande et corriger toute erreur avant de poursuivre.

Vérifier l'état des services :

```bash
docker compose ps
```

L'image backend contient également le frontend compilé : l'application est accessible directement sur [http://localhost:8000/welcome](http://localhost:8000/welcome). Créer un compte depuis l'inscription, ou utiliser les valeurs de `FIRST_SUPERUSER` et `FIRST_SUPERUSER_PASSWORD` du `.env` local.

### 4. Développer le frontend avec Vite (recommandé)

Garder le backend Docker démarré. Dans un second terminal, depuis la racine :

```bash
bun --version
bun install
cd frontend
bun run dev
```

Ouvrir [http://localhost:5173/welcome](http://localhost:5173/welcome). Les modifications React sont rechargées automatiquement, sans reconstruire Docker. Garder le port 5173 disponible pour correspondre à la configuration CORS du backend.

Sous Windows, si Bun est installé mais non reconnu dans PowerShell :

```powershell
$env:Path += ";$env:USERPROFILE\.bun\bin"
bun --version
```

Si Bun n'est pas installé, suivre sa [documentation d'installation](https://bun.com/docs/installation), puis rouvrir le terminal.

### 5. Adresses utiles

| Service | Adresse |
| --- | --- |
| Sessio (Vite) | <http://localhost:5173/welcome> |
| Sessio (Docker) | <http://localhost:8000/welcome> |
| Application connectée | <http://localhost:5173/app> |
| API / Swagger | <http://localhost:8000/docs> |
| Mailpit (e-mails de test) | <http://localhost:8025> |
| Adminer (facultatif) | <http://localhost:8080> |

Pour démarrer Adminer : `docker compose up -d adminer`. Utiliser le serveur `db`, l'utilisateur `postgres`, la base `app` et le mot de passe `POSTGRES_PASSWORD` du `.env`.

### 6. Redémarrer et récupérer les mises à jour

Pour une reprise de travail sans modification du backend :

```bash
docker compose up -d --wait db mailpit backend
```

Après avoir récupéré une nouvelle version du code (notamment des migrations ou des dépendances backend), depuis la racine :

```bash
docker compose stop backend
docker compose up -d --wait db mailpit
docker compose build backend
docker compose run --rm backend bash scripts/prestart.sh
docker compose up -d --force-recreate --wait backend
bun install
```

Relancer Vite si nécessaire. Pour suivre les logs du backend :

```bash
docker compose logs -f --tail=100 backend
```

Pour arrêter les services sans effacer la base :

```bash
docker compose down
```

Ne pas utiliser `docker compose down -v` si les données PostgreSQL doivent être conservées. Avant toute migration d'une base existante contenant des données importantes, effectuer une sauvegarde.

### 7. Vérifications avant un commit

Depuis la racine :

```bash
bun run lint
cd frontend
bun run build
cd ..
```

Si une route API ou un modèle de réponse change, régénérer aussi le client TypeScript. Sur Linux/macOS, avec uv et Bun dans le PATH :

```bash
bash scripts/generate-client.sh
```

Sous Windows/PowerShell, si Bash ne trouve pas uv :

```powershell
cd backend
$env:FASTAPI_ENV = "development"
uv run python -c "import app.main; import json; from pathlib import Path; Path('../frontend/openapi.json').write_text(json.dumps(app.main.app.openapi()), encoding='utf-8')"
cd ..
bun run --filter frontend generate-client
bun run lint
```

Ne pas ajouter de fichier `openapi.json` temporaire à la racine du dépôt. Le schéma utilisé par le générateur se trouve dans `frontend/openapi.json`.

> Les mouvements, avatars et restrictions physiques de démonstration ne sont pas un catalogue sportif ou médical validé. Ce démarrage concerne uniquement le développement local.

## Technology Stack and Features

- ⚡ [**FastAPI**](https://fastapi.tiangolo.com) for the Python backend API.
  - 🧰 [SQLModel](https://sqlmodel.tiangolo.com) for the Python SQL database interactions (ORM).
  - 🔍 [Pydantic](https://docs.pydantic.dev), used by FastAPI, for the data validation and settings management.
  - 💾 [PostgreSQL](https://www.postgresql.org) as the SQL database.
- 🚀 [React](https://react.dev) for the frontend.
  - 🧩 Built into the backend application and served by FastAPI on the same domain as the API.
  - 💃 Using TypeScript, hooks, [Vite](https://vitejs.dev), and other parts of a modern frontend stack.
  - 🎨 [Tailwind CSS](https://tailwindcss.com) and [shadcn/ui](https://ui.shadcn.com) for the frontend components.
  - 🤖 An automatically generated frontend client.
  - 🧪 [Playwright](https://playwright.dev) for end-to-end testing.
  - 🦇 Dark mode support.
- ☁️ [FastAPI Cloud](https://fastapicloud.com) for deployment.
- 🐋 [Docker Compose](https://www.docker.com) for local services and self-hosted deployment.
  - 📞 [Traefik](https://traefik.io) as a reverse proxy with automatic HTTPS.
- 🔒 Secure password hashing by default.
- 🔑 JWT (JSON Web Token) authentication.
- 📫 Email-based password recovery.
- ✉️ [React Email](https://react.email) for email templates.
- 📬 [Mailpit](https://mailpit.axllent.org) for local email testing during development.
- ✅ Tests with [Pytest](https://pytest.org).
- 🏭 CI (continuous integration) and CD (continuous deployment) based on GitHub Actions.

### Dashboard Login

![Dashboard login screenshot](img/login.png)

### Dashboard - Admin

![Admin dashboard screenshot](img/dashboard.png)

### Dashboard - Items

![Items dashboard screenshot](img/dashboard-items.png)

### Dashboard - Dark Mode

![Dark mode dashboard screenshot](img/dashboard-dark.png)

### React Email Templates

![Email templates screenshot](img/react-email.png)

### Mailpit - Local Email Testing

![Mailpit screenshot](img/mailpit.png)

### Interactive API Documentation

![API docs](img/docs.png)

## Backend Development

Backend docs: [backend/README.md](./backend/README.md).

## Frontend Development

Frontend docs: [frontend/README.md](./frontend/README.md).

## Deployment

FastAPI Cloud deployment: [deployment.md](./deployment.md).

Self-hosted deployment with Docker Compose: [deployment-docker-compose.md](./deployment-docker-compose.md).

## Development

General development docs: [development.md](./development.md).

This includes the local FastAPI and Vite workflow, Docker Compose services, `.env` configuration, and more.

## Release Notes

Check the file [release-notes.md](./release-notes.md).

## License

The Full Stack FastAPI Template is licensed under the terms of the MIT license.
