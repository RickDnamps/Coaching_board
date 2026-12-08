// Cadrage automatique sur l'action : la zone où le jeu se passe (toutes les étapes),
// pour qu'elle remplisse l'écran comme un vrai tableau de coach.
import type { Play } from './types';
import type { CompiledVariant } from './timeline';
import { rinkGeom, netCenter } from './rink';
import { toFt } from './timeline';

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** Boîte (en pieds) qui contient l'action d'une ou plusieurs variantes, avec une marge. */
export function actionBox(play: Play, cvs: CompiledVariant[], margin = 7): Box | undefined {
  if (!cvs.length) return undefined;
  const { L, W } = cvs[0].dims;
  const pts: { x: number; y: number }[] = [];
  const goalies = new Set(play.pieces.filter((p) => p.role === 'G').map((p) => p.id));
  const goaliePts = new Map<string, { x: number; y: number }[]>();
  const add = (id: string, p: { x: number; y: number }) => {
    if (goalies.has(id)) goaliePts.set(id, [...(goaliePts.get(id) ?? []), p]);
    else pts.push(p);
  };
  let shotSide: 'left' | 'right' | undefined;
  for (const cv of cvs) {
    for (const [id, p] of Object.entries(cv.initial)) add(id, p);
    for (const s of cv.steps) {
      for (const [id, p] of Object.entries(s.endPositions)) add(id, p);
      for (const m of s.moves) for (const p of m.track.pts) add(m.pieceId, p);
      if (s.ballFrom) pts.push(s.ballFrom);
      if (s.ballTo) pts.push(s.ballTo);
      if (s.ballAction?.type === 'shot' && s.ballTo) shotSide = s.ballTo.x > L / 2 ? 'right' : 'left';
    }
  }
  const variants = play.variants;
  for (const v of variants)
    for (const a of [...v.initial.annotations, ...v.steps.flatMap((s) => s.annotations)]) {
      if (!a.pos) continue;
      const c = toFt(a.pos, { L, W });
      // Un texte prend de la place : on garde toute sa largeur dans le cadre (environ 1 pi par lettre).
      const half = a.type === 'text' ? Math.min(14, (a.text?.length ?? 0) * 0.55) : 0;
      pts.push({ x: c.x - half, y: c.y - half }, { x: c.x + half, y: c.y + half });
    }
  if (!pts.length) return undefined;
  let x0 = Math.min(...pts.map((p) => p.x));
  let x1 = Math.max(...pts.map((p) => p.x));
  let y0 = Math.min(...pts.map((p) => p.y));
  let y1 = Math.max(...pts.map((p) => p.y));
  // Un gardien compte s'il bouge ou s'il est près de l'action (pas celui de l'autre bout).
  for (const list of goaliePts.values()) {
    const moves = list.some((p) => Math.hypot(p.x - list[0].x, p.y - list[0].y) > 1);
    const near = list.some((p) => p.x > x0 - 20 && p.x < x1 + 20);
    if (moves || near) for (const p of list) ((x0 = Math.min(x0, p.x)), (x1 = Math.max(x1, p.x)), (y0 = Math.min(y0, p.y)), (y1 = Math.max(y1, p.y)));
  }
  // Un tir : le filet visé fait partie de l'action.
  if (shotSide) {
    const g = rinkGeom(L, W, play.rink.crease);
    const n = netCenter(g, shotSide);
    const back = shotSide === 'right' ? n.x + g.netD : n.x - g.netD;
    x0 = Math.min(x0, back);
    x1 = Math.max(x1, back);
  }
  // Pas trop serré : au moins un tiers de la longueur et la moitié de la largeur.
  const minW = L / 3;
  const minH = W / 2;
  if (x1 - x0 < minW) ((x0 = (x0 + x1) / 2 - minW / 2), (x1 = x0 + minW));
  if (y1 - y0 < minH) ((y0 = (y0 + y1) / 2 - minH / 2), (y1 = y0 + minH));
  return { x0: x0 - margin, x1: x1 + margin, y0: y0 - margin, y1: y1 + margin };
}
