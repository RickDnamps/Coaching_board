import { describe, expect, it } from 'vitest';
import { newPlay, uid } from './factory';
import { carriedBallPos, compileVariant, frameAt, frameInStep, toFt } from './timeline';
import { dist, makeTrack, pointAtDistance, sampleSpline, strokeToWaypoints } from './geometry';
import type { Play } from './types';

function playWithPass(): Play {
  const play = newPlay({ title: 't', format: '3c3', goalies: true });
  const v = play.variants[0];
  const c = play.pieces.find((p) => p.team === 'home' && p.role === 'C')!;
  const a = play.pieces.find((p) => p.team === 'home' && p.role === 'A')!;
  v.steps[0].actions = [
    { id: uid(), type: 'move', pieceId: c.id, points: [v.initial.positions[c.id], { x: 0.6, y: 0.5 }], style: 'skate' },
    { id: uid(), type: 'move', pieceId: a.id, points: [v.initial.positions[a.id], { x: 0.7, y: 0.25 }], style: 'skate' },
    { id: uid(), type: 'pass', to: a.id },
  ];
  return play;
}

describe('geometry', () => {
  it('la spline passe par les points', () => {
    const pts = [{ x: 0, y: 0 }, { x: 10, y: 5 }, { x: 20, y: 0 }];
    const s = sampleSpline(pts, 10);
    expect(s[0]).toEqual(pts[0]);
    expect(s[10].x).toBeCloseTo(10);
    expect(s[s.length - 1].x).toBeCloseTo(20);
  });

  it('avance à vitesse constante', () => {
    const t = makeTrack([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]);
    expect(t.length).toBeCloseTo(20);
    expect(pointAtDistance(t, 15).p).toEqual({ x: 10, y: 5 });
  });

  it('un trait presque droit devient une ligne droite', () => {
    const stroke = Array.from({ length: 30 }, (_, i) => ({ x: i, y: Math.sin(i) * 0.1 }));
    expect(strokeToWaypoints(stroke, 1)).toHaveLength(2);
  });
});

describe('timeline', () => {
  it('la passe part quand le porteur a fini et arrive au receveur', () => {
    const play = playWithPass();
    const cv = compileVariant(play, play.variants[0]);
    const step = cv.steps[0];
    const cMove = step.moves.find((m) => m.carrying)!;
    const flight = step.ballSegs.find((s) => s.kind === 'flight')!;
    expect(flight.t0).toBeCloseTo(cMove.t1);
    const a = play.pieces.find((p) => p.team === 'home' && p.role === 'A')!;
    const end = frameAt(cv, cv.total);
    expect(end.carrier).toBe(a.id);
    expect(end.positions[a.id].x).toBeCloseTo(toFt({ x: 0.7, y: 0.25 }, cv.dims).x);
  });

  it('les étapes s\'enchaînent avec continuité', () => {
    const play = playWithPass();
    const v = play.variants[0];
    const a = play.pieces.find((p) => p.team === 'home' && p.role === 'A')!;
    v.steps.push({
      id: uid(),
      annotations: [],
      actions: [
        // Le 1er point est volontairement faux : il doit être recollé à la position réelle.
        { id: uid(), type: 'move', pieceId: a.id, points: [{ x: 0, y: 0 }, { x: 0.85, y: 0.45 }], style: 'skate' },
        { id: uid(), type: 'shot', target: { x: 0.93, y: 0.5 }, goal: true },
      ],
    });
    const cv = compileVariant(play, v);
    expect(cv.steps[1].moves[0].track.pts[0]).toEqual(cv.steps[0].endPositions[a.id]);
    expect(cv.steps[1].goalAt).toBeGreaterThan(0);
    const end = frameAt(cv, cv.total);
    expect(end.carrier).toBeUndefined();
  });

  it('une balle libre est ramassée par le joueur qui arrive dessus', () => {
    const play = newPlay({ title: 't', format: '3c3', goalies: false });
    const v = play.variants[0];
    v.initial.ball = { pos: { x: 0.7, y: 0.5 } };
    const d = play.pieces.find((p) => p.team === 'home' && p.role === 'D')!;
    v.steps[0].actions = [
      { id: uid(), type: 'move', pieceId: d.id, points: [v.initial.positions[d.id], { x: 0.7, y: 0.5 }], style: 'skate' },
    ];
    const cv = compileVariant(play, v);
    expect(frameAt(cv, cv.total).carrier).toBe(d.id);
  });

  it('en reculant, le joueur reste face au jeu à la fin du déplacement et à l’étape suivante', () => {
    const play = newPlay({ title: 't', format: '3c3', goalies: false });
    const v = play.variants[0];
    const d = play.pieces.find((p) => p.team === 'home' && p.role === 'D')!;
    v.initial.ball = { carrier: d.id };
    v.initial.positions[d.id] = { x: 0.6, y: 0.5 };
    // Recule vers son filet (vers la gauche) : il doit regarder vers la droite.
    v.steps[0].actions = [{ id: uid(), type: 'move', pieceId: d.id, points: [{ x: 0.6, y: 0.5 }, { x: 0.4, y: 0.5 }], style: 'backward' }];
    v.steps.push({ id: uid(), annotations: [], actions: [] });
    const cv = compileVariant(play, v);
    const s0 = cv.steps[0];
    const endOfMove = frameInStep(s0, s0.duration);
    expect(endOfMove.headings[d.id].x).toBeGreaterThan(0);
    expect(cv.steps[1].startHeadings[d.id].x).toBeGreaterThan(0);
    // La balle portée ne saute pas d'un côté à l'autre entre les deux étapes.
    const next = frameInStep(cv.steps[1], 0);
    expect(dist(endOfMove.ball, next.ball)).toBeLessThan(0.01);
    expect(next.ball.x).toBeGreaterThan(next.positions[d.id].x);
  });

  it('la passe arrive au bâton du receveur, sans saut à la réception', () => {
    const play = playWithPass();
    const cv = compileVariant(play, play.variants[0]);
    const step = cv.steps[0];
    const flight = step.ballSegs.find((s) => s.kind === 'flight')!;
    const pick = step.ballSegs.find((s) => s.kind === 'carried' && s.t0 >= flight.t1)!;
    const a = play.pieces.find((p) => p.team === 'home' && p.role === 'A')!;
    expect(dist(step.ballTo!, step.endPositions[a.id])).toBeCloseTo(2.1);
    const before = frameInStep(step, pick.t0 - 1e-3).ball;
    const after = frameInStep(step, pick.t0 + 1e-3).ball;
    expect(dist(before, after)).toBeLessThan(0.05);
    const f = frameInStep(step, step.duration);
    expect(dist(f.ball, carriedBallPos(f.positions[a.id], f.headings[a.id]))).toBeLessThan(1e-6);
  });

  it('une passe à soi-même est ignorée et signalée', () => {
    const play = newPlay({ title: 't', format: '3c3', goalies: false });
    const v = play.variants[0];
    const c = play.pieces.find((p) => p.team === 'home' && p.role === 'C')!;
    v.initial.ball = { carrier: c.id };
    const pass = { id: uid(), type: 'pass' as const, to: c.id };
    v.steps[0].actions = [pass];
    const cv = compileVariant(play, v);
    const s = cv.steps[0];
    expect(s.ballAction).toBeUndefined();
    expect(s.invalidBallAction).toBe(pass);
    expect(s.ballSegs.some((x) => x.kind === 'flight')).toBe(false);
    expect(frameAt(cv, cv.total).carrier).toBe(c.id);
  });
});
