// Lien avec Carte Dek : on réutilise sa fonction publique « nbhpa » (ligues, saisons,
// classements, alignements de la ligue). Rien n'est écrit chez Carte Dek.
//
// - Dans l'APK : le plugin CapacitorHttp fait les requêtes en natif (pas de CORS).
// - En développement : Vite relaie /cartedek vers Supabase (voir vite.config.ts).
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { Format } from '../model/types';

const URL_ = (import.meta.env.VITE_CARTEDEK_URL as string | undefined)?.replace(/\/+$/, '');
const KEY = import.meta.env.VITE_CARTEDEK_KEY as string | undefined;
const BASE = import.meta.env.DEV ? '/cartedek' : URL_;

export interface League {
  id: number;
  name: string;
}
export interface Season {
  id: number;
  name: string;
}
export interface Division {
  id: number;
  name: string;
}
export interface Category {
  id: number;
  name: string;
  seasonIds: number[];
  divisions: Division[];
}
export interface Menus {
  seasons: Season[];
  categories: Category[];
}
export interface DivisionQuery {
  leagueId: number;
  seasonId: number;
  categoryId: number;
}
export interface StandingsRow {
  rank: number;
  teamCode: string | null;
  name: string;
}
export interface RosterPlayer {
  playerId: string;
  fullName: string;
  kind: 'skater' | 'goalie';
  number: string | null;
}

export class CarteDekError extends Error {}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  if (!BASE || !KEY) throw new CarteDekError('Lien avec Carte Dek non configuré.');
  // Dans l'APK, CapacitorHttp ignore AbortSignal : le délai passe par Promise.race.
  const ctl = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      ctl.abort();
      reject(new CarteDekError('Carte Dek met trop de temps à répondre. Vérifie ta connexion et réessaie.'));
    }, 20_000);
  });
  const request = (async () => {
    const res = await fetch(`${BASE}/functions/v1/nbhpa`, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
    if (res.status === 429) throw new CarteDekError('Trop de recherches d’un coup. Réessaie dans quelques minutes.');
    if (!res.ok) throw new CarteDekError('Carte Dek ne répond pas pour l’instant.');
    return (await res.json()) as T;
  })();
  // La requête perdante peut échouer plus tard : on évite une erreur non gérée.
  request.catch(() => undefined);
  try {
    return await Promise.race([request, timeout]);
  } catch (e) {
    if (e instanceof CarteDekError) throw e;
    throw new CarteDekError('Pas de connexion internet (ou Carte Dek est injoignable).');
  } finally {
    clearTimeout(timer);
  }
}

export const carteDek = {
  leagues: async () => (await call<{ leagues: League[] }>({ action: 'leagues' })).leagues,
  menus: (leagueId: number) => call<Menus>({ action: 'menus', leagueId }),
  standings: async (q: DivisionQuery) => (await call<{ rows: StandingsRow[] }>({ action: 'standings', ...q })).rows ?? [],
  teams: async (q: DivisionQuery) => (await call<{ teams: string[] }>({ action: 'teams', ...q })).teams ?? [],
  roster: async (q: DivisionQuery & { teamCode: string }) => (await call<{ players: RosterPlayer[] }>({ action: 'roster', ...q })).players ?? [],
  /** Logo de l'équipe tel que la ligue l'affiche (image), ou null s'il n'y en a pas. */
  teamLogo: (q: DivisionQuery & { teamCode: string; teamName?: string }) => callImage({ action: 'teamLogo', ...q }),
};

async function callImage(body: Record<string, unknown>): Promise<Blob | null> {
  if (!BASE || !KEY) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), 15_000);
  });
  const request = (async () => {
    if (Capacitor.isNativePlatform()) {
      // Dans l'APK, le fetch natif ne rend pas les images : on demande les octets en base64.
      const r = await CapacitorHttp.post({
        url: `${BASE}/functions/v1/nbhpa`,
        headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
        data: body,
        responseType: 'blob',
      });
      const type = String(r.headers['Content-Type'] ?? r.headers['content-type'] ?? '');
      if (r.status !== 200 || !type.startsWith('image/') || typeof r.data !== 'string') return null;
      const bin = atob(r.data);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes.length ? new Blob([bytes], { type }) : null;
    }
    const res = await fetch(`${BASE}/functions/v1/nbhpa`, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') ?? '';
    if (!type.startsWith('image/')) return null;
    const blob = await res.blob();
    return blob.size > 0 ? blob : null;
  })().catch(() => null);
  try {
    return await Promise.race([request, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Devine le format à partir du nom de saison ou de catégorie (« (4x4) », « 3x3 »…). */
export function guessFormat(...names: string[]): Format | undefined {
  const s = names.join(' ').toLowerCase();
  if (/3\s*[x×c]\s*3|3 contre 3/.test(s)) return '3c3';
  if (/4\s*[x×c]\s*4|4 contre 4/.test(s)) return '4c4';
  if (/5\s*[x×c]\s*5|5 contre 5/.test(s)) return '5c5';
  return undefined;
}

/** « Prénom Nom » ou « Nom, Prénom » → prénom + initiale (affichage sur les jetons). */
export function shortName(full: string): string {
  const clean = full.trim().replace(/\s+/g, ' ');
  if (clean.includes(',')) {
    const [last, first] = clean.split(',').map((x) => x.trim());
    return first ? `${first} ${last.charAt(0)}.` : last;
  }
  const parts = clean.split(' ');
  if (parts.length < 2) return clean;
  return `${parts[0]} ${parts[parts.length - 1].charAt(0)}.`;
}
