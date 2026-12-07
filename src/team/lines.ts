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

/** Remet les cases de chaque ligne à la bonne taille après un changement de format. */
export function resizeLines(team: TeamRoster): Line[] {
  return team.lines.map((l) => {
    const n = slotRoles(l.kind, team.format).length;
    const slots = l.slots.slice(0, n);
    while (slots.length < n) slots.push(null);
    return { ...l, slots };
  });
}

/**
 * Lignes automatiques à partir des joueurs présents :
 * attaquants en duos/trios, défenseurs en paires, gardien, puis avantage et désavantage.
 * Les « À placer » complètent là où il manque du monde.
 */
export function autoLines(team: TeamRoster): Line[] {
  const present = team.players.filter((p) => team.present.includes(p.id));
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
  return team.lines.filter((l) => (l.kind === 'att' || l.kind === 'def') && l.slots.includes(playerId)).length;
}
