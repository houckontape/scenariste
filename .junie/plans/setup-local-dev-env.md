---
sessionId: session-261128-084907-bjkn
---

# Exigences (Requirements)

### Aperçu & Objectifs
L'objectif est de mettre en place un environnement de développement local complet pour le projet **Rustover SaaS**, incluant la base de données, le backend Rust et le frontend Angular.

### Prérequis
- **Docker** & **Docker Compose** : Pour la base de données PostgreSQL.
- **Rust** (dernière version stable) : Pour le backend.
- **Node.js** (v20+) & **npm** : Pour le frontend Angular.
- **Angular CLI** (optionnel, peut être utilisé via npm).

### Composants en Scope
- **Base de données** : Instance PostgreSQL 16 via Docker.
- **Backend** : Serveur Axum (Rust) gérant l'authentification et la logique métier.
- **Frontend** : Application Angular (SPA) communiquant avec le backend via REST.

# Conception Technique (Technical Design)

### État Actuel
Le projet est un Cargo Workspace contenant :
- Un backend Rust utilisant `sqlx` pour la base de données et `axum` pour le serveur web.
- Un frontend Angular 19.
- Un fichier `docker-compose.yml` configuré pour PostgreSQL.

### Décisions Clés
- **Gestion des variables d'environnement** : Utilisation d'un fichier `.env` chargé par `dotenvy` côté Rust.
- **Migrations de données** : Utilisation de la macro `sqlx::migrate!` pour automatiser la mise à jour du schéma au démarrage du serveur.
- **Authentification** : Utilisation de JWT, nécessitant une clé secrète configurée dans l'environnement.

### Configuration du fichier `.env`
Le fichier `.env` doit être créé à la racine du projet ou dans le dossier `backend/` avec le contenu suivant :
```env
DATABASE_URL=postgres://rustover_user:rustover_password@localhost:5432/rustover_dev
JWT_SECRET=votre_cle_secrete_ultra_securisee
```

### Interactions entre composants
```mermaid
graph LR
    User([Utilisateur]) --> Frontend[Angular (Port 4200)]
    Frontend -- "Appels API REST" --> Backend[Axum (Port 3000)]
    Backend -- "SQLx / Migrations" --> DB[(PostgreSQL Docker)]
```

# Validation (Testing)

### Approche de Validation
Une fois les composants lancés, nous validerons le bon fonctionnement via les étapes suivantes :

### Scénarios Clés
1. **Statut de l'API** : Accéder à `http://localhost:3000/api/status` et vérifier la réponse `{"status": "OK"}`.
2. **Accès Frontend** : Accéder à `http://localhost:4200` et vérifier que l'application Angular se charge et communique avec le backend (souvent via un indicateur de statut dans l'UI).
3. **Authentification** : Tester le formulaire d'inscription sur le frontend pour vérifier l'insertion en base de données et la génération du JWT.
4. **Base de données** : Vérifier que les tables ont été créées via un client SQL (ex: DataGrip ou `docker exec`).

# Delivery Steps

### * Step 1: Démarrage de l'infrastructure de base de données via Docker
Démarrer le conteneur PostgreSQL pour assurer la persistance des données.

- Exécuter `docker compose up -d` à la racine du projet.
- Vérifier que le conteneur `rustover_db` est bien en cours d'exécution.

###   Step 2: Configuration de l'environnement (.env)
Fournir au backend les secrets et les paramètres de connexion nécessaires.

- Créer un fichier `.env` à la racine du workspace ou dans le dossier `backend`.
- Configurer `DATABASE_URL` avec la chaîne de connexion PostgreSQL (`postgres://rustover_user:rustover_password@localhost:5432/rustover_dev`).
- Définir une variable `JWT_SECRET` pour la gestion de l'authentification.

###   Step 3: Compilation et lancement du backend Rust (Axum)
Préparer et lancer le serveur d'API Rust.

- Naviguer dans le répertoire `backend`.
- Compiler et lancer le projet avec `cargo run`.
- Les migrations SQLx s'appliqueront automatiquement au démarrage grâce à `sqlx::migrate!`.
- Le serveur sera accessible sur `http://localhost:3000`.

###   Step 4: Installation et lancement du frontend Angular
Préparer et lancer l'application client Angular.

- Naviguer dans le répertoire `frontend`.
- Exécuter `npm install` pour installer les dépendances.
- Lancer le serveur de développement avec `npm start`.
- L'application sera accessible sur `http://localhost:4200`.