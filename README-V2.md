# Sessio V2 — corrections ciblées de la branche api-routes

## Intégration dans le dépôt existant (recommandée)

Le patch `sessio-v2.patch` est construit à partir de l'état exact de `projet.zip`, **y compris les fichiers non commités présents dans l'archive**. Il ne contient pas le dossier `.git` ni de modification du frontend ou des secrets `.env`.

Depuis PowerShell à la racine du dépôt, sur `api-routes` :

```powershell
git status
# Sauvegarder vos modifications locales si nécessaire avant l'application.
git apply --check "$HOME\Downloads\sessio-v2.patch"
git apply "$HOME\Downloads\sessio-v2.patch"
git status
```

Ne pas forcer l'application si `--check` échoue : la base locale a alors probablement changé depuis le ZIP fourni. Le patch renomme `runtime_notifcations.py` en `runtime_notifications.py`. Le ZIP complet est une alternative de consultation, sans `.git` ni `.env` ; conserver votre dépôt et votre configuration locale. Ne pas remplacer le dépôt Git par le ZIP.

## Corrections et décisions

- Import des notifications corrigé, Docker configuré avec un seul worker. Les états des salles restent en RAM ; au redémarrage, les salles orphelines sont fermées en base. Les résultats finalisés restent persistants.
- `uv.lock` n'est plus ignoré. Le Dockerfile utilise un lock existant et vérifie sa cohérence, ou en résout un lors du build si absent. Cette seconde option est moins reproductible ; générer et versionner le vrai `uv.lock` dès que possible. Il n'a pas été fabriqué dans cet environnement (Python 3.14 et DNS indisponibles).
- Historique Alembic de `main` restauré. La révision `b2c4e6f8a0d1` est devenue une évolution de l'ancien head ; une base déjà estampillée `b2c4e6f8a0d1` passe directement à `c4d5e6f7a8b9`. Une base `main` est migrée sans suppression des utilisateurs/items ; la migration s'arrête explicitement si les valeurs dépassent les longueurs de champs de Sessio (nom > 30, hash > 200). Cette modification de l'ascendance de la révision déjà existante doit être coordonnée avec le responsable BDD. Sauvegarder la base avant toute migration. Les salles V1 encore ouvertes sont fermées car leur état RAM n'est pas récupérable.
- Codes à quatre chiffres : index unique partiel PostgreSQL `uq_room_open_code`, allocation sérialisée par verrou du compteur ; un code n'est réutilisable qu'après fermeture. Les 10 000 codes peuvent être utilisés simultanément au maximum. Aucun changement de format frontend. Les codes restent prévisibles ; limitation des tentatives non incluse.
- Génération des pauses : filtre les restrictions et équipements comme avant, ajoute des filtres optionnels `posture`, `intensity`, `goal`, et des durées par mouvement de 15 à 120 s. Recherche le maximum de secondes possible sans dépasser le budget ; privilégie les mouvements les moins utilisés, évite les répétitions immédiates lorsque possible et randomise les choix équivalents. Le catalogue réel doit contenir des métadonnées et animations correctes. Trois entrées sans équipement sont fournies uniquement pour tester le pipeline en développement, sans instruction d'exercice et sans validation clinique. Hors développement, seuls les mouvements `is_validated=true` sont sélectionnés. Le contenu réel doit être fourni et validé par les spécialistes du projet.
- Clôture automatique : tâche FastAPI lifespan exécutée environ chaque seconde, horloge serveur, expiration des salles en attente après 30 minutes. Le bilan est enregistré en PostgreSQL, y compris si un participant quitte avant la fin ; les mouvements passés ne sont pas comptabilisés. L'organisateur qui part clôture la salle ; s'il supprime son compte, les résultats acquis des autres sont conservés. Une suppression de compte libère aussi la salle et efface les notifications de ce compte ; suppression administrateur et personnelle utilisent le même service.
- Points : 1 PA par tranche entière de 15 s de mouvements terminés + 1 PA par tranche entière de 30 s de mouvements terminés en présence d'au moins deux membres. Exemple : 180 s solo = 12 PA ; 180 s en groupe = 18 PA ; 60 s au total dont 30 s en groupe = 5 PA. Le bonus ne dépend pas du nombre de comptes au-delà de deux. Les résultats sont individuels et protégés par une clé unique `(user_id, room_id)` et un verrou utilisateur. La présence est celle enregistrée dans la salle, non une preuve de mouvement réel. Pas de caméra ni de détection de déconnexion réseau implémentée.
- Statistiques : durées cumulées entières en secondes, moyennes calculées à la lecture, heures décimales, nombre de pauses de groupe, séries de jours UTC (courante et record). L'ancien historique arrondi ne permet pas de retrouver la précision : la migration convertit les anciennes heures et moyenne de pause en estimations de totaux, et reprend l'ancienne moyenne d'utilisation positive comme un échantillon de départ. Le streak et les groupes antérieurs ne sont pas reconstruits. Les colonnes entières V1 restent pour compatibilité DB, mais les nouvelles colonnes sont la source de vérité. Les inscriptions initialisent une ligne de statistiques et l'avatar initial.
- Badges : règles automatiques stables en base, jamais attribuées par le frontend. Première pause (1), En mouvement (10 mouvements), Organisateur (5 salles), Esprit collectif (3 pauses avec un mouvement collectif), Régularité (3 jours UTC consécutifs). Les cinq anciens badges fictifs du jeu de données peuvent subsister en développement, sans règle métier ; la migration ajoute cinq badges distincts opérationnels. Les images des nouveaux badges sont des SVG simples intégrés, à remplacer par le design final.
- CGU/confidentialité : textes en français et accessibles via `GET /policies`, clairement identifiés comme projets non validés. Coordonnées officielles, responsable du traitement, bases juridiques, hébergement, durées et autres éléments RGPD restent à confirmer. Ne pas déployer auprès de participants réels sur cette seule base.

## Contrat API à communiquer au frontend

Toutes les routes existantes sont conservées. Modifications utiles :

- `PATCH /api/v1/statistics/me` : nouveau corps obligatoire `{"usage_session_id":"<UUID>","usage_seconds":90}`. L'UUID identifie une session d'utilisation et la durée est cumulative (0 à 86 400 s). Réenvoyer le même UUID ne double pas la durée ; un report inférieur est ignoré. Les autres statistiques sont en lecture seule. La durée d'utilisation déclarée n'est pas une mesure de présence vérifiée et ne donne aucun PA.
- `GET /api/v1/statistics/me` : les champs `average_usage_min`, `average_break_duration_min` et `physical_activity_hours` deviennent décimaux. Ajout de `total_activity_seconds`, `total_break_seconds`, `total_usage_seconds`, `usage_sessions_count`, `group_breaks_count`, `current_streak`, `best_streak`.
- `POST /rooms/create`, `PATCH /rooms/me/settings` : filtres optionnels `posture`, `intensity`, `goal` (valeurs cohérentes avec le catalogue), `null` supprime un filtre. Aucun changement obligatoire pour le formulaire existant.
- `GET /rooms/me`, `POST /rooms/me/start` : ajout `movement_durations_seconds`, `current_movement_duration_seconds`, `planned_duration_seconds`, et filtres. Utiliser `current_movement_ends_at` plutôt que `step_seconds` (champ historique constant 30). La durée planifiée peut être inférieure à la demande si aucune combinaison exacte n'est possible.
- `GET /rooms/summary?room_id=<UUID>` : attendre le bilan de la salle concernée après clôture automatique, sinon `GET /rooms/summary` retourne le dernier bilan personnel. Un `404` est normal avant clôture. `GET /rooms/me` renvoie `404` une fois la salle fermée. `POST /rooms/me/finish` reste compatible (hôte pendant la séance terminée, dernier bilan si plus de salle) mais n'est plus obligatoire. Le bilan contient également `activity_seconds`, `group_seconds`, `base_points`, `group_bonus`.
- Le SDK frontend doit être régénéré après démarrage réussi du backend (`bash scripts/generate-client.sh` depuis Git Bash). Aucun écran ni SDK n'a été modifié dans cette V2.

## Mise en route (sans effacement des volumes)

```powershell
uv python install 3.14
uv lock
git add uv.lock
docker compose up -d --wait db mailpit
docker compose build backend
# Sauvegarder la base avant cette étape, particulièrement si elle contient des données utiles.
docker compose run --rm backend bash scripts/prestart.sh
docker compose up -d --wait backend
docker compose logs backend
```

Swagger : http://localhost:8000/docs. Ne pas exécuter `docker compose down -v` sur une base à conserver. En cas d'erreur, inspecter `alembic current`, `alembic heads` et les journaux sans faire de `stamp` arbitraire.

## Vérification

Effectivement exécuté : 12 tests unitaires (chronomètre, score, variations de durée et diversité, streak). La migration V2 a été rendue en SQL PostgreSQL hors ligne (upgrade et downgrade), et son graphe de révisions a un seul head. Les fichiers V2 modifiés/ajoutés ont été analysés syntaxiquement avec Python 3.13 ; le fichier préexistant `api/deps.py` utilise une syntaxe d'exceptions spécifique à Python 3.14 et n'a pas été modifié. Les tests de régression des profils publics, les nouveaux tests API et les tests SQLModel sont écrits mais non exécutés ici, faute de Python 3.14, SQLModel, PostgreSQL, Docker et accès réseau. Le seuil CI de 90 % et les vérifications Ruff/Mypy/Ty n'ont pas été validés.

Une fois les migrations appliquées, exécuter depuis `backend/` (sur une **base de test dédiée**, la fixture historique supprime tous les utilisateurs à la fin) :

```powershell
uv run pytest -q tests/unit tests/api/routes/test_users.py tests/api/routes/test_sessio_v2.py
uv run ruff check app tests
uv run ruff format --check app tests
uv run mypy app
uv run ty check app
```

Puis lancer les tests complets sur la base de test et régénérer le SDK. Ne pas présenter cette version comme testée en production ou prête à être fusionnée avant validation de ces étapes.
