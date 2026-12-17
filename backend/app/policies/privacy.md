# Sessio — Politique de confidentialité

**Version 0.2 — document provisoire pour le prototype pédagogique.** Cette notice décrit le code de la version actuelle. Elle n'est pas une notice RGPD définitive : le responsable de traitement, les bases juridiques, les coordonnées du délégué à la protection des données (DPD/DPO), l'hébergement, les destinataires et les durées de conservation doivent être confirmés avant toute collecte auprès de véritables participants.

## 1. Pourquoi des données sont-elles traitées ?

Sessio utilise les données nécessaires pour créer et sécuriser les comptes, permettre les pauses actives individuelles ou collectives, gérer la progression (points, avatars, badges et statistiques), afficher des notifications internes et recevoir des retours sur le service. Le prototype s'inscrit dans le projet Pauses Actives. Une éventuelle utilisation des données à des fins de recherche ou d'évaluation scientifique constitue un traitement distinct à préciser et à encadrer avant son lancement ; elle n'est pas autorisée par la seule utilisation de l'application.

## 2. Quelles données ?

- **Compte :** identifiant technique, adresse électronique, nom affiché lorsqu'il est renseigné, mot de passe conservé sous forme de hachage, état du compte et rôle administratif.
- **Profil et progression :** avatar équipé et débloqué, badges, solde de points et compteurs personnels.
- **Participation :** salles créées ou rejointes, identifiants, code de salle, organisateur, dates d'arrivée et de départ, durée de pause, durée des mouvements terminés, nombre de mouvements passés, bonus collectif et historique des résultats. L'application calcule la régularité à partir des journées de participation en UTC.
- **Temps d'utilisation :** identifiant de session d'utilisation et durée cumulée déclarée par le client. Cette donnée ne sert pas à attribuer les points actifs.
- **Adaptations physiques :** le modèle permet de conserver des identifiants de restrictions physiques et les salles utilisent ces données pour filtrer les mouvements. Cette information peut révéler des données relatives à la santé. Son usage avec des personnes réelles requiert une analyse spécifique, une justification au regard des articles 6 et, le cas échéant, 9 du RGPD, ainsi que des garanties de confidentialité ; éviter toute collecte inutile. L'utilisateur authentifié peut sélectionner, consulter, modifier et supprimer ses propres restrictions de manière facultative. Les identifiants sont enregistrés dans son compte et ne sont pas renvoyés dans le profil public ni dans les réponses des salles. La sélection est utilisée pour la génération des prochaines séances, pas pour modifier une séance déjà lancée. Le catalogue et ses associations de mouvements doivent être validés avant toute utilisation réelle. Pour les essais techniques, utiliser uniquement des données fictives.
- **Retours :** intitulé et texte libre transmis à l'équipe. La table de retours ne comporte pas de lien direct vers le compte ; ne pas y inclure de nom, d'information médicale ou de donnée permettant d'identifier une personne. Le contenu peut néanmoins être identifiant.
- **Notifications internes :** messages liés aux événements des salles, état de lecture et date de création. Elles sont conservées temporairement en mémoire du serveur.

Les statistiques mesurent des durées et des participations comptabilisées par le serveur ou déclarées par le client, pas un état de santé ni une preuve de mouvement réel.

## 3. Caméra, calendrier et stockage local

Cette version backend n'enregistre ni images, ni vidéos, ni données biométriques et ne comporte pas d'API de traitement de caméra. Toute future fonctionnalité de détection devra faire l'objet d'une information distincte, d'un choix facultatif et d'une validation préalable. Le calendrier n'est pas synchronisé avec un prestataire externe par ces routes.

Le client web du template conserve un jeton de connexion dans le stockage local du navigateur pour authentifier les requêtes. La déconnexion retire ce jeton du stockage local ; un jeton déjà copié peut rester valable jusqu'à son expiration. L'utilisateur peut également supprimer les données locales dans les paramètres de son navigateur.

## 4. Accès et destinataires

Les données personnelles du compte et les statistiques individuelles sont destinées à l'utilisateur et aux personnes ou services habilités dans le cadre de leurs fonctions. Les autres utilisateurs authentifiés peuvent consulter un profil public limité à l'identifiant, au nom affiché et à l'avatar ; les participants d'une salle voient les informations nécessaires au déroulement collectif. L'adresse électronique et le solde de points ne figurent pas dans le profil public. Les administrateurs disposent d'accès étendus à la gestion des comptes.

Le service utilise une base PostgreSQL et peut utiliser un service de courrier électronique pour les fonctionnalités d'authentification ; une remontée d'erreurs Sentry peut être configurée hors développement. Les prestataires effectifs, leur rôle, les modalités d'accès et les éventuels transferts hors de l'Espace économique européen doivent être documentés avant la mise en service. Aucune garantie relative à la localisation des serveurs ou à l'absence de transfert ne peut être donnée sans cette vérification.

## 5. Durées de conservation et suppression

Les salles actives et notifications sont conservées en mémoire ; un redémarrage les efface, et une salle en attente expire au bout de 30 minutes. Les notifications internes sont limitées aux 100 dernières par compte. Les comptes, historiques, points, statistiques et sessions d'utilisation sont stockés en base jusqu'à leur suppression ou à l'application d'une politique de conservation. Aucune purge périodique générale n'est implémentée actuellement.

La suppression du compte supprime de la base active les données rattachées à ce compte, y compris les statistiques, les sessions d'utilisation, les associations de progression, l'historique personnel et les participations ; les salles hébergées par ce compte sont supprimées. Les résultats personnels des autres participants restent dans leurs propres comptes et ne comportent pas le nom de l'organisateur supprimé. Les retours sans lien direct avec un compte ne peuvent pas être automatiquement identifiés à partir de cette seule suppression. Le traitement des journaux, sauvegardes, retours libres et données de recherche doit être précisé par le responsable de traitement.

Avant tout déploiement réel, définir des durées proportionnées pour chaque catégorie, mettre en place les purges nécessaires et documenter la suppression des sauvegardes. Ne pas considérer le stockage indéfini actuel comme une durée de conservation acceptable.

## 6. Sécurité

Le serveur utilise des mots de passe hachés, des jetons d'authentification signés, des contrôles d'accès aux routes et des transactions de base de données pour les résultats et les points. Les mesures de sécurité doivent être complétées et validées pour l'hébergement réel, notamment HTTPS, secrets uniques, contrôle des journaux, sauvegardes et accès administratifs. Aucun système n'offre une garantie absolue de sécurité.

## 7. Vos droits et contacts

Selon les traitements et leur base juridique, les personnes concernées peuvent disposer de droits d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité, ainsi que du droit de retirer un consentement lorsqu'il constitue la base juridique du traitement. Une réclamation peut être adressée à la Commission nationale de l'informatique et des libertés (CNIL), sur https://www.cnil.fr/.

Avant mise en service, compléter avec l'identité et les coordonnées exactes du responsable de traitement, le contact permettant d'exercer les droits, les coordonnées du DPD/DPO, les bases juridiques par finalité, le caractère obligatoire ou facultatif des données et ses conséquences, les durées de conservation, les destinataires et transferts éventuels. Le canal institutionnel doit être fourni aux participants avant leur inscription. Pour les essais purement techniques, utiliser uniquement des comptes et données fictifs.

Référence de rédaction : CNIL, « Informer les personnes », https://www.cnil.fr/fr/informer-les-personnes.
