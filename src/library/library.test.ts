import { describe, expect, it } from 'vitest';
import { LIBRARY } from './index';
import { compileVariant, frameAt } from '../model/timeline';

describe('bibliothèque', () => {
  it('contient des jeux', () => {
    expect(LIBRARY.length).toBeGreaterThan(0);
  });

  for (const play of LIBRARY) {
    describe(play.title, () => {
      it('identifiants uniques et positions sur la surface', () => {
        expect(new Set(LIBRARY.map((p) => p.libraryId)).size).toBe(LIBRARY.length);
        for (const v of play.variants) {
          for (const [id, p] of Object.entries(v.initial.positions)) {
            expect(play.pieces.some((x) => x.id === id), id).toBe(true);
            expect(p.x, id).toBeGreaterThanOrEqual(0.01);
            expect(p.x, id).toBeLessThanOrEqual(0.99);
            expect(p.y, id).toBeGreaterThanOrEqual(0.02);
            expect(p.y, id).toBeLessThanOrEqual(0.98);
          }
          for (const s of v.steps)
            for (const a of s.actions) {
              if (a.type === 'move')
                for (const q of a.points) {
                  expect(q.x).toBeGreaterThanOrEqual(0.01);
                  expect(q.x).toBeLessThanOrEqual(0.99);
                  expect(q.y).toBeGreaterThanOrEqual(0.02);
                  expect(q.y).toBeLessThanOrEqual(0.98);
                }
            }
        }
      });

      it('chaque variante s’anime et chaque passe a un porteur', () => {
        for (const v of play.variants) {
          const cv = compileVariant(play, v);
          expect(cv.steps.length).toBeGreaterThan(0);
          cv.steps.forEach((s, i) => {
            if (s.ballAction) expect(s.carrierAtStart, `${v.name} étape ${i + 1} : passe/tir sans porteur`).toBeTruthy();
          });
          expect(Number.isFinite(cv.total)).toBe(true);
          frameAt(cv, cv.total / 2);
        }
      });

      it('le format correspond au nombre de joueurs', () => {
        const skaters = { '3c3': 3, '4c4': 4, '5c5': 5 }[play.format];
        for (const team of ['home', 'away'] as const) {
          const n = play.pieces.filter((p) => p.team === team && p.role !== 'G' && p.kind === 'player').length;
          expect(n, team).toBeLessThanOrEqual(skaters + 1); // +1 permis pour avantage numérique
        }
      });
    });
  }
});
