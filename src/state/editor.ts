import { create } from 'zustand';
import { produce } from 'immer';
import type { Play, Variant } from '../model/types';
import { clonePlay, emptyStep, makeBadVariant, uid } from '../model/factory';
import { savePlay } from './db';
import { toast } from './toast';

export type Tool = 'move' | 'pass' | 'shot' | 'ink' | 'text' | 'zone';

export type Selection =
  | { kind: 'action'; id: string }
  | { kind: 'piece'; id: string }
  | { kind: 'annotation'; id: string };

interface EditorState {
  play: Play | null;
  past: Play[];
  future: Play[];
  variantId: string;
  /** Étape affichée : -1 = Départ (placement), 0..n-1 = étapes. */
  step: number;
  tool: Tool;
  selection: Selection | null;
  playing: boolean;
  inkColor: string;
  setInkColor: (c: string) => void;
  /** Ouvre un jeu. edit : directement en mode « modifier » (sinon : « regarder »). */
  open: (play: Play, opts?: { edit?: boolean }) => void;
  /** Le dernier jeu a été ouvert pour être modifié. */
  startInEdit: boolean;
  close: () => void;
  /**
   * Modifie le jeu. history=false pendant un glisser (après un checkpoint()).
   * coalesce=clé pour la saisie de texte : une seule entrée d'historique par rafale de frappe
   * (au premier caractère, ou après 1 s de pause, ou en changeant de champ).
   */
  update: (recipe: (draft: Play) => void, opts?: { history?: boolean; coalesce?: string }) => void;
  checkpoint: () => void;
  undo: () => void;
  redo: () => void;
  setStep: (s: number) => void;
  setTool: (t: Tool) => void;
  select: (s: Selection | null) => void;
  setVariant: (id: string) => void;
  setPlaying: (p: boolean) => void;
  addStep: () => void;
  deleteStep: (index: number) => void;
  addBadVariant: (fromStep: number) => void;
  deleteVariant: (id: string) => void;
}

const HISTORY_MAX = 120;
/** Pause de frappe après laquelle une nouvelle entrée d'historique est créée (ms). */
const TYPING_IDLE = 1000;
/** Dernière saisie de texte regroupée : champ et moment. */
let lastTyping: { key: string; at: number } | null = null;

export const useEditor = create<EditorState>()((set, get) => ({
  play: null,
  past: [],
  future: [],
  variantId: '',
  step: -1,
  tool: 'move',
  selection: null,
  playing: false,
  inkColor: '#ffd23f',
  setInkColor: (c) => set({ inkColor: c }),

  startInEdit: false,
  open: (play, opts) => {
    lastTyping = null;
    set({
      startInEdit: !!opts?.edit,
      play,
      past: [],
      future: [],
      variantId: play.variants[0]?.id ?? '',
      step: play.source === 'library' ? -1 : play.variants[0]?.steps.length ? 0 : -1,
      tool: 'move',
      selection: null,
      playing: false,
    });
  },

  close: () => set({ play: null, past: [], future: [], selection: null, playing: false }),

  checkpoint: () => {
    const { play, past } = get();
    if (!play) return;
    lastTyping = null;
    set({ past: [...past, play].slice(-HISTORY_MAX), future: [] });
  },

  update: (recipe, opts) => {
    let { play } = get();
    if (!play) return;
    let history = opts?.history ?? true;
    // Un jeu de la bibliothèque n'est jamais modifié : on en fait une copie à soi.
    if (play.source === 'library') {
      play = clonePlay(play, { title: play.title, libraryId: play.libraryId });
      toast('Copie enregistrée dans « Mes jeux »');
      set({ play, past: [], future: [] });
    }
    const next = produce(play, recipe);
    if (next === play) return;
    if (opts?.coalesce) {
      const now = Date.now();
      history = !lastTyping || lastTyping.key !== opts.coalesce || now - lastTyping.at > TYPING_IDLE;
      lastTyping = { key: opts.coalesce, at: now };
    } else if (history) lastTyping = null;
    set((s) => ({
      play: next,
      past: history ? [...s.past, play!].slice(-HISTORY_MAX) : s.past,
      future: history ? [] : s.future,
    }));
  },

  undo: () => {
    const { past, play, future } = get();
    if (!past.length || !play) return;
    const prev = past[past.length - 1];
    lastTyping = null;
    set({ play: prev, past: past.slice(0, -1), future: [play, ...future], selection: null });
    clampStep();
  },

  redo: () => {
    const { past, play, future } = get();
    if (!future.length || !play) return;
    lastTyping = null;
    set({ play: future[0], past: [...past, play], future: future.slice(1), selection: null });
    clampStep();
  },

  setStep: (s) => set({ step: s, selection: null, playing: false }),
  setTool: (t) => set({ tool: t, selection: null }),
  select: (s) => set({ selection: s }),
  setVariant: (id) => {
    const v = get().play?.variants.find((x) => x.id === id);
    set({ variantId: id, selection: null, playing: false, step: Math.min(get().step, (v?.steps.length ?? 0) - 1) });
  },
  setPlaying: (p) => set({ playing: p }),

  addStep: () => {
    const { variantId, step } = get();
    let insertAt = 0;
    get().update((d) => {
      const v = d.variants.find((x) => x.id === variantId);
      if (!v) return;
      insertAt = Math.max(0, step + 1);
      v.steps.splice(insertAt, 0, emptyStep());
    });
    set({ step: insertAt, selection: null });
  },

  deleteStep: (index) => {
    const { variantId, step } = get();
    get().update((d) => {
      const v = d.variants.find((x) => x.id === variantId);
      if (!v || index < 0) return;
      v.steps.splice(index, 1);
    });
    // L'étape affichée reste la même si on en supprime une autre avant elle.
    set({ step: index < step ? step - 1 : step, selection: null, playing: false });
    clampStep();
  },

  addBadVariant: (fromStep) => {
    const { play } = get();
    if (!play) return;
    const good = play.variants.find((v) => v.verdict === 'good') ?? play.variants[0];
    const count = play.variants.filter((v) => v.verdict === 'bad').length + 1;
    const bad: Variant = makeBadVariant(good, fromStep, count);
    get().update((d) => {
      d.variants.push(bad);
    });
    set({ variantId: bad.id, step: Math.max(0, fromStep), selection: null });
  },

  deleteVariant: (id) => {
    const { play } = get();
    if (!play || play.variants.length <= 1) return;
    get().update((d) => {
      d.variants = d.variants.filter((v) => v.id !== id);
    });
    const first = get().play!.variants[0];
    set({ variantId: first.id, step: Math.min(get().step, first.steps.length - 1) });
  },
}));

function clampStep() {
  const { play, variantId, step } = useEditor.getState();
  const v = play?.variants.find((x) => x.id === variantId) ?? play?.variants[0];
  if (!v) return;
  if (!play!.variants.some((x) => x.id === variantId)) useEditor.setState({ variantId: v.id });
  if (step > v.steps.length - 1) useEditor.setState({ step: v.steps.length - 1 });
}

export function currentVariant(s: Pick<EditorState, 'play' | 'variantId'>): Variant | undefined {
  return s.play?.variants.find((v) => v.id === s.variantId) ?? s.play?.variants[0];
}

/** Accès rapide à la variante courante dans un brouillon immer. */
export function draftVariant(d: Play): Variant | undefined {
  const id = useEditor.getState().variantId;
  return d.variants.find((v) => v.id === id) ?? d.variants[0];
}

export const newId = uid;

// Sauvegarde automatique des jeux personnels (anti-rebond).
let saveTimer: ReturnType<typeof setTimeout> | undefined;
useEditor.subscribe((s, prev) => {
  if (!s.play || s.play === prev.play || s.play.source !== 'user') return;
  clearTimeout(saveTimer);
  const play = s.play;
  saveTimer = setTimeout(() => {
    savePlay(play).catch(() => toast('Impossible d’enregistrer le jeu', 'error'));
  }, 500);
});

/** Force l'enregistrement immédiat (en quittant l'éditeur). */
export async function flushSave() {
  clearTimeout(saveTimer);
  const { play } = useEditor.getState();
  if (play && play.source === 'user') await savePlay(play);
}
