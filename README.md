# Coaching Board — tableau tactique de dek hockey

Application Android (tablette et téléphone) pour dessiner, animer et expliquer des jeux de **dek hockey** :
quoi faire, et quoi ne pas faire. Tout fonctionne **sans internet** ; aucune pub, aucun compte.

## Ce que ça fait

- **Vraie surface de dek** : ligne centrale, 5 points de mise au jeu, zone du gardien (rectangle ou demi-cercle), pas de lignes bleues.
- **Formats** 3 contre 3, 4 contre 4, 5 contre 5, avec ou sans gardiens.
- **Jeux par étapes** : on glisse un joueur pour dessiner son déplacement, la balle suit les passes, flèches de hockey
  (patiner, avec la balle, reculer, passe, tir, arrêt), chaque flèche reste modifiable, annuler / rétablir.
- **Lecture animée** avec sous-titres, traînées et « BUT! ».
- **Bon / Pas bon** : versions « erreur » d'un même jeu et vue **côte à côte** synchronisée.
- **Bibliothèque** de 23 jeux prêts (attaque, défense, relances, mise au jeu, avantage / désavantage, erreurs à éviter).
- **Mon équipe** : import de l'alignement depuis **Carte Dek** (internet requis une fois), présences du jour,
  **lignes automatiques** (attaque, défense, avantage, désavantage, gardiens), mode banc, et « Prendre une ligne » dans un jeu.
- **Partage** en vidéo MP4 ou en image ; **sauvegarde / restauration** de tous les jeux et équipes.

## Développement

```bash
npm install
cp .env.example .env      # adresse publique de Carte Dek (import d'équipe)
npm run dev               # http://localhost:5173
npm test                  # moteur d'animation, bibliothèque, lignes
```

## APK Android

```bash
npm run android:apk       # build web + cap sync + gradle → release/CoachingBoard-<version>.apk
```

La clé de signature (`android/keystore/`, `android/keystore.properties`) n'est **pas** dans Git.
Sans elle, l'APK produit n'est pas signé. Garde-la précieusement : elle est nécessaire pour mettre à jour l'app.

## Organisation

- `src/model` : types, géométrie, moteur d'animation (`timeline.ts`), surface (`rink.ts`).
- `src/board` : surface interactive (Konva) et flèches.
- `src/editor`, `src/compare`, `src/home`, `src/team` : écrans.
- `src/library/plays` : jeux de la bibliothèque, écrits avec le petit langage de `src/library/dsl.ts`.
- `docs/` : conception et recherche (règles du dek, catalogue de jeux).
