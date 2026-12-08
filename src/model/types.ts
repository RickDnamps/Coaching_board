// Modèle de données d'un jeu de dek hockey.
//
// Coordonnées : normalisées sur la surface. x va de 0 (bout gauche) à 1 (bout droit)
// sur la longueur, y de 0 (bande du haut) à 1 (bande du bas) sur la largeur.
// L'équipe « home » attaque vers la droite (x = 1) par convention.

export type Team = 'home' | 'away';
export type Role = 'C' | 'AG' | 'AD' | 'A' | 'D' | 'G';
export type Format = '3c3' | '4c4' | '5c5';
export type CreaseStyle = 'rect' | 'half';
export type Verdict = 'good' | 'bad';
export type Category = 'attaque' | 'defense' | 'relance' | 'miseaujeu' | 'special' | 'erreurs' | 'autre';
/** Vue de la surface : entière ou zoom sur une moitié. */
export type RinkView = 'full' | 'left' | 'right';

export interface Vec {
  x: number;
  y: number;
}

export interface Piece {
  id: string;
  kind: 'player' | 'cone';
  team?: Team;
  number?: number;
  role?: Role;
  /** Prénom affiché sous le jeton (facultatif). */
  name?: string;
  /** « Mon joueur » : mis en évidence (étoile, halo). */
  star?: boolean;
  /** Lance de la gauche (G) ou de la droite (D) : petit bâton dessiné sur le jeton. */
  shoots?: 'G' | 'D';
}

/** Style d'un déplacement. « Avec la balle » est déduit automatiquement. */
export type MoveStyle = 'skate' | 'backward';

export interface MoveAction {
  id: string;
  type: 'move';
  pieceId: string;
  /** Points de passage (≥ 2). La courbe passe par chacun. Le 1er = position de départ. */
  points: Vec[];
  style: MoveStyle;
  /** Arrêt brusque à la fin (barre perpendiculaire). */
  stop?: boolean;
}

export interface PassAction {
  id: string;
  type: 'pass';
  /** Receveur. Absent : passe dans le vide vers `target` (balle libre). */
  to?: string;
  target?: Vec;
}

export interface ShotAction {
  id: string;
  type: 'shot';
  target: Vec;
  /** Le tir entre dans le filet : effet « BUT! ». */
  goal?: boolean;
}

export type Action = MoveAction | PassAction | ShotAction;
export type BallAction = PassAction | ShotAction;

export interface Annotation {
  id: string;
  type: 'text' | 'zone' | 'ink';
  color: string;
  /** text : position ; zone : centre. */
  pos?: Vec;
  text?: string;
  /** zone : rayons normalisés (rx sur la longueur, ry sur la largeur). */
  rx?: number;
  ry?: number;
  /** ink : points du trait. */
  points?: Vec[];
}

export interface Step {
  id: string;
  actions: Action[];
  caption?: string;
  annotations: Annotation[];
}

export interface BallState {
  /** Porteur de la balle ; absent = balle libre à `pos`. */
  carrier?: string;
  pos?: Vec;
}

export interface Variant {
  id: string;
  name: string;
  verdict: Verdict;
  /** Pourquoi c'est bon / pas bon. */
  note?: string;
  /** Étape (index 0) à partir de laquelle cette variante diverge (informatif). */
  fromStep?: number;
  initial: {
    positions: Record<string, Vec>;
    ball: BallState;
    /** Annotations de la position de départ. */
    annotations: Annotation[];
    caption?: string;
  };
  steps: Step[];
}

export interface RinkSpec {
  lengthFt: number;
  widthFt: number;
  crease: CreaseStyle;
}

export interface Play {
  id: string;
  schemaVersion: 1;
  title: string;
  description?: string;
  category: Category;
  tags: string[];
  format: Format;
  goalies: boolean;
  rink: RinkSpec;
  view: RinkView;
  pieces: Piece[];
  variants: Variant[];
  createdAt: number;
  updatedAt: number;
  source: 'library' | 'user';
  libraryId?: string;
  /** Jeu qui dépend d'une règle de ligue (compte de 5 s, relance derrière le filet…). */
  leagueDependent?: boolean;
}
