import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type Konva from 'konva';
import {
  ArrowLeft,
  Circle as CircleIcon,
  Columns2,
  Copy,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Hand,
  Eye,
  Maximize2,
  Minimize2,
  MoreVertical,
  Pause,
  Pencil,
  Play as PlayIcon,
  Plus,
  Redo2,
  Send,
  Share2,
  Target,
  Trash2,
  Type,
  Undo2,
  Users,
  X,
  ZoomOut,
} from 'lucide-react';
import { Board } from '../board/Board';
import { Clock } from '../state/clock';
import { currentVariant, draftVariant, flushSave, useEditor, type Tool } from '../state/editor';
import { useSettings } from '../state/settings';
import { compileVariant, stepStartTime } from '../model/timeline';
import { FORMAT_LABEL, uid } from '../model/factory';
import type { MoveAction, Piece, Play, Team } from '../model/types';
import { askText, confirmBox, pushBack, Sheet, Switch } from '../ui/common';
import { useNav } from '../state/nav';
import { deletePlay } from '../state/db';
import { toast } from '../state/toast';
import { shareBlob } from '../share';
import { exportVideo } from './video';
import { playList, samePlay } from '../state/playList';
import { actionBox } from '../model/frame';

/** Plein écran : bandes réservées en haut (boutons) et en bas (légende), en pixels. */
const FS_INSETS = { top: 78, bottom: 104 };
import { isNative } from '../platform';
import { CATEGORY_LABEL } from '../library/meta';
import { clonePlay } from '../model/factory';
import { savePlay } from '../state/db';
import { ApplyLineSheet } from '../team/ApplyLineSheet';
import { LineupChip, LineupSheet } from '../team/LineupSheet';
import { activeLineup, personalize, useLineup } from '../team/lineup';
import { libraryPlay } from '../library';

const TOOLS: { id: Tool; label: string; icon: React.ReactNode }[] = [
  { id: 'move', label: 'Déplacer', icon: <Hand size={22} /> },
  { id: 'pass', label: 'Passe', icon: <Send size={21} /> },
  { id: 'shot', label: 'Tir', icon: <Target size={22} /> },
  { id: 'ink', label: 'Crayon', icon: <Pencil size={21} /> },
  { id: 'text', label: 'Texte', icon: <Type size={22} /> },
  { id: 'zone', label: 'Zone', icon: <CircleIcon size={22} strokeDasharray="4 3" /> },
];
const INK_COLORS = ['#ffd23f', '#ff4d63', '#22d38a', '#ffffff'];

const HINTS: Record<Tool, string> = {
  move: 'Glisse un joueur pour dessiner son déplacement',
  pass: 'Glisse vers un coéquipier pour faire une passe',
  shot: 'Glisse vers le filet pour tirer',
  ink: 'Dessine librement sur la surface',
  text: 'Touche la surface pour écrire',
  zone: 'Glisse pour encercler une zone',
};

export function EditorScreen() {
  const play = useEditor((s) => s.play)!;
  const variant = useEditor((s) => currentVariant(s))!;
  const step = useEditor((s) => s.step);
  const tool = useEditor((s) => s.tool);
  const selection = useEditor((s) => s.selection);
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const inkColor = useEditor((s) => s.inkColor);
  const ed = useEditor.getState();
  const speed = useSettings((s) => s.speed);
  const setSettings = useSettings((s) => s.set);
  const go = useNav((s) => s.go);

  const cv = useMemo(() => compileVariant(play, variant, speed), [play, variant, speed]);
  // Cadrage automatique sur l'action (toutes les versions, pour garder le même cadre entre Bon / Pas bon).
  const actionFrame = useMemo(() => actionBox(play, play.variants.map((v) => compileVariant(play, v, 1))), [play]);
  const clock = useMemo(() => new Clock(), []);
  clock.end = cv.total;

  const [live, setLive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [liveStep, setLiveStep] = useState(-1);
  const [sheet, setSheet] = useState<null | 'pieces' | 'more' | 'bad' | 'share' | 'versions'>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const [lineupOpen, setLineupOpen] = useState(false);
  /** Change la ligne affichée : le jeu de la bibliothèque est rouvert avec les nouveaux joueurs. */
  const reopenWithLineup = () => {
    const cur = useEditor.getState();
    if (!cur.play || cur.play.source !== 'library' || !cur.play.libraryId) return;
    const original = libraryPlay(cur.play.libraryId);
    if (!original) return;
    const { variantId, step } = cur;
    stopLive();
    cur.open(personalize(original, activeLineup(useLineup.getState())));
    useEditor.setState({ variantId, step });
  };
  // L'aide en haut de la surface se retire seule pour ne pas cacher les joueurs.
  const [hintOn, setHintOn] = useState(true);
  useEffect(() => {
    setHintOn(true);
    const t = setTimeout(() => setHintOn(false), 4000);
    return () => clearTimeout(t);
  }, [tool, step, live, playing]);
  const scrubBar = useRef<HTMLDivElement>(null);
  const chipFills = useRef<(HTMLSpanElement | null)[]>([]);
  const stepScroll = useRef<HTMLDivElement>(null);
  // Export vidéo en cours : les commandes sont bloquées (sinon la vidéo serait gâchée).
  const exporting = useRef(false);

  // L'étape active reste visible dans la rangée (téléphone : la rangée défile).
  useEffect(() => {
    stepScroll.current?.querySelector('.step-chip.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [step, live, liveStep, variant.steps.length]);

  /** Peint la barre de lecture et le remplissage des étapes ; renvoie l'étape jouée. */
  const paintProgress = useCallback(
    (t: number) => {
      const frac = cv.total > 0 ? t / cv.total : 0;
      if (scrubBar.current) scrubBar.current.style.transform = `scaleX(${frac})`;
      let idx = -1;
      cv.steps.forEach((s, i) => {
        const el = chipFills.current[i];
        const u = Math.max(0, Math.min(1, (t - s.start) / s.duration));
        if (el) el.style.transform = `scaleX(${u})`;
        if (t >= s.start && t < s.start + s.duration) idx = i;
      });
      if (t >= cv.total && cv.steps.length) idx = cv.steps.length - 1;
      return idx;
    },
    [cv],
  );
  // Lecture : suivi de l'étape en cours, barre de progression.
  useEffect(() => {
    const unsub = clock.subscribe((t) => {
      if (stopAt.current !== null && t >= stopAt.current) {
        const at = stopAt.current;
        stopAt.current = null;
        clock.pause();
        setPlaying(false);
        // seek() rappelle cet abonnement avec le bon temps : on s'arrête ici.
        clock.seek(at);
        return;
      }
      setLiveStep(paintProgress(t));
    });
    const unEnd = clock.onEnd(() => setPlaying(false));
    return () => {
      unsub();
      unEnd();
    };
  }, [clock, cv, paintProgress]);

  const stopLive = useCallback(() => {
    clock.pause();
    setPlaying(false);
    setLive(false);
    chipFills.current.forEach((el) => el && (el.style.transform = 'scaleX(0)'));
    if (scrubBar.current) scrubBar.current.style.transform = 'scaleX(0)';
  }, [clock]);

  // Le jeu de la bibliothèque suit « Avec mes joueurs » : ligne, équipe, présences ou numéros
  // changés (ici ou dans « Mon équipe », écran quitté entre-temps) → rouvert avec les bons joueurs.
  const reopenRef = useRef(reopenWithLineup);
  reopenRef.current = reopenWithLineup;
  useEffect(() => {
    reopenRef.current();
    return useLineup.subscribe((s, p) => {
      if (
        s.enabled !== p.enabled ||
        s.attId !== p.attId ||
        s.defId !== p.defId ||
        s.team?.id !== p.team?.id ||
        s.team?.updatedAt !== p.team?.updatedAt
      )
        reopenRef.current();
    });
  }, []);

  const togglePlay = () => {
    if (exporting.current) return;
    if (playing) {
      clock.pause();
      setPlaying(false);
      return;
    }
    if (!cv.steps.length || cv.total <= 0) return;
    ed.select(null);
    const from = live ? clock.t : stepStartTime(cv, Math.max(0, step));
    setLive(true);
    setPlaying(true);
    clock.play(from >= cv.total - 0.01 ? 0 : from);
  };

  useEffect(() => () => clock.pause(), [clock]);

  // Bouton retour Android / Échap
  const back = useCallback(async () => {
    if (exporting.current) return;
    stopLive();
    await flushSave();
    useEditor.getState().close();
    go({ name: 'home', tab: play.source === 'user' ? 'mine' : 'library' });
  }, [go, play.source, stopLive]);
  // Inscrit une seule fois : se réinscrire (ex. quand un jeu de la bibliothèque devient
  // une copie à soi) passerait devant une feuille ouverte dans la pile du bouton retour.
  const backRef = useRef(back);
  useEffect(() => {
    backRef.current = back;
  }, [back]);
  useEffect(() => pushBack(() => void backRef.current()), []);

  // --- Passer au jeu suivant / précédent (même liste que l'accueil) -----------------
  const switching = useRef(false);
  const goPlay = async (dir: 1 | -1) => {
    if (switching.current) return;
    switching.current = true;
    try {
      const cur = useEditor.getState().play;
      if (!cur) return;
      const list = await playList(cur);
      const i = list.findIndex((p) => samePlay(p, cur));
      const j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) {
        toast(dir > 0 ? 'C’est le dernier jeu de la liste' : 'C’est le premier jeu de la liste');
        return;
      }
      stopLive();
      await flushSave();
      const next = list[j];
      useEditor.getState().open(next.source === 'library' ? personalize(next, activeLineup(useLineup.getState())) : next);
      setEditMode(false);
      toast(`${j + 1} / ${list.length} · ${next.title}`);
    } finally {
      switching.current = false;
    }
  };
  // Glisser le doigt de côté sur la surface (mode « regarder » ou plein écran).
  const swipe = useRef<{ x: number; y: number; t: number } | null>(null);

  // Lecture en pause ou finie : toucher la surface revient à l'édition, à l'étape affichée.
  const backToEdit = () => {
    if (exporting.current) return;
    const s = liveStep;
    stopLive();
    ed.setStep(s);
  };

  // Raccourcis clavier
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if (exporting.current) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) useEditor.getState().redo();
        else useEditor.getState().undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        useEditor.getState().redo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelection();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const goStep = (s: number) => {
    stopLive();
    ed.setStep(s);
  };

  // --- Modes d'affichage -------------------------------------------------------
  // Regarder (jeux de la bibliothèque) : pas d'outils de dessin, plus de place pour la surface.
  // Mode « modifier » au départ seulement pour un nouveau jeu ; les autres s'ouvrent en mode « regarder ».
  const [editMode, setEditMode] = useState(() => useEditor.getState().startInEdit);
  // Un jeu de la bibliothèque modifié devient une copie à soi : on reste en mode « modifier ».
  const prevSource = useRef(play.source);
  useEffect(() => {
    if (prevSource.current === 'library' && play.source === 'user') setEditMode(true);
    prevSource.current = play.source;
  }, [play.source]);
  // Plein écran : seulement la surface, la légende et une petite barre flottante.
  const [full, setFull] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  // Barre posée sur la surface (plein écran et mode « regarder ») : devient presque transparente
  // après 3 s sans toucher l'écran, et réapparaît dès qu'on touche.
  const overlay = full || !editMode;
  /** Mode « modifier » : la surface prend tout l'écran, les commandes sont posées dessus. */
  const editing = editMode && !full;
  const toolsSide = useSettings((s) => s.toolsSide);
  // Barre d'outils cachée sur le côté : on touche (ou glisse) la languette, elle sort, puis se
  // range seule après le choix d'un outil ou 5 s sans y toucher.
  const [drawer, setDrawer] = useState(false);
  const [drawerTick, setDrawerTick] = useState(0);
  useEffect(() => {
    if (!drawer) return;
    const t = setTimeout(() => setDrawer(false), 5000);
    return () => clearTimeout(t);
  }, [drawer, drawerTick]);
  useEffect(() => {
    if (!drawer) return;
    return pushBack(() => setDrawer(false));
  }, [drawer]);
  useEffect(() => {
    if (!editing) setDrawer(false);
  }, [editing]);
  const pickTool = (id: Tool) => {
    stopLive();
    ed.setTool(id);
    setDrawerTick((n) => n + 1);
    // Crayon, texte, zone : on laisse le temps de choisir la couleur.
    if (id !== 'ink' && id !== 'text' && id !== 'zone') setTimeout(() => setDrawer(false), 160);
  };
  const handleSwipe = useRef<{ x: number } | null>(null);
  // Doigts « avalés » pour ranger la barre d'outils : leurs suites (2e doigt d'un pincement,
  // lâcher) n'arrivent pas non plus à la surface (sinon le 2e doigt dessinerait).
  const swallowed = useRef(new Set<number>());
  useEffect(() => swallowed.current.clear(), [editing]);
  // Surface zoomée : un glissement à un doigt la déplace au lieu de changer de jeu.
  const zoomedRef = useRef(false);
  const [zoomed, setZoomed] = useState(false);
  const [zoomResetKey, setZoomResetKey] = useState(0);
  const onZoomChange = useCallback((z: boolean) => {
    zoomedRef.current = z;
    setZoomed(z);
  }, []);
  const unzoom = () => setZoomResetKey((n) => n + 1);
  // Image / vidéo partagée : surface entière, sans zoom ni bandes réservées.
  const [exportFrame, setExportFrame] = useState(false);
  // Bandes réservées (barre du haut, barre du bas) mesurées pour de vrai : la surface est cadrée entre les deux.
  const boardWrap = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const [edInsets, setEdInsets] = useState({ top: 60, bottom: 116, left: 0, right: 0 });
  useLayoutEffect(() => {
    if (!editing) return;
    const measure = () => {
      const b = boardWrap.current?.getBoundingClientRect();
      const t = topRef.current?.getBoundingClientRect();
      const d = dockRef.current?.getBoundingClientRect();
      if (!b || !t || !d || b.height < 50) return;
      const bottom = Math.max(0, Math.round(b.bottom - d.top + 4));
      // Écran bas (téléphone couché) : la barre du haut devient une colonne sur le côté.
      const rail = t.height > t.width * 1.5;
      const onLeft = t.left + t.width / 2 < b.left + b.width / 2;
      // En colonne : la surface reste quand même sous la barre d'état (zone sûre du haut).
      const top = rail ? Math.max(0, Math.round(t.top - b.top - 6)) : Math.max(0, Math.round(t.bottom - b.top + 4));
      const left = rail && onLeft ? Math.round(t.right - b.left + 4) : 0;
      const right = rail && !onLeft ? Math.round(b.right - t.left + 4) : 0;
      setEdInsets((p) => (p.top === top && p.bottom === bottom && p.left === left && p.right === right ? p : { top, bottom, left, right }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const r of [boardWrap, topRef, dockRef]) if (r.current) ro.observe(r.current);
    // La barre d'état peut réapparaître après coup (sortie du plein écran) : on remesure.
    window.addEventListener('resize', measure);
    const late = setTimeout(measure, 400);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      clearTimeout(late);
    };
  }, [editing]);
  // Changement de mode pendant une lecture en pause : la barre de lecture affichée est neuve.
  useLayoutEffect(() => {
    if (live) paintProgress(clock.t);
    stepScroll.current?.querySelector('.step-chip.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, full]);
  const [ctrlOn, setCtrlOn] = useState(true);
  const [touchTick, setTouchTick] = useState(0);
  const wake = () => {
    setCtrlOn(true);
    setTouchTick((n) => n + 1);
  };
  useEffect(() => {
    if (!overlay) return;
    const t = setTimeout(() => setCtrlOn(false), 3000);
    return () => clearTimeout(t);
  }, [overlay, touchTick, playing]);
  useEffect(() => {
    if (!full) return;
    if (isNative) import('@capacitor/status-bar').then(({ StatusBar }) => StatusBar.hide().catch(() => undefined));
    const unregister = pushBack(() => setFull(false));
    return () => {
      unregister();
      if (isNative) import('@capacitor/status-bar').then(({ StatusBar }) => StatusBar.show().catch(() => undefined));
    };
  }, [full]);
  /** Plein écran : aller au début d'une étape (sans quitter la lecture). */
  const seekStep = (i: number) => {
    const n = variant.steps.length;
    const target = Math.max(-1, Math.min(n - 1, i));
    stopAt.current = null;
    clock.pause();
    setPlaying(false);
    setLive(true);
    clock.seek(target < 0 ? 0 : stepStartTime(cv, target) + 0.001);
  };
  /** Joue une étape et s'arrête à la fin (bouton « étape suivante »). */
  const stopAt = useRef<number | null>(null);
  const nowT = () => (live ? clock.t : step < 0 ? 0 : stepStartTime(cv, step));
  const nextStep = () => {
    const t = nowT();
    const k = cv.steps.findIndex((s) => t < s.start + s.duration - 0.02);
    if (k < 0) return;
    const s = cv.steps[k];
    stopAt.current = s.start + s.duration - 0.001;
    setLive(true);
    setPlaying(true);
    clock.play(Math.max(t, s.start));
  };
  const prevStep = () => {
    const t = nowT();
    let k = -1;
    cv.steps.forEach((s, i) => {
      if (t >= s.start + 0.3) k = i;
    });
    // Au début d'une étape : on recule d'une étape de plus.
    seekStep(k < 0 ? -1 : t - cv.steps[k].start < 0.35 ? k - 1 : k);
  };
  const shownStep = live ? liveStep : step;

  const deleteSelection = () => {
    const sel = useEditor.getState().selection;
    if (!sel) return;
    if (sel.kind === 'action') {
      ed.update((d) => {
        const s = draftVariant(d)?.steps[step];
        if (s) s.actions = s.actions.filter((a) => a.id !== sel.id);
      });
    } else if (sel.kind === 'annotation') {
      ed.update((d) => {
        const v = draftVariant(d);
        if (!v) return;
        if (step < 0) v.initial.annotations = v.initial.annotations.filter((a) => a.id !== sel.id);
        else if (v.steps[step]) v.steps[step].annotations = v.steps[step].annotations.filter((a) => a.id !== sel.id);
      });
    } else if (sel.kind === 'piece') {
      removePiece(sel.id);
    }
    ed.select(null);
  };

  const removePiece = (id: string) => {
    ed.update((d) => {
      d.pieces = d.pieces.filter((p) => p.id !== id);
      for (const v of d.variants) {
        delete v.initial.positions[id];
        if (v.initial.ball.carrier === id) v.initial.ball = { pos: { x: 0.5, y: 0.5 } };
        for (const s of v.steps) {
          s.actions = s.actions.filter((a) => !(a.type === 'move' && a.pieceId === id) && !(a.type === 'pass' && a.to === id));
        }
      }
    });
  };

  const onRequestText = async (pos: { x: number; y: number }, s: number) => {
    const text = await askText('Texte sur la surface', '', 'ex. « Reste devant le filet ! »');
    if (!text) return;
    ed.update((d) => {
      const v = draftVariant(d);
      if (!v) return;
      const target = s < 0 ? v.initial.annotations : v.steps[s]?.annotations;
      target?.push({ id: uid('n'), type: 'text', color: useEditor.getState().inkColor, pos, text });
    });
  };

  // --- Sélection -----------------------------------------------------------
  const selAction = selection?.kind === 'action' && step >= 0 ? variant.steps[step]?.actions.find((a) => a.id === selection.id) : undefined;
  const selPiece = selection?.kind === 'piece' ? play.pieces.find((p) => p.id === selection.id) : undefined;

  const patchAction = (patch: Partial<MoveAction> & { goal?: boolean }) => {
    if (!selAction) return;
    ed.update((d) => {
      const a = draftVariant(d)?.steps[step]?.actions.find((x) => x.id === selAction.id);
      if (a) Object.assign(a, patch);
    });
  };

  const caption = step < 0 ? variant.initial.caption ?? '' : variant.steps[step]?.caption ?? '';
  const editCaption = async () => {
    stopLive();
    const s0 = useEditor.getState().step;
    const v = await askText(
      s0 < 0 ? 'Légende du départ' : `Légende de l’étape ${s0 + 1}`,
      caption,
      s0 < 0 ? 'ex. « Mise au jeu en zone offensive »' : 'ex. « Le D reste devant le filet »',
      { allowEmpty: true },
    );
    if (v === null || v === caption) return;
    ed.update((d) => {
      const vv = draftVariant(d);
      if (!vv) return;
      if (s0 < 0) vv.initial.caption = v || undefined;
      else if (vv.steps[s0]) vv.steps[s0].caption = v || undefined;
    });
  };
  const deleteCurrentStep = async () => {
    if (step < 0 || variant.steps.length <= 1) return;
    if (await confirmBox(`Supprimer l’étape ${step + 1} ?`, 'Ses déplacements, passes et notes seront effacés.', 'Supprimer', true)) {
      stopLive();
      ed.deleteStep(step);
    }
  };
  const liveCaption = live ? (liveStep >= 0 ? variant.steps[liveStep]?.caption : variant.initial.caption) : undefined;
  const badCount = play.variants.filter((v) => v.verdict === 'bad').length;

  const nextFrames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  const sharePng = async () => {
    if (!stageRef.current) return;
    setExportFrame(true);
    try {
      await nextFrames();
      const stage = stageRef.current;
      if (!stage) return;
      const url = stage.toDataURL({ pixelRatio: 2, mimeType: 'image/png' });
      const blob = await (await fetch(url)).blob();
      setExportFrame(false);
      await shareBlob(blob, play.title, play.title);
    } finally {
      setExportFrame(false);
    }
  };

  const [videoBusy, setVideoBusy] = useState<number | null>(null);
  const shareVideo = async () => {
    const stage = stageRef.current;
    if (!stage || !cv.steps.length) return;
    stopLive();
    setSheet(null);
    setLive(true);
    setVideoBusy(0);
    exporting.current = true;
    try {
      await nextFrames();
      const blob = await exportVideo(stage, clock, cv.total, (p) => setVideoBusy(p), {
        title: play.title + (variant.verdict === 'bad' ? ' — ✗ Pas bon' : ''),
        captionAt: (t) => {
          if (t <= 0) return variant.initial.caption || undefined;
          const s = cv.steps.find((x) => t >= x.start && t <= x.start + x.duration);
          return s ? variant.steps[s.index]?.caption || undefined : undefined;
        },
      });
      await shareBlob(blob, play.title, play.title);
    } catch (e) {
      console.error(e);
      toast('La vidéo n’est pas possible sur cet appareil. Partage une image à la place.', 'error');
    } finally {
      exporting.current = false;
      setVideoBusy(null);
      stopLive();
    }
  };
  const busy = videoBusy !== null;

  return (
    <div
      className={
        'editor screen-enter' +
        (editMode ? '' : ' view-mode') +
        (full ? ' fullscreen' : '') +
        (overlay ? ' overlay-mode' : '') +
        (editing ? ' editing tools-' + (toolsSide === 'gauche' ? 'left' : 'right') : '')
      }
      onPointerDownCapture={() => overlay && wake()}
    >
      {/* Barre du haut (mode « regarder ») */}
      {!editing && (
      <div className="ed-top" inert={busy}>
        <button className="icon-btn" onClick={back} aria-label="Retour">
          <ArrowLeft size={24} />
        </button>
        <div className="ed-title">
          <input
            value={play.title}
            onChange={(e) => {
              const v = e.target.value;
              ed.update((d) => {
                d.title = v;
              }, { coalesce: 'title' });
            }}
            aria-label="Titre du jeu"
          />
          {play.source === 'library' && (
            <div style={{ padding: '2px 0' }}>
              <LineupChip onClick={() => setLineupOpen(true)} />
            </div>
          )}
          <small>
            {FORMAT_LABEL[play.format]}
            {play.goalies ? ' + gardiens' : ''} · {CATEGORY_LABEL[play.category]}
            {play.source === 'library' ? ' · Bibliothèque' : ''}
          </small>
        </div>
        <div className="variants">
          {play.variants.map((v) => (
            <button
              key={v.id}
              className={`vtab ${v.verdict}${v.id === variant.id ? ' on' : ''}`}
              onClick={() => {
                stopLive();
                ed.setVariant(v.id);
              }}
            >
              {v.verdict === 'good' ? '✓' : '✗'} {v.name}
            </button>
          ))}
          <button className="vtab add-bad" onClick={() => setSheet('bad')} title="Ajouter une version « Pas bon »">
            <Plus size={16} /> Pas bon
          </button>
        </div>
        {play.variants.length > 1 && (
          <button
            className="icon-btn"
            onClick={() => {
              stopLive();
              go({ name: 'compare' });
            }}
            aria-label="Côte à côte"
            title="Côte à côte"
          >
            <Columns2 size={22} />
          </button>
        )}
        {!editMode && (
          <button className="btn small edit-btn" onClick={() => setEditMode(true)} aria-label="Modifier">
            <Pencil size={16} /> <span className="hide-phone">Modifier</span>
          </button>
        )}
        <button className="icon-btn" onClick={() => setSheet('share')} aria-label="Partager">
          <Share2 size={22} />
        </button>
        <button className="icon-btn" onClick={() => setSheet('more')} aria-label="Plus">
          <MoreVertical size={22} />
        </button>
        {variant.note && (
          <div className={'vnote ' + variant.verdict + (noteOpen ? '' : ' collapsed')} onClick={() => setNoteOpen((o) => !o)} role="button">
            <strong>{variant.verdict === 'bad' ? '✗ Pourquoi c’est pas bon :' : '✓ La clé :'}</strong> {variant.note}
          </div>
        )}
      </div>
      )}

      {/* Surface */}
      <div
        className="ed-board"
        ref={boardWrap}
        onPointerDownCapture={(e) => {
          // Barre d'outils sortie : toucher la surface la range (sans dessiner par accident).
          if ((drawer || swallowed.current.size > 0) && !(e.target as HTMLElement).closest('.tool-drawer')) {
            swallowed.current.add(e.pointerId);
            e.stopPropagation();
            e.preventDefault();
            if (drawer) setDrawer(false);
          }
        }}
        onPointerUpCapture={(e) => {
          if (swallowed.current.delete(e.pointerId)) e.stopPropagation();
        }}
        onPointerCancelCapture={(e) => {
          if (swallowed.current.delete(e.pointerId)) e.stopPropagation();
        }}
        onPointerDown={(e) => {
          // Deux doigts (zoom) : ce n'est pas un glissement vers le jeu suivant.
          if (!e.isPrimary) {
            swipe.current = null;
            return;
          }
          if (overlay && !zoomedRef.current) swipe.current = { x: e.clientX, y: e.clientY, t: performance.now() };
        }}
        onPointerUp={(e) => {
          const st = swipe.current;
          swipe.current = null;
          if (!overlay || !st || !e.isPrimary) return;
          const dx = e.clientX - st.x;
          const dy = e.clientY - st.y;
          if (Math.abs(dx) > 70 && Math.abs(dy) < 60 && performance.now() - st.t < 700) goPlay(dx < 0 ? 1 : -1);
        }}
      >
        <Board
          play={play}
          variant={variant}
          cv={cv}
          step={step}
          editable={editing}
          clock={clock}
          live={live}
          frame={!editMode || full ? actionFrame : undefined}
          insets={exportFrame || busy ? undefined : overlay ? FS_INSETS : edInsets}
          exportMode={exportFrame || busy}
          onZoomChange={onZoomChange}
          zoomResetKey={zoomResetKey}
          onRequestText={onRequestText}
          onStage={(s) => (stageRef.current = s)}
          onLiveTap={backToEdit}
        />
        {!editing && videoBusy !== null && <div className="hint">Création de la vidéo… {Math.round(videoBusy * 100)} %</div>}
        {overlay && (
          <>
            <button className={'play-nav prev' + (ctrlOn ? '' : ' idle')} onClick={() => goPlay(-1)} aria-label="Jeu précédent">
              <ChevronLeft size={28} />
            </button>
            <button className={'play-nav next' + (ctrlOn ? '' : ' idle')} onClick={() => goPlay(1)} aria-label="Jeu suivant">
              <ChevronRight size={28} />
            </button>
          </>
        )}
        {overlay && (
          <div className={'fs-controls' + (ctrlOn ? '' : ' idle')}>
            <button className="icon-btn" onClick={prevStep} aria-label="Étape précédente">
              <ChevronLeft size={26} />
            </button>
            <button className="play-btn" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Lecture'}>
              {playing ? <Pause size={24} fill="currentColor" /> : <PlayIcon size={24} fill="currentColor" style={{ marginLeft: 3 }} />}
            </button>
            <button className="icon-btn" onClick={nextStep} aria-label="Étape suivante">
              <ChevronRight size={26} />
            </button>
            <span className="fs-step">{shownStep < 0 ? 'Départ' : `${shownStep + 1}/${variant.steps.length}`}</span>
            <button className="fs-speed" onClick={() => setSettings({ speed: speed === 1 ? 0.5 : speed === 0.5 ? 1.5 : 1 })} aria-label="Vitesse">
              {speed === 1 ? '1×' : speed === 0.5 ? '½×' : '1,5×'}
            </button>
            {zoomed && (
              <button className="icon-btn" onClick={unzoom} aria-label="Surface entière (enlever le zoom)" title="Surface entière">
                <ZoomOut size={22} />
              </button>
            )}
            {full ? (
              <button className="icon-btn" onClick={() => setFull(false)} aria-label="Quitter le plein écran">
                <Minimize2 size={21} />
              </button>
            ) : (
              <button className="icon-btn" onClick={() => setFull(true)} aria-label="Plein écran">
                <Maximize2 size={21} />
              </button>
            )}
          </div>
        )}
        {overlay && (
          // Légende posée sur la surface, dans la bande du bas réservée (jamais sur l'action).
          <div className="fs-caption" key={'fs-' + shownStep}>
            {(live ? liveCaption : caption) || ''}
          </div>
        )}

        {editing && (
          <>
            {/* Barre du haut : une seule ligne, en transparence */}
            <div className="ed2-top" ref={topRef} inert={busy}>
              <button className="g-btn" onClick={back} aria-label="Retour">
                <ArrowLeft size={22} />
              </button>
              <button className={'ed2-title ' + variant.verdict} onClick={() => setSheet('versions')} aria-label="Titre et versions du jeu">
                <span className="vbadge">{variant.verdict === 'good' ? '✓' : '✗'}</span>
                <span className="ed2-title-text">
                  <b>{play.title || 'Sans titre'}</b>
                  <small>
                    {variant.name}
                    {play.variants.length > 1 ? ` · ${play.variants.length} versions` : ''}
                  </small>
                </span>
                <ChevronDown size={16} className="chev" />
              </button>
              {zoomed && (
                <button className="g-btn" onClick={unzoom} aria-label="Surface entière (enlever le zoom)" title="Surface entière">
                  <ZoomOut size={21} />
                </button>
              )}
              <button className="g-btn" onClick={ed.undo} disabled={!canUndo} aria-label="Annuler">
                <Undo2 size={21} />
              </button>
              <button className="g-btn" onClick={ed.redo} disabled={!canRedo} aria-label="Rétablir">
                <Redo2 size={21} />
              </button>
              <button className="g-btn" onClick={() => setSheet('more')} aria-label="Plus">
                <MoreVertical size={21} />
              </button>
            </div>

            {/* Barre d'outils cachée sur le côté */}
            <div
              className={'tool-drawer ' + (toolsSide === 'gauche' ? 'left' : 'right') + (drawer ? ' open' : '')}
              style={{ top: edInsets.top, bottom: edInsets.bottom }}
              inert={busy}
            >
              <button
                className="drawer-handle"
                aria-label="Ouvrir les outils"
                onPointerDown={(e) => (handleSwipe.current = { x: e.clientX })}
                onPointerMove={(e) => {
                  const st = handleSwipe.current;
                  if (!st) return;
                  const inward = toolsSide === 'gauche' ? e.clientX - st.x : st.x - e.clientX;
                  if (inward > 14) {
                    handleSwipe.current = null;
                    setDrawer(true);
                  }
                }}
                onPointerUp={() => (handleSwipe.current = null)}
                onClick={() => setDrawer(true)}
              >
                {TOOLS.find((t) => t.id === tool)?.icon}
                {(tool === 'ink' || tool === 'text' || tool === 'zone') && <span className="dot" style={{ background: inkColor }} />}
              </button>
              <div className="drawer-panel" onPointerDown={() => setDrawerTick((n) => n + 1)}>
                {TOOLS.map((t) => (
                  <button key={t.id} className={'drawer-tool' + (tool === t.id ? ' active' : '')} onClick={() => pickTool(t.id)} aria-label={t.label}>
                    {t.icon}
                    <span>{t.label}</span>
                  </button>
                ))}
                {(tool === 'ink' || tool === 'text' || tool === 'zone') && (
                  <div className="drawer-colors">
                    {INK_COLORS.map((c) => (
                      <button
                        key={c}
                        className={'swatch' + (inkColor === c ? ' on' : '')}
                        style={{ background: c }}
                        onClick={() => {
                          ed.setInkColor(c);
                          setTimeout(() => setDrawer(false), 160);
                        }}
                        aria-label="Couleur"
                      />
                    ))}
                  </div>
                )}
                <div className="drawer-sep" />
                <button
                  className="drawer-tool"
                  onClick={() => {
                    setDrawer(false);
                    setSheet('pieces');
                  }}
                  aria-label="Joueurs"
                >
                  <Users size={21} />
                  <span>Joueurs</span>
                </button>
              </div>
            </div>

            {/* Barre du bas : légende (ou actions de la sélection) + étapes et lecture */}
            <div className="ed2-dock" ref={dockRef} inert={busy}>
              <div className="ed2-pill-row">
                {videoBusy !== null ? (
                  <div className="ed2-pill info">Création de la vidéo… {Math.round(videoBusy * 100)} %</div>
                ) : !live && selection ? (
                  <div className="ed2-pill sel">
                    {selAction?.type === 'move' && (
                      <>
                        <button className={'btn' + (selAction.style === 'skate' ? ' on' : '')} onClick={() => patchAction({ style: 'skate' })}>
                          Avancer
                        </button>
                        <button className={'btn' + (selAction.style === 'backward' ? ' on' : '')} onClick={() => patchAction({ style: 'backward' })}>
                          Reculer
                        </button>
                        <button className={'btn' + (selAction.stop ? ' on' : '')} onClick={() => patchAction({ stop: !selAction.stop })}>
                          Arrêt ⊥
                        </button>
                      </>
                    )}
                    {selAction?.type === 'shot' && (
                      <button className={'btn' + (selAction.goal ? ' on' : '')} onClick={() => patchAction({ goal: !selAction.goal })}>
                        🥅 But!
                      </button>
                    )}
                    {selPiece && (
                      <button className="btn" onClick={() => setSheet('pieces')}>
                        Modifier #{selPiece.number ?? ''}
                      </button>
                    )}
                    {selPiece && step < 0 && selPiece.kind === 'player' && (
                      <button
                        className="btn"
                        onClick={() =>
                          ed.update((d) => {
                            const v = draftVariant(d);
                            if (v) v.initial.ball = { carrier: selPiece.id };
                          })
                        }
                      >
                        Donner la balle
                      </button>
                    )}
                    <button className="btn danger" onClick={deleteSelection} aria-label="Supprimer">
                      <Trash2 size={18} />
                    </button>
                    <button className="btn ghost" onClick={() => ed.select(null)} aria-label="Fermer">
                      <X size={18} />
                    </button>
                  </div>
                ) : live ? (
                  <div className="ed2-pill live" key={'live-' + liveStep}>
                    {liveCaption || (playing ? '' : 'Touche la surface ou une étape pour modifier')}
                  </div>
                ) : hintOn ? (
                  <button className="ed2-pill hint-pill" onClick={editCaption}>
                    {step < 0 ? 'Place les joueurs, glisse la balle sur un joueur, puis « + Étape »' : HINTS[tool]}
                  </button>
                ) : (
                  <button className={'ed2-pill caption' + (caption ? '' : ' empty')} onClick={editCaption}>
                    <Pencil size={14} />
                    <span>{caption || (step < 0 ? 'Ajouter une légende au départ' : `Ajouter une légende à l’étape ${step + 1}`)}</span>
                  </button>
                )}
              </div>
              <div className="ed2-row">
                <div
                  className="ed2-scrub"
                  onPointerDown={(e) => {
                    const el = e.currentTarget;
                    el.setPointerCapture(e.pointerId);
                    const seek = (x: number) => {
                      const r = el.getBoundingClientRect();
                      clock.pause();
                      setPlaying(false);
                      setLive(true);
                      clock.seek(Math.max(0, Math.min(1, (x - r.left) / r.width)) * cv.total);
                    };
                    seek(e.clientX);
                    el.onpointermove = (ev) => seek(ev.clientX);
                    el.onpointerup = () => (el.onpointermove = null);
                  }}
                >
                  <div className="track">
                    <div className="bar" ref={scrubBar} />
                  </div>
                </div>
                <button className="play-btn" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Lecture'}>
                  {playing ? <Pause size={22} fill="currentColor" /> : <PlayIcon size={22} fill="currentColor" style={{ marginLeft: 3 }} />}
                </button>
                <div className="step-scroll" ref={stepScroll}>
                  <button className={'step-chip' + (!live && step === -1 ? ' on' : '')} onClick={() => goStep(-1)}>
                    Départ
                  </button>
                  {variant.steps.map((s, i) => (
                    <button
                      key={s.id}
                      className={'step-chip' + ((!live && step === i) || (live && liveStep === i) ? ' on' : '') + (s.caption ? ' has-cap' : '')}
                      onClick={() => goStep(i)}
                      onContextMenu={async (e) => {
                        e.preventDefault();
                        if (variant.steps.length > 1 && (await confirmBox(`Supprimer l’étape ${i + 1} ?`, undefined, 'Supprimer', true))) {
                          stopLive();
                          ed.deleteStep(i);
                        }
                      }}
                    >
                      {i + 1}
                      <span className="fill" ref={(el) => void (chipFills.current[i] = el)} />
                    </button>
                  ))}
                </div>
                <button
                  className="step-chip add"
                  onClick={() => {
                    stopLive();
                    ed.addStep();
                  }}
                  aria-label="Ajouter une étape"
                >
                  <Plus size={17} /> <span className="add-label">Étape</span>
                </button>
                <button className="ed2-speed" onClick={() => setSettings({ speed: speed === 1 ? 0.5 : speed === 0.5 ? 1.5 : 1 })} aria-label="Vitesse">
                  {speed === 1 ? '1×' : speed === 0.5 ? '½×' : '1,5×'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {!editing && (
        <>
      {/* Légende : bande à elle, juste sous la surface */}
      <div className="ed-caption">
        {live || !editMode ? (
          <div className="caption-live" key={'live-' + liveStep}>
            {(live ? liveCaption : caption) || ''}
          </div>
        ) : (
          <textarea
            className="caption-input"
            rows={1}
            placeholder={step < 0 ? 'Légende du départ (ex. « Mise au jeu en zone offensive »)' : `Légende de l’étape ${step + 1} (affichée pendant la lecture)`}
            value={caption}
            onChange={(e) => {
              const v = e.target.value.replace(/\s*\n\s*/g, ' ');
              ed.update((d) => {
                const vv = draftVariant(d);
                if (!vv) return;
                if (step < 0) vv.initial.caption = v;
                else if (vv.steps[step]) vv.steps[step].caption = v;
              }, { coalesce: `caption:${variant.id}:${step}` });
            }}
          />
        )}
      </div>

      {/* Étapes et lecture */}
      <div className="ed-bottom" inert={busy}>
        <div className="timeline">
          <button className="play-btn" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Lecture'}>
            {playing ? <Pause size={26} fill="currentColor" /> : <PlayIcon size={26} fill="currentColor" style={{ marginLeft: 3 }} />}
          </button>
          <div className="steps">
            <div className="step-row">
              {/* Seules les étapes défilent : « + Étape » reste toujours visible. */}
              <div className="step-scroll" ref={stepScroll}>
                <button className={'step-chip' + (!live && step === -1 ? ' on' : '')} onClick={() => goStep(-1)}>
                  Départ
                </button>
                {variant.steps.map((s, i) => (
                  <button
                    key={s.id}
                    className={'step-chip' + ((!live && step === i) || (live && liveStep === i) ? ' on' : '')}
                    onClick={() => goStep(i)}
                    onContextMenu={async (e) => {
                      e.preventDefault();
                      if (variant.steps.length > 1 && (await confirmBox(`Supprimer l’étape ${i + 1} ?`, undefined, 'Supprimer', true))) {
                        stopLive();
                        ed.deleteStep(i);
                      }
                    }}
                  >
                    {i + 1}
                    <span className="fill" ref={(el) => void (chipFills.current[i] = el)} />
                  </button>
                ))}
              </div>
              <button
                className="step-chip add"
                onClick={() => {
                  stopLive();
                  ed.addStep();
                }}
                aria-label="Ajouter une étape"
              >
                <Plus size={17} /> Étape
              </button>
            </div>
            <div className="scrub-row">
              <div
                className="scrub"
                onPointerDown={(e) => {
                  const el = e.currentTarget;
                  el.setPointerCapture(e.pointerId);
                  const seek = (x: number) => {
                    const r = el.getBoundingClientRect();
                    clock.pause();
                    setPlaying(false);
                    setLive(true);
                    clock.seek(((x - r.left) / r.width) * cv.total);
                  };
                  seek(e.clientX);
                  el.onpointermove = (ev) => seek(ev.clientX);
                  el.onpointerup = () => (el.onpointermove = null);
                }}
              >
                <div className="track">
                  <div className="bar" ref={scrubBar} />
                </div>
              </div>
              {step >= 0 && !live && variant.steps.length > 1 && (
                <button
                  className="step-chip mini"
                  onClick={async () => {
                    if (await confirmBox(`Supprimer l’étape ${step + 1} ?`, 'Ses déplacements, passes et notes seront effacés.', 'Supprimer', true)) ed.deleteStep(step);
                  }}
                  aria-label="Supprimer l'étape"
                  title="Supprimer l'étape"
                >
                  <Trash2 size={15} />
                </button>
              )}
              <button
                className="step-chip mini"
                onClick={() => setSettings({ speed: speed === 1 ? 0.5 : speed === 0.5 ? 1.5 : 1 })}
                title="Vitesse"
                aria-label="Vitesse"
              >
                {speed === 1 ? '1×' : speed === 0.5 ? '½×' : '1,5×'}
              </button>
            </div>
          </div>
        </div>
      </div>

        </>
      )}

      <LineupSheet open={lineupOpen} onClose={() => setLineupOpen(false)} />
      <PiecesSheet open={sheet === 'pieces'} onClose={() => setSheet(null)} play={play} focusId={selPiece?.id} />
      <BadSheet open={sheet === 'bad'} onClose={() => setSheet(null)} steps={play.variants[0].steps.length} current={step} badCount={badCount} />
      <MoreSheet
        open={sheet === 'more'}
        onClose={() => setSheet(null)}
        play={play}
        onDeleted={back}
        actions={
          editing
            ? {
                share: () => setSheet('share'),
                present: () => {
                  setSheet(null);
                  stopLive();
                  ed.select(null);
                  setFull(true);
                },
                view: () => {
                  setSheet(null);
                  stopLive();
                  ed.select(null);
                  setEditMode(false);
                },
                deleteStep: !live && step >= 0 && variant.steps.length > 1 ? () => (setSheet(null), void deleteCurrentStep()) : undefined,
                step,
              }
            : undefined
        }
      />
      <VersionsSheet
        open={sheet === 'versions'}
        onClose={() => setSheet(null)}
        play={play}
        currentId={variant.id}
        onPick={(id) => {
          stopLive();
          ed.setVariant(id);
          setSheet(null);
        }}
        onAddBad={() => setSheet('bad')}
        onLineup={
          play.source === 'library'
            ? () => {
                setSheet(null);
                setLineupOpen(true);
              }
            : undefined
        }
        onCompare={() => {
          setSheet(null);
          stopLive();
          go({ name: 'compare' });
        }}
      />
      <Sheet open={sheet === 'share'} onClose={() => setSheet(null)}>
        <h3 className="display">Partager le jeu</h3>
        <p className="sub">Envoie-le par Messenger, texto ou courriel.</p>
        <div className="pieces-list">
          <button className="btn primary" onClick={shareVideo} disabled={!cv.steps.length}>
            🎬 Vidéo animée (MP4)
          </button>
          <button
            className="btn"
            onClick={async () => {
              setSheet(null);
              await sharePng();
            }}
          >
            🖼️ Image de l’étape affichée
          </button>
        </div>
      </Sheet>
    </div>
  );
}

// --- Feuille : joueurs ---------------------------------------------------------
function PiecesSheet({ open, onClose, play, focusId }: { open: boolean; onClose: () => void; play: Play; focusId?: string }) {
  const ed = useEditor.getState();
  const settings = useSettings();
  /** coalesce : saisie au clavier (numéro, prénom), une entrée d'annulation par rafale. */
  const patch = (id: string, p: Partial<Piece>, coalesce?: string) =>
    ed.update((d) => {
      const piece = d.pieces.find((x) => x.id === id);
      if (piece) Object.assign(piece, p);
    }, coalesce ? { coalesce: `piece:${id}:${coalesce}` } : undefined);

  const addPiece = (kind: 'player' | 'cone', team?: Team) => {
    const id = uid(kind === 'cone' ? 'c' : team === 'home' ? 'h' : 'a');
    const used = new Set(play.pieces.filter((p) => p.team === team).map((p) => p.number));
    let num = team === 'home' ? 10 : 20;
    while (used.has(num)) num++;
    ed.update((d) => {
      d.pieces.push(kind === 'cone' ? { id, kind } : { id, kind, team, number: num, role: 'A' });
      for (const v of d.variants) v.initial.positions[id] = { x: team === 'away' ? 0.62 : 0.38, y: 0.5 + (Math.random() - 0.5) * 0.3 };
    });
    toast(kind === 'cone' ? 'Cône ajouté au départ' : 'Joueur ajouté au départ');
  };

  const sorted = [...play.pieces].sort((a, b) => (a.id === focusId ? -1 : b.id === focusId ? 1 : 0));
  const [lineOpen, setLineOpen] = useState(false);
  return (
    <>
    <ApplyLineSheet open={lineOpen} onClose={() => setLineOpen(false)} />
    <Sheet open={open && !lineOpen} onClose={onClose} wide>
      <h3 className="display">Joueurs</h3>
      <p className="sub">Numéro, prénom et « mon joueur » (mis en évidence avec une étoile).</p>
      <div className="row wrap" style={{ marginBottom: 14 }}>
        <button className="btn small" onClick={() => addPiece('player', 'home')}>
          <span className="swatch" style={{ background: settings.homeColor, width: 16, height: 16 }} /> + Joueur
        </button>
        <button className="btn small" onClick={() => addPiece('player', 'away')}>
          <span className="swatch" style={{ background: settings.awayColor, width: 16, height: 16 }} /> + Adversaire
        </button>
        <button className="btn small" onClick={() => addPiece('cone')}>
          🔶 + Cône
        </button>
        <button className="btn small primary" onClick={() => setLineOpen(true)}>
          👥 Prendre une ligne
        </button>
      </div>
      <div className="pieces-list">
        {sorted.map((p) =>
          p.kind === 'cone' ? (
            <div key={p.id} className="row" style={{ justifyContent: 'space-between' }}>
              <span>🔶 Cône</span>
              <button className="btn small danger" onClick={() => removePieceById(p.id)}>
                <Trash2 size={16} />
              </button>
            </div>
          ) : (
            <div key={p.id} className="row" style={{ background: p.id === focusId ? 'rgba(255,210,63,0.08)' : undefined, borderRadius: 12, padding: 4 }}>
              <span className="swatch" style={{ background: p.team === 'away' ? settings.awayColor : settings.homeColor, flex: 'none' }} />
              <input
                className="text-input"
                style={{ width: 70, textAlign: 'center' }}
                inputMode="numeric"
                value={p.number ?? ''}
                onChange={(e) => patch(p.id, { number: e.target.value === '' ? undefined : Number(e.target.value.replace(/\D/g, '').slice(0, 2)) }, 'number')}
                aria-label="Numéro"
              />
              <input className="text-input" style={{ flex: 1, minWidth: 0 }} placeholder={p.role === 'G' ? 'Gardien' : 'Prénom'} value={p.name ?? ''} onChange={(e) => patch(p.id, { name: e.target.value || undefined }, 'name')} />
              <button className={'btn small' + (p.star ? ' primary' : '')} onClick={() => patch(p.id, { star: !p.star })} title="Mon joueur">
                ★
              </button>
              <button className="btn small danger" onClick={() => removePieceById(p.id)} aria-label="Retirer">
                <Trash2 size={16} />
              </button>
            </div>
          ),
        )}
      </div>
      <div className="row end" style={{ marginTop: 16 }}>
        <button className="btn primary" onClick={onClose}>
          Terminé
        </button>
      </div>
    </Sheet>
    </>
  );
}

function removePieceById(id: string) {
  const ed = useEditor.getState();
  ed.update((d) => {
    d.pieces = d.pieces.filter((p) => p.id !== id);
    for (const v of d.variants) {
      delete v.initial.positions[id];
      if (v.initial.ball.carrier === id) v.initial.ball = { pos: { x: 0.5, y: 0.5 } };
      for (const s of v.steps) s.actions = s.actions.filter((a) => !(a.type === 'move' && a.pieceId === id) && !(a.type === 'pass' && a.to === id));
    }
  });
}

// --- Feuille : nouvelle version « Pas bon » --------------------------------------
function BadSheet({ open, onClose, steps, current, badCount }: { open: boolean; onClose: () => void; steps: number; current: number; badCount: number }) {
  const [from, setFrom] = useState(0);
  const [note, setNote] = useState('');
  useEffect(() => {
    if (open) {
      setFrom(Math.max(0, Math.min(current, steps - 1)));
      setNote('');
    }
  }, [open, current, steps]);
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="display">✗ Version « Pas bon »</h3>
      <p className="sub">Même départ que le bon jeu. Choisis où ça dérape, puis dessine l’erreur.</p>
      <div className="field">
        <span className="label">Ça dérape à partir de</span>
        <div className="seg" style={{ gridAutoFlow: 'row', gridTemplateColumns: 'repeat(auto-fill, minmax(70px, 1fr))' }}>
          {Array.from({ length: Math.max(1, steps) }, (_, i) => (
            <button key={i} className={from === i ? 'on' : ''} onClick={() => setFrom(i)}>
              Étape {i + 1}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <label>Pourquoi c’est pas bon ?</label>
        <input className="text-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="ex. Tout le monde court après la balle" />
      </div>
      <div className="row end">
        <button className="btn ghost" onClick={onClose}>
          Annuler
        </button>
        <button
          className="btn primary"
          onClick={() => {
            const ed = useEditor.getState();
            ed.addBadVariant(from);
            const id = useEditor.getState().variantId;
            if (note.trim()) {
              ed.update((d) => {
                const v = d.variants.find((x) => x.id === id);
                if (v) v.note = note.trim();
              }, { history: false });
            }
            toast(`Version « ${badCount + 1 > 1 ? 'Pas bon ' + (badCount + 1) : 'Pas bon'} » créée : dessine l’erreur`);
            onClose();
          }}
        >
          Créer
        </button>
      </div>
    </Sheet>
  );
}

// --- Feuille : titre et versions (Bon jeu / Pas bon) -----------------------------------
function VersionsSheet({
  open,
  onClose,
  play,
  currentId,
  onPick,
  onAddBad,
  onCompare,
  onLineup,
}: {
  open: boolean;
  onClose: () => void;
  play: Play;
  currentId: string;
  onPick: (id: string) => void;
  onAddBad: () => void;
  onCompare: () => void;
  /** Jeu de la bibliothèque : choisir avec quels joueurs le montrer. */
  onLineup?: () => void;
}) {
  const ed = useEditor.getState();
  const current = play.variants.find((v) => v.id === currentId);
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="display">Le jeu</h3>
      <div className="field">
        <label>Nom du jeu</label>
        <input
          className="text-input"
          value={play.title}
          onChange={(e) => {
            const v = e.target.value;
            ed.update((d) => void (d.title = v), { coalesce: 'title' });
          }}
        />
        <p className="sub" style={{ margin: '6px 0 0' }}>
          {FORMAT_LABEL[play.format]}
          {play.goalies ? ' + gardiens' : ''} · {CATEGORY_LABEL[play.category]}
          {play.source === 'library' ? ' · Bibliothèque (une retouche crée ta copie dans « Mes jeux »)' : ''}
        </p>
        {onLineup && (
          <div style={{ marginTop: 8 }}>
            <LineupChip onClick={onLineup} />
          </div>
        )}
      </div>
      <div className="field">
        <span className="label">Versions</span>
        <div className="row wrap">
          {play.variants.map((v) => (
            <button key={v.id} className={`vtab ${v.verdict}${v.id === currentId ? ' on' : ''}`} onClick={() => onPick(v.id)}>
              {v.verdict === 'good' ? '✓' : '✗'} {v.name}
            </button>
          ))}
          <button className="vtab add-bad" onClick={onAddBad}>
            <Plus size={16} /> Pas bon
          </button>
        </div>
      </div>
      {current && (
        <div className="field">
          <label>{current.verdict === 'good' ? 'La clé (pourquoi c’est bon)' : 'Pourquoi c’est pas bon'}</label>
          <input
            className="text-input"
            value={current.note ?? ''}
            placeholder={current.verdict === 'good' ? 'ex. On garde toujours un joueur devant le filet' : 'ex. Le D monte et laisse le filet seul'}
            onChange={(e) => {
              const v = e.target.value;
              ed.update((d) => {
                const vv = d.variants.find((x) => x.id === current.id);
                if (vv) vv.note = v;
              }, { coalesce: `note:${current.id}` });
            }}
          />
        </div>
      )}
      <div className="row end">
        {play.variants.length > 1 && (
          <button className="btn" onClick={onCompare}>
            <Columns2 size={18} /> Côte à côte
          </button>
        )}
        <button className="btn primary" onClick={onClose}>
          Terminé
        </button>
      </div>
    </Sheet>
  );
}

// --- Feuille : plus d'options --------------------------------------------------------
interface MoreActions {
  share: () => void;
  present: () => void;
  view: () => void;
  deleteStep?: () => void;
  step: number;
}

function MoreSheet({ open, onClose, play, onDeleted, actions }: { open: boolean; onClose: () => void; play: Play; onDeleted: () => void; actions?: MoreActions }) {
  const ed = useEditor.getState();
  const variant = useEditor((s) => currentVariant(s));
  const go = useNav((s) => s.go);
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="display">Options du jeu</h3>
      {actions && (
        <div className="more-quick">
          <button className="btn" onClick={actions.view}>
            <Eye size={18} /> Regarder
          </button>
          <button className="btn" onClick={actions.present}>
            <Maximize2 size={18} /> Plein écran
          </button>
          <button className="btn" onClick={actions.share}>
            <Share2 size={18} /> Partager
          </button>
          {actions.deleteStep && (
            <button className="btn danger" onClick={actions.deleteStep}>
              <Trash2 size={18} /> Supprimer l’étape {actions.step + 1}
            </button>
          )}
        </div>
      )}
      {variant && (
        <div className="field">
          <label>{variant.verdict === 'good' ? 'Pourquoi c’est bon' : 'Pourquoi c’est pas bon'}</label>
          <input
            className="text-input"
            value={variant.note ?? ''}
            placeholder={variant.verdict === 'good' ? 'ex. On garde toujours un joueur devant le filet' : 'ex. Le D monte et laisse le filet seul'}
            onChange={(e) => {
              const v = e.target.value;
              ed.update((d) => {
                const vv = d.variants.find((x) => x.id === variant.id);
                if (vv) vv.note = v;
              }, { coalesce: `note:${variant.id}` });
            }}
          />
        </div>
      )}
      <div className="field">
        <span className="label">Vue</span>
        <div className="seg">
          {(
            [
              ['full', 'Surface entière'],
              ['left', 'Zone gauche'],
              ['right', 'Zone droite'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} className={play.view === id ? 'on' : ''} onClick={() => ed.update((d) => void (d.view = id))}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">Zone du gardien</span>
        <div className="seg">
          <button className={play.rink.crease === 'rect' ? 'on' : ''} onClick={() => ed.update((d) => void (d.rink.crease = 'rect'))}>
            Rectangle
          </button>
          <button className={play.rink.crease === 'half' ? 'on' : ''} onClick={() => ed.update((d) => void (d.rink.crease = 'half'))}>
            Demi-cercle
          </button>
        </div>
      </div>
      <div className="field">
        <span className="label">Catégorie</span>
        <div className="row wrap">
          {Object.entries(CATEGORY_LABEL).map(([id, label]) => (
            <button key={id} className={'chip' + (play.category === id ? ' on' : '')} onClick={() => ed.update((d) => void (d.category = id as Play['category']))}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="pieces-list" style={{ marginTop: 6 }}>
        {variant && variant.verdict === 'bad' && (
          <button
            className="btn"
            onClick={async () => {
              const name = await askText('Nom de la version', variant.name);
              if (name) ed.update((d) => void (d.variants.find((x) => x.id === variant.id)!.name = name));
            }}
          >
            Renommer « {variant.name} »
          </button>
        )}
        {variant && play.variants.length > 1 && variant.verdict === 'bad' && (
          <button
            className="btn danger"
            onClick={async () => {
              if (await confirmBox(`Supprimer « ${variant.name} » ?`, undefined, 'Supprimer', true)) {
                ed.deleteVariant(variant.id);
                onClose();
              }
            }}
          >
            Supprimer cette version
          </button>
        )}
        <button
          className="btn"
          onClick={async () => {
            // Enregistre d'abord l'original : ouvrir la copie annulerait sa sauvegarde en attente.
            await flushSave();
            const copy = clonePlay(play, { title: play.title + ' (copie)' });
            await savePlay(copy);
            ed.open(copy);
            go({ name: 'editor' });
            toast('Copie créée');
            onClose();
          }}
        >
          <Copy size={18} /> Dupliquer le jeu
        </button>
        {play.source === 'user' && (
          <button
            className="btn danger"
            onClick={async () => {
              if (await confirmBox('Supprimer ce jeu ?', 'Il sera retiré de « Mes jeux ». Cette action est définitive.', 'Supprimer', true)) {
                await deletePlay(play.id);
                onClose();
                useEditor.setState({ play: { ...play, source: 'library' } });
                onDeleted();
                toast('Jeu supprimé');
              }
            }}
          >
            <Trash2 size={18} /> Supprimer le jeu
          </button>
        )}
      </div>
      <div className="toggle" style={{ marginTop: 10 }}>
        Afficher les prénoms
        <Switch on={useSettings.getState().showNames} onChange={(v) => useSettings.getState().set({ showNames: v })} />
      </div>
    </Sheet>
  );
}
