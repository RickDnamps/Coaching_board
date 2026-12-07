import { db } from '../state/db';
import type { TeamRoster } from './types';

export const listTeams = () => db.teams.orderBy('updatedAt').reverse().toArray();
export const saveTeam = (t: TeamRoster) => db.teams.put({ ...t, updatedAt: Date.now() });
export const deleteTeam = (id: string) => db.teams.delete(id);

export const exportTeams = () => db.teams.toArray();

/** Restaure les équipes d'une sauvegarde (si présentes). */
export async function importTeams(json: string): Promise<number> {
  const data = JSON.parse(json);
  const teams: TeamRoster[] = Array.isArray(data?.teams) ? data.teams : [];
  const valid = teams.filter((t) => t && typeof t.id === 'string' && Array.isArray(t.players));
  if (valid.length) await db.teams.bulkPut(valid);
  return valid.length;
}
