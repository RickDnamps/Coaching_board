import { describe, expect, it } from 'vitest';
import { autoLines, slotRoles } from './lines';
import type { TeamRoster } from './types';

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
});
