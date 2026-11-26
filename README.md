# My Social Networks API

API REST de gestion des événements et des groupes d'un réseau social : utilisateurs, groupes, événements, fils de discussion, albums photo, sondages, billetterie, shopping list et covoiturage (bonus).

**Technologies :** Node.js 18, Express, MongoDB Atlas, Mongoose.

## Documentation Postman

**Documentation publiée : https://documenter.getpostman.com/view/60285039/2sBYPwWWfX**

La collection est aussi disponible dans ce dépôt : `My_Social_Networks_API.postman_collection.json`.

## Lancer le projet

```bash
nvm use 18
npm install
cp src/config.example.mjs src/config.mjs
node index.mjs
```

Avant le lancement, ouvrir `src/config.mjs` et remplacer l'URI par celle de votre cluster MongoDB Atlas.

L'API écoute sur `http://localhost:3000`.

## Tester l'API

1. Lancer l'API avec `node index.mjs`.
2. Importer `My_Social_Networks_API.postman_collection.json` dans Postman.
3. Lancer la collection (**Run collection**). Les 97 requêtes s'exécutent dans l'ordre et vérifient automatiquement chaque code de réponse.

## Structure du projet

```
src/
 ├─ config.example.mjs   modèle de configuration (URI MongoDB)
 ├─ server.mjs           démarrage d'Express et connexion à MongoDB
 ├─ models/              schémas Mongoose (une ressource par fichier)
 ├─ controllers/         routes de l'API (une ressource par fichier)
 └─ utils/               fonctions partagées
```

## Ressources

| Ressource | Routes |
|---|---|
| Utilisateurs | `POST /user` · `GET /user/:id` · `GET /users` · `PUT /user/:id` · `DELETE /user/:id` |
| Groupes | `POST /group` · `GET /group/:id` · `GET /groups` · `PUT /group/:id` · `DELETE /group/:id` |
| Événements | `POST /event` · `GET /event/:id` · `GET /events` · `PUT /event/:id` · `DELETE /event/:id` |
| Fils de discussion | `POST /thread` · `GET /thread/:id` · `GET /threads` · `PUT /thread/:id` · `DELETE /thread/:id` |
| Messages | `POST /message` · `GET /message/:id` · `GET /messages` · `PUT /message/:id` · `DELETE /message/:id` · `POST /message/:id/comment` |
| Albums | `POST /album` · `GET /album/:id` · `GET /albums` · `PUT /album/:id` · `DELETE /album/:id` |
| Photos | `POST /photo` · `GET /photo/:id` · `GET /photos` · `PUT /photo/:id` · `DELETE /photo/:id` · `POST /photo/:id/comment` |
| Sondages | `POST /poll` · `GET /poll/:id` · `GET /polls` · `PUT /poll/:id` · `DELETE /poll/:id` |
| Réponses aux sondages | `POST /poll/:id/answer` · `GET /poll-answer/:id` · `GET /poll/:id/answers` · `GET /poll/:id/results` · `PUT /poll-answer/:id` · `DELETE /poll-answer/:id` |
| Types de billets | `POST /ticket-type` · `GET /ticket-type/:id` · `GET /ticket-types` · `PUT /ticket-type/:id` · `DELETE /ticket-type/:id` |
| Billets | `POST /ticket` · `GET /ticket/:id` · `GET /tickets` · `PUT /ticket/:id` · `DELETE /ticket/:id` |
| Shopping list | `POST /shopping-item` · `GET /shopping-item/:id` · `GET /shopping-items` · `PUT /shopping-item/:id` · `DELETE /shopping-item/:id` |
| Covoiturage (bonus) | `POST /carpool` · `GET /carpool/:id` · `GET /carpools` · `PUT /carpool/:id` · `DELETE /carpool/:id` |

## Règles métier

- Un email ne peut être utilisé que par un seul utilisateur.
- Un événement a au moins 1 organisateur et une date de fin après la date de début.
- Un groupe a au moins 1 administrateur et 1 membre, et un type public, privé ou secret.
- Un fil de discussion est lié à un groupe **ou** à un événement, jamais aux deux.
- Seuls les membres ou participants peuvent écrire, commenter, poster des photos et répondre aux sondages.
- Seuls les organisateurs créent les sondages et les types de billets.
- Un sondage a au moins 1 question de 2 choix ; chaque participant répond une seule fois, avec un seul choix par question.
- La billetterie n'existe que pour un événement public ; les places sont limitées et une personne obtient un seul billet.
- La shopping list et le covoiturage ne sont disponibles que s'ils sont activés sur l'événement ; chaque objet apporté est unique.

## Codes de réponse

| Code | Signification |
|---|---|
| 200 | OK |
| 201 | Créé |
| 400 | Données invalides |
| 403 | Action non autorisée |
| 404 | Introuvable |
| 409 | Doublon ou complet |