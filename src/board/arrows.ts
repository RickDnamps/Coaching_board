// Formes des flèches de hockey (en pieds) :
//   patiner          trait plein
//   avec la balle    trait ondulé
//   reculer          zigzag
//   passe            pointillé
//   tir              double trait
//   arrêt            barre perpendiculaire au bout
import type { Vec } from '../model/types';
import { add, flat, makeTrack, mul, norm, offsetLine, perp, pointAtDistance, sub, trimEnd, wavyLine, zigzagLine } from '../model/geometry';

export type ArrowKind = 'skate' | 'carry' | 'backward' | 'pass' | 'shot';

export interface ArrowShape {
  lines: { points: number[]; dash?: number[] }[];
  /** Triangle de la pointe (6 nombres) ou absent si arrêt. */
  head?: number[];
  /** Barre d'arrêt (4 nombres). */
  bar?: number[];
}

export function arrowShape(pts: Vec[], kind: ArrowKind, opts: { stop?: boolean; scale?: number } = {}): ArrowShape {
  const s = opts.scale ?? 1;
  const headLen = 2.4 * s;
  const headW = 1.5 * s;
  const track = makeTrack(pts);
  if (track.length < 0.2) return { lines: [] };
  const end = pts[pts.length - 1];
  const { dir } = pointAtDistance(track, Math.max(0, track.length - 0.6));
  const trim = opts.stop ? 0 : headLen * 0.8;
  let lines: ArrowShape['lines'];
  switch (kind) {
    case 'carry':
      lines = [{ points: flat(wavyLine(pts, 0.75 * s, 4.2 * s, trim)) }];
      break;
    case 'backward':
      lines = [{ points: flat(zigzagLine(pts, 0.9 * s, 3.2 * s, trim)) }];
      break;
    case 'pass':
      lines = [{ points: flat(trimEnd(pts, trim)), dash: [1.6 * s, 1.2 * s] }];
      break;
    case 'shot': {
      const base = trimEnd(pts, trim);
      lines = [{ points: flat(offsetLine(base, 0.55 * s)) }, { points: flat(offsetLine(base, -0.55 * s)) }];
      break;
    }
    default:
      lines = [{ points: flat(trimEnd(pts, trim)) }];
  }
  if (opts.stop) {
    const n = perp(norm(dir));
    const a = add(end, mul(n, 1.6 * s));
    const b = sub(end, mul(n, 1.6 * s));
    return { lines, bar: [a.x, a.y, b.x, b.y] };
  }
  const back = sub(end, mul(dir, headLen));
  const n = perp(dir);
  const l = add(back, mul(n, headW));
  const r = sub(back, mul(n, headW));
  return { lines, head: [end.x, end.y, l.x, l.y, r.x, r.y] };
}
