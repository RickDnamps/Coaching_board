import type { Format } from '../model/types';

export type Position = 'A' | 'D' | 'G' | '?';

export interface TeamPlayer {
  id: string;
  name: string;
  number?: number;
  position: Position;
  /** « Mon joueur » */
  star?: boolean;
  /** Lance de la gauche (G) ou de la droite (D). */
  shoots?: 'G' | 'D';
  /** Côté où il joue d'habitude (vu en attaquant vers le filet adverse). */
  side?: 'G' | 'D';
  /** Identifiant d'origine (ex. Carte Dek) pour les mises à jour. */
  externalId?: string;
  /** Prénom corrigé à la main : l'actualisation depuis Carte Dek le garde. */
  nameManual?: boolean;
}

export type LineKind = 'att' | 'def' | 'pp' | 'pk' | 'g';

export interface Line {
  id: string;
  kind: LineKind;
  name: string;
  /** Une case par poste ; null = vide. */
  slots: (string | null)[];
}

export interface TeamRoster {
  id: string;
  name: string;
  format: Format;
  players: TeamPlayer[];
  /** Joueurs présents aujourd'hui (ids). */
  present: string[];
  lines: Line[];
  /** Provenance (import Carte Dek), pour pouvoir actualiser. */
  source?: { kind: 'cartedek'; label: string; ref: string; importedAt: number };
  /** Couleurs de l'équipe (tirées du logo ou du nom) : jeton + contour. */
  colors?: { primary: string; accent: string };
  /** Les couleurs ont été choisies à la main : l'actualisation ne les remplace pas. */
  colorsManual?: boolean;
  /** Logo réduit (data URL), gardé sur l'appareil pour l'usage hors ligne. */
  logo?: string;
  updatedAt: number;
}
