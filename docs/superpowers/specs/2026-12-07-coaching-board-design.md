# Coaching Board — tableau tactique de dek hockey

Document de conception — 2026-12-07
Repo : github.com/RickDnamps/Coaching_board · dossier local `J:\Claude_Project\Coaching_board`

## 1. Intention et pourquoi

Eric veut montrer à son gars, sur une tablette ou un téléphone, **quoi faire et quoi ne pas faire** au dek hockey : placer des joueurs, les faire bouger, montrer les passes et les tirs, et rejouer le jeu en animation. Les apps existantes (ex. « Ice Hockey Tactic Board ») sont laides, pensées pour la glace, en anglais, avec des pubs. Aucune app ne fait le dek hockey ni la comparaison « bon jeu / mauvais jeu ».

L'app doit faire **« wow »** : belle surface de dek, animations fluides, jeux déjà prêts, en français québécois.

Utilisateurs : Eric et son gars d'abord. Plus tard possiblement d'autres coachs, parents ou joueurs adultes (ligues de garage) → texte neutre (« joueur », pas « enfant »), pas d'effets enfantins imposés.

Usages : (1) préparer et revoir des jeux à la maison, (2) montrer un jeu rapidement au bord de la surface. Les deux comptent.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs (v1)**
- Une vraie surface de **dek** (pas de glace) magnifique, qui s'adapte au **téléphone et à la tablette**.
- Formats **3c3, 4c4, 5c5**, avec ou sans gardien, choisis à la création d'un jeu.
- Créer un jeu **par étapes** (approche A, voir §4) avec flèches de hockey modifiables après coup.
- **Bon / Pas bon** : une variante « erreur » d'un même jeu, jouable seule ou **côte à côte** avec la bonne version.
- **Bibliothèque de jeux prêts** (~20) propres au dek, en français, animés.
- Fonctionne **100 % sans wifi**. Aucun compte, aucun serveur, aucune pub, aucun pistage.
- Distribuée en **APK Android**, code sur GitHub.

**Non-objectifs (v1)**
- Publication Play Store / App Store (plus tard, possiblement).
- Vue 3D « à hauteur de joueur » (phase 2).
- Mode « enregistrement en direct » (approche B, bonus plus tard).
- Synchronisation entre appareils, comptes, cloud.
- Gestion d'équipe, calendrier, statistiques (c'est le rôle de Carte Dek).

**Anti-objectifs (échec même si ça « marche »)**
- Ressembler à une patinoire de glace (lignes bleues, cercles de zone).
- Des flèches impossibles à corriger, ou une annulation qui ne fonctionne pas (plainte n° 1 contre les apps existantes).
- Petits boutons difficiles à toucher, menus profonds : au bord de la surface, il faut que ça aille vite.
- Animations saccadées ou qui « sautent » d'une position à l'autre.
- Perdre des jeux créés.

## 3. Contraintes

- Android (tablette + téléphone) d'abord ; le code ne doit pas fermer la porte à iPad/iPhone.
- Hors ligne complet : tout le contenu (y compris la bibliothèque) est embarqué dans l'APK.
- Développement sur Windows par Eric + Claude ; stack déjà connue : React + Vite + TypeScript, Capacitor 8 (déjà installé dans un autre projet).
- Interface 100 % en français québécois.
- Doit rester fluide (60 i/s) sur une tablette Android milieu de gamme.

## 4. Approches considérées

**A. Jeu par étapes — CHOISIE par Eric.** On place les joueurs ; chaque déplacement crée une étape ; l'app anime en douceur entre les étapes ; la balle suit les passes. Les flèches restent modifiables. Une variante « Pas bon » part d'une étape du jeu et montre l'erreur. Propre, corrigeable, idéale pour enseigner, et c'est le format naturel de la bibliothèque.

**B. Enregistrement en direct.** On bouge les joueurs au doigt et l'app enregistre comme une vidéo. Rapide, mais difficile à corriger et moins propre. Écartée comme base ; mode bonus possible plus tard.

**C. A + vue 3D dès le départ.** Wow maximum, mais double le travail avant une première version utilisable. Reportée en phase 2.

**Techno** (décision de Claude, Eric a confirmé l'APK) : React + Vite + TypeScript, rendu de la surface avec **Konva / react-konva** (canevas 2D, glisser-déposer et détection de toucher intégrés), animations hors React via `Konva.Animation`, emballé en APK avec **Capacitor**. Écartés : Flutter / Kotlin natif (nouveau langage, rien de visible de plus pour Eric), tldraw (licence payante), SVG pur (lent sur Android avec ombres/filtres), PixiJS (plus rapide mais tout à refaire à la main ; plan B si les effets dépassent Canvas 2D).

Pourquoi l'APK plutôt qu'une app web installée (contrairement à Carte Dek et Burgernomics) : Eric veut une app fiable sans wifi à l'aréna ; les données d'une APK ne risquent pas d'être effacées par le navigateur.

## 5. Ce qui a été décidé

### 5.1 La surface de dek
- Proportions environ **2:1** (taille réglable dans les réglages ; défaut ~ 160 × 80 pi), coins arrondis, bandes, sol en tuiles de sport-court (bleu par défaut, couleur au choix).
- Marquages : **ligne centrale**, **cercle central**, **5 points de mise au jeu** (centre + 2 par zone), **lignes des buts**, filets.
- **Pas de lignes bleues, pas de cercles de zone.**
- Zone du gardien : **rectangle** ou **demi-cercle** (réglage).
- Option secondaire : demi-surface (pour les jeux offensifs / défensifs en zone).
- Rendu soigné : texture subtile, ombres douces sous les joueurs et sur les bandes, éclairage « soirée sous les lumières ». La surface est un calque statique mis en cache (performance).

### 5.2 Formats et joueurs
- À la création : format **3c3 / 4c4 / 5c5**, avec ou sans gardien ; le dernier choix est retenu.
- Positions de départ automatiques selon le format (ex. 3c3 : 2 attaquants + 1 défenseur).
- Deux équipes (couleurs au choix), jetons numérotés **gros** (cible tactile ≥ 48 px), nom optionnel (ex. le prénom du gars), rôle (C, AG, AD, D, G).
- Objets : balle, cônes, filets.

### 5.3 Créer un jeu (éditeur)
- **Étape** = positions de départ + actions des joueurs pendant cette étape.
- Glisser un joueur crée son déplacement de l'étape courante ; le tracé est lissé en courbe.
- Types de flèches (notation hockey) : **patiner** (trait plein), **patiner avec la balle** (ondulé), **reculer** (zigzag), **passe** (pointillé), **tir** (double trait vers le filet), **arrêt** (barre). Choix par outil dans la barre ; reconnaissance par geste = amélioration ultérieure si simple.
- Chaque flèche peut être **sélectionnée, pliée (poignées), changée de type ou supprimée** seule.
- **Annuler / rétablir** illimité et fiable.
- La balle colle au porteur ; une passe la fait voyager vers le receveur.
- Annotations : texte court, zone surlignée, trait libre (stylet avec pression si dispo).
- Légende par étape (ex. « Le D monte à la pointe »).
- Ajouter / dupliquer / supprimer / réordonner les étapes.

### 5.4 Lecture
- Lecture animée continue, étape suivante / précédente, vitesse 0,5× / 1×, barre de défilement.
- Mouvements à vitesse constante le long des courbes, avec accélération douce.
- Traînées de mouvement courtes ; « fantômes » optionnels des positions précédentes.

### 5.5 Bon / Pas bon
- Un jeu a une version **Bon** (verte ✓) et peut avoir une ou plusieurs variantes **Pas bon** (rouge ✗) avec une note « pourquoi ».
- Une variante part d'une étape de la bonne version (même départ) puis diverge.
- **Côte à côte** : deux surfaces synchronisées qui jouent en même temps (tablette à l'horizontale ; sur téléphone, l'une au-dessus de l'autre ou bascule rapide).

### 5.6 Bibliothèque de jeux prêts
- ~20 jeux animés, en lecture seule, que l'on peut **dupliquer pour modifier**.
- Classés : Attaque, Défense, Relances et sorties de zone, Mises au jeu, Avantage / désavantage numérique, **Erreurs à éviter**.
- Contenu de départ (adapté du catalogue de recherche) : redonne (une-deux), triangle offensif, cycle, jeu derrière le filet, 2 contre 1, écran et retour, longue passe (pas de hors-jeu), homme à homme 3c3, carré et losange 4c4, protéger l'enclave, repli défensif, échec avant, **relance derrière le filet**, relance de la zone centrale, sortie de zone, mise au jeu, avantage numérique, désavantage numérique ; erreurs : regarder la balle, tout le monde sur la balle, filet laissé seul, passe à l'aveugle en zone défensive, traîner derrière son filet (compte de 5 s).
- Chaque jeu indique les formats où il s'applique ; les jeux propres au dek sont identifiés.
- Les jeux sont écrits sous forme de données (JSON/TS) dans le repo.

### 5.7 Mes jeux et partage
- Liste « Mes jeux » avec recherche et étiquettes.
- Stockage local dans l'appareil.
- **Sauvegarde / restauration** de tous les jeux dans un fichier (pour ne jamais rien perdre, ex. changement de tablette).
- Partage d'un jeu en **image** (v1) et en **vidéo MP4** (v1 si l'encodeur de l'appareil le permet, sinon image seulement) via le menu de partage Android (Messenger, textos).

### 5.8 Adaptation à l'écran
- **Tablette à l'horizontale** : surface au centre, outils sur le côté, étapes en bas. Écran principal pour créer et présenter.
- **Téléphone** : surface en grand (verticale si l'écran est à la verticale), barre d'outils réduite en bas. Optimisé pour regarder et montrer vite ; l'édition reste possible.
- Écran gardé allumé pendant la lecture.

### 5.9 Look général
- Thème sombre « aréna de soir » par défaut, accents de couleur vifs, typographie sportive, transitions animées entre écrans. Pas de look « app de bureau ».
- Aucune pub, aucun pistage, aucun compte.

## 6. Modèle de données (esquisse)

Coordonnées en **unités de surface** (indépendantes de l'écran). Une pièce = joueur, balle, cône. Un jeu (`Play`) contient les pièces, le format et des **variantes** (`Variant`, verdict `good` / `bad`) ; une variante a des **étapes** (`Step`) avec positions de départ, porteur de balle, actions (`Action` : pièce, type de flèche, courbe de Bézier, début/fin relatifs dans l'étape, receveur de passe) et annotations. Une variante « bad » indique l'étape où elle diverge. Le schéma est versionné pour permettre les migrations.

## 7. Décisions prises par Claude après la relecture

Eric (2026-12-07) : « fais le gros de la job sans trop me questionner, prends les décisions ». Questions du relecteur tranchées ainsi :

1. **Variante « Pas bon » = copie** du jeu au moment de sa création (pas de lien vivant). On choisit l'étape de départ ; les étapes jusqu'à celle-là sont copiées, la suite diverge. Côte à côte : les deux jouent depuis l'étape 1, synchronisées **par numéro d'étape** (chaque étape attend la plus longue des deux).
2. **Une étape contient les mouvements de plusieurs joueurs.** Glisser un joueur ajoute ou remplace *son* mouvement dans l'étape courante ; le bouton « + Étape » passe à la suivante (positions de fin = positions de départ de la nouvelle étape). Dans une étape, tous les mouvements partent ensemble, sauf : une **passe ou un tir part quand le porteur a fini son déplacement** de l'étape. Durée d'étape = le plus long mouvement à vitesse standard (réglable par l'utilisateur avec un curseur de vitesse globale). Précision §4 : « chaque déplacement crée une étape » doit se lire « chaque étape regroupe des déplacements ».
3. **Jeu de bibliothèque = un seul format** (3c3 ou 4c4 surtout ; certains jeux existent en deux versions séparées). La bibliothèque se filtre par format.
4. **Coordonnées normalisées** à la surface (x de 0 à 1 sur la longueur, y de 0 à 1 sur la largeur). Changer la taille de la surface étire tout proportionnellement. La « demi-surface » est une **vue** (zoom sur une moitié) enregistrée avec le jeu, pas une autre surface.
5. Le catalogue de recherche est dans `docs/research/2026-12-07-dek-hockey-regles-et-jeux.md`. Les jeux suivent les règles communes (pas de contact, pas de hors-jeu) ; ceux qui dépendent d'une ligue (compte de 5 s, relance derrière le filet) sont marqués « selon la ligue ».
6. Appareils cibles inconnus : on vise **Android 10+** (WebView récente), budget de performance d'une tablette milieu de gamme. Export MP4 via WebCodecs si disponible, sinon image seulement. Konva au départ.

### 7.1 Ajout d'Eric (2026-12-07) : préparer ses lignes

« L'application pourrait aussi servir au coach à préparer ses lignes… attaque, défense, désavantage… »

- Écran **Mon équipe** : liste des joueurs (prénom, numéro, position préférée, « mon joueur »).
- **Alignements** : trios/duos d'attaque, paires de défense, gardiens, unités d'**avantage numérique** et de **désavantage numérique**, adaptés au format (3c3 / 4c4 / 5c5). On remplit les cases en touchant un joueur puis une case (et en glissant sur tablette).
- Vue visuelle de chaque ligne sur une mini-surface, et vue « banc » pour le match (ordre des présences).
- Un jeu peut **utiliser une ligne** : les jetons de l'équipe home prennent les prénoms et numéros de la ligne choisie.
- Tout reste local, comme les jeux, et fait partie de la sauvegarde.
- **Lien avec Carte Dek** (demande d'Eric) : « Importer mon équipe » quand il y a du réseau → choisir la ligue / division / équipe → les joueurs arrivent automatiquement (prénom, numéro, position) depuis les données de Carte Dek (ou la ligue qu'elle utilise). Ensuite : **cocher les présents** du jour, et faire les lignes avec eux. La liste est gardée sur l'appareil pour l'utiliser sans wifi. Source exacte à confirmer en lisant le projet Carte Dek (`J:\Claude_Project\carte-joueur-hockey`).

## 8. Laissé au constructeur

- Choix exacts des bibliothèques secondaires (stockage local, export vidéo, lissage des tracés) et leurs versions.
- Détails visuels précis (palette, polices, icônes), dans l'esprit du §5.9.
- Positions de départ exactes par format, et le contenu détaillé de chaque jeu de la bibliothèque.
- Signature de l'APK et façon de la distribuer depuis GitHub.
- Stratégie de tests.
- Découpage en étapes de développement.
