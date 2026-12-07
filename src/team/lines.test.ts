import { describe, expect, it } from 'vitest';
import { assignSlot, autoLines, hiddenByFormat, parseJersey, resizeLines, slotRoles, usage, visibleSlots } from './lines';
import type { Line, TeamRoster } from './types';

const team = (format: TeamRoster['format'], positions: string): TeamRoster => {
  const players = positions.split('').map((pos, i) => ({ id: 'p' + i, name: 'J' + i, number: i + 1, position: pos as 'A' | 'D' | 'G' | '?' }));
  return { id: 't', name: 'T', format, players, present: players.map((p) => p.id), lines: [], updatedAt: 0 };
};

describe('lignes automatiques', () => {
  it('3c3 : duos d’attaque, défenseurs seuls, gardien, AN et DN', () => {
    const lines = autoLines(team('3c3', 'AAAADDG?'));
    const att = lines.filter((l) => l.kind === 'att');
    const def = lines.filter((l) => l.kind === 'def');
    expect(att.every((l) => l.slots.length === 2)).toBe(true);
    expect(def.every((l) => l.slots.length === 1)).toBe(true);
    expect(lines.find((l) => l.kind === 'g')?.slots[0]).toBe('p6');
    expect(lines.find((l) => l.kind === 'pp')?.slots).toHaveLength(slotRoles('pp', '3c3').length);
    expect(lines.find((l) => l.kind === 'pk')?.slots).toHaveLength(2);
    // Chaque joueur présent (hors gardien) est placé dans une ligne régulière.
    const placed = new Set([...att, ...def].flatMap((l) => l.slots));
    for (const id of ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p7']) expect(placed.has(id)).toBe(true);
  });

  it('les absents ne sont pas placés', () => {
    const t = team('4c4', 'AAAADDDD');
    t.present = t.present.filter((id) => id !== 'p0');
    const placed = autoLines(t).flatMap((l) => l.slots);
    expect(placed).not.toContain('p0');
  });

  it('un joueur en double dans la liste n’est placé qu’une fois', () => {
    const t = team('4c4', 'AADD');
    t.players.push({ ...t.players[0] });
    const regular = autoLines(t).filter((l) => l.kind === 'att' || l.kind === 'def');
    expect(regular.flatMap((l) => l.slots).filter((id) => id === 'p0')).toHaveLength(1);
  });

  it('les « À placer » sont répartis entre attaque et défense', () => {
    const lines = autoLines(team('4c4', '????????'));
    const att = lines.filter((l) => l.kind === 'att').flatMap((l) => l.slots).filter(Boolean);
    const def = lines.filter((l) => l.kind === 'def').flatMap((l) => l.slots).filter(Boolean);
    expect(att).toHaveLength(4);
    expect(def).toHaveLength(4);
    // L'avantage suit les postes des cases : attaquants puis défenseurs.
    const pp = lines.find((l) => l.kind === 'pp')!;
    expect(pp.slots.slice(0, 2).every((id) => att.includes(id!))).toBe(true);
    expect(pp.slots.slice(2).every((id) => def.includes(id!))).toBe(true);
  });
});

describe('changement de format', () => {
  const withLines = (format: TeamRoster['format'], lines: Line[]): TeamRoster => ({ ...team(format, 'AAAAADDDD'), lines });
  const trio: Line = { id: 'a', kind: 'att', name: 'Trio 1', slots: ['p0', 'p1', 'p2'] };
  const pair: Line = { id: 'd', kind: 'def', name: 'Paire 1', slots: ['p5', 'p6'] };
  const pp: Line = { id: 'pp', kind: 'pp', name: 'Avantage 1', slots: ['p0', 'p1', 'p2', 'p5', 'p6'] };

  it('réduire le format garde les joueurs en réserve (cachés)', () => {
    const t = withLines('5c5', [trio, pair, pp]);
    const lines = resizeLines(t, '3c3');
    expect(lines.map((l) => l.slots)).toEqual([trio.slots, pair.slots, ['p0', 'p1', 'p5', 'p2', 'p6']]);
    expect(visibleSlots(lines[0], '3c3')).toEqual(['p0', 'p1']);
    expect(visibleSlots(lines[1], '3c3')).toEqual(['p5']);
    expect(visibleSlots(lines[2], '3c3')).toEqual(['p0', 'p1', 'p5']);
  });

  it('avantage et désavantage gardent chaque joueur à son poste (5c5 → 4c4)', () => {
    const pk: Line = { id: 'pk', kind: 'pk', name: 'Désavantage 1', slots: ['p3', 'p4', 'p7', 'p8'] };
    const t = withLines('5c5', [pp, pk]);
    const lines = resizeLines(t, '4c4');
    // AN 4c4 = A, A, D, D : le 3e attaquant est caché, pas le 2e défenseur.
    expect(visibleSlots(lines[0], '4c4')).toEqual(['p0', 'p1', 'p5', 'p6']);
    // DN 4c4 = A, D, D : le 2e attaquant est caché.
    expect(visibleSlots(lines[1], '4c4')).toEqual(['p3', 'p7', 'p8']);
    expect(hiddenByFormat(t, '4c4')).toBe(2);
    const back = resizeLines({ ...t, format: '4c4', lines }, '5c5');
    expect(back.map((l) => l.slots)).toEqual([pp.slots, pk.slots]);
  });

  it('agrandir le désavantage ne met pas un défenseur dans une case A (4c4 → 5c5)', () => {
    const pk: Line = { id: 'pk', kind: 'pk', name: 'Désavantage 1', slots: ['p3', 'p7', 'p8'] };
    const lines = resizeLines(withLines('4c4', [pk]), '5c5');
    expect(lines[0].slots).toEqual(['p3', null, 'p7', 'p8']);
  });

  it('5c5 → 3c3 → 5c5 redonne exactement les mêmes lignes', () => {
    let t = withLines('5c5', [trio, pair, pp]);
    t = { ...t, format: '3c3', lines: resizeLines(t, '3c3') };
    t = { ...t, format: '4c4', lines: resizeLines(t, '4c4') };
    t = { ...t, format: '5c5', lines: resizeLines(t, '5c5') };
    expect(t.lines.map((l) => l.slots)).toEqual([trio.slots, pair.slots, pp.slots]);
  });

  it('agrandir ajoute des cases vides', () => {
    const t = withLines('4c4', [{ id: 'a', kind: 'att', name: 'Duo 1', slots: ['p0', 'p1'] }]);
    expect(resizeLines(t, '5c5')[0].slots).toEqual(['p0', 'p1', null]);
  });

  it('une case qui réapparaît ne double pas un joueur déjà visible', () => {
    // En 4c4, p2 (caché) a été replacé dans la 1re case.
    const t = withLines('4c4', [{ id: 'a', kind: 'att', name: 'Trio 1', slots: ['p2', 'p1', 'p2'] }]);
    expect(resizeLines(t, '5c5')[0].slots).toEqual(['p2', 'p1', null]);
  });

  it('compte les joueurs qui seraient cachés', () => {
    const t = withLines('5c5', [trio, pair, pp]);
    expect(hiddenByFormat(t, '5c5')).toBe(0);
    expect(hiddenByFormat(t, '4c4')).toBe(2); // 3e attaquant + 5e joueur de l'avantage
    expect(hiddenByFormat(t, '3c3')).toBe(4); // + 2e défenseur + 4e joueur de l'avantage
  });

  it('un joueur caché ne compte pas comme placé', () => {
    const t = withLines('4c4', [trio]);
    expect(usage(t, 'p2')).toBe(0);
    expect(usage(t, 'p0')).toBe(1);
  });
});

describe('choisir un joueur dans une case', () => {
  const pair: Line = { id: 'd', kind: 'def', name: 'Paire 1', slots: ['p5', 'p6'] };

  it('échange les cases si le joueur est déjà dans la ligne', () => {
    expect(assignSlot(pair, 1, 'p5', '4c4').slots).toEqual(['p6', 'p5']);
  });

  it('déplace le joueur vers une case vide sans le doubler', () => {
    expect(assignSlot({ ...pair, slots: ['p5', null] }, 1, 'p5', '4c4').slots).toEqual([null, 'p5']);
  });

  it('retire la copie cachée en réserve', () => {
    const trio: Line = { id: 'a', kind: 'att', name: 'Duo 1', slots: ['p0', 'p1', 'p2'] };
    expect(assignSlot(trio, 0, 'p2', '4c4').slots).toEqual(['p2', 'p1']);
  });

  it('vider une case', () => {
    expect(assignSlot(pair, 0, null, '4c4').slots).toEqual([null, 'p6']);
  });
});

describe('numéro de chandail', () => {
  it('garde 0 et 00', () => {
    expect(parseJersey('0')).toBe(0);
    expect(parseJersey('00')).toBe(0);
    expect(parseJersey('#12')).toBe(12);
    expect(parseJersey('')).toBeUndefined();
    expect(parseJersey(null)).toBeUndefined();
  });
});
