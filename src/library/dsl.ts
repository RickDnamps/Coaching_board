// Petit langage pour écrire les jeux de la bibliothèque.
//
// Coordonnées [x, y] normalisées : x = 0 bande gauche … 1 bande droite (longueur),
// y = 0 bande du haut … 1 bande du bas. L'équipe « home » (nous) attaque vers la DROITE.
// Repères utiles (mêmes proportions en 3c3, 4c4 et 5c5) :
//   ligne des buts droite x ≈ 0,93 · filet droit (ouverture) [0,93, 0,5] · zone du gardien x 0,895–0,93, y 0,43–0,57
//   points de mise au jeu de zone droite [0,80, 0,26] et [0,80, 0,74] · centre [0,5, 0,5] · ligne centrale x = 0,5
//   enclave (slot) ≈ [0,82, 0,5] · pointe (haut de zone) ≈ [0,63, 0,5] · coins ≈ [0,95, 0,1] et [0,95, 0,9]
//   derrière le filet droit ≈ [0,975, 0,5] · gardien home [0,085, 0,5] · gardien away [0,915, 0,5]
//   Symétrique à gauche : x' = 1 − x.

import { DEFAULT_RINK, uid } from '../model/factory';
import { netCenter, rinkGeom } from '../model/rink';
import type { Action, Annotation, Category, Format, Piece, Play, Role, RinkView, Step, Team, Variant, Vec } from '../model/types';

type XY = [number, number];

export interface PieceDef {
  team?: Team;
  role?: Role;
  number?: number;
  name?: string;
  cone?: boolean;
}
export const home = (role: Role, number: number, name?: string): PieceDef => ({ team: 'home', role, number, name });
export const away = (role: Role, number: number): PieceDef => ({ team: 'away', role, number });
export const cone = (): PieceDef => ({ cone: true });

export interface MoveDef {
  /** Points de passage après la position actuelle. */
  to: XY[];
  style?: 'skate' | 'backward';
  stop?: boolean;
}

export interface StepDef {
  caption?: string;
  /** Déplacements : id de pièce → liste de points (ou objet détaillé). */
  moves?: Record<string, XY[] | MoveDef>;
  /** Passe vers un joueur (id) ou vers un point. */
  pass?: string | XY;
  /** Tir : 'but' = dans le filet de droite ; 'butGauche' = filet de gauche ; XY = ailleurs (arrêt / raté). */
  shot?: 'but' | 'butGauche' | { at: XY; goal?: boolean };
  zones?: { at: XY; r: number; color?: string }[];
  texts?: { at: XY; text: string; color?: string }[];
}

export interface VariantDef {
  name?: string;
  note: string;
  /** Les étapes du bon jeu AVANT cet index sont reprises telles quelles. */
  fromStep: number;
  steps: StepDef[];
  startCaption?: string;
}

export interface PlayDef {
  id: string;
  title: string;
  description: string;
  category: Category;
  format: Format;
  goalies?: boolean;
  tags?: string[];
  view?: RinkView;
  leagueDependent?: boolean;
  pieces: Record<string, PieceDef>;
  start: Record<string, XY>;
  /** Porteur (id) ou position de la balle libre. */
  ball: string | XY;
  startCaption?: string;
  startZones?: StepDef['zones'];
  startTexts?: StepDef['texts'];
  goodNote?: string;
  steps: StepDef[];
  bad?: VariantDef[];
}

const v = (p: XY): Vec => ({ x: p[0], y: p[1] });

function buildAnnotations(zones?: StepDef['zones'], texts?: StepDef['texts'], ratio = 2): Annotation[] {
  const out: Annotation[] = [];
  for (const z of zones ?? []) out.push({ id: uid('n'), type: 'zone', color: z.color ?? '#ffd23f', pos: v(z.at), rx: z.r, ry: z.r * ratio });
  for (const t of texts ?? []) out.push({ id: uid('n'), type: 'text', color: t.color ?? '#ffd23f', pos: v(t.at), text: t.text });
  return out;
}

function buildSteps(def: PlayDef, steps: StepDef[], startPos: Record<string, Vec>): Step[] {
  const pos = { ...startPos };
  const rink = DEFAULT_RINK[def.format];
  const g = rinkGeom(rink.lengthFt, rink.widthFt, 'rect');
  const ratio = rink.lengthFt / rink.widthFt;
  return steps.map((s) => {
    const actions: Action[] = [];
    for (const [id, m] of Object.entries(s.moves ?? {})) {
      if (!pos[id]) throw new Error(`[${def.id}] pièce inconnue : ${id}`);
      const md: MoveDef = Array.isArray(m) ? { to: m } : m;
      const points = [pos[id], ...md.to.map(v)];
      actions.push({ id: uid('m'), type: 'move', pieceId: id, points, style: md.style ?? 'skate', stop: md.stop });
      pos[id] = points[points.length - 1];
    }
    if (s.pass !== undefined) {
      if (typeof s.pass === 'string') {
        if (!pos[s.pass]) throw new Error(`[${def.id}] receveur inconnu : ${s.pass}`);
        actions.push({ id: uid('b'), type: 'pass', to: s.pass });
      } else actions.push({ id: uid('b'), type: 'pass', target: v(s.pass) });
    }
    if (s.shot) {
      if (s.shot === 'but' || s.shot === 'butGauche') {
        const side = s.shot === 'but' ? 'right' : 'left';
        const n = netCenter(g, side);
        actions.push({ id: uid('b'), type: 'shot', target: { x: (n.x + (side === 'right' ? 0.8 : -0.8)) / g.L, y: 0.5 + 0.03 }, goal: true });
      } else actions.push({ id: uid('b'), type: 'shot', target: v(s.shot.at), goal: s.shot.goal });
    }
    return { id: uid('s'), actions, caption: s.caption, annotations: buildAnnotations(s.zones, s.texts, ratio) };
  });
}

export function definePlay(def: PlayDef): Play {
  const pieces: Piece[] = Object.entries(def.pieces).map(([id, p]) =>
    p.cone ? { id, kind: 'cone' } : { id, kind: 'player', team: p.team, role: p.role, number: p.number, name: p.name },
  );
  const startPos: Record<string, Vec> = {};
  for (const p of pieces) {
    const s = def.start[p.id];
    if (!s) throw new Error(`[${def.id}] position de départ manquante : ${p.id}`);
    startPos[p.id] = v(s);
  }
  const rink = DEFAULT_RINK[def.format];
  const ratio = rink.lengthFt / rink.widthFt;
  const ball = typeof def.ball === 'string' ? { carrier: def.ball } : { pos: v(def.ball) };
  const initial = {
    positions: startPos,
    ball,
    annotations: buildAnnotations(def.startZones, def.startTexts, ratio),
    caption: def.startCaption,
  };
  const goodSteps = buildSteps(def, def.steps, startPos);
  const variants: Variant[] = [{ id: `${def.id}-bon`, name: 'Bon jeu', verdict: 'good', note: def.goodNote, initial, steps: goodSteps }];
  (def.bad ?? []).forEach((b, i) => {
    // Positions au début de l'étape fromStep : rejoue les étapes précédentes.
    const shared = def.steps.slice(0, b.fromStep);
    const pos = { ...startPos };
    for (const s of shared)
      for (const [id, m] of Object.entries(s.moves ?? {})) {
        const md: MoveDef = Array.isArray(m) ? { to: m } : m;
        if (md.to.length) pos[id] = v(md.to[md.to.length - 1]);
      }
    const badSteps = [...buildSteps(def, shared, startPos), ...buildSteps(def, b.steps, pos)];
    variants.push({
      id: `${def.id}-pasbon${i + 1}`,
      name: b.name ?? (def.bad!.length > 1 ? `Pas bon ${i + 1}` : 'Pas bon'),
      verdict: 'bad',
      note: b.note,
      fromStep: b.fromStep,
      initial: { ...initial, caption: b.startCaption ?? initial.caption },
      steps: badSteps,
    });
  });
  return {
    id: `lib-${def.id}`,
    schemaVersion: 1,
    title: def.title,
    description: def.description,
    category: def.category,
    tags: def.tags ?? [],
    format: def.format,
    goalies: def.goalies ?? true,
    rink: { ...rink, crease: 'rect' },
    view: def.view ?? 'full',
    pieces,
    variants,
    createdAt: 0,
    updatedAt: 0,
    source: 'library',
    libraryId: def.id,
    leagueDependent: def.leagueDependent,
  };
}
