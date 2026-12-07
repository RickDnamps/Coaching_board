// Partage d'images, de vidéos et de fichiers de sauvegarde (natif Android ou web).
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { isNative } from './platform';

function slug(s: string) {
  return (
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase()
      .slice(0, 40) || 'jeu'
  );
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < buf.length; i += chunk) bin += String.fromCharCode(...buf.subarray(i, i + chunk));
  return btoa(bin);
}

/** Fermer la feuille de partage Android sans choisir d'app rejette avec « Share canceled ». */
function isShareCancel(e: unknown) {
  return /cancel/i.test((e as Error)?.message ?? String(e));
}

/** Ouvre la feuille de partage native ; renvoie false si elle a été fermée sans choisir d'app. */
async function nativeShare(options: Parameters<typeof Share.share>[0]): Promise<boolean> {
  try {
    await Share.share(options);
    return true;
  } catch (e) {
    if (isShareCancel(e)) return false;
    throw e;
  }
}

/** Partage (ou télécharge) un fichier binaire. */
export async function shareBlob(blob: Blob, name: string, title: string): Promise<void> {
  const fileName = `${slug(name)}.${extOf(blob.type)}`;
  if (isNative) {
    const res = await Filesystem.writeFile({ path: fileName, data: await blobToBase64(blob), directory: Directory.Cache });
    await nativeShare({ title, files: [res.uri], dialogTitle: title });
    return;
  }
  const file = new File([blob], fileName, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function extOf(type: string) {
  if (type.includes('png')) return 'png';
  if (type.includes('mp4')) return 'mp4';
  if (type.includes('webm')) return 'webm';
  if (type.includes('json')) return 'json';
  return 'bin';
}

export interface BackupResult {
  /** Où le fichier est enregistré sur l'appareil (null si l'écriture a échoué). */
  where: string | null;
  /** Le fichier a été envoyé à une app (Drive, courriel…). */
  shared: boolean;
}

/**
 * Enregistre la sauvegarde JSON : dans Documents (Android) puis propose de la partager.
 * Lance une erreur si rien de durable n'a été fait (écriture refusée et partage annulé).
 */
export async function saveBackup(json: string): Promise<BackupResult> {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const name = `coaching-board-sauvegarde-${day}.json`;
  if (isNative) {
    let where: string | null = null;
    // Un fichier du même nom laissé par une ancienne installation peut être refusé : on essaie un 2e nom.
    for (const path of [name, `coaching-board-sauvegarde-${day}-${pad(d.getHours())}h${pad(d.getMinutes())}${pad(d.getSeconds())}.json`]) {
      try {
        await Filesystem.writeFile({ path, data: json, directory: Directory.Documents, encoding: Encoding.UTF8 });
        where = `Documents/${path}`;
        break;
      } catch {
        // Android 10 et moins sans permission de stockage : on compte sur le partage.
      }
    }
    const res = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
    const shared = await nativeShare({ title: 'Sauvegarde Coaching Board', files: [res.uri], dialogTitle: 'Envoyer la sauvegarde' }).catch(() => false);
    if (!where && !shared) throw new Error('Sauvegarde non enregistrée');
    return { where, shared };
  }
  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return { where: name, shared: false };
}

/** Ouvre un sélecteur de fichier et renvoie son texte. */
export function pickTextFile(accept = 'application/json,.json'): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = async () => {
      const f = input.files?.[0];
      resolve(f ? await f.text() : null);
    };
    input.click();
  });
}
