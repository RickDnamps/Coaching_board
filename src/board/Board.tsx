// Surface interactive : dessin de la surface, des flèches, des jetons, et gestes d'édition.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Circle, Ellipse, Group, Layer, Line, Stage, Text } from 'react-konva';
import type Konva from 'konva';
import type { Annotation, MoveAction, Play, Variant, Vec } from '../model/types';
import { rinkGeom, netCenter } from '../model/rink';
import type { Box } from '../model/frame';
import { type CompiledVariant, type Frame, frameAt, frameInStep, toFt, toNorm } from '../model/timeline';
import { dist, distToPolyline, flat, lerp, makeTrack, sampleSpline, strokeToWaypoints } from '../model/geometry';
import { arrowShape, type ArrowKind } from './arrows';
import { RinkShape } from './RinkShape';
import { Ball, Token } from './Token';
import { useSettings, shade } from '../state/settings';
import { draftVariant, useEditor } from '../state/editor';
import type { Clock } from '../state/clock';
import { uid } from '../model/factory';
import { toast } from '../state/toast';
import { haptic } from '../platform';

export interface BoardProps {
  play: Play;
  variant: Variant;
  cv: CompiledVariant;
  /** Étape affichée au repos (-1 = départ). */
  step: number;
  editable?: boolean;
  /** Horloge de lecture : si `live`, l'affichage suit l'horloge. */
  clock?: Clock;
  live?: boolean;
  /** Conversion du temps de l'horloge vers le temps de cette variante (côte à côte). */
  timeMap?: (t: number) => number;
  onRequestText?: (pos: Vec, step: number) => void;
  onStage?: (stage: Konva.Stage | null) => void;
  /** Liseré coloré (bon / pas bon). */
  verdictFrame?: boolean;
  /** Force l'orientation (sinon : verticale si le cadre est plus haut que large). */
  forceRotated?: boolean;
  /** Force le cadrage (sinon : celui du jeu). */
  forceView?: Play['view'];
  /** Toucher la surface pendant la lecture en pause ou terminée (retour à l'édition). */
  onLiveTap?: () => void;
  /** Cadrage sur une zone (pieds) : remplace la vue du jeu (cadrage automatique sur l'action). */
  frame?: Box;
  /** Bandes réservées (px) où l'action n'est jamais placée (légende, boutons par-dessus). */
  insets?: { top: number; bottom: number; left?: number; right?: number };
  /** Image / vidéo en cours de création : pas de zoom, pas de geste. */
  exportMode?: boolean;
  /** Prévient quand la surface est zoomée (le glissement vers le jeu suivant est alors coupé). */
  onZoomChange?: (zoomed: boolean) => void;
  /** Change de valeur : retour à la surface entière (bouton dans la barre de l'écran). */
  zoomResetKey?: number;
}

interface View {
  k: number;
  rotated: boolean;
  gx: number;
  gy: number;
}

type Gesture =
  | { kind: 'drawMove'; pieceId: string; stroke: Vec[] }
  | { kind: 'dragPiece'; pieceId: string; moved: boolean; start: Vec }
  | { kind: 'dragBall'; moved: boolean; start: Vec }
  | { kind: 'dragWaypoint'; actionId: string; index: number; moved: boolean; start: Vec; insert?: Vec }
  | { kind: 'ballLine'; type: 'pass' | 'shot'; from: Vec; to: Vec }
  | { kind: 'ink'; points: Vec[] }
  | { kind: 'zone'; center: Vec; r: number }
  | { kind: 'text'; at: Vec }
  | { kind: 'tap'; at: Vec }
  /** Message montré au lâcher seulement (un pincement qui commence l'annule). */
  | { kind: 'warn'; msg: string }
  /** Lecture en pause : un toucher (sans glisser) ramène à l'édition. */
  | { kind: 'liveTap'; start: { x: number; y: number } }
  /** Surface zoomée, sans édition : on la déplace avec un doigt. */
  | { kind: 'pan'; start: { x: number; y: number }; x0: number; y0: number; z: number };

const MARGIN = 4;
const IDENTITY = { z: 1, x: 0, y: 0 };

export function Board(props: BoardProps) {
  const { play, variant, cv, step, editable, clock, live, timeMap, onRequestText, onStage, forceRotated, forceView, onLiveTap } = props;
  const viewMode = forceView ?? play.view;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const settings = useSettings();
  const selection = useEditor((s) => (editable ? s.selection : null));
  const tool = useEditor((s) => s.tool);
  const inkColor = useEditor((s) => s.inkColor);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const { L, W } = cv.dims;
  const g = useMemo(() => rinkGeom(L, W, play.rink.crease), [L, W, play.rink.crease]);

  // --- Cadrage -------------------------------------------------------------
  // Sens choisi la dernière fois : on ne le change que si l'autre est nettement meilleur
  // (sinon la surface pivoterait pour quelques pixels, par ex. quand la légende change).
  const lastRot = useRef<{ mode: string; rotated: boolean; area: number } | null>(null);
  const frame = props.frame;
  const insetTop = props.insets?.top ?? 0;
  const insetBottom = props.insets?.bottom ?? 0;
  const insetLeft = props.insets?.left ?? 0;
  const insetRight = props.insets?.right ?? 0;
  const view: View = useMemo(() => {
    // Zone à montrer : la boîte d'action (cadrage automatique) ou la vue du jeu.
    let box: Box;
    if (frame) box = frame;
    else {
      box = { x0: -MARGIN, x1: L + MARGIN, y0: -MARGIN, y1: W + MARGIN };
      if (viewMode === 'left') box.x1 = L / 2 + 10;
      if (viewMode === 'right') box.x0 = L / 2 - 10;
    }
    const bw = box.x1 - box.x0;
    const bh = box.y1 - box.y0;
    const aw = Math.max(1, size.w - insetLeft - insetRight);
    const ah = Math.max(1, size.h - insetTop - insetBottom);
    // Sens de la surface : celui qui rend la zone la plus grande (on ne change pas pour quelques pixels).
    const kFlat = Math.min(aw / bw, ah / bh);
    const kTall = Math.min(aw / bh, ah / bw);
    const key = `${box.x0.toFixed(0)},${box.x1.toFixed(0)},${box.y0.toFixed(0)},${box.y1.toFixed(0)}`;
    const area = aw * ah;
    let rotated: boolean;
    if (forceRotated !== undefined) rotated = forceRotated;
    else {
      const last = lastRot.current?.mode === key ? lastRot.current : undefined;
      // À peu près égal : la surface suit le sens de l'écran (tablette couchée = surface couchée).
      const fresh = () => (kTall > kFlat * 1.1 ? true : kFlat > kTall * 1.1 ? false : ah > aw);
      if (!last || area > last.area * 1.25) {
        // Premier cadrage, ou la place a beaucoup grandi (clavier fermé, mise en page finie) : on décide à neuf.
        rotated = fresh();
        if (size.w > 0 && size.h > 0) lastRot.current = { mode: key, rotated, area };
      } else if (area < last.area * 0.8) {
        // La place a fondu pour un moment (clavier ouvert) : on ne fait pas pivoter la surface.
        rotated = last.rotated;
      } else {
        rotated = last.rotated ? !(kFlat > kTall * 1.15) : kTall > kFlat * 1.15;
        if (size.w > 0 && size.h > 0) lastRot.current = { mode: key, rotated, area };
      }
    }
    // On ne montre pas plus loin que les bandes quand ce n'est pas nécessaire.
    const fit = (visLo: number, span: number, lo: number, hi: number) =>
      span >= hi - lo ? (lo + hi) / 2 - span / 2 : Math.max(lo, Math.min(hi - span, visLo));
    const loX = -MARGIN;
    const hiX = L + MARGIN;
    const loY = -MARGIN;
    const hiY = W + MARGIN;
    if (!rotated) {
      const k = Math.max(0.01, kFlat);
      let gx = insetLeft + (aw - bw * k) / 2 - box.x0 * k;
      let gy = insetTop + (ah - bh * k) / 2 - box.y0 * k;
      gx = -fit(-gx / k, size.w / k, loX - insetLeft / k, hiX + insetRight / k) * k;
      // Les bandes réservées peuvent montrer un peu hors de la surface : l'action reste dégagée.
      gy = -fit(-gy / k, size.h / k, loY - insetTop / k, hiY + insetBottom / k) * k;
      return { k, rotated, gx, gy };
    }
    const k = Math.max(0.01, kTall);
    let gx = insetLeft + (aw - bh * k) / 2 - box.y0 * k;
    let gy = insetTop + (ah - bw * k) / 2 + box.x1 * k;
    gx = -fit(-gx / k, size.w / k, loY - insetLeft / k, hiY + insetRight / k) * k;
    // Haut de l'écran = x le plus grand ; on recadre sur la plage visible [gy/k - h/k, gy/k].
    const span = size.h / k;
    const xLow = fit(gy / k - span, span, loX - insetBottom / k, hiX + insetTop / k);
    gy = (xLow + span) * k;
    return { k, rotated, gx, gy };
  }, [size, L, W, viewMode, forceRotated, frame, insetTop, insetBottom, insetLeft, insetRight]);

  // --- Zoom et déplacement à deux doigts (molette sur ordinateur) -------------------
  // Par-dessus le cadrage : écran = cadrage × z + (x, y). Les jetons grossissent avec le zoom
  // (comme une loupe), les zones de toucher restent de la même taille à l'écran.
  const [zoom, setZoom] = useState({ z: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d0: number; m0: { x: number; y: number }; z0: number; x0: number; y0: number } | null>(null);
  const liveZoom = useRef<{ z: number; x: number; y: number } | null>(null);
  const lastTap = useRef(0);
  const clampZoom = useCallback(
    (z: number, x: number, y: number) => {
      const zz = Math.max(1, Math.min(4, z));
      // On ne sort jamais du cadre de départ : la surface reste toujours sous les doigts.
      return {
        z: zz,
        x: Math.max(size.w * (1 - zz), Math.min(0, x)),
        y: Math.max(size.h * (1 - zz), Math.min(0, y)),
      };
    },
    [size.w, size.h],
  );
  const resetZoom = useCallback(() => setZoom({ z: 1, x: 0, y: 0 }), []);
  // Autre jeu, autre sens ou autre largeur d'écran : retour à la vue entière.
  const frameKey = frame ? `${frame.x0},${frame.x1},${frame.y0},${frame.y1}` : '';
  useEffect(resetZoom, [play.id, view.rotated, size.w, frameKey, resetZoom]);
  // Hauteur qui change (clavier) : on garde le zoom, ramené dans les limites.
  useEffect(() => setZoom((zm) => clampZoom(zm.z, zm.x, zm.y)), [size.h, clampZoom]);
  // Image ou vidéo partagée : toujours la vue entière, sans zoom.
  const exporting = !!props.exportMode;
  const zoomNow = exporting ? IDENTITY : zoom;
  const zoomed = zoomNow.z > 1.01;
  const zoomResetKey = props.zoomResetKey ?? 0;
  useEffect(() => {
    if (zoomResetKey) resetZoom();
  }, [zoomResetKey, resetZoom]);
  const onZoomChange = props.onZoomChange;
  useEffect(() => onZoomChange?.(zoomed), [zoomed, onZoomChange]);
  const vz: View = useMemo(
    () => ({ k: view.k * zoomNow.z, rotated: view.rotated, gx: view.gx * zoomNow.z + zoomNow.x, gy: view.gy * zoomNow.z + zoomNow.y }),
    [view, zoomNow],
  );

  const screenToFt = useCallback(
    (sx: number, sy: number): Vec =>
      vz.rotated ? { x: (vz.gy - sy) / vz.k, y: (sx - vz.gx) / vz.k } : { x: (sx - vz.gx) / vz.k, y: (sy - vz.gy) / vz.k },
    [vz],
  );

  const R = Math.min(4.2, Math.max(2.3, 15 / view.k));
  const ballR = Math.max(0.85, 5 / view.k);
  const textRot = view.rotated ? 90 : 0;
  const tol = 22 / vz.k;

  const teamColor = useCallback(
    (team?: string) => (team === 'away' ? settings.awayColor : settings.homeColor),
    [settings.awayColor, settings.homeColor],
  );
  const teamAccent = (team?: string) => (team === 'away' ? settings.awayAccent : settings.homeAccent) || undefined;

  // --- Étape affichée ------------------------------------------------------
  const [liveStep, setLiveStep] = useState(step);
  const shownStep = live ? liveStep : step;
  const stepData = shownStep >= 0 ? cv.steps[shownStep] : undefined;

  const staticFrame: Frame = useMemo(
    () => (step < 0 || !cv.steps[step] ? frameAt(cv, 0) : frameInStep(cv.steps[step], 0)),
    [cv, step],
  );

  // --- Références Konva pour l'animation impérative ------------------------
  const tokenRefs = useRef(new Map<string, Konva.Group>());
  const wedgeRefs = useRef(new Map<string, Konva.Group>());
  const trailRefs = useRef(new Map<string, Konva.Line>());
  const trailHist = useRef(new Map<string, Vec[]>());
  const ballRef = useRef<Konva.Group>(null);
  const ballGlowRef = useRef<Konva.Circle>(null);
  const goalRef = useRef<Konva.Group>(null);
  const piecesLayer = useRef<Konva.Layer>(null);
  const overlayLayer = useRef<Konva.Layer>(null);
  const previewLine = useRef<Konva.Line>(null);
  const previewHead = useRef<Konva.Circle>(null);
  const previewZone = useRef<Konva.Ellipse>(null);
  const stageRef = useRef<Konva.Stage>(null);

  useEffect(() => {
    onStage?.(stageRef.current);
  }, [onStage, size.w, size.h]);

  const applyFrame = useCallback(
    (f: Frame, animating: boolean, feedback = animating) => {
      for (const [id, node] of tokenRefs.current) {
        const p = f.positions[id];
        if (p) node.position(p);
        const h = f.headings[id];
        const w = wedgeRefs.current.get(id);
        if (h && w) w.rotation((Math.atan2(h.y, h.x) * 180) / Math.PI);
        // traînées
        const trail = trailRefs.current.get(id);
        if (trail) {
          let hist = trailHist.current.get(id) ?? [];
          if (animating && settings.effects && p) {
            const last = hist[hist.length - 1];
            if (!last || dist(last, p) > 0.25) hist = [...hist.slice(-14), p];
          } else hist = [];
          trailHist.current.set(id, hist);
          trail.points(flat(hist));
        }
      }
      const b = ballRef.current;
      if (b) {
        b.position(f.ball);
        b.visible(true);
      }
      const glow = ballGlowRef.current;
      if (glow) glow.opacity(animating && !f.carrier && settings.effects ? 0.9 : 0);
      const goal = goalRef.current;
      if (goal) {
        const s = f.sinceGoal;
        if (s !== undefined && s < 1.6 && settings.effects && animating) {
          goal.visible(true);
          const u = Math.min(1, s / 0.35);
          goal.scale({ x: 0.6 + 0.5 * u, y: 0.6 + 0.5 * u });
          goal.opacity(s < 1.1 ? 1 : 1 - (s - 1.1) / 0.5);
          goal.position({ x: f.ball.x > L / 2 ? L - g.goalLineX - 17 : g.goalLineX + 17, y: W / 2 - Math.min(14, W * 0.2) });
          if (s < 0.05 && feedback) haptic('heavy');
        } else goal.visible(false);
      }
      piecesLayer.current?.batchDraw();
    },
    [L, W, g.goalLineX, settings.effects],
  );

  // Affichage au repos
  useLayoutEffect(() => {
    if (!live) applyFrame(staticFrame, false);
  });

  // Affichage animé
  useEffect(() => {
    if (!live || !clock) return;
    const onT = (t: number) => {
      const tt = timeMap ? timeMap(t) : t;
      const f = frameAt(cv, tt);
      // Export vidéo : l'horloge avance par seek(), mais les effets doivent paraître.
      applyFrame(f, clock.playing || clock.exporting, clock.playing);
      setLiveStep((prev) => (prev === f.stepIndex ? prev : f.stepIndex));
    };
    onT(clock.t);
    return clock.subscribe(onT);
    // size : les jetons n'existent qu'une fois le cadre mesuré.
  }, [live, clock, cv, timeMap, applyFrame, size.w, size.h]);

  // --- Données d'affichage --------------------------------------------------
  const pieceById = useMemo(() => new Map(play.pieces.map((p) => [p.id, p])), [play.pieces]);

  const arrows = useMemo(() => {
    const list: { id: string; pts: Vec[]; kind: ArrowKind; color: string; stop?: boolean; faint?: boolean; actionId: string }[] = [];
    const s = shownStep >= 0 ? cv.steps[shownStep] : cv.steps[0];
    if (!s) return list;
    const faint = shownStep < 0;
    for (const m of s.moves) {
      const piece = pieceById.get(m.pieceId);
      // Reculer l'emporte sur « avec la balle » : sinon le zigzag disparaît du schéma.
      const kind: ArrowKind = m.action.style === 'backward' ? 'backward' : m.carrying ? 'carry' : 'skate';
      list.push({
        id: m.action.id,
        actionId: m.action.id,
        pts: m.track.pts,
        kind,
        color: piece?.kind === 'cone' ? '#ff8a1f' : teamColor(piece?.team),
        stop: m.action.stop,
        faint,
      });
    }
    if (s.ballAction && s.ballFrom && s.ballTo) {
      const passer = s.carrierAtStart ? pieceById.get(s.carrierAtStart) : undefined;
      // Passe à un coéquipier : la pointe s'arrête au bord de son jeton, sinon le jeton la cache.
      const receiver = s.ballAction.type === 'pass' && s.ballAction.to ? s.endPositions[s.ballAction.to] : undefined;
      const tip = receiver ? clipAtCircle(s.ballFrom, s.ballTo, receiver, R + 0.4) : s.ballTo;
      list.push({
        id: s.ballAction.id,
        actionId: s.ballAction.id,
        pts: [s.ballFrom, tip],
        kind: s.ballAction.type === 'shot' ? 'shot' : 'pass',
        color: teamColor(passer?.team),
        faint,
      });
    }
    return list;
  }, [cv, shownStep, pieceById, teamColor, R]);

  const annotations: Annotation[] = useMemo(() => {
    if (shownStep < 0) return variant.initial.annotations;
    return variant.steps[shownStep]?.annotations ?? [];
  }, [variant, shownStep]);

  const selectedMove: MoveAction | undefined = useMemo(() => {
    if (!editable || live || selection?.kind !== 'action' || shownStep < 0) return undefined;
    const a = variant.steps[shownStep]?.actions.find((x) => x.id === selection.id);
    return a?.type === 'move' ? a : undefined;
  }, [editable, live, selection, variant, shownStep]);

  /** Points de passage (pieds) de l'action sélectionnée, 1er point recollé au départ réel. */
  const selectedPts = useMemo(() => {
    if (!selectedMove || !stepData) return undefined;
    const pts = selectedMove.points.map((p) => toFt(p, cv.dims));
    pts[0] = stepData.startPositions[selectedMove.pieceId] ?? pts[0];
    return pts;
  }, [selectedMove, stepData, cv.dims]);

  // --- Modifications ----------------------------------------------------------
  const update = useEditor((s) => s.update);
  const checkpoint = useEditor((s) => s.checkpoint);
  const select = useEditor((s) => s.select);

  const n = useCallback((p: Vec) => toNorm(p, cv.dims), [cv.dims]);

  const gesture = useRef<Gesture | null>(null);
  const pointerId = useRef<number | null>(null);
  // Le point d'annulation n'est posé qu'au premier vrai mouvement : un simple toucher
  // (sélection) ne crée pas d'entrée vide et ne vide pas « Rétablir ».
  const pendingCheckpoint = useRef(false);
  const commitCheckpoint = () => {
    if (!pendingCheckpoint.current) return;
    pendingCheckpoint.current = false;
    checkpoint();
  };

  const piecePosAtStart = useCallback(
    (id: string): Vec | undefined => (shownStep < 0 ? cv.initial[id] : stepData?.startPositions[id]),
    [shownStep, cv.initial, stepData],
  );
  const piecePosAtEnd = useCallback(
    (id: string): Vec | undefined => (shownStep < 0 ? cv.initial[id] : stepData?.endPositions[id]),
    [shownStep, cv.initial, stepData],
  );

  const hitPiece = useCallback(
    (p: Vec, at: 'start' | 'end'): string | undefined => {
      let best: string | undefined;
      let bestD = Infinity;
      for (const piece of play.pieces) {
        const pos = at === 'start' ? piecePosAtStart(piece.id) : piecePosAtEnd(piece.id);
        if (!pos) continue;
        const d = dist(pos, p);
        if (d < R + tol * 0.6 && d < bestD) {
          best = piece.id;
          bestD = d;
        }
      }
      return best;
    },
    [play.pieces, piecePosAtStart, piecePosAtEnd, R, tol],
  );

  const hitAnnotation = useCallback(
    (p: Vec): string | undefined => {
      for (const a of [...annotations].reverse()) {
        if (a.type === 'text' && a.pos && dist(toFt(a.pos, cv.dims), p) < tol * 1.5) return a.id;
        if (a.type === 'zone' && a.pos) {
          const c = toFt(a.pos, cv.dims);
          const rx = (a.rx ?? 0.05) * L;
          const ry = (a.ry ?? 0.05) * W;
          const e = Math.hypot((p.x - c.x) / rx, (p.y - c.y) / ry);
          if (e < 1.15) return a.id;
        }
        if (a.type === 'ink' && a.points && distToPolyline(p, a.points.map((q) => toFt(q, cv.dims))) < tol * 0.7) return a.id;
      }
      return undefined;
    },
    [annotations, cv.dims, tol, L, W],
  );

  const hitArrow = useCallback(
    (p: Vec): string | undefined => {
      let best: string | undefined;
      let bestD = tol * 0.8;
      for (const a of arrows) {
        const d = distToPolyline(p, a.pts);
        if (d < bestD) {
          best = a.actionId;
          bestD = d;
        }
      }
      return best;
    },
    [arrows, tol],
  );

  const setPreview = (pts: Vec[] | null, opts: { dash?: boolean; color?: string } = {}) => {
    const line = previewLine.current;
    if (!line) return;
    if (!pts) {
      line.visible(false);
    } else {
      line.visible(true);
      line.points(flat(pts));
      line.dash(opts.dash ? [1.6, 1.2] : []);
      line.stroke(opts.color ?? '#ffd23f');
    }
    overlayLayer.current?.batchDraw();
  };

  const annotationsTarget = (d: Play) => {
    const v = draftVariant(d);
    if (!v) return undefined;
    return shownStep < 0 ? v.initial.annotations : v.steps[shownStep]?.annotations;
  };

  const localPt = (e: { clientX: number; clientY: number }) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  /** Abandonne le geste à un doigt en cours (le 2e doigt arrive : c'est un zoom). */
  const abortGesture = () => {
    const gs = gesture.current;
    // Un joueur, la balle ou un point déjà déplacé par le 1er doigt : on annule ce bout de geste.
    if (gs && 'moved' in gs && gs.moved && !pendingCheckpoint.current) {
      useEditor.getState().undo();
      useEditor.setState({ future: [] });
    }
    if (gs?.kind === 'pan') commitLiveZoom();
    pointerId.current = null;
    gesture.current = null;
    pendingCheckpoint.current = false;
    setPreview(null);
    if (previewZone.current) {
      previewZone.current.visible(false);
      overlayLayer.current?.batchDraw();
    }
  };
  const startPinch = () => {
    const [a, b] = [...pointers.current.values()];
    // Repart du zoom en cours (un 3e doigt levé ne fait pas sauter la vue).
    const base = liveZoom.current ?? zoom;
    pinch.current = {
      d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)),
      m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      z0: base.z,
      x0: base.x,
      y0: base.y,
    };
  };
  /** Déplace la scène tout de suite (fluide) ; l'état React suit au lâcher. */
  const applyLiveZoom = (next: { z: number; x: number; y: number }) => {
    liveZoom.current = next;
    const st = stageRef.current;
    if (st) {
      st.position({ x: next.x, y: next.y });
      st.scale({ x: next.z, y: next.z });
      st.batchDraw();
    }
  };
  const commitLiveZoom = () => {
    const last = liveZoom.current ?? zoom;
    liveZoom.current = null;
    // Presque pas zoomé : on revient pile à la vue entière.
    const zm = last.z < 1.06 ? IDENTITY : last;
    // La scène a été bougée à la main : on la recale aussi (React ne voit pas toujours de différence).
    const st = stageRef.current;
    if (st) {
      st.position({ x: zm.x, y: zm.y });
      st.scale({ x: zm.z, y: zm.z });
      st.batchDraw();
    }
    setZoom(zm);
  };
  const movePinch = () => {
    const p0 = pinch.current;
    if (!p0 || pointers.current.size < 2) return;
    const [a, b] = [...pointers.current.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const z = Math.max(1, Math.min(4, (p0.z0 * d) / p0.d0));
    // Le point sous les doigts au départ suit le milieu des doigts (zoom + déplacement ensemble).
    const cx = (p0.m0.x - p0.x0) / p0.z0;
    const cy = (p0.m0.y - p0.y0) / p0.z0;
    applyLiveZoom(clampZoom(z, m.x - cx * z, m.y - cy * z));
  };
  const endPointer = (e: React.PointerEvent) => {
    if (!pointers.current.delete(e.pointerId)) return;
    if (!pinch.current) return;
    if (pointers.current.size >= 2) startPinch();
    else {
      pinch.current = null;
      commitLiveZoom();
    }
  };
  // Molette (ordinateur, pavé tactile) : écouteur non passif pour ne pas zoomer la page en même temps.
  const wheelRef = useRef<(e: WheelEvent) => void>(() => undefined);
  wheelRef.current = (e: WheelEvent) => {
    if (exporting) return;
    e.preventDefault();
    const c = localPt(e);
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? size.h : 1);
    setZoom((zm) => {
      const z = Math.max(1, Math.min(4, zm.z * Math.exp(-dy * 0.0015)));
      if (z < 1.03) return IDENTITY;
      return clampZoom(z, c.x - ((c.x - zm.x) * z) / zm.z, c.y - ((c.y - zm.y) * z) / zm.z);
    });
  };
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const h = (e: WheelEvent) => wheelRef.current(e);
    el.addEventListener('wheel', h, { passive: false });
    return () => el.removeEventListener('wheel', h);
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    if (exporting) return;
    if (e.pointerType !== 'mouse') {
      pointers.current.set(e.pointerId, localPt(e));
      try {
        (e.target as Element).setPointerCapture?.(e.pointerId);
      } catch {
        /* doigt déjà relâché */
      }
      if (pointers.current.size >= 2) {
        // Deux doigts (ou plus) : zoom / déplacement de la surface, jamais un dessin.
        abortGesture();
        startPinch();
        return;
      }
    }
    if (pointerId.current !== null) return;
    if (!editable) {
      // Surface zoomée (mode regarder) : un doigt la déplace.
      if (zoomed && e.isPrimary) {
        // Deux touchers rapides : retour à la surface entière.
        const now = performance.now();
        if (now - lastTap.current < 320) {
          lastTap.current = 0;
          resetZoom();
          return;
        }
        lastTap.current = now;
        pointerId.current = e.pointerId;
        gesture.current = { kind: 'pan', start: localPt(e), x0: zoom.x, y0: zoom.y, z: zoom.z };
      }
      return;
    }
    if (live) {
      // Lecture en pause ou finie : toucher (sans glisser) la surface ramène à l'édition.
      if (!clock?.playing) {
        pointerId.current = e.pointerId;
        gesture.current = { kind: 'liveTap', start: localPt(e) };
      }
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pendingCheckpoint.current = false;
    const rect = wrapRef.current!.getBoundingClientRect();
    const p = screenToFt(e.clientX - rect.left, e.clientY - rect.top);
    pointerId.current = e.pointerId;
    try {
      (e.target as Element).setPointerCapture?.(e.pointerId);
    } catch {
      /* doigt déjà relâché */
    }

    // Poignées de l'action sélectionnée
    if (selectedMove && selectedPts) {
      // Zone de toucher au moins aussi grande que la poignée dessinée (qui grossit avec le zoom).
      const wTol = Math.max(tol, Math.max(1.2, 10 / view.k) + 4 / vz.k);
      const mTol = Math.max(tol * 0.8, Math.max(0.9, 7 / view.k) + 4 / vz.k);
      for (let i = selectedPts.length - 1; i >= 1; i--) {
        if (dist(selectedPts[i], p) < wTol) {
          pendingCheckpoint.current = true;
          gesture.current = { kind: 'dragWaypoint', actionId: selectedMove.id, index: i, moved: false, start: p };
          return;
        }
      }
      for (let i = 0; i < selectedPts.length - 1; i++) {
        const mid = midOfSegment(selectedPts, i);
        if (dist(mid, p) < mTol) {
          // Le nouveau point n'est ajouté qu'au premier vrai mouvement (un toucher ou un pincement n'ajoute rien).
          pendingCheckpoint.current = true;
          gesture.current = { kind: 'dragWaypoint', actionId: selectedMove.id, index: i + 1, moved: false, start: p, insert: n(mid) };
          return;
        }
      }
    }

    if (tool === 'ink') {
      gesture.current = { kind: 'ink', points: [p] };
      return;
    }
    if (tool === 'zone') {
      gesture.current = { kind: 'zone', center: p, r: 0 };
      return;
    }
    if (tool === 'text') {
      gesture.current = { kind: 'text', at: p };
      return;
    }
    if (tool === 'pass' || tool === 'shot') {
      if (shownStep < 0) {
        gesture.current = { kind: 'warn', msg: 'Choisis une étape (1, 2, …) pour dessiner une passe ou un tir' };
        return;
      }
      const carrier = stepData?.carrierAtStart;
      if (!carrier) {
        gesture.current = { kind: 'warn', msg: 'Personne n’a la balle au début de cette étape' };
        return;
      }
      const from = stepData!.endPositions[carrier];
      gesture.current = { kind: 'ballLine', type: tool, from, to: p };
      setPreview([from, p], { dash: tool === 'pass' });
      return;
    }

    // Outil « déplacer »
    if (shownStep < 0) {
      const id = hitPiece(p, 'start');
      const ballD = dist(cv.initialBall, p);
      const carrierPos = cv.initialCarrier ? cv.initial[cv.initialCarrier] : undefined;
      // Balle portée : elle colle au porteur. On ne la prend que si le doigt est sur la balle
      // elle-même (plus près d'elle que du centre du porteur) ; sinon on déplace le joueur.
      const onBall = carrierPos
        ? ballD < Math.max(ballR * 1.4, tol * 0.3) && ballD < dist(carrierPos, p)
        : ballD < Math.max(ballR * 1.8, tol * 0.6) && (!id || ballD < dist(cv.initial[id], p));
      if (onBall) {
        pendingCheckpoint.current = true;
        gesture.current = { kind: 'dragBall', moved: false, start: p };
        return;
      }
      if (id) {
        pendingCheckpoint.current = true;
        gesture.current = { kind: 'dragPiece', pieceId: id, moved: false, start: p };
        return;
      }
    } else if (stepData) {
      const id = hitPiece(p, 'start');
      const pieceD = id ? dist(stepData.startPositions[id], p) : Infinity;
      // Bout d'un déplacement (fantôme) : le plus proche, et seulement s'il est plus près
      // que le jeton d'un autre joueur (sinon on dessine le déplacement de ce joueur).
      let ghost: (typeof stepData.moves)[number] | undefined;
      let ghostD = R + tol * 0.4;
      for (const m of stepData.moves) {
        const end = m.track.pts[m.track.pts.length - 1];
        const start = m.track.pts[0];
        const d = dist(end, p);
        if (d < ghostD && d < dist(start, p) && d < pieceD) {
          ghost = m;
          ghostD = d;
        }
      }
      if (ghost) {
        pendingCheckpoint.current = true;
        select({ kind: 'action', id: ghost.action.id });
        gesture.current = {
          kind: 'dragWaypoint',
          actionId: ghost.action.id,
          index: ghost.action.points.length - 1,
          moved: false,
          start: p,
        };
        return;
      }
      if (id) {
        gesture.current = { kind: 'drawMove', pieceId: id, stroke: [stepData.startPositions[id]] };
        return;
      }
    }
    gesture.current = { kind: 'tap', at: p };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (pointers.current.has(e.pointerId)) {
      pointers.current.set(e.pointerId, localPt(e));
      if (pinch.current) {
        movePinch();
        return;
      }
    }
    const gs = gesture.current;
    if (!gs || e.pointerId !== pointerId.current) return;
    if (gs.kind === 'pan') {
      const q = localPt(e);
      applyLiveZoom(clampZoom(gs.z, gs.x0 + q.x - gs.start.x, gs.y0 + q.y - gs.start.y));
      return;
    }
    if (gs.kind === 'liveTap' || gs.kind === 'warn') return;
    const rect = wrapRef.current!.getBoundingClientRect();
    const p = screenToFt(e.clientX - rect.left, e.clientY - rect.top);
    switch (gs.kind) {
      case 'drawMove': {
        const last = gs.stroke[gs.stroke.length - 1];
        if (dist(last, p) > 0.35) {
          gs.stroke.push(p);
          setPreview(gs.stroke, { color: shade(teamColor(pieceById.get(gs.pieceId)?.team), 0.2) });
        }
        break;
      }
      case 'dragPiece': {
        if (!gs.moved && dist(gs.start, p) < tol * 0.4) return;
        gs.moved = true;
        commitCheckpoint();
        const pn = clampNorm(n(p));
        update(
          (d) => {
            const v = draftVariant(d);
            if (v) v.initial.positions[gs.pieceId] = pn;
          },
          { history: false },
        );
        break;
      }
      case 'dragBall': {
        // Zone morte : un simple toucher (petit tremblement du doigt) ne déplace rien.
        if (!gs.moved && dist(gs.start, p) < tol * 0.4) return;
        gs.moved = true;
        commitCheckpoint();
        const pn = clampNorm(n(p));
        update(
          (d) => {
            const v = draftVariant(d);
            if (v) v.initial.ball = { pos: pn };
          },
          { history: false },
        );
        break;
      }
      case 'dragWaypoint': {
        if (!gs.moved && dist(gs.start, p) < tol * 0.4) return;
        gs.moved = true;
        const pn = clampNorm(n(p));
        commitCheckpoint();
        const insert = gs.insert;
        gs.insert = undefined;
        update(
          (d) => {
            const a = findAction(d, shownStep, gs.actionId);
            if (a?.type !== 'move') return;
            if (insert) a.points.splice(gs.index, 0, insert);
            if (a.points[gs.index]) a.points[gs.index] = pn;
          },
          { history: false },
        );
        break;
      }
      case 'ballLine':
        gs.to = p;
        setPreview([gs.from, p], { dash: gs.type === 'pass' });
        break;
      case 'ink': {
        const last = gs.points[gs.points.length - 1];
        if (dist(last, p) > 0.3) {
          gs.points.push(p);
          setPreview(gs.points, { color: inkColor });
        }
        break;
      }
      case 'zone': {
        gs.r = dist(gs.center, p);
        const z = previewZone.current;
        if (z) {
          z.visible(true);
          z.position(gs.center);
          z.radius({ x: gs.r, y: gs.r });
          z.stroke(inkColor);
          z.fill(inkColor + '33');
          overlayLayer.current?.batchDraw();
        }
        break;
      }
      default:
        break;
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    endPointer(e);
    const gs = gesture.current;
    if (e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    gesture.current = null;
    pendingCheckpoint.current = false;
    setPreview(null);
    if (previewZone.current) {
      previewZone.current.visible(false);
      overlayLayer.current?.batchDraw();
    }
    if (!gs) return;
    if (gs.kind === 'pan') {
      commitLiveZoom();
      return;
    }
    if (gs.kind === 'liveTap') {
      const q = localPt(e);
      if (Math.hypot(q.x - gs.start.x, q.y - gs.start.y) < 12) onLiveTap?.();
      return;
    }
    if (gs.kind === 'warn') {
      toast(gs.msg);
      return;
    }
    const rect = wrapRef.current!.getBoundingClientRect();
    const p = screenToFt(e.clientX - rect.left, e.clientY - rect.top);

    switch (gs.kind) {
      case 'drawMove': {
        const track = makeTrack(gs.stroke);
        if (track.length < Math.max(1.5, tol * 0.5)) {
          select({ kind: 'piece', id: gs.pieceId });
          return;
        }
        const pts = strokeToWaypoints(gs.stroke, Math.max(0.8, 6 / vz.k), 6).map((q) => clampNorm(n(q)));
        let newId = '';
        update((d) => {
          const v = draftVariant(d);
          const s = v?.steps[shownStep];
          if (!s) return;
          const prev = s.actions.find((a): a is MoveAction => a.type === 'move' && a.pieceId === gs.pieceId);
          newId = uid('m');
          const action: MoveAction = { id: newId, type: 'move', pieceId: gs.pieceId, points: pts, style: prev?.style ?? 'skate', stop: prev?.stop };
          s.actions = s.actions.filter((a) => !(a.type === 'move' && a.pieceId === gs.pieceId));
          s.actions.push(action);
        });
        select({ kind: 'action', id: newId });
        haptic('light');
        return;
      }
      case 'dragPiece':
        if (!gs.moved) select({ kind: 'piece', id: gs.pieceId });
        return;
      case 'dragBall': {
        // Simple toucher : rien ne change.
        if (!gs.moved) return;
        // Lâchée sur un joueur : il devient porteur.
        const id = hitPiece(p, 'start');
        const piece = id ? pieceById.get(id) : undefined;
        if (piece?.kind === 'player') {
          update(
            (d) => {
              const v = draftVariant(d);
              if (v) v.initial.ball = { carrier: id };
            },
            { history: false },
          );
          haptic('light');
        }
        return;
      }
      case 'dragWaypoint':
        return;
      case 'ballLine': {
        const carrier = stepData?.carrierAtStart;
        if (!carrier || dist(gs.from, p) < 2) return;
        let action: Play['variants'][number]['steps'][number]['actions'][number];
        if (gs.type === 'pass') {
          let to: string | undefined;
          let bestD = R + 3.5;
          for (const piece of play.pieces) {
            if (piece.id === carrier || piece.kind !== 'player') continue;
            const e2 = stepData!.endPositions[piece.id];
            const d = e2 ? dist(e2, p) : Infinity;
            if (d < bestD) {
              bestD = d;
              to = piece.id;
            }
          }
          action = to ? { id: uid('b'), type: 'pass', to } : { id: uid('b'), type: 'pass', target: clampNorm(n(p)) };
        } else {
          const side = p.x > L / 2 ? 'right' : 'left';
          const net = netCenter(g, side);
          let target = p;
          let goal = false;
          if (dist(net, p) < 12) {
            target = { x: net.x + (side === 'right' ? 1 : -1) * 0.8, y: Math.max(net.y - g.netW / 2 + 0.7, Math.min(net.y + g.netW / 2 - 0.7, p.y)) };
            goal = true;
          }
          action = { id: uid('b'), type: 'shot', target: n(target), goal };
        }
        update((d) => {
          const s = draftVariant(d)?.steps[shownStep];
          if (!s) return;
          s.actions = s.actions.filter((a) => a.type === 'move');
          s.actions.push(action);
        });
        select({ kind: 'action', id: action.id });
        haptic('light');
        return;
      }
      case 'ink': {
        if (gs.points.length < 3) {
          const hit = hitAnnotation(p);
          select(hit ? { kind: 'annotation', id: hit } : null);
          return;
        }
        const pts = strokeToWaypoints(gs.points, 0.25, 200).map(n);
        update((d) => {
          annotationsTarget(d)?.push({ id: uid('n'), type: 'ink', color: inkColor, points: pts });
        });
        return;
      }
      case 'zone': {
        if (gs.r < 1.5) {
          const hit = hitAnnotation(p);
          select(hit ? { kind: 'annotation', id: hit } : null);
          return;
        }
        const r = Math.max(3, gs.r);
        update((d) => {
          annotationsTarget(d)?.push({ id: uid('n'), type: 'zone', color: inkColor, pos: n(gs.center), rx: r / L, ry: r / W });
        });
        return;
      }
      case 'text': {
        const hit = hitAnnotation(gs.at);
        if (hit) {
          select({ kind: 'annotation', id: hit });
          return;
        }
        onRequestText?.(n(gs.at), shownStep);
        return;
      }
      case 'tap': {
        // Au départ, les flèches de l'étape 1 sont pâles et ne se modifient pas ici.
        const arrow = shownStep >= 0 ? hitArrow(gs.at) : undefined;
        if (arrow) {
          select({ kind: 'action', id: arrow });
          return;
        }
        const ann = hitAnnotation(gs.at);
        if (ann) {
          select({ kind: 'annotation', id: ann });
          return;
        }
        select(null);
        return;
      }
    }
  };

  const onPointerCancel = (e: React.PointerEvent) => {
    endPointer(e);
    if (e.pointerId !== pointerId.current) return;
    abortGesture();
  };

  // --- Rendu ------------------------------------------------------------------
  // Le zoom s'applique à toute la scène (Stage) : les dessins ne sont pas recalculés pendant le pincement.
  const groupProps = {
    x: view.gx,
    y: view.gy,
    scaleX: view.k,
    scaleY: view.k,
    rotation: view.rotated ? -90 : 0,
  };
  const ghosts = !live && stepData ? stepData.moves : [];

  return (
    <div
      ref={wrapRef}
      className={'board' + (editable && !live ? ' board-edit tool-' + tool : '')}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      {size.w > 0 && (
        <Stage
          ref={stageRef}
          width={size.w}
          height={size.h}
          x={zoomNow.x}
          y={zoom.y}
          scaleX={zoomNow.z}
          scaleY={zoom.z}
          listening={false}
          pixelRatio={Math.min(2, window.devicePixelRatio || 1)}
        >
          <Layer listening={false}>
            <Group {...groupProps}>
              <RinkShape g={g} floor={settings.floorColor} rinkStyle={settings.rinkStyle} pxPerFt={view.k} logoRotation={view.rotated ? Math.PI / 2 : 0} />
            </Group>
          </Layer>
          <Layer listening={false}>
            <Group {...groupProps}>
              {annotations.map((a) => (
                <AnnotationNode key={a.id} a={a} cv={cv} textRot={textRot} selected={selection?.kind === 'annotation' && selection.id === a.id} k={view.k} />
              ))}
              {arrows.map((a) => {
                  const selected = selection?.kind === 'action' && selection.id === a.actionId;
                  const shape = arrowShape(a.pts, a.kind, { stop: a.stop, scale: Math.max(1, 5.5 / view.k) });
                  const color = selected ? '#ffd23f' : a.kind === 'shot' ? '#fff3b0' : shade(a.color, 0.25);
                  const sw = Math.max(0.5, 2.6 / view.k) * (selected ? 1.35 : 1);
                  return (
                    <Group key={a.id} opacity={a.faint ? 0.3 : live ? 0.55 : 1}>
                      {shape.lines.map((l, i) => (
                        <Line key={'o' + i} points={l.points} stroke="rgba(5,10,25,0.55)" strokeWidth={sw * 2.1} dash={l.dash} lineCap="round" lineJoin="round" />
                      ))}
                      {shape.lines.map((l, i) => (
                        <Line key={'l' + i} points={l.points} stroke={color} strokeWidth={sw} dash={l.dash} lineCap="round" lineJoin="round" />
                      ))}
                      {shape.head && <Line points={shape.head} closed fill={color} stroke="rgba(5,10,25,0.55)" strokeWidth={sw * 0.5} />}
                      {shape.bar && <Line points={shape.bar} stroke={color} strokeWidth={sw * 1.6} lineCap="round" />}
                    </Group>
                  );
                })}
              {ghosts.map((m) => {
                const piece = pieceById.get(m.pieceId);
                if (!piece) return null;
                const end = m.track.pts[m.track.pts.length - 1];
                return (
                  <Token key={'g' + m.pieceId} piece={piece} color={teamColor(piece.team)} accent={teamAccent(piece.team)} R={R} textRotation={textRot} showName={false} ghost x={end.x} y={end.y} />
                );
              })}
            </Group>
          </Layer>
          <Layer ref={piecesLayer} listening={false}>
            <Group {...groupProps}>
              {play.pieces.map((p) => (
                <Line
                  key={'t' + p.id}
                  ref={(node) => {
                    if (node) trailRefs.current.set(p.id, node);
                    else trailRefs.current.delete(p.id);
                  }}
                  stroke={shade(teamColor(p.team), 0.3)}
                  strokeWidth={R * 0.9}
                  opacity={0.22}
                  lineCap="round"
                  lineJoin="round"
                  tension={0.4}
                />
              ))}
              {play.pieces.map((p) => (
                <Token
                  key={p.id}
                  ref={(node) => {
                    if (node) tokenRefs.current.set(p.id, node);
                    else tokenRefs.current.delete(p.id);
                  }}
                  wedgeRef={(node: Konva.Group | null) => {
                    if (node) wedgeRefs.current.set(p.id, node);
                    else wedgeRefs.current.delete(p.id);
                  }}
                  piece={p}
                  color={teamColor(p.team)} accent={teamAccent(p.team)}
                  R={R}
                  textRotation={textRot}
                  showName={settings.showNames}
                  selected={selection?.kind === 'piece' && selection.id === p.id}
                />
              ))}
              <Ball ref={ballRef} r={ballR} glowRef={ballGlowRef} />
              <Group ref={goalRef} visible={false}>
                <Group rotation={textRot}>
                  <Text
                    text="BUT!"
                    fontFamily="Bebas Neue, Impact, sans-serif"
                    fontSize={11}
                    fill="#ffd23f"
                    stroke="#7a1020"
                    strokeWidth={0.5}
                    width={40}
                    offsetX={20}
                    offsetY={5.5}
                    align="center"
                    shadowColor="#000"
                    shadowBlur={8}
                    shadowOpacity={0.6}
                  />
                </Group>
              </Group>
            </Group>
          </Layer>
          <Layer ref={overlayLayer} listening={false}>
            <Group {...groupProps}>
              <Line ref={previewLine} visible={false} strokeWidth={Math.max(0.5, 3 / view.k)} lineCap="round" lineJoin="round" />
              <Circle ref={previewHead} visible={false} radius={1} />
              <Ellipse ref={previewZone} visible={false} radiusX={1} radiusY={1} strokeWidth={Math.max(0.4, 2 / view.k)} dash={[1.2, 0.8]} />
              {selectedPts && (
                <>
                  {selectedPts.slice(0, -1).map((_, i) => {
                    const mid = midOfSegment(selectedPts, i);
                    return <Circle key={'m' + i} x={mid.x} y={mid.y} radius={Math.max(0.9, 7 / view.k)} fill="rgba(255,255,255,0.35)" stroke="#ffd23f" strokeWidth={Math.max(0.2, 1.5 / view.k)} />;
                  })}
                  {selectedPts.slice(1).map((pt, i) => (
                    <Circle key={'w' + i} x={pt.x} y={pt.y} radius={Math.max(1.2, 10 / view.k)} fill="#ffd23f" stroke="#1b1b1b" strokeWidth={Math.max(0.2, 1.5 / view.k)} />
                  ))}
                </>
              )}
            </Group>
          </Layer>
        </Stage>
      )}
    </div>
  );
}

function AnnotationNode({ a, cv, textRot, selected, k }: { a: Annotation; cv: CompiledVariant; textRot: number; selected: boolean; k: number }) {
  const sw = Math.max(0.4, 2.4 / k);
  if (a.type === 'zone' && a.pos) {
    const c = toFt(a.pos, cv.dims);
    return (
      <Ellipse
        x={c.x}
        y={c.y}
        radiusX={(a.rx ?? 0.05) * cv.dims.L}
        radiusY={(a.ry ?? 0.05) * cv.dims.W}
        fill={a.color + '30'}
        stroke={selected ? '#ffffff' : a.color}
        strokeWidth={sw}
        dash={[1.4, 0.9]}
      />
    );
  }
  if (a.type === 'ink' && a.points) {
    const pts = sampleSpline(a.points.map((p) => toFt(p, cv.dims)), 4);
    return (
      <>
        <Line points={flat(pts)} stroke="rgba(0,0,0,0.45)" strokeWidth={sw * 2.2} lineCap="round" lineJoin="round" />
        <Line points={flat(pts)} stroke={selected ? '#ffffff' : a.color} strokeWidth={sw * 1.2} lineCap="round" lineJoin="round" />
      </>
    );
  }
  if (a.type === 'text' && a.pos) {
    const c = toFt(a.pos, cv.dims);
    const fs = Math.max(2.6, 15 / k);
    // Le texte reste dans la surface : largeur limitée par la bande la plus proche (il passe à la
    // ligne), et décalé vers le centre s'il est collé à la bande. Surface pivotée : l'axe horizontal
    // de l'écran suit la largeur de la surface.
    const rotated = textRot !== 0;
    const along = rotated ? c.y : c.x;
    const span = rotated ? cv.dims.W : cv.dims.L;
    const room = Math.min(along, span - along);
    const width = Math.max(fs * 8, Math.min(fs * 14, 2 * room - 2));
    const shift = Math.max(0, width / 2 - room + 1) * (along < span / 2 ? 1 : -1);
    return (
      <Group x={c.x} y={c.y} rotation={textRot}>
        <Text
          x={shift}
          text={a.text ?? ''}
          fontFamily="Inter Variable, Inter, sans-serif"
          fontStyle="800"
          fontSize={fs}
          fill={a.color}
          stroke={selected ? '#ffffff' : 'rgba(0,0,0,0.6)'}
          strokeWidth={fs * 0.06}
          fillAfterStrokeEnabled
          align="center"
          width={width}
          offsetX={width / 2}
          offsetY={fs * 0.6}
        />
      </Group>
    );
  }
  return null;
}

function midOfSegment(pts: Vec[], i: number): Vec {
  const s = sampleSpline(pts, 12);
  return s[i * 12 + 6] ?? lerp(pts[i], pts[i + 1], 0.5);
}

/** Point où le segment from→to entre dans le cercle (c, r) ; `to` s'il n'y entre pas assez loin. */
function clipAtCircle(from: Vec, to: Vec, c: Vec, r: number): Vec {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const fx = from.x - c.x;
  const fy = from.y - c.y;
  const a = dx * dx + dy * dy;
  const b = 2 * (fx * dx + fy * dy);
  const cc = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * a * cc;
  if (a < 1e-6 || cc <= 0 || disc < 0) return to;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  // Garde une flèche lisible : si le passeur est collé au receveur, on ne coupe pas.
  if (t < 0.25 || t > 1) return to;
  return lerp(from, to, t);
}

function clampNorm(p: Vec): Vec {
  return { x: Math.max(0.01, Math.min(0.99, p.x)), y: Math.max(0.02, Math.min(0.98, p.y)) };
}

function findAction(d: Play, stepIndex: number, id: string) {
  const v = draftVariant(d);
  return v?.steps[stepIndex]?.actions.find((a) => a.id === id);
}
