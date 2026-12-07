import type { Format } from '../model/types';

export type Position = 'A' | 'D' | 'G' | '?';

export interface TeamPlayer {
  id: string;
  name: string;
  number?: number;
  position: Position;
  /** « Mon joueur » */
  star?: boolean;
  /** Identifiant d'origine (ex. Carte Dek) pour les mises à jour. */
  externalId?: string;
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
  updatedAt: number;
}
