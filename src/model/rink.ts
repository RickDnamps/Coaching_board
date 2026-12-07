// Géométrie de la surface de dek (en pieds), proportionnelle à la longueur et la largeur.
// Pas de lignes bleues ni de cercles de zone : ligne centrale, cercle central,
// 5 points de mise au jeu, lignes des buts, zones de gardien et filets.

import type { CreaseStyle, Vec } from './types';

export interface RinkGeom {
  L: number;
  W: number;
  cornerR: number;
  goalLineX: number; // distance de la bande à la ligne des buts
  centerCircleR: number;
  dotR: number;
  dots: Vec[];
  netW: number; // ouverture du filet (sur y)
  netD: number; // profondeur (sur x, derrière la ligne)
  crease: CreaseStyle;
  creaseDepth: number; // vers le centre
  creaseHalfW: number;
  warnDepth: number; // zone d'avertissement jaune (style rectangle)
  lineW: number;
  /** Zones de changement (devant les bancs), le long de la bande du haut. */
  benchZones: { x0: number; x1: number }[];
  /** Lignes bleues (zones défensive, neutre, offensive) : présentes à la HBLL. */
  blueLines: number[];
}

export function rinkGeom(L: number, W: number, crease: CreaseStyle): RinkGeom {
  const goalLineX = Math.max(8, L * 0.07);
  const dotX = goalLineX + L * 0.13;
  const dotDy = W * 0.24;
  return {
    L,
    W,
    cornerR: Math.min(W * 0.22, 18),
    goalLineX,
    centerCircleR: Math.min(W * 0.13, 11),
    dotR: 0.9,
    dots: [
      { x: L / 2, y: W / 2 },
      { x: dotX, y: W / 2 - dotDy },
      { x: dotX, y: W / 2 + dotDy },
      { x: L - dotX, y: W / 2 - dotDy },
      { x: L - dotX, y: W / 2 + dotDy },
    ],
    netW: 6,
    netD: 3.4,
    crease,
    creaseDepth: crease === 'rect' ? 5 : 6,
    creaseHalfW: crease === 'rect' ? 5 : 6,
    warnDepth: 3,
    lineW: 0.9,
    // Position des lignes bleues : environ 36 % et 64 % de la longueur (surface HBLL).
    blueLines: [L * 0.36, L * 0.64],
    benchZones: [
      { x0: L / 2 - L * 0.2, x1: L / 2 - L * 0.04 },
      { x0: L / 2 + L * 0.04, x1: L / 2 + L * 0.2 },
    ],
  };
}

/** Centre de l'ouverture du filet de droite (cible des tirs de l'équipe « home »). */
export const netCenter = (g: RinkGeom, side: 'left' | 'right'): Vec => ({
  x: side === 'right' ? g.L - g.goalLineX : g.goalLineX,
  y: g.W / 2,
});

/** Contour de la surface (rectangle arrondi), pour SVG. */
export function rinkOutlinePath(g: RinkGeom, inset = 0): string {
  const r = Math.max(0, g.cornerR - inset);
  const x0 = inset;
  const y0 = inset;
  const x1 = g.L - inset;
  const y1 = g.W - inset;
  return `M${x0 + r},${y0} H${x1 - r} A${r},${r} 0 0 1 ${x1},${y0 + r} V${y1 - r} A${r},${r} 0 0 1 ${x1 - r},${y1} H${x0 + r} A${r},${r} 0 0 1 ${x0},${y1 - r} V${y0 + r} A${r},${r} 0 0 1 ${x0 + r},${y0} Z`;
}

/** Demi-longueur de la ligne des buts entre les deux arrondis des coins. */
export function goalLineHalfSpan(g: RinkGeom): number {
  const r = g.cornerR;
  const dx = r - g.goalLineX; // > 0 si la ligne tombe dans l'arrondi
  if (dx <= 0) return g.W / 2;
  const dy = r - Math.sqrt(Math.max(0, r * r - dx * dx));
  return g.W / 2 - dy;
}
