import type { Format } from '../model/types';
import { uid } from '../model/factory';
import type { Line, LineKind, Position, TeamPlayer, TeamRoster } from './types';

export const LINE_KIND_LABEL: Record<LineKind, string> = {
  att: 'Attaque',
  def: 'Défense',
  pp: 'Avantage numérique',
  pk: 'Désavantage numérique',
  g: 'Gardiens',
};
export const LINE_KIND_SHORT: Record<LineKind, string> = { att: 'Att.', def: 'Déf.', pp: 'AN', pk: 'DN', g: 'G' };
export const LINE_KIND_EMOJI: Record<LineKind, string> = { att: '⚡', def: '🛡️', pp: '➕', pk: '➖', g: '🥅' };

/** Postes de chaque case selon le format. */
export function slotRoles(kind: LineKind, format: Format): Position[] {
  switch (kind) {
    case 'att':
      return format === '5c5' ? ['A', 'A', 'A'] : ['A', 'A'];
    case 'def':
      return format === '3c3' ? ['D'] : ['D', 'D'];
    case 'pp':
      return format === '3c3' ? ['A', 'A', 'D'] : format === '4c4' ? ['A', 'A', 'D', 'D'] : ['A', 'A', 'A', 'D', 'D'];
    case 'pk':
      return format === '3c3' ? ['A', 'D'] : format === '4c4' ? ['A', 'D', 'D'] : ['A', 'A', 'D', 'D'];
    case 'g':
      return ['G'];
  }
}

export const POSITION_LABEL: Record<Position, string> = { A: 'Attaquant', D: 'Défenseur', G: 'Gardien', '?': 'À placer' };

export function lineName(kind: LineKind, index: number, format: Format): string {
  if (kind === 'att') return `${format === '5c5' ? 'Trio' : 'Duo'} ${index + 1}`;
  if (kind === 'def') return format === '3c3' ? `Défenseur ${index + 1}` : `Paire ${index + 1}`;
  if (kind === 'pp') return `Avantage ${index + 1}`;
  if (kind === 'pk') return `Désavantage ${index + 1}`;
  return 'Gardien';
}

export function newLine(kind: LineKind, team: TeamRoster): Line {
  const index = team.lines.filter((l) => l.kind === kind).length;
  return { id: uid('l'), kind, name: lineName(kind, index, team.format), slots: slotRoles(kind, team.format).map(() => null) };
}

/** Cases réellement utilisées par une ligne dans ce format (les autres sont gardées en réserve). */
export function visibleSlots(line: Line, format: Format): (string | null)[] {
  return line.slots.slice(0, slotRoles(line.kind, format).length);
}

/**
 * Postes de toutes les cases gardées pour une ligne : celles du format, puis celles
 * en réserve (les postes du 5c5 qui ne servent pas dans ce format).
 */
function storedRoles(kind: LineKind, format: Format): Position[] {
  const roles = slotRoles(kind, format);
  const reserve = [...slotRoles(kind, '5c5')];
  for (const r of roles) {
    const i = reserve.indexOf(r);
    if (i >= 0) reserve.splice(i, 1);
  }
  return [...roles, ...reserve];
}

/** Cases d'une ligne passées d'un format à l'autre : chaque joueur garde son poste (A ou D). */
function remapSlots(line: Line, from: Format, to: Format): (string | null)[] {
  const fromRoles = storedRoles(line.kind, from);
  const byRole = new Map<Position | undefined, (string | null)[]>();
  line.slots.forEach((id, i) => {
    const r = fromRoles[i];
    byRole.set(r, [...(byRole.get(r) ?? []), id]);
  });
  const slots = storedRoles(line.kind, to).map((r) => byRole.get(r)?.shift() ?? null);
  // Ce qui n'a pas de poste connu reste en réserve à la fin : on n'efface personne.
  for (const rest of byRole.values()) slots.push(...rest);
  return slots;
}

/** Nombre de joueurs qui seraient mis de côté (cachés) en passant à ce format. */
export function hiddenByFormat(team: TeamRoster, format: Format): number {
  return team.lines.reduce(
    (n, l) => n + remapSlots(l, team.format, format).slice(slotRoles(l.kind, format).length).filter(Boolean).length,
    0,
  );
}

/**
 * Remet les cases de chaque ligne au nouveau format, poste par poste (un attaquant
 * reste dans une case A, un défenseur dans une case D).
 * On n'efface jamais un joueur : les cases en trop restent cachées en réserve et
 * reviennent si on remet un format plus grand.
 */
export function resizeLines(team: TeamRoster, format: Format): Line[] {
  return team.lines.map((l) => {
    const n = slotRoles(l.kind, format).length;
    const slots = remapSlots(l, team.format, format);
    // Une case qui réapparaît ne doit pas doubler un joueur déjà visible dans la ligne.
    for (let i = 0; i < n; i++) {
      const id = slots[i];
      if (id && slots.indexOf(id) < i) slots[i] = null;
    }
    while (slots.length > n && slots[slots.length - 1] === null) slots.pop();
    return { ...l, slots };
  });
}

/**
 * Place un joueur dans une case. S'il est déjà ailleurs dans la même ligne, les deux
 * cases s'échangent (pas de doublon) ; une copie cachée en réserve est retirée.
 */
export function assignSlot(line: Line, slot: number, playerId: string | null, format: Format): Line {
  const n = slotRoles(line.kind, format).length;
  const slots = [...line.slots];
  while (slots.length <= slot) slots.push(null);
  const prev = slots[slot];
  if (playerId) {
    for (let i = 0; i < slots.length; i++) if (i !== slot && slots[i] === playerId) slots[i] = i < n ? prev : null;
  }
  slots[slot] = playerId;
  while (slots.length > n && slots[slots.length - 1] === null) slots.pop();
  return { ...line, slots };
}

/** Numéro de chandail saisi ou importé (« 0 » et « 00 » sont valides). */
export function parseJersey(value: string | null | undefined): number | undefined {
  const digits = (value ?? '').replace(/\D/g, '');
  return digits === '' ? undefined : Number(digits);
}

/**
 * Lignes automatiques à partir des joueurs présents :
 * attaquants en duos/trios, défenseurs en paires, gardien, puis avantage et désavantage.
 * Les « À placer » complètent là où il manque du monde.
 */
export function autoLines(team: TeamRoster): Line[] {
  // Un même joueur (même id) n'est placé qu'une fois, même s'il est en double dans la liste.
  const unique = [...new Map(team.players.map((p) => [p.id, p])).values()];
  const present = unique.filter((p) => team.present.includes(p.id));
  const byPos = (pos: Position) => present.filter((p) => p.position === pos);
  const forwards = [...byPos('A')];
  const defense = [...byPos('D')];
  const unknown = [...byPos('?')];
  const goalies = byPos('G');
  // Les « À placer » vont où il manque le plus de monde.
  const attSize = slotRoles('att', team.format).length;
  const defSize = slotRoles('def', team.format).length;
  while (unknown.length) {
    const fwdLines = Math.ceil(forwards.length / attSize);
    const defLines = Math.ceil(defense.length / defSize);
    if (defense.length / defSize < forwards.length / attSize || defLines < fwdLines) defense.push(unknown.shift()!);
    else forwards.push(unknown.shift()!);
  }
  const lines: Line[] = [];
  const chunk = (list: TeamPlayer[], size: number) => {
    const out: (string | null)[][] = [];
    for (let i = 0; i < list.length; i += size) {
      const slots: (string | null)[] = list.slice(i, i + size).map((p) => p.id);
      while (slots.length < size) slots.push(null);
      out.push(slots);
    }
    return out;
  };
  chunk(forwards, attSize).forEach((slots, i) => lines.push({ id: uid('l'), kind: 'att', name: lineName('att', i, team.format), slots }));
  chunk(defense, defSize).forEach((slots, i) => lines.push({ id: uid('l'), kind: 'def', name: lineName('def', i, team.format), slots }));
  goalies.forEach((g, i) => lines.push({ id: uid('l'), kind: 'g', name: i === 0 ? 'Gardien partant' : 'Gardien auxiliaire', slots: [g.id] }));

  // Avantage : la 1re ligne d'attaque + la 1re de défense (on complète au besoin).
  const ppRoles = slotRoles('pp', team.format);
  const pkRoles = slotRoles('pk', team.format);
  const fill = (roles: Position[], fwd: TeamPlayer[], def: TeamPlayer[]) => {
    const f = [...fwd];
    const d = [...def];
    return roles.map((r) => (r === 'D' ? d.shift() ?? f.shift() : f.shift() ?? d.shift())?.id ?? null);
  };
  lines.push({ id: uid('l'), kind: 'pp', name: lineName('pp', 0, team.format), slots: fill(ppRoles, forwards, defense) });
  // Désavantage : on préfère la 2e vague pour reposer la 1re.
  const fwd2 = forwards.slice(attSize).concat(forwards.slice(0, attSize));
  const def2 = defense.slice(defSize).concat(defense.slice(0, defSize));
  lines.push({ id: uid('l'), kind: 'pk', name: lineName('pk', 0, team.format), slots: fill(pkRoles, fwd2, def2) });
  return lines;
}

/** Nombre de lignes (hors avantage/désavantage) où un joueur est placé. */
export function usage(team: TeamRoster, playerId: string): number {
  return team.lines.filter((l) => (l.kind === 'att' || l.kind === 'def') && visibleSlots(l, team.format).includes(playerId)).length;
}
