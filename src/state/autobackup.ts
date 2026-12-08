// Sauvegarde automatique en double (APK seulement).
//
// La base IndexedDB du WebView peut être déclarée « corrompue » et effacée par Android après
// un arrêt brutal (batterie à plat, plantage). Pour ne jamais perdre l'équipe ni les jeux, une
// copie complète est réécrite dans un fichier de l'app après chaque changement, et relue au
// démarrage si la base est vide.
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { db } from './db';
import { isNative } from '../platform';

const FILE = 'coaching-board-autosave.json';
const TMP = 'coaching-board-autosave.tmp.json';
let timer: ReturnType<typeof setTimeout> | undefined;
let restoring = false;

async function writeBackup() {
  const [plays, teams] = await Promise.all([db.plays.toArray(), db.teams.toArray()]);
  // Une base vidée par l'utilisateur est aussi copiée (sinon ses suppressions reviendraient).
  // Après un effacement par Android, aucune écriture n'a lieu avant la récupération du démarrage.
  const json = JSON.stringify({ app: 'coaching-board', version: 1, savedAt: new Date().toISOString(), plays, teams });
  // Écrit dans un fichier temporaire puis le renomme : la copie est toujours complète.
  await Filesystem.writeFile({ path: TMP, data: json, directory: Directory.Data, encoding: Encoding.UTF8 });
  await Filesystem.rename({ from: TMP, to: FILE, directory: Directory.Data, toDirectory: Directory.Data });
}

/** Programme une copie (regroupe les changements rapprochés). */
export function scheduleBackup() {
  if (!isNative || restoring) return;
  clearTimeout(timer);
  timer = setTimeout(() => writeBackup().catch(() => undefined), 1200);
}

/** Au démarrage : si la base est vide mais qu'une copie existe, on récupère tout. Renvoie le nombre d'éléments récupérés. */
export async function restoreIfEmpty(): Promise<number> {
  if (!isNative) return 0;
  try {
    const [p, t] = await Promise.all([db.plays.count(), db.teams.count()]);
    if (p || t) return 0;
    const file = await Filesystem.readFile({ path: FILE, directory: Directory.Data, encoding: Encoding.UTF8 }).catch(() => null);
    if (!file || typeof file.data !== 'string') return 0;
    const data = JSON.parse(file.data) as { plays?: unknown[]; teams?: unknown[] };
    restoring = true;
    const plays = Array.isArray(data.plays) ? data.plays : [];
    const teams = Array.isArray(data.teams) ? data.teams : [];
    if (plays.length) await db.plays.bulkPut(plays as never[]);
    if (teams.length) await db.teams.bulkPut(teams as never[]);
    return plays.length + teams.length;
  } catch {
    return 0;
  } finally {
    restoring = false;
  }
}

// Toute écriture dans les jeux ou les équipes déclenche une copie.
for (const table of [db.plays, db.teams]) {
  table.hook('creating', () => void scheduleBackup());
  table.hook('updating', () => void scheduleBackup());
  table.hook('deleting', () => void scheduleBackup());
}
