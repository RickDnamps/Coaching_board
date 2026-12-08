import Dexie, { type Table } from 'dexie';
import type { Play } from '../model/types';
import type { TeamRoster } from '../team/types';

class BoardDB extends Dexie {
  plays!: Table<Play, string>;
  teams!: Table<TeamRoster, string>;
  constructor() {
    // « strict » : chaque enregistrement est écrit sur le disque tout de suite (pas de perte si l'app est tuée).
    super('coaching-board', { chromeTransactionDurability: 'strict' });
    this.version(1).stores({ plays: 'id, updatedAt, category, format' });
    this.version(2).stores({ plays: 'id, updatedAt, category, format', teams: 'id, updatedAt' });
  }
}

export const db = new BoardDB();

// Demande au navigateur de ne jamais effacer nos données (sans effet dans l'APK, inoffensif).
if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
  navigator.storage.persist().catch(() => undefined);
}

export const savePlay = (play: Play) => db.plays.put({ ...play, updatedAt: Date.now() });
export const deletePlay = (id: string) => db.plays.delete(id);
export const listPlays = () => db.plays.orderBy('updatedAt').reverse().toArray();
export const getPlay = (id: string) => db.plays.get(id);

/** Sauvegarde de tous les jeux dans un objet JSON. */
export async function exportAll(): Promise<string> {
  const plays = await db.plays.toArray();
  return JSON.stringify({ app: 'coaching-board', version: 1, exportedAt: new Date().toISOString(), plays }, null, 1);
}

/** Restaure (fusionne) des jeux depuis une sauvegarde. Renvoie le nombre de jeux importés. */
export async function importAll(json: string): Promise<number> {
  const data = JSON.parse(json);
  const plays: Play[] = Array.isArray(data) ? data : data?.plays;
  if (!Array.isArray(plays)) throw new Error('Fichier de sauvegarde invalide');
  const valid = plays.filter((p) => p && typeof p.id === 'string' && Array.isArray(p.variants) && Array.isArray(p.pieces));
  await db.plays.bulkPut(valid);
  return valid.length;
}
