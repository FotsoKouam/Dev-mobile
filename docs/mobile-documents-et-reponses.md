# Application mobile : documents, recherche, réponses enregistrées et signalées

## Écrans
| Écran | Où | Fonctionne hors ligne |
|---|---|---|
| Documents | onglet « Documents » | Oui : liste mise en cache, documents déjà téléchargés consultables |
| Recherche | onglet « Recherche » | Oui, dans les passages déjà reçus ; en ligne, dans tous les documents autorisés |
| Réponses enregistrées | tiroir de navigation | Oui |
| Boutons enregistrer / signaler | sous chaque réponse du chat | Oui (le signalement part au retour du réseau) |

Les étudiants **n'importent pas** de documents depuis le mobile (consigne orale du professeur) : l'import se fait uniquement depuis le portail web.

## Routes serveur utilisées
- `GET /api/me/documents` : documents autorisés (pagination, recherche par nom)
- `GET /api/me/documents/manifest` : liste légère (version, taille, somme de contrôle) pour détecter ce qui a changé
- `GET /api/me/documents/:id/download` : fichier ; 404 si le document n'est pas autorisé
- `POST /api/search/passages` : passages classés pour la recherche directe
- `POST /api/answer-reports` : **à créer côté serveur (partie P3)** : `{ messageId, reason, comment? }`.
  Tant qu'elle n'existe pas, les signalements restent en attente sur le téléphone, sans perte.

## Règles de fonctionnement
- Un document est « obsolète » quand une version plus récente existe : le bouton devient « Mettre à jour » ; l'ancien fichier n'est supprimé qu'après réussite du nouveau téléchargement.
- Un téléchargement interrompu ne laisse pas de fichier partiel utilisable (fichier `.part` vérifié par la taille).
- Un document que l'étudiant n'a plus le droit de voir est retiré de la liste et du téléphone à la synchronisation.
- À la déconnexion, les fichiers téléchargés de l'utilisateur sont supprimés.
- Les listes longues (conversations, dossier, messages, documents, recherche) utilisent `FlatList` : seules les lignes visibles sont créées.

## Liste de contrôle pour tester sur téléphone
1. Documents : la liste apparaît ; télécharger un document ; l'espace occupé augmente ; le retirer.
2. Mode avion : le document téléchargé reste là, la liste reste affichée, le bandeau « hors ligne » apparaît.
3. Réimporter une nouvelle version depuis le portail : « Mettre à jour » apparaît sur le téléphone.
4. Recherche en ligne puis hors ligne (mots déjà vus dans des réponses).
5. Chat : enregistrer une réponse, ouvrir « Réponses enregistrées » depuis le tiroir, retirer le repère.
6. Chat : signaler une réponse (choisir une raison) ; le drapeau devient rouge et le bouton se désactive.
7. Lecteur d'écran (TalkBack) : chaque bouton annonce son nom ; agrandir la taille du texte du téléphone et vérifier qu'aucun texte n'est coupé.
8. Mode sombre : lire les mêmes écrans.
9. Mesurer le temps d'affichage de la liste des documents (objectif : moins de 2 secondes) sur la version publiée, pas en mode développement.
