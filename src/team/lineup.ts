// « Avec mes joueurs » : les jeux de la bibliothèque prennent les numéros et prénoms
// de la ligne choisie dans « Mon équipe », et leurs légendes aussi (« Le 9 » → « Antoine »).
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Piece, Play } from '../model/types';
import type { Line, TeamPlayer, TeamRoster } from './types';
import { slotRoles, visibleSlots } from './lines';
import { listTeams } from './teamDb';

interface LineupState {
  enabled: boolean;
  teamId?: string;
  attId?: string;
  defId?: string;
  /** Équipe chargée (non persistée : relue depuis la base). */
  team: TeamRoster | null;
  /** Toutes les équipes (pour choisir). */
  teams: TeamRoster[];
  set: (p: Partial<Pick<LineupState, 'enabled' | 'teamId' | 'attId' | 'defId'>>) => void;
  reload: () => Promise<void>;
}

export const useLineup = create<LineupState>()(
  persist(
    (set, get) => ({
      enabled: true,
      team: null,
      teams: [],
      set: (p) => set(p),
      reload: async () => {
        const teams = await listTeams().catch(() => [] as TeamRoster[]);
        // Par défaut : l'équipe ouverte en dernier dans « Mon équipe ».
        const wanted = get().teamId ?? localStorage.getItem('coaching-board-last-team') ?? undefined;
        const team = teams.find((t) => t.id === wanted) ?? teams.find((t) => t.lines.length) ?? teams[0] ?? null;
        set({ teams });
        if (!team) {
          set({ team: null });
          return;
        }
        const valid = (id: string | undefined, kind: Line['kind']) => team.lines.some((l) => l.id === id && l.kind === kind);
        set({
          team,
          teamId: team.id,
          attId: valid(get().attId, 'att') ? get().attId : team.lines.find((l) => l.kind === 'att')?.id,
          defId: valid(get().defId, 'def') ? get().defId : team.lines.find((l) => l.kind === 'def')?.id,
        });
      },
    }),
    {
      name: 'coaching-board-lineup',
      partialize: (s) => ({ enabled: s.enabled, teamId: s.teamId, attId: s.attId, defId: s.defId }),
    },
  ),
);

/** La ligne choisie est utilisable (équipe chargée, au moins un joueur). */
export function activeLineup(s: Pick<LineupState, 'enabled' | 'team' | 'attId' | 'defId'>): { team: TeamRoster; att?: Line; def?: Line } | null {
  if (!s.enabled || !s.team) return null;
  const att = s.team.lines.find((l) => l.id === s.attId);
  const def = s.team.lines.find((l) => l.id === s.defId);
  if (!att && !def) return null;
  return { team: s.team, att, def };
}

const isFwd = (p: Piece) => p.role !== 'D' && p.role !== 'G';

/** Prénom affiché : le prénom seul, sauf si deux joueurs de l'équipe ont le même. */
export function displayName(p: TeamPlayer, team: TeamRoster): string {
  const first = p.name.split(' ')[0];
  const twins = team.players.filter((x) => x.name.split(' ')[0] === first).length > 1;
  return twins ? p.name : first;
}

/** Joueurs à placer : ligne d'attaque, ligne de défense (ou unité spéciale), gardien, puis les autres présents. */
function pickPlayers(play: Play, lu: { team: TeamRoster; att?: Line; def?: Line }) {
  const { team } = lu;
  const byId = new Map(team.players.map((p) => [p.id, p]));
  const ids = (l?: Line) => (l ? visibleSlots(l, team.format).filter((x): x is string => !!x && byId.has(x)) : []);
  let fwd = ids(lu.att);
  let def = ids(lu.def);
  // Unités spéciales : avantage si on a plus de joueurs que l'adversaire, désavantage sinon.
  if (play.category === 'special') {
    const n = (team: string) => play.pieces.filter((p) => p.team === team && p.kind === 'player' && p.role !== 'G').length;
    const kind = n('home') > n('away') ? 'pp' : n('home') < n('away') ? 'pk' : undefined;
    const unit = kind ? team.lines.find((l) => l.kind === kind) : undefined;
    if (unit) {
      const roles = slotRoles(unit.kind, team.format);
      const slots = visibleSlots(unit, team.format);
      fwd = slots.filter((id, i) => id && byId.has(id) && roles[i] !== 'D') as string[];
      def = slots.filter((id, i) => id && byId.has(id) && roles[i] === 'D') as string[];
    }
  }
  const goalie = team.lines.find((l) => l.kind === 'g')?.slots.find((x) => x && byId.has(x)) ?? team.players.find((p) => p.position === 'G' && team.present.includes(p.id))?.id;
  const used = new Set([...fwd, ...def, goalie].filter(Boolean) as string[]);
  // Remplaçants (si le jeu a plus de joueurs que la ligne) : présents, bonne position d'abord.
  const spare = (pos: 'A' | 'D') =>
    team.players
      .filter((p) => !used.has(p.id) && team.present.includes(p.id) && p.position !== 'G')
      .sort((a, b) => (a.position === pos ? 0 : 1) - (b.position === pos ? 0 : 1))
      .map((p) => p.id);
  return { byId, fwd, def, goalie, used, spare };
}

/**
 * Jeu « avec mes joueurs » : jetons de notre équipe renommés et renumérotés, légendes adaptées.
 * Seuls les jeux de la bibliothèque sont personnalisés (les jeux de l'utilisateur gardent les siens).
 */
export function personalize(play: Play, lu: { team: TeamRoster; att?: Line; def?: Line } | null): Play {
  if (!lu || play.source !== 'library') return play;
  const { byId, fwd, def, goalie, used, spare } = pickPlayers(play, lu);
  const qF = [...fwd];
  const qD = [...def];
  const home = play.pieces.filter((p) => p.team === 'home' && p.kind === 'player');
  const assign = new Map<string, TeamPlayer>();
  const take = (q: string[], pos: 'A' | 'D') => {
    const id = q.shift() ?? spare(pos).find((x) => !used.has(x));
    if (!id) return undefined;
    used.add(id);
    return byId.get(id);
  };
  for (const p of home) if (p.role === 'G' && goalie) assign.set(p.id, byId.get(goalie)!);
  for (const p of home) if (p.role === 'D') { const t = take(qD, 'D') ?? take(qF, 'A'); if (t) assign.set(p.id, t); }
  for (const p of home) if (isFwd(p)) { const t = take(qF, 'A') ?? take(qD, 'D'); if (t) assign.set(p.id, t); }
  if (!assign.size) return play;

  // Numéro d'origine → prénom, pour les légendes (seulement s'il n'y a pas d'ambiguïté avec l'adversaire).
  const awayNumbers = new Set(play.pieces.filter((p) => p.team === 'away').map((p) => p.number));
  const names = new Map<number, string>();
  for (const p of home) {
    const t = assign.get(p.id);
    if (t && p.number !== undefined && !awayNumbers.has(p.number)) names.set(p.number, displayName(t, lu.team));
  }
  const fix = (s?: string) => (s ? personalizeText(s, names) : s);

  const pieces = play.pieces.map((p) => {
    const t = assign.get(p.id);
    return t ? { ...p, name: displayName(t, lu.team), number: t.number ?? p.number, star: t.star } : p;
  });
  return {
    ...play,
    description: fix(play.description),
    pieces,
    variants: play.variants.map((v) => ({
      ...v,
      note: fix(v.note),
      initial: { ...v.initial, caption: fix(v.initial.caption), annotations: v.initial.annotations.map((a) => (a.text ? { ...a, text: fix(a.text) } : a)) },
      steps: v.steps.map((s) => ({ ...s, caption: fix(s.caption), annotations: s.annotations.map((a) => (a.text ? { ...a, text: fix(a.text) } : a)) })),
    })),
  };
}

const VOWEL = /^[aeiouyhàâéèêëîïôöùûüAEIOUYHÀÂÉÈÊËÎÏÔÖÙÛÜ]/;

/** « Le 9 passe au 17 » → « Antoine passe à Emanuel ». Les numéros de l'adversaire ne bougent pas. */
export function personalizeText(text: string, names: Map<number, string>): string {
  if (!names.size) return text;
  const nums = [...names.keys()].sort((a, b) => b - a).join('|');
  // article (le, la, du, au, notre, #) + numéro, ou numéro seul entre espaces/ponctuation
  const re = new RegExp(`(^|[\\s(«“"'’-])(?:(Le|le|Du|du|Au|au|Notre|notre|Son|son|leur|Leur)\\s+|#)?(${nums})(?![\\d,.]\\d)(?=$|[\\s)»”"'’.,;:!?…-])`, 'g');
  return text.replace(re, (_m, pre: string, art: string | undefined, num: string) => {
    const name = names.get(Number(num))!;
    const a = art ?? '';
    const cap = a && a[0] === a[0].toUpperCase();
    let out: string;
    if (/^(du)$/i.test(a)) out = VOWEL.test(name) ? `d’${name}` : `de ${name}`;
    else if (/^(au)$/i.test(a)) out = `à ${name}`;
    else out = name;
    if (cap) out = out[0].toUpperCase() + out.slice(1);
    return pre + out;
  });
}
