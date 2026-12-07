import { memo, useCallback } from 'react';
import { Shape } from 'react-konva';
import type { Context } from 'konva/lib/Context';
import { goalLineHalfSpan, type RinkGeom } from '../model/rink';
import { shade, type RinkStyle } from '../state/settings';

interface Props {
  g: RinkGeom;
  /** Style de surface : HBLL (lignes jaunes, cercles en tuiles) ou classique. */
  rinkStyle?: RinkStyle;
  floor: string;
  /** Pixels par pied (pour les flous, qui ne suivent pas la transformation). */
  pxPerFt: number;
  /** Texte au centre, pivoté pour rester lisible quand la surface est verticale. */
  logoRotation?: number;
}

const RED = '#e3343f';
const YELLOW = '#f5c518';

/** Cercle « en tuiles » : carrés de 1 pi alignés sur la grille, comme sur les surfaces HBLL. */
function pixelCircle(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  c.fillStyle = color;
  for (let i = Math.floor(cx - r - 1); i <= Math.ceil(cx + r + 1); i++) {
    for (let j = Math.floor(cy - r - 1); j <= Math.ceil(cy + r + 1); j++) {
      const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy);
      if (Math.abs(d - r) <= 0.62) c.fillRect(i, j, 1, 1);
    }
  }
}

/** Zone du gardien en damier rouge et jaune (rectangle ou demi-cercle selon le réglage). */
function checkerCrease(c: CanvasRenderingContext2D, g: RinkGeom, gx: number, dirx: number) {
  const { W } = g;
  const depth = g.creaseDepth;
  const half = g.creaseHalfW;
  for (let k = 0; k < Math.ceil(depth); k++) {
    for (let j = Math.floor(W / 2 - half); j < Math.ceil(W / 2 + half); j++) {
      const x = dirx > 0 ? Math.floor(gx) + k : Math.ceil(gx) - k - 1;
      const inside = g.crease === 'rect' ? true : Math.hypot(x + 0.5 - gx, j + 0.5 - W / 2) <= depth;
      if (!inside) continue;
      c.fillStyle = (x + j) % 2 === 0 ? 'rgba(227,52,63,0.9)' : 'rgba(245,197,24,0.9)';
      c.fillRect(x, j, 1, 1);
    }
  }
}
const BOARD = 1.7; // épaisseur des bandes (pi)

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.arcTo(x + w, y, x + w, y + r, r);
  c.lineTo(x + w, y + h - r);
  c.arcTo(x + w, y + h, x + w - r, y + h, r);
  c.lineTo(x + r, y + h);
  c.arcTo(x, y + h, x, y + h - r, r);
  c.lineTo(x, y + r);
  c.arcTo(x, y, x + r, y, r);
  c.closePath();
}

export function drawRink(c: CanvasRenderingContext2D, g: RinkGeom, floor: string, pxPerFt: number, logoRotation = 0, rinkStyle: RinkStyle = 'hbll') {
  const { L, W } = g;
  const hbll = rinkStyle === 'hbll';
  c.save();

  // Ombre portée de la surface
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.55)';
  c.shadowBlur = 28 * Math.min(2, pxPerFt / 4);
  c.shadowOffsetY = 8 * Math.min(2, pxPerFt / 4);
  roundRect(c, -BOARD, -BOARD, L + 2 * BOARD, W + 2 * BOARD, g.cornerR + BOARD);
  c.fillStyle = '#0b1220';
  c.fill();
  c.restore();

  // Bandes
  const boardGrad = c.createLinearGradient(0, -BOARD, 0, W + BOARD);
  boardGrad.addColorStop(0, '#f7f9fc');
  boardGrad.addColorStop(1, '#c9d3df');
  roundRect(c, -BOARD, -BOARD, L + 2 * BOARD, W + 2 * BOARD, g.cornerR + BOARD);
  c.fillStyle = boardGrad;
  c.fill();
  // liseré jaune du bas de bande
  roundRect(c, -0.35, -0.35, L + 0.7, W + 0.7, g.cornerR + 0.35);
  c.fillStyle = '#f2c230';
  c.fill();

  // Plancher
  roundRect(c, 0, 0, L, W, g.cornerR);
  c.save();
  c.clip();
  const floorGrad = c.createLinearGradient(0, 0, 0, W);
  floorGrad.addColorStop(0, shade(floor, 0.06));
  floorGrad.addColorStop(1, shade(floor, -0.12));
  c.fillStyle = floorGrad;
  c.fillRect(0, 0, L, W);

  // Tuiles de sport-court (1 pi ; une sur deux quand la surface est petite à l'écran)
  const tileStep = pxPerFt >= 6 ? 1 : 2;
  c.lineWidth = 0.07;
  c.strokeStyle = hbll ? 'rgba(10,30,70,0.18)' : 'rgba(255,255,255,0.055)';
  c.beginPath();
  for (let x = tileStep; x < L; x += tileStep) {
    c.moveTo(x, 0);
    c.lineTo(x, W);
  }
  for (let y = tileStep; y < W; y += tileStep) {
    c.moveTo(0, y);
    c.lineTo(L, y);
  }
  c.stroke();

  // Éclairage : centre plus clair, coins plus sombres
  const light = c.createRadialGradient(L / 2, W / 2, 0, L / 2, W / 2, L * 0.62);
  light.addColorStop(0, 'rgba(255,255,255,0.16)');
  light.addColorStop(0.55, 'rgba(255,255,255,0.03)');
  light.addColorStop(1, 'rgba(0,0,0,0.28)');
  c.fillStyle = light;
  c.fillRect(0, 0, L, W);

  // Zones de changement (devant les bancs)
  c.setLineDash([1.2, 1]);
  c.lineWidth = 0.3;
  c.strokeStyle = 'rgba(255,255,255,0.35)';
  for (const z of g.benchZones) c.strokeRect(z.x0, 0.2, z.x1 - z.x0, 4);
  c.setLineDash([]);

  if (hbll) {
    // HBLL (Mirabel) : lignes de zone JAUNES (la « ligne jaune » du règlement), cercles en tuiles jaunes.
    c.fillStyle = YELLOW;
    for (const x of g.blueLines) c.fillRect(x - 0.6, 0, 1.2, W);
    pixelCircle(c, L / 2, W / 2, g.centerCircleR + 1.5, YELLOW);
    // petites marques de chaque côté du point central
    for (const s of [-1, 1]) {
      c.fillRect(L / 2 + s * 3 - 1, W / 2 - 2.2, 2, 1);
      c.fillRect(L / 2 + s * 3 - 1, W / 2 + 1.2, 2, 1);
    }
    g.dots.slice(1).forEach((d) => pixelCircle(c, d.x, d.y, Math.min(7.5, W * 0.11), YELLOW));
  }

  // Ligne centrale
  c.fillStyle = RED;
  c.fillRect(L / 2 - 0.5, 0, 1, W);

  // Cercle central (classique)
  if (!hbll) {
    c.lineWidth = 0.5;
    c.strokeStyle = RED;
    c.beginPath();
    c.arc(L / 2, W / 2, g.centerCircleR, 0, Math.PI * 2);
    c.stroke();
  }

  // Lignes des buts
  const span = goalLineHalfSpan(g);
  c.lineWidth = 0.4;
  for (const x of [g.goalLineX, L - g.goalLineX]) {
    c.beginPath();
    c.moveTo(x, W / 2 - span);
    c.lineTo(x, W / 2 + span);
    c.stroke();
  }

  // Zones de gardien
  for (const side of [-1, 1] as const) {
    const gx = side === -1 ? g.goalLineX : L - g.goalLineX;
    const dirx = -side; // vers le centre
    if (hbll) {
      // HBLL : zone devant le filet en tuiles rouges et jaunes
      checkerCrease(c, g, gx, dirx);
    } else if (g.crease === 'rect') {
      // zone d'avertissement jaune
      c.lineWidth = 0.3;
      c.strokeStyle = 'rgba(242,194,48,0.85)';
      const wx = dirx > 0 ? gx : gx - (g.creaseDepth + g.warnDepth);
      c.strokeRect(wx, W / 2 - g.creaseHalfW - 1.5, g.creaseDepth + g.warnDepth, 2 * g.creaseHalfW + 3);
      // rectangle bleu
      const x0 = dirx > 0 ? gx : gx - g.creaseDepth;
      c.fillStyle = 'rgba(120,200,255,0.55)';
      c.fillRect(x0, W / 2 - g.creaseHalfW, g.creaseDepth, 2 * g.creaseHalfW);
      c.lineWidth = 0.35;
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.strokeRect(x0, W / 2 - g.creaseHalfW, g.creaseDepth, 2 * g.creaseHalfW);
    } else {
      c.beginPath();
      const a0 = dirx > 0 ? -Math.PI / 2 : Math.PI / 2;
      c.arc(gx, W / 2, g.creaseDepth, a0, a0 + Math.PI);
      c.closePath();
      c.fillStyle = 'rgba(120,200,255,0.55)';
      c.fill();
      c.lineWidth = 0.35;
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.stroke();
    }
  }

  // Points de mise au jeu (carrés de 12 po)
  c.fillStyle = RED;
  g.dots.forEach((d, i) => {
    const s = i === 0 ? 1.1 : 1.5;
    c.fillRect(d.x - s / 2, d.y - s / 2, s, s);
  });

  // Logo central (classique)
  if (!hbll) {
  c.save();
  c.translate(L / 2, W / 2);
  c.rotate(logoRotation);
  c.fillStyle = 'rgba(255,255,255,0.13)';
  c.font = `${g.centerCircleR * 0.9}px "Bebas Neue", Impact, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('DEK', 0, g.centerCircleR * 0.06);
  c.restore();
  }

  c.restore(); // fin du clip

  // Filets (derrière la ligne des buts)
  for (const side of [-1, 1] as const) {
    const gx = side === -1 ? g.goalLineX : L - g.goalLineX;
    const back = gx + side * g.netD;
    const y0 = W / 2 - g.netW / 2;
    const y1 = W / 2 + g.netW / 2;
    // ombre
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 6 * Math.min(2, pxPerFt / 4);
    c.beginPath();
    c.moveTo(gx, y0);
    c.quadraticCurveTo(back, y0, back, W / 2);
    c.quadraticCurveTo(back, y1, gx, y1);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,0.22)';
    c.fill();
    c.restore();
    // mailles
    c.save();
    c.clip();
    c.lineWidth = 0.08;
    c.strokeStyle = 'rgba(255,255,255,0.75)';
    c.beginPath();
    for (let y = y0; y <= y1; y += 0.6) {
      c.moveTo(Math.min(gx, back), y);
      c.lineTo(Math.max(gx, back), y);
    }
    for (let k = 0; k <= g.netD; k += 0.6) {
      c.moveTo(gx + side * k, y0);
      c.lineTo(gx + side * k, y1);
    }
    c.stroke();
    c.restore();
    // cadre
    c.lineWidth = 0.45;
    c.strokeStyle = RED;
    c.beginPath();
    c.moveTo(gx, y0);
    c.quadraticCurveTo(back, y0, back, W / 2);
    c.quadraticCurveTo(back, y1, gx, y1);
    c.stroke();
    // poteaux
    c.fillStyle = RED;
    for (const py of [y0, y1]) {
      c.beginPath();
      c.arc(gx, py, 0.45, 0, Math.PI * 2);
      c.fill();
    }
  }

  c.restore();
}

export const RinkShape = memo(function RinkShape({ g, floor, pxPerFt, logoRotation, rinkStyle }: Props) {
  const scene = useCallback(
    (ctx: Context) => drawRink(ctx._context, g, floor, pxPerFt, logoRotation, rinkStyle),
    [g, floor, pxPerFt, logoRotation, rinkStyle],
  );
  return <Shape listening={false} perfectDrawEnabled={false} sceneFunc={scene} />;
});
