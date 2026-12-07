import type { Format, Piece, Play, Role, Step, Team, Variant, Vec } from './types';

let counter = 0;
/** Identifiant court et unique (pas besoin de crypto, ça marche aussi en http). */
export function uid(prefix = ''): string {
  counter = (counter + 1) % 1e6;
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + counter.toString(36);
}

export const FORMAT_LABEL: Record<Format, string> = { '3c3': '3 contre 3', '4c4': '4 contre 4', '5c5': '5 contre 5' };
export const SKATERS: Record<Format, number> = { '3c3': 3, '4c4': 4, '5c5': 5 };

/** Taille de surface par défaut selon le format (pieds). Réglable. */
export const DEFAULT_RINK: Record<Format, { lengthFt: number; widthFt: number }> = {
  '3c3': { lengthFt: 140, widthFt: 70 },
  '4c4': { lengthFt: 150, widthFt: 75 },
  '5c5': { lengthFt: 160, widthFt: 80 },
};

interface Slot {
  role: Role;
  number: number;
  pos: Vec;
}

/** Positions de départ « mise au jeu au centre » pour l'équipe home (attaque vers la droite). */
const HOME_SLOTS: Record<Format, Slot[]> = {
  '3c3': [
    { role: 'C', number: 9, pos: { x: 0.475, y: 0.5 } },
    { role: 'A', number: 17, pos: { x: 0.42, y: 0.24 } },
    { role: 'D', number: 4, pos: { x: 0.3, y: 0.62 } },
  ],
  '4c4': [
    { role: 'C', number: 9, pos: { x: 0.475, y: 0.5 } },
    { role: 'A', number: 17, pos: { x: 0.42, y: 0.22 } },
    { role: 'D', number: 4, pos: { x: 0.3, y: 0.34 } },
    { role: 'D', number: 7, pos: { x: 0.3, y: 0.7 } },
  ],
  '5c5': [
    { role: 'C', number: 9, pos: { x: 0.475, y: 0.5 } },
    { role: 'AG', number: 17, pos: { x: 0.42, y: 0.2 } },
    { role: 'AD', number: 11, pos: { x: 0.42, y: 0.8 } },
    { role: 'D', number: 4, pos: { x: 0.3, y: 0.34 } },
    { role: 'D', number: 7, pos: { x: 0.3, y: 0.66 } },
  ],
};

const AWAY_NUMBERS = [19, 22, 3, 5, 14];

export function makePieces(format: Format, goalies: boolean): { pieces: Piece[]; positions: Record<string, Vec> } {
  const pieces: Piece[] = [];
  const positions: Record<string, Vec> = {};
  const add = (team: Team, role: Role, number: number, pos: Vec) => {
    const id = `${team === 'home' ? 'h' : 'a'}${role}${number}`;
    pieces.push({ id, kind: 'player', team, role, number });
    positions[id] = pos;
  };
  HOME_SLOTS[format].forEach((s) => add('home', s.role, s.number, s.pos));
  if (goalies) add('home', 'G', 30, { x: 0.085, y: 0.5 });
  HOME_SLOTS[format].forEach((s, i) => {
    // En face : miroir sur la longueur (et sur la largeur pour garder la gauche/droite du joueur).
    const pos = { x: 1 - s.pos.x, y: 1 - s.pos.y };
    if (s.role === 'C') pos.x = 0.525;
    add('away', s.role, AWAY_NUMBERS[i], pos);
  });
  if (goalies) add('away', 'G', 1, { x: 0.915, y: 0.5 });
  return { pieces, positions };
}

export function emptyStep(): Step {
  return { id: uid('s'), actions: [], annotations: [] };
}

export function newPlay(opts: { title: string; format: Format; goalies: boolean; crease?: 'rect' | 'half' }): Play {
  const { pieces, positions } = makePieces(opts.format, opts.goalies);
  const homeC = pieces.find((p) => p.team === 'home' && p.role === 'C');
  const now = Date.now();
  const variant: Variant = {
    id: uid('v'),
    name: 'Bon jeu',
    verdict: 'good',
    initial: { positions, ball: { carrier: homeC?.id }, annotations: [] },
    steps: [emptyStep()],
  };
  return {
    id: uid('p'),
    schemaVersion: 1,
    title: opts.title,
    category: 'autre',
    tags: [],
    format: opts.format,
    goalies: opts.goalies,
    rink: { ...DEFAULT_RINK[opts.format], crease: opts.crease ?? 'rect' },
    view: 'full',
    pieces,
    variants: [variant],
    createdAt: now,
    updatedAt: now,
    source: 'user',
  };
}

/** Copie profonde avec de nouveaux identifiants de jeu (pour « dupliquer »). */
export function clonePlay(play: Play, patch: Partial<Play> = {}): Play {
  const copy: Play = structuredClone(play);
  const now = Date.now();
  return { ...copy, id: uid('p'), createdAt: now, updatedAt: now, source: 'user', libraryId: undefined, ...patch };
}

/** Variante « Pas bon » : copie des étapes avant `fromStep`, puis on diverge. */
export function makeBadVariant(base: Variant, fromStep: number, count: number): Variant {
  const steps = structuredClone(base.steps.slice(0, Math.max(0, fromStep)));
  steps.push(emptyStep());
  return {
    id: uid('v'),
    name: count > 1 ? `Pas bon ${count}` : 'Pas bon',
    verdict: 'bad',
    note: '',
    fromStep,
    initial: structuredClone(base.initial),
    steps: steps.map((s) => ({ ...s, id: uid('s') })),
  };
}
