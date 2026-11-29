## Lancer le projet en local

Ces instructions permettent de démarrer Rustover SaaS après avoir récupéré le dépôt, sur Windows, macOS ou Linux.

### Prérequis

- [Git](https://git-scm.com/) pour cloner le dépôt.
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows/macOS) ou Docker Engine avec Docker Compose v2 (Linux). Le moteur Docker doit être démarré.
- [Rust stable](https://www.rust-lang.org/tools/install) et Cargo.
- [Node.js 20 LTS ou 22 LTS](https://nodejs.org/) avec npm, pour Angular 19.

### Récupérer le code

Clonez le dépôt GitHub, puis placez-vous à sa racine (le dossier qui contient `Cargo.toml` et `docker-compose.yml`) :

```bash
git clone <URL_DU_DEPOT> rustover-saas
cd rustover-saas
```

### Configurer l'environnement

Le fichier `.env` n'est pas versionné. Créez-le à la racine du dépôt avec les paramètres locaux suivants :

```env
DATABASE_URL=postgres://rustover_user:rustover_password@localhost:5432/rustover_dev
JWT_SECRET=remplacer_par_une_cle_aleatoire_longue
```

Ces paramètres PostgreSQL correspondent au service défini dans `docker-compose.yml`. Remplacez `JWT_SECRET` par une valeur aléatoire privée (au moins 32 octets) et ne commitez jamais le fichier `.env` ni une vraie clé secrète.

### Démarrer PostgreSQL

Depuis la racine du dépôt, démarrez la base de données :

```bash
docker compose up -d
```

Attendez que PostgreSQL soit prêt avant de continuer. Vous pouvez vérifier l'état du conteneur avec `docker compose ps`.

### Appliquer les migrations avant la première compilation

Les requêtes SQLx sont vérifiées pendant la compilation et ont besoin des tables dans la base. Pour une base neuve, installez une fois l'outil SQLx CLI :

```bash
cargo install sqlx-cli --version 0.9.0 --no-default-features --features postgres,rustls
```

Puis, toujours depuis la racine et avec PostgreSQL démarré ainsi que `.env` créé, appliquez les migrations :

```bash
sqlx migrate run --source backend/migrations
```

Au démarrage, le backend applique également les migrations en attente. L'étape CLI ci-dessus est nécessaire avant la première compilation sur une base vide, car les macros de requêtes SQLx doivent déjà pouvoir vérifier le schéma.

### Lancer le backend

Dans un terminal à la racine du dépôt :

```bash
cargo run -p backend
```

Le serveur API écoute sur `http://localhost:3000`. Gardez ce terminal ouvert.

### Installer et lancer le frontend

Dans un second terminal :

```bash
cd frontend
npm ci
npm start
```

L'application Angular est disponible sur `http://localhost:4200`. Gardez également ce terminal ouvert.

### Vérifier le démarrage

- Ouvrez `http://localhost:4200` pour vérifier que l'application Angular se charge.
- Ouvrez `http://localhost:3000/api/status` ; l'API doit répondre `{"status": "OK"}`.
- Vous pouvez ensuite tester le formulaire d'inscription dans l'application.

### Arrêter les services

Arrêtez les serveurs frontend et backend avec `Ctrl+C` dans leurs terminaux. Pour arrêter PostgreSQL sans supprimer les données :

```bash
docker compose down
```

Pour supprimer également le volume PostgreSQL et toutes les données locales, utilisez cette commande avec précaution :

```bash
docker compose down -v
```

## Documentation de l'API

L'API est accessible sur `http://localhost:3000`.

### Authentification

Certaines routes nécessitent un token JWT passé dans le header `Authorization`.

**Format :** `Authorization: Bearer <votre_token>`

---

### Routes Authentification

#### 1. Inscription
- **URL :** `/api/auth/register`
- **Méthode :** `POST`
- **Corps (JSON) :**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```
- **Réponse (201 Created) :**
```json
{
  "message": "Utilisateur et profil créés avec succès !",
  "user_id": "uuid-v4"
}
```

#### 2. Connexion
- **URL :** `/api/auth/login`
- **Méthode :** `POST`
- **Corps (JSON) :**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```
- **Réponse (200 OK) :**
```json
{
  "token": "eyJhbG...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "free_user"
  }
}
```

#### 3. Utilisateur actuel (Me)
- **URL :** `/api/auth/me`
- **Méthode :** `GET`
- **Auth :** Requis (JWT)
- **Réponse (200 OK) :**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "role": "free_user",
  "is_active": true,
  "profile": {
    "id": "uuid",
    "user_id": "uuid",
    "first_name": "Jean",
    "last_name": "Dupont",
    "avatar_url": null,
    "bio": "Ma bio",
    "address": null,
    "created_at": "2026-06-29T10:00:00Z",
    "updated_at": "2026-06-29T10:00:00Z"
  }
}
```

#### 4. Mise à jour du profil
- **URL :** `/api/auth/profile`
- **Méthode :** `POST`
- **Auth :** Requis (JWT)
- **Corps (JSON) :**
```json
{
  "first_name": "Jean",
  "last_name": "Dupont",
  "avatar_url": "http://...",
  "bio": "Ma bio",
  "address": "123 rue Rust"
}
```
- **Réponse (200 OK) :** Profil complet mis à jour.

---

### Routes Projets

#### 1. Lister les projets
- **URL :** `/api/projects`
- **Méthode :** `GET`
- **Auth :** Requis (JWT)
- **Réponse (200 OK) :** `Array<ProjectWithRole>`
```json
[
  {
    "id": "uuid",
    "title": "Mon Film",
    "slug": "mon-film",
    "description": "...",
    "p_type": "movie",
    "is_private": true,
    "created_at": "...",
    "updated_at": "...",
    "user_role": "owner"
  }
]
```

#### 2. Créer un projet
- **URL :** `/api/projects`
- **Méthode :** `POST`
- **Auth :** Requis (JWT)
- **Corps (JSON) :**
```json
{
  "title": "Mon nouveau projet",
  "description": "Une super histoire",
  "p_type": "movie",
  "is_private": true
}
```
- **Réponse (201 Created) :** Le projet créé.

#### 3. Voir / Modifier / Supprimer un projet
- **URL :** `/api/projects/:id`
- **Méthodes :** `GET`, `PATCH`, `DELETE`
- **Auth :** Requis (JWT)
- **Corps (PATCH) :** Tous les champs sont optionnels.
```json
{
  "title": "Nouveau titre",
  "description": "Nouvelle description",
  "p_type": "series",
  "is_private": false
}
```

---

### Routes Actes

#### 1. Lister les actes d'un projet
- **URL :** `/api/projects/:id/acts`
- **Méthode :** `GET`
- **Auth :** Requis (JWT)

#### 2. Créer un acte
- **URL :** `/api/acts`
- **Méthode :** `POST`
- **Auth :** Requis (JWT)
- **Corps (JSON) :**
```json
{
  "project_id": "uuid",
  "title": "Acte I",
  "position": 1,
  "description": "L'introduction"
}
```

#### 3. Voir / Modifier / Supprimer un acte
- **URL :** `/api/acts/:id`
- **Méthodes :** `GET`, `PATCH`, `DELETE`
- **Corps (PATCH) :** Tous les champs sont optionnels.

---

### Routes Lieux / Décors

#### 1. Lister les lieux d'un projet
- **URL :** `/api/projects/:id/locations`
- **Méthode :** `GET`
- **Auth :** Requis (JWT)

#### 2. Créer un lieu
- **URL :** `/api/projects/:id/locations`
- **Méthode :** `POST`
- **Auth :** Requis (JWT; rôle `owner` ou `write` pour créer)
- **Corps (JSON) :**
```json
{
  "name": "Appartement de Léa",
  "description": "Un petit appartement lumineux."
}
```
- **Réponse (201 Created) :** Le lieu créé. Le nom doit contenir entre 1 et 255 caractères et être unique dans le projet.

---

### Routes Scènes

#### 1. Lister les scènes d'un projet
- **URL :** `/api/projects/:id/scenes`
- **Méthode :** `GET`
- **Auth :** Requis (JWT)

#### 2. Créer une scène
- **URL :** `/api/scenes`
- **Méthode :** `POST`
- **Auth :** Requis (JWT)
- **Corps (JSON) :**
```json
{
  "act_id": "uuid",
  "project_id": "uuid",
  "position": 1,
  "setting": "INT",
  "location": "SALON",
  "location_id": "uuid",
  "time_of_day": "DAY",
  "content": "Le texte de la scène",
  "note": "Ma note"
}
```
`location_id` est facultatif et doit désigner un lieu du même projet que la scène. Dans une requête `PATCH`, envoyez `"location_id": null` pour retirer l'association.

#### 3. Voir / Modifier / Supprimer une scène
- **URL :** `/api/scenes/:id`
- **Méthodes :** `GET`, `PATCH`, `DELETE`
- **Corps (PATCH) :** Tous les champs sont optionnels.

---

### Routes Brainstorming (Notes)

#### 1. Lister les notes d'un projet
- **URL :** `/api/projects/:id/notes`
- **Méthode :** `GET`
- **Auth :** Requis (JWT)

#### 2. Créer une note
- **URL :** `/api/notes`
- **Méthode :** `POST`
- **Auth :** Requis (JWT)
- **Corps (JSON) :**
```json
{
  "project_id": "uuid",
  "title": "Idée géniale",
  "content": "Du contenu **Markdown**",
  "tags": ["idée", "personnage"]
}
```

#### 3. Voir / Modifier / Supprimer une note
- **URL :** `/api/notes/:id`
- **Méthodes :** `GET`, `PATCH`, `DELETE`

---

### Routes Membres du projet

#### 1. Lister les membres
- **URL :** `/api/projects/:id/members`
- **Méthode :** `GET`
- **Auth :** Requis (JWT)

#### 2. Ajouter un membre
- **URL :** `/api/projects/:id/members`
- **Méthode :** `POST`
- **Auth :** Requis (JWT)
- **Corps (JSON) :**
```json
{
  "email": "collaborateur@example.com",
  "role": "write"
}
```

#### 3. Modifier le rôle d'un membre
- **URL :** `/api/projects/:id/members/:user_id`
- **Méthode :** `PATCH`
- **Auth :** Requis (JWT)
- **Corps (JSON) :** `{"role": "read"}`

#### 4. Retirer un membre
- **URL :** `/api/projects/:id/members/:user_id`
- **Méthode :** `DELETE`
- **Auth :** Requis (JWT)

---

### Routes Synopsis

#### 1. Voir le synopsis
- **URL :** `/api/projects/:id/synopsis`
- **Méthode :** `GET`
- **Auth :** Requis (JWT)

#### 2. Créer ou Mettre à jour le synopsis (Upsert)
- **URL :** `/api/projects/:id/synopsis`
- **Méthode :** `POST`
- **Auth :** Requis (JWT)
- **Corps (JSON) :**
```json
{
  "logline": "Un homme redécouvre le monde.",
  "summary_short": "Synopsis court...",
  "summary_long": "Synopsis détaillé..."
}
```

#### 3. Supprimer le synopsis
- **URL :** `/api/projects/:id/synopsis`
- **Méthode :** `DELETE`
- **Auth :** Requis (JWT)

---

### Routes Métadonnées

#### 1. Scene Settings (Enums)
- **URL :** `/api/metadata/scene-settings`
- **Méthode :** `GET`
- **Réponse :** `["INT", "EXT", "INT_EXT"]`

#### 2. Scene Times of Day (Enums)
- **URL :** `/api/metadata/scene-times-of-day`
- **Méthode :** `GET`
- **Réponse :** `["DAY", "NIGHT", "MORNING", "EVENING", "DAWN", "DUSK"]`

---

### Divers

#### Statut du serveur
- **URL :** `/api/status`
- **Méthode :** `GET`
- **Réponse (200 OK) :** `{"status": "OK"}`