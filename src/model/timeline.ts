// Compile une variante en ligne du temps animable.
// Tout est calculé en pieds sur la surface du jeu (coordonnées normalisées × dimensions).

import type { BallAction, MoveAction, Play, Variant, Vec } from './types';
import {
  add,
  clamp01,
  dist,
  easeInOut,
  makeTrack,
  mul,
  norm,
  pointAtDistance,
  sampleSpline,
  sub,
  type Track,
} from './geometry';

/** Vitesses en pieds par seconde (vitesse d'affichage, pas la vraie vitesse de course). */
export const SPEEDS = { skate: 15, backward: 9, pass: 48, shot: 85 };
const PICKUP_RADIUS_FT = 4.5;
const HOLD_AT_END_S = 0.35;
const BALL_OFFSET_FT = 2.1;
const MIN_PASS_DELAY_S = 0.2;

export interface Dims {
  L: number;
  W: number;
}

export const dimsOf = (play: Play): Dims => ({ L: play.rink.lengthFt, W: play.rink.widthFt });
export const toFt = (v: Vec, d: Dims): Vec => ({ x: v.x * d.L, y: v.y * d.W });
export const toNorm = (v: Vec, d: Dims): Vec => ({ x: v.x / d.L, y: v.y / d.W });

export interface CompiledMove {
  action: MoveAction;
  pieceId: string;
  track: Track;
  t0: number;
  t1: number;
  /** La pièce a la balle pendant ce déplacement (au moins au départ). */
  carrying: boolean;
}

type BallSeg =
  | { kind: 'carried'; t0: number; t1: number; pieceId: string }
  | { kind: 'flight'; t0: number; t1: number; from: Vec; to: Vec; shot: boolean }
  | { kind: 'loose'; t0: number; t1: number; pos: Vec };

export interface CompiledStep {
  index: number;
  /** Début de l'étape sur la ligne du temps globale (s). */
  start: number;
  duration: number;
  startPositions: Record<string, Vec>;
  endPositions: Record<string, Vec>;
  startHeadings: Record<string, Vec>;
  moves: CompiledMove[];
  ballAction?: BallAction;
  /**
   * Action de balle ignorée à l'animation parce qu'elle n'a plus de sens
   * (ex. passe à soi-même après la suppression d'une étape précédente).
   * L'éditeur peut s'en servir pour signaler l'étape.
   */
  invalidBallAction?: BallAction;
  ballFrom?: Vec;
  ballTo?: Vec;
  ballSegs: BallSeg[];
  /** Porteur au début de l'étape. */
  carrierAtStart?: string;
  ballPosAtStart: Vec;
  goalAt?: number;
}

export interface CompiledVariant {
  dims: Dims;
  steps: CompiledStep[];
  total: number;
  /** Positions de départ (étape « Départ »). */
  initial: Record<string, Vec>;
  initialBall: Vec;
  initialCarrier?: string;
  initialHeadings: Record<string, Vec>;
}

export interface Frame {
  positions: Record<string, Vec>;
  headings: Record<string, Vec>;
  ball: Vec;
  carrier?: string;
  /** Étape en cours (-1 = départ). */
  stepIndex: number;
  /** Avancement 0..1 dans l'étape. */
  stepProgress: number;
  /** Secondes écoulées depuis un but (pour l'effet), sinon undefined. */
  sinceGoal?: number;
}

function defaultHeading(play: Play, pieceId: string): Vec {
  const p = play.pieces.find((x) => x.id === pieceId);
  return { x: p?.team === 'away' ? -1 : 1, y: 0 };
}

/** Durée d'un déplacement selon sa longueur et son style. */
function moveDuration(lengthFt: number, style: MoveAction['style'], speed: number): number {
  if (lengthFt < 0.01) return 0;
  const v = (style === 'backward' ? SPEEDS.backward : SPEEDS.skate) * speed;
  return Math.max(0.35, lengthFt / v);
}

/** Position de la balle portée par une pièce. */
export function carriedBallPos(pos: Vec, heading: Vec): Vec {
  return add(pos, mul(norm(heading), BALL_OFFSET_FT));
}

export function compileVariant(play: Play, variant: Variant, speed = 1): CompiledVariant {
  const dims = dimsOf(play);
  const pos: Record<string, Vec> = {};
  const head: Record<string, Vec> = {};
  for (const piece of play.pieces) {
    const p = variant.initial.positions[piece.id];
    pos[piece.id] = p ? toFt(p, dims) : { x: dims.L / 2, y: dims.W / 2 };
    head[piece.id] = defaultHeading(play, piece.id);
  }
  let carrier: string | undefined = variant.initial.ball.carrier;
  if (carrier && !pos[carrier]) carrier = undefined;
  let ballPos: Vec = carrier
    ? carriedBallPos(pos[carrier], head[carrier])
    : variant.initial.ball.pos
      ? toFt(variant.initial.ball.pos, dims)
      : { x: dims.L / 2, y: dims.W / 2 };

  const initial = { ...pos };
  const initialHeadings = { ...head };
  const initialBall = ballPos;
  const initialCarrier = carrier;

  const steps: CompiledStep[] = [];
  let clock = 0;

  variant.steps.forEach((step, index) => {
    const startPositions = { ...pos };
    const startHeadings = { ...head };
    const carrierAtStart = carrier;
    const ballPosAtStart = ballPos;

    // Déplacements
    const moves: CompiledMove[] = [];
    for (const a of step.actions) {
      if (a.type !== 'move' || !pos[a.pieceId]) continue;
      const ptsFt = a.points.map((p) => toFt(p, dims));
      ptsFt[0] = pos[a.pieceId]; // continuité avec l'étape précédente
      const track = makeTrack(sampleSpline(ptsFt, 18));
      const dur = moveDuration(track.length, a.style, speed);
      moves.push({ action: a, pieceId: a.pieceId, track, t0: 0, t1: dur, carrying: a.pieceId === carrier });
    }
    const moveOf = (id: string | undefined) => (id ? moves.find((m) => m.pieceId === id) : undefined);
    const endPos = (id: string): Vec => {
      const m = moveOf(id);
      return m ? m.track.pts[m.track.pts.length - 1] : pos[id];
    };
    const endHeading = (id: string): Vec => {
      const m = moveOf(id);
      if (!m || m.track.length < 0.01) return head[id];
      const dir = pointAtDistance(m.track, m.track.length).dir;
      // Même orientation que frameInStep : en reculant, on fait face au jeu.
      return m.action.style === 'backward' ? mul(dir, -1) : dir;
    };

    // Balle
    const rawBallAction = step.actions.find((a): a is BallAction => a.type === 'pass' || a.type === 'shot');
    // Une passe à soi-même (porteur = receveur) ne veut rien dire : on l'ignore et on la signale.
    const selfPass = rawBallAction?.type === 'pass' && !!carrier && rawBallAction.to === carrier;
    const ballAction = selfPass ? undefined : rawBallAction;
    const invalidBallAction = selfPass ? rawBallAction : undefined;
    const segs: BallSeg[] = [];
    let end = Math.max(0, ...moves.map((m) => m.t1));
    let ballFrom: Vec | undefined;
    let ballTo: Vec | undefined;
    let goalAt: number | undefined;
    let newCarrier: string | undefined = carrier;
    let newBallPos: Vec = ballPos;

    if (ballAction && carrier) {
      const cm = moveOf(carrier);
      const dep = cm ? cm.t1 : MIN_PASS_DELAY_S;
      ballFrom = carriedBallPos(endPos(carrier), endHeading(carrier));
      if (ballAction.type === 'pass') {
        const to = ballAction.to && pos[ballAction.to] ? ballAction.to : undefined;
        // La balle arrive au bâton du receveur (pas à son centre) : pas de saut à la réception.
        ballTo = to ? carriedBallPos(endPos(to), endHeading(to)) : ballAction.target ? toFt(ballAction.target, dims) : ballFrom;
        const flight = Math.max(0.25, dist(ballFrom, ballTo) / (SPEEDS.pass * speed));
        const arr = dep + flight;
        segs.push({ kind: 'carried', t0: 0, t1: dep, pieceId: carrier });
        segs.push({ kind: 'flight', t0: dep, t1: arr, from: ballFrom, to: ballTo, shot: false });
        if (to) {
          const rm = moveOf(to);
          const pick = Math.max(arr, rm ? rm.t1 : 0);
          if (pick > arr) segs.push({ kind: 'loose', t0: arr, t1: pick, pos: ballTo });
          segs.push({ kind: 'carried', t0: pick, t1: Infinity, pieceId: to });
          newCarrier = to;
          end = Math.max(end, pick);
        } else {
          segs.push({ kind: 'loose', t0: arr, t1: Infinity, pos: ballTo });
          newCarrier = undefined;
          newBallPos = ballTo;
          end = Math.max(end, arr);
        }
      } else {
        ballTo = toFt(ballAction.target, dims);
        const flight = Math.max(0.2, dist(ballFrom, ballTo) / (SPEEDS.shot * speed));
        const arr = dep + flight;
        segs.push({ kind: 'carried', t0: 0, t1: dep, pieceId: carrier });
        segs.push({ kind: 'flight', t0: dep, t1: arr, from: ballFrom, to: ballTo, shot: true });
        segs.push({ kind: 'loose', t0: arr, t1: Infinity, pos: ballTo });
        newCarrier = undefined;
        newBallPos = ballTo;
        if (ballAction.goal) goalAt = arr;
        end = Math.max(end, arr + (ballAction.goal ? 0.9 : 0));
      }
    } else if (carrier) {
      segs.push({ kind: 'carried', t0: 0, t1: Infinity, pieceId: carrier });
    } else {
      segs.push({ kind: 'loose', t0: 0, t1: Infinity, pos: ballPos });
    }

    // Balle libre ramassée par un joueur qui finit son déplacement dessus.
    if (!newCarrier && !goalAt) {
      const last = segs[segs.length - 1];
      if (last.kind === 'loose') {
        let best: { id: string; t: number } | undefined;
        for (const m of moves) {
          const e = m.track.pts[m.track.pts.length - 1];
          const piece = play.pieces.find((p) => p.id === m.pieceId);
          if (piece?.kind !== 'player') continue;
          if (dist(e, last.pos) <= PICKUP_RADIUS_FT && (!best || m.t1 < best.t)) best = { id: m.pieceId, t: m.t1 };
        }
        if (best) {
          const t = Math.max(best.t, last.t0);
          last.t1 = t;
          segs.push({ kind: 'carried', t0: t, t1: Infinity, pieceId: best.id });
          newCarrier = best.id;
          end = Math.max(end, t);
        }
      }
    }

    const duration = Math.max(0.6, end + HOLD_AT_END_S);

    // État de fin d'étape
    const endPositions: Record<string, Vec> = {};
    for (const id of Object.keys(pos)) {
      endPositions[id] = endPos(id);
      head[id] = endHeading(id);
    }
    Object.assign(pos, endPositions);
    carrier = newCarrier;
    ballPos = carrier ? carriedBallPos(pos[carrier], head[carrier]) : newBallPos;

    steps.push({
      index,
      start: clock,
      duration,
      startPositions,
      endPositions,
      startHeadings,
      moves,
      ballAction,
      invalidBallAction,
      ballFrom,
      ballTo,
      ballSegs: segs,
      carrierAtStart,
      ballPosAtStart,
      goalAt,
    });
    clock += duration;
  });

  return { dims, steps, total: clock, initial, initialBall, initialCarrier, initialHeadings };
}

/** Position d'un déplacement à l'instant t (s, relatif à l'étape). */
function movePosAt(m: CompiledMove, t: number): { p: Vec; dir: Vec } {
  if (m.t1 <= m.t0) return pointAtDistance(m.track, m.track.length);
  const u = clamp01((t - m.t0) / (m.t1 - m.t0));
  // Accélération douce mais pas trop lente aux bouts.
  const e = 0.45 * u + 0.55 * easeInOut(u);
  return pointAtDistance(m.track, m.track.length * e);
}

/** Image de l'animation au temps global t (s). */
export function frameAt(cv: CompiledVariant, t: number): Frame {
  if (cv.steps.length === 0 || t <= 0) {
    return {
      positions: { ...cv.initial },
      headings: { ...cv.initialHeadings },
      ball: cv.initialBall,
      carrier: cv.initialCarrier,
      stepIndex: cv.steps.length === 0 ? -1 : 0,
      stepProgress: 0,
    };
  }
  let step = cv.steps[cv.steps.length - 1];
  for (const s of cv.steps) {
    if (t < s.start + s.duration) {
      step = s;
      break;
    }
  }
  const local = Math.min(t - step.start, step.duration);
  return frameInStep(step, local);
}

/** Image à l'instant `local` (s) dans une étape compilée. */
export function frameInStep(step: CompiledStep, local: number): Frame {
  const positions: Record<string, Vec> = { ...step.startPositions };
  const headings: Record<string, Vec> = { ...step.startHeadings };
  for (const m of step.moves) {
    const { p, dir } = movePosAt(m, local);
    positions[m.pieceId] = p;
    if (local > m.t0 && m.track.length > 0.01) headings[m.pieceId] = m.action.style === 'backward' ? mul(dir, -1) : dir;
  }
  let ball = step.ballPosAtStart;
  let carrier: string | undefined;
  for (const s of step.ballSegs) {
    if (local >= s.t0 && local <= s.t1) {
      if (s.kind === 'carried') {
        carrier = s.pieceId;
        ball = carriedBallPos(positions[s.pieceId], ballHeading(step, s.pieceId, local, headings));
      } else if (s.kind === 'flight') {
        const u = clamp01((local - s.t0) / (s.t1 - s.t0));
        ball = add(s.from, mul(sub(s.to, s.from), s.shot ? u : 1 - Math.pow(1 - u, 1.6)));
      } else {
        ball = s.pos;
      }
      break;
    }
  }
  return {
    positions,
    headings,
    ball,
    carrier,
    stepIndex: step.index,
    stepProgress: step.duration > 0 ? clamp01(local / step.duration) : 1,
    sinceGoal: step.goalAt !== undefined && local >= step.goalAt ? local - step.goalAt : undefined,
  };
}

function ballHeading(step: CompiledStep, id: string, local: number, headings: Record<string, Vec>): Vec {
  // Quand on recule avec la balle, la balle reste devant (vers le jeu), pas derrière.
  const m = step.moves.find((x) => x.pieceId === id);
  if (m && m.action.style === 'backward' && local > m.t0) return mul(headings[id], 1);
  return headings[id];
}

/** Positions (normalisées) de toutes les pièces au début de l'étape `index` (0 = 1re étape). */
export function positionsAtStepStart(cv: CompiledVariant, index: number): Record<string, Vec> {
  const s = cv.steps[index];
  const ft = s ? s.startPositions : index <= 0 ? cv.initial : cv.steps[cv.steps.length - 1].endPositions;
  const out: Record<string, Vec> = {};
  for (const [k, v] of Object.entries(ft)) out[k] = toNorm(v, cv.dims);
  return out;
}

/** Porteur au début de l'étape `index`. */
export function carrierAtStepStart(cv: CompiledVariant, index: number): string | undefined {
  if (index <= 0) return cv.initialCarrier;
  const s = cv.steps[index];
  if (s) return s.carrierAtStart;
  const last = cv.steps[cv.steps.length - 1];
  const seg = last.ballSegs[last.ballSegs.length - 1];
  return seg.kind === 'carried' ? seg.pieceId : undefined;
}

/** Temps global de début d'une étape (index = nombre d'étapes → fin). */
export function stepStartTime(cv: CompiledVariant, index: number): number {
  if (index <= 0) return 0;
  if (index >= cv.steps.length) return cv.total;
  return cv.steps[index].start;
}
