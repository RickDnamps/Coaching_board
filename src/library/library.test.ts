import { describe, expect, it } from 'vitest';
import { LIBRARY } from './index';
import { compileVariant, frameAt } from '../model/timeline';
import { formatOverlap, OVERLAP_FT, playOverlaps } from './inspect';
import { netCenter, rinkGeom } from '../model/rink';

// Test des jetons qui se chevauchent (seuil OVERLAP_FT, dans ./inspect) : tous les jeux passent.
// Remettre à true pour le désactiver temporairement; il reste lançable avec :
//   OVERLAPS=1 npx vitest run src/library/library.test.ts -t chevauch
const SKIP_OVERLAP_TEST = false;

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

      it.skipIf(SKIP_OVERLAP_TEST && import.meta.env.OVERLAPS !== '1')(`aucun jeton ne chevauche un autre au repos (< ${OVERLAP_FT} pi)`, () => {
        const found = playOverlaps(play).map((o) => formatOverlap(play, o));
        if (found.length) console.log(found.join('\n'));
        expect(found).toEqual([]);
      });

      it('un but vise le coin opposé au gardien (ou le coin éloigné du tireur)', () => {
        const g = rinkGeom(play.rink.lengthFt, play.rink.widthFt, 'rect');
        const goalies = play.pieces.filter((p) => p.role === 'G').map((p) => p.id);
        for (const v of play.variants) {
          const cv = compileVariant(play, v);
          cv.steps.forEach((s, i) => {
            if (s.ballAction?.type !== 'shot' || !s.ballAction.goal || !s.ballTo || !s.carrierAtStart) return;
            const n = netCenter(g, s.ballTo.x > g.L / 2 ? 'right' : 'left');
            if (Math.abs(Math.abs(s.ballTo.x - n.x) - 0.8) > 0.01) return; // cible écrite à la main (shot: { at })
            const msg = `${v.name} étape ${i + 1}`;
            expect(Math.abs(s.ballTo.y - n.y), msg).toBeLessThan(g.netW / 2);
            const d = (id: string) => Math.hypot(s.endPositions[id].x - n.x, s.endPositions[id].y - n.y);
            const goalie = [...goalies].sort((a, b) => d(a) - d(b))[0];
            const gy = goalie ? s.endPositions[goalie].y - n.y : 0;
            const shooterY = s.endPositions[s.carrierAtStart].y - n.y;
            const expected = Math.abs(gy) > 0.5 ? -Math.sign(gy) : shooterY > 0 ? -1 : 1;
            expect(Math.sign(s.ballTo.y - n.y), msg).toBe(expected);
          });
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
