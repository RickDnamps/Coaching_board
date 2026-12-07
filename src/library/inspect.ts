// Outils de vérification des jeux de la bibliothèque (utilisés par les tests et inspect.test.ts).
// Tout est calculé avec la vraie ligne du temps (compileVariant), en pieds.

import { dist } from '../model/geometry';
import { compileVariant, frameInStep } from '../model/timeline';
import type { Play, Variant, Vec } from '../model/types';

/** Deux jetons au repos plus proches que ça (centre à centre, en pi) se chevauchent. */
export const OVERLAP_FT = 3.2;

export interface Overlap {
  play: string;
  variant: string;
  /** « départ » ou « fin étape N » (la fin d'une étape = le début de la suivante). */
  when: string;
  a: string;
  b: string;
  distFt: number;
}

const fmt = (n: number) => n.toFixed(3);

export function pieceLabel(play: Play, id: string): string {
  const p = play.pieces.find((x) => x.id === id);
  if (!p) return id;
  if (p.kind === 'cone') return `${id} (cône)`;
  return `${id} (${p.team ?? '?'} ${p.role ?? ''}${p.number !== undefined ? ' #' + p.number : ''})`;
}

function overlapsAt(positions: Record<string, Vec>, minFt: number, ignore: (a: string, b: string) => boolean) {
  const ids = Object.keys(positions);
  const out: { a: string; b: string; d: number }[] = [];
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const d = dist(positions[ids[i]], positions[ids[j]]);
      if (d < minFt && !ignore(ids[i], ids[j])) out.push({ a: ids[i], b: ids[j], d });
    }
  return out;
}

/**
 * Jetons de pièces différentes qui se chevauchent au repos, au départ et à la fin de chaque étape
 * (la fin d'une étape est le début de la suivante). Exception : à la fin d'une étape avec une passe,
 * le receveur peut être au même endroit que le passeur (remise sur place).
 */
export function variantOverlaps(play: Play, variant: Variant, minFt = OVERLAP_FT): Overlap[] {
  const cv = compileVariant(play, variant);
  const out: Overlap[] = [];
  const push = (when: string, list: { a: string; b: string; d: number }[]) =>
    list.forEach((o) => out.push({ play: play.libraryId ?? play.id, variant: variant.name, when, a: o.a, b: o.b, distFt: o.d }));
  push('départ', overlapsAt(cv.initial, minFt, () => false));
  cv.steps.forEach((s, i) => {
    const passer = s.carrierAtStart;
    const receiver = s.ballAction?.type === 'pass' ? s.ballAction.to : undefined;
    const handoff = (a: string, b: string) =>
      !!passer && !!receiver && ((a === passer && b === receiver) || (a === receiver && b === passer));
    push(`fin étape ${i + 1}`, overlapsAt(s.endPositions, minFt, handoff));
  });
  return out;
}

export function playOverlaps(play: Play, minFt = OVERLAP_FT): Overlap[] {
  return play.variants.flatMap((v) => variantOverlaps(play, v, minFt));
}

export function formatOverlap(play: Play, o: Overlap): string {
  return `${o.play} / ${o.variant} / ${o.when} : ${pieceLabel(play, o.a)} et ${pieceLabel(play, o.b)} à ${o.distFt.toFixed(2)} pi`;
}

/**
 * Description texte d'un jeu : pour chaque variante et chaque étape, positions de fin
 * (normalisées, comme dans le DSL), porteur, action de balle et chevauchements.
 */
export function describePlay(play: Play, minFt = OVERLAP_FT): string {
  const lines: string[] = [`=== ${play.libraryId ?? play.id} : ${play.title} (${play.format})`];
  for (const v of play.variants) {
    const cv = compileVariant(play, v);
    const norm = (p: Vec) => `[${fmt(p.x / cv.dims.L)}, ${fmt(p.y / cv.dims.W)}]`;
    const overlaps = variantOverlaps(play, v, minFt);
    const ov = (when: string) => overlaps.filter((o) => o.when === when).map((o) => `    ! chevauchement ${pieceLabel(play, o.a)} / ${pieceLabel(play, o.b)} : ${o.distFt.toFixed(2)} pi`);
    lines.push(`--- ${v.name} (${v.verdict})`);
    lines.push(`  départ — porteur : ${cv.initialCarrier ?? 'balle libre ' + norm(cv.initialBall)}`);
    for (const [id, p] of Object.entries(cv.initial)) lines.push(`    ${pieceLabel(play, id)} ${norm(p)}`);
    lines.push(...ov('départ'));
    cv.steps.forEach((s, i) => {
      const end = frameInStep(s, s.duration);
      const ball = s.invalidBallAction
        ? `ACTION INVALIDE (${s.invalidBallAction.type})`
        : s.ballAction?.type === 'pass'
          ? `passe ${s.carrierAtStart ?? '?'} → ${s.ballAction.to ?? (s.ballTo ? norm(s.ballTo) : '?')}`
          : s.ballAction?.type === 'shot'
            ? `tir ${s.carrierAtStart ?? '?'} → ${s.ballTo ? norm(s.ballTo) : '?'}${s.ballAction.goal ? ' (BUT)' : ''}`
            : 'aucune action de balle';
      const caption = v.steps[i]?.caption;
      lines.push(`  étape ${i + 1}${caption ? ' — ' + caption : ''}`);
      lines.push(`    ${ball} ; porteur à la fin : ${end.carrier ?? 'balle libre ' + norm(end.ball)}`);
      const moved = new Set(s.moves.map((m) => m.pieceId));
      for (const [id, p] of Object.entries(s.endPositions)) lines.push(`    ${moved.has(id) ? '*' : ' '} ${pieceLabel(play, id)} ${norm(p)}`);
      lines.push(...ov(`fin étape ${i + 1}`));
    });
  }
  return lines.join('\n');
}
