import type { Vec } from './types';

export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
export const mul = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k });
export const len = (a: Vec): number => Math.hypot(a.x, a.y);
export const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a: Vec, b: Vec, t: number): Vec => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const norm = (a: Vec): Vec => {
  const l = len(a);
  return l < 1e-9 ? { x: 1, y: 0 } : { x: a.x / l, y: a.y / l };
};
export const perp = (a: Vec): Vec => ({ x: -a.y, y: a.x });

/**
 * Échantillonne une spline Catmull-Rom centripète passant par tous les points.
 * Renvoie une polyligne dense (les points d'origine sont inclus).
 */
export function sampleSpline(points: Vec[], perSegment = 20): Vec[] {
  if (points.length < 2) return points.slice();
  if (points.length === 2) {
    const out: Vec[] = [];
    for (let i = 0; i <= perSegment; i++) out.push(lerp(points[0], points[1], i / perSegment));
    return out;
  }
  const out: Vec[] = [points[0]];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? sub(mul(points[i], 2), points[i + 1]);
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? sub(mul(points[i + 1], 2), points[i]);
    for (let s = 1; s <= perSegment; s++) {
      out.push(catmullRom(p0, p1, p2, p3, s / perSegment));
    }
  }
  return out;
}

function catmullRom(p0: Vec, p1: Vec, p2: Vec, p3: Vec, t: number): Vec {
  // Variante centripète (alpha = 0,5) : pas de boucles ni de pointes.
  const alpha = 0.5;
  const tj = (ti: number, a: Vec, b: Vec) => ti + Math.max(Math.pow(dist(a, b), alpha), 1e-4);
  const t0 = 0;
  const t1 = tj(t0, p0, p1);
  const t2 = tj(t1, p1, p2);
  const t3 = tj(t2, p2, p3);
  const tt = t1 + (t2 - t1) * t;
  const A1 = add(mul(p0, (t1 - tt) / (t1 - t0)), mul(p1, (tt - t0) / (t1 - t0)));
  const A2 = add(mul(p1, (t2 - tt) / (t2 - t1)), mul(p2, (tt - t1) / (t2 - t1)));
  const A3 = add(mul(p2, (t3 - tt) / (t3 - t2)), mul(p3, (tt - t2) / (t3 - t2)));
  const B1 = add(mul(A1, (t2 - tt) / (t2 - t0)), mul(A2, (tt - t0) / (t2 - t0)));
  const B2 = add(mul(A2, (t3 - tt) / (t3 - t1)), mul(A3, (tt - t1) / (t3 - t1)));
  return add(mul(B1, (t2 - tt) / (t2 - t1)), mul(B2, (tt - t1) / (t2 - t1)));
}

/** Polyligne avec longueurs cumulées, pour avancer à vitesse constante. */
export interface Track {
  pts: Vec[];
  cum: number[];
  length: number;
}

export function makeTrack(pts: Vec[]): Track {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  return { pts, cum, length: cum[cum.length - 1] ?? 0 };
}

/** Point et direction à la distance `d` le long du tracé. */
export function pointAtDistance(track: Track, d: number): { p: Vec; dir: Vec } {
  const { pts, cum, length } = track;
  if (pts.length === 1) return { p: pts[0], dir: { x: 1, y: 0 } };
  const dd = Math.max(0, Math.min(length, d));
  // recherche binaire du segment
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= dd) lo = mid;
    else hi = mid;
  }
  const segLen = cum[hi] - cum[lo];
  const t = segLen > 1e-9 ? (dd - cum[lo]) / segLen : 0;
  return { p: lerp(pts[lo], pts[hi], t), dir: norm(sub(pts[hi], pts[lo])) };
}

/** Simplification Ramer-Douglas-Peucker. */
export function simplify(points: Vec[], tolerance: number): Vec[] {
  if (points.length <= 2) return points.slice();
  const sqTol = tolerance * tolerance;
  const keep = new Array(points.length).fill(false);
  keep[0] = keep[points.length - 1] = true;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop()!;
    let maxSq = 0;
    let index = -1;
    for (let i = first + 1; i < last; i++) {
      const sq = segDistSq(points[i], points[first], points[last]);
      if (sq > maxSq) {
        maxSq = sq;
        index = i;
      }
    }
    if (index !== -1 && maxSq > sqTol) {
      keep[index] = true;
      stack.push([first, index], [index, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

function segDistSq(p: Vec, a: Vec, b: Vec): number {
  let x = a.x;
  let y = a.y;
  let dx = b.x - x;
  let dy = b.y - y;
  if (dx !== 0 || dy !== 0) {
    const t = ((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) {
      x = b.x;
      y = b.y;
    } else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }
  dx = p.x - x;
  dy = p.y - y;
  return dx * dx + dy * dy;
}

/** Distance d'un point à une polyligne. */
export function distToPolyline(p: Vec, pts: Vec[]): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) best = Math.min(best, Math.sqrt(segDistSq(p, pts[i - 1], pts[i])));
  return best;
}

/**
 * Réduit un trait dessiné au doigt à quelques points de passage (≤ maxPoints).
 * La tolérance augmente jusqu'à obtenir assez peu de points.
 */
export function strokeToWaypoints(stroke: Vec[], baseTolerance: number, maxPoints = 6): Vec[] {
  if (stroke.length < 2) return stroke.slice();
  let tol = baseTolerance;
  let pts = simplify(stroke, tol);
  while (pts.length > maxPoints) {
    tol *= 1.5;
    pts = simplify(stroke, tol);
  }
  // Un trait presque droit devient une ligne droite.
  if (pts.length > 2) {
    const straight = pts.every((p) => Math.sqrt(segDistSq(p, pts[0], pts[pts.length - 1])) < baseTolerance * 1.5);
    if (straight) pts = [pts[0], pts[pts.length - 1]];
  }
  return pts;
}

/** Courbe ondulée le long d'une polyligne (patiner avec la balle). */
export function wavyLine(pts: Vec[], amplitude: number, wavelength: number, trimEnd = 0): Vec[] {
  const track = makeTrack(pts);
  const usable = Math.max(0, track.length - trimEnd);
  const out: Vec[] = [];
  const step = wavelength / 10;
  for (let d = 0; d <= usable; d += step) {
    const { p, dir } = pointAtDistance(track, d);
    // amplitude réduite aux deux bouts pour une jonction propre
    const fade = Math.min(1, d / wavelength, (usable - d) / wavelength);
    const off = Math.sin((d / wavelength) * Math.PI * 2) * amplitude * fade;
    out.push(add(p, mul(perp(dir), off)));
  }
  out.push(pointAtDistance(track, usable).p);
  return out;
}

/** Ligne en zigzag (reculer). */
export function zigzagLine(pts: Vec[], amplitude: number, wavelength: number, trimEnd = 0): Vec[] {
  const track = makeTrack(pts);
  const usable = Math.max(0, track.length - trimEnd);
  const out: Vec[] = [];
  const half = wavelength / 2;
  let sign = 1;
  out.push(pointAtDistance(track, 0).p);
  for (let d = half / 2; d < usable - half / 2; d += half) {
    const { p, dir } = pointAtDistance(track, d);
    out.push(add(p, mul(perp(dir), amplitude * sign)));
    sign = -sign;
  }
  out.push(pointAtDistance(track, usable).p);
  return out;
}

/** Décale une polyligne parallèlement (pour le double trait du tir). */
export function offsetLine(pts: Vec[], offset: number): Vec[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    return add(p, mul(perp(norm(sub(b, a))), offset));
  });
}

/** Tronque une polyligne de `trim` à la fin (pour laisser la place à la pointe de flèche). */
export function trimEnd(pts: Vec[], trim: number): Vec[] {
  const track = makeTrack(pts);
  const target = Math.max(0, track.length - trim);
  const out: Vec[] = [];
  for (let i = 0; i < pts.length; i++) {
    if (track.cum[i] < target) out.push(pts[i]);
    else break;
  }
  out.push(pointAtDistance(track, target).p);
  return out;
}

export const flat = (pts: Vec[]): number[] => pts.flatMap((p) => [p.x, p.y]);

export const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
export const clamp01 = (t: number): number => Math.max(0, Math.min(1, t));
