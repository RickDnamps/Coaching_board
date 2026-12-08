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

/** Prénom affiché : le prénom seul, sauf si deux joueurs de l'équipe ont le même. */
export function displayName(p: TeamPlayer, team: TeamRoster): string {
  const first = p.name.split(' ')[0];
  const twins = team.players.filter((x) => x.name.split(' ')[0] === first).length > 1;
  return twins ? p.name : first;
}


type Lineup = { team: TeamRoster; att?: Line; def?: Line };

/**
 * Unité spéciale à utiliser : seulement pour les vrais jeux d'avantage ou de désavantage
 * numérique (pas d'après le nombre de jetons : un remplaçant au banc compterait comme joueur).
 */
function specialKind(play: Play): 'pp' | 'pk' | undefined {
  if (play.category !== 'special') return undefined;
  const tags = play.tags.map((t) => t.toLowerCase());
  const id = play.libraryId ?? '';
  if (tags.includes('désavantage numérique') || id.startsWith('desavantage-numerique')) return 'pk';
  if (tags.includes('avantage numérique') || id.startsWith('avantage-numerique')) return 'pp';
  return undefined;
}

/** Joueurs à placer : ligne d'attaque, ligne de défense (ou unité spéciale), gardien, puis les autres présents. */
function pickPlayers(play: Play, lu: Lineup) {
  const { team } = lu;
  const byId = new Map(team.players.map((p) => [p.id, p]));
  const known = (x: string | null | undefined): x is string => !!x && byId.has(x);
  // Présences jamais cochées : tout l'effectif compte comme présent.
  const present = new Set(team.present.filter((id) => byId.has(id)));
  const here = (id: string) => !present.size || present.has(id);

  // Gardien : le premier gardien présent des lignes « Gardien », sinon un gardien présent.
  const gIds = team.lines.filter((l) => l.kind === 'g').flatMap((l) => l.slots).filter(known);
  const goalie =
    gIds.find((id) => present.has(id)) ??
    team.players.find((p) => p.position === 'G' && present.has(p.id))?.id ??
    gIds[0] ??
    (present.size ? undefined : team.players.find((p) => p.position === 'G')?.id);

  const ids = (l?: Line) => (l ? visibleSlots(l, team.format).filter(known) : []);
  let fwd = ids(lu.att);
  let def = ids(lu.def);
  const kind = specialKind(play);
  const unit = kind ? team.lines.find((l) => l.kind === kind) : undefined;
  if (unit) {
    const roles = slotRoles(unit.kind, team.format);
    const slots = visibleSlots(unit, team.format);
    fwd = slots.filter((id, i): id is string => known(id) && roles[i] !== 'D');
    def = slots.filter((id, i): id is string => known(id) && roles[i] === 'D');
  }
  // Absents et gardien retirés ; un joueur présent dans les deux lignes ne joue qu'une fois.
  const keep = (id: string) => here(id) && id !== goalie;
  fwd = [...new Set(fwd.filter(keep))];
  def = [...new Set(def.filter(keep))];
  const both = new Set(fwd.filter((id) => def.includes(id)));
  if (both.size) {
    fwd = fwd.filter((id) => !both.has(id) || byId.get(id)!.position !== 'D');
    def = def.filter((id) => !both.has(id) || byId.get(id)!.position === 'D');
  }

  // Remplaçants (trous dans la ligne, ou plus de joueurs dans le jeu) : présents, d'abord
  // ceux des autres lignes du même type, puis la bonne position, puis le reste de la ligne choisie.
  const chosen = new Set([...fwd, ...def]);
  const spare = (pos: 'A' | 'D') => {
    const mates = team.lines.filter((l) => l.kind === (pos === 'D' ? 'def' : 'att')).flatMap(ids);
    const rank = (p: TeamPlayer) => (p.position === pos ? 0 : p.position === '?' ? 1 : chosen.has(p.id) ? 2 : 3);
    const others = [...team.players].sort((a, b) => rank(a) - rank(b)).map((p) => p.id);
    return [...new Set([...mates, ...others])].filter((id) => here(id) && id !== goalie && !gIds.includes(id) && byId.get(id)!.position !== 'G');
  };
  return { byId, fwd, def, goalie, spare };
}

/** Association jeton de notre équipe → joueur de l'équipe (chaque joueur au plus une fois). */
export function assignLineup(play: Play, lu: Lineup): Map<string, TeamPlayer> {
  const { byId, fwd, def, goalie, spare } = pickPlayers(play, lu);
  const qF = [...fwd];
  const qD = [...def];
  const used = new Set<string>(goalie ? [goalie] : []);
  const assign = new Map<string, TeamPlayer>();
  const take = (q: string[]) => {
    let id: string | undefined;
    while ((id = q.shift()) !== undefined && used.has(id));
    return id;
  };
  const put = (p: Piece, id: string | undefined) => {
    if (!id) return false;
    used.add(id);
    assign.set(p.id, byId.get(id)!);
    return true;
  };
  const home = play.pieces.filter((p) => p.team === 'home' && p.kind === 'player');
  const g = home.find((p) => p.role === 'G');
  if (g && goalie) assign.set(g.id, byId.get(goalie)!);
  const skaters = home.filter((p) => p.role !== 'G');
  const posOf = (p: Piece): 'A' | 'D' => (p.role === 'D' ? 'D' : 'A');
  // 1) chaque jeton prend dans sa ligne : D dans la défense, les attaquants dans l'attaque
  for (const p of skaters) put(p, take(posOf(p) === 'D' ? qD : qF));
  // 2) toute la ligne choisie joue d'abord : s'il y a plus d'attaquants que d'attaquants dans
  //    la ligne (ex. « attaque à trois » en 4c4), un défenseur de la ligne monte en attaque.
  for (const p of skaters) if (!assign.has(p.id)) put(p, take(posOf(p) === 'D' ? qF : qD));
  // 3) en dernier, les trous : les autres présents (autres lignes du même type d'abord)
  for (const p of skaters) if (!assign.has(p.id)) put(p, spare(posOf(p)).find((id) => !used.has(id)));
  // 4) chacun de son côté : « joue à gauche » sur le jeton de gauche, « à droite » sur celui de droite.
  const pos = play.variants[0]?.initial.positions ?? {};
  for (const group of [skaters.filter((p) => p.role === 'D'), skaters.filter((p) => p.role !== 'D')]) placeBySide(group, assign, pos);
  return assign;
}

/**
 * Réordonne les joueurs d'un groupe de jetons (attaquants ou défenseurs) selon leur côté.
 * Notre équipe attaque vers la droite : la gauche du joueur est le haut de la surface (y petit).
 */
function placeBySide(tokens: Piece[], assign: Map<string, TeamPlayer>, pos: Record<string, { x: number; y: number }>) {
  const placed = tokens.filter((t) => assign.has(t.id) && pos[t.id]);
  if (placed.length < 2) return;
  const players = placed.map((t) => assign.get(t.id)!);
  if (!players.some((p) => p.side)) return;
  const slots = [...placed].sort((a, b) => pos[a.id].y - pos[b.id].y); // de la gauche vers la droite
  const left = players.filter((p) => p.side === 'G');
  const right = players.filter((p) => p.side === 'D');
  const both = players.filter((p) => !p.side);
  const order: (TeamPlayer | undefined)[] = new Array(slots.length).fill(undefined);
  left.forEach((p, i) => (order[i] = p));
  right.forEach((p, i) => {
    const k = slots.length - 1 - i;
    if (!order[k]) order[k] = p;
    else both.push(p);
  });
  for (let k = 0; k < order.length; k++) if (!order[k]) order[k] = both.shift();
  slots.forEach((t, k) => assign.set(t.id, order[k]!));
}

/**
 * Jeu « avec mes joueurs » : jetons de notre équipe renommés et renumérotés, légendes adaptées.
 * Seuls les jeux de la bibliothèque sont personnalisés (les jeux de l'utilisateur gardent les siens).
 */
export function personalize(play: Play, lu: Lineup | null): Play {
  if (!lu || play.source !== 'library') return play;
  const assign = assignLineup(play, lu);
  if (!assign.size) return play;
  const home = play.pieces.filter((p) => p.team === 'home' && p.kind === 'player');

  // Numéro d'origine → prénom, pour les légendes (seulement s'il n'y a pas d'ambiguïté avec l'adversaire).
  const awayNumbers = new Set(play.pieces.filter((p) => p.team === 'away').map((p) => p.number));
  const names = new Map<number, string>();
  for (const p of home) {
    const t = assign.get(p.id);
    if (t && p.number !== undefined && !awayNumbers.has(p.number)) names.set(p.number, displayName(t, lu.team));
  }
  // Un vrai numéro placé qui est aussi celui d'un adversaire : « le 10 » devient « leur 10 ».
  const placed = new Set([...assign.values()].map((t) => t.number).filter((n): n is number => n !== undefined));
  const theirs = new Set([...awayNumbers].filter((n): n is number => n !== undefined && placed.has(n) && !names.has(n)));
  const fix = (s?: string) => (s ? personalizeText(s, names, theirs) : s);

  // Jeton resté sans joueur : il garde le numéro du jeu, sauf si c'est le vrai numéro d'un de nos joueurs.
  const roster = new Set(lu.team.players.map((p) => p.number).filter((n) => n !== undefined));
  const pieces = play.pieces.map((p) => {
    const t = assign.get(p.id);
    if (t) return { ...p, name: displayName(t, lu.team), number: t.number, star: t.star, shoots: t.shoots };
    if (p.team === 'home' && p.kind === 'player' && p.number !== undefined && roster.has(p.number)) return { ...p, number: undefined };
    return p;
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

/** Voyelle pour l'élision (« d’Antoine », « qu’Emanuel ») ; Y devant une voyelle ne s'élide pas (« de Yannick »). */
const VOWEL = /^(?:[aeiouàâäéèêëîïôöùûüœæ]|h|y(?![aeiouàâäéèêëîïôöùûü]))/i;
const de = (n: string) => (VOWEL.test(n) ? `d’${n}` : `de ${n}`);
const capFirst = (s: string) => s[0].toUpperCase() + s.slice(1);
const isCap = (s: string) => s[0] !== s[0].toLowerCase();
const PRE = String.raw`(^|[\s(«“"'’])`;
/** Numéro entier, pas un décompte (« 4 contre 3 »), suivi d'un séparateur (pas de « - » : 9-1 est un score). */
const numRe = (nums: number[]) =>
  String.raw`(${[...nums].sort((a, b) => b - a).join('|')})(?![\d,.]\d)(?!\s*contre\s+\d)(?=$|[\s)»”"'’.,;:!?…])`;

/**
 * « Le 9 passe au 17 » → « Antoine passe à Emanuel ». Seuls les numéros précédés d'un article
 * (le, du, au, notre, #) sont remplacés : jamais un nombre nu (« 4 contre 3 », « 9-1 »).
 * Les numéros de l'adversaire ne changent jamais ; ceux de `theirs` (un de nos joueurs porte
 * le même) deviennent « leur 10 » pour lever l'ambiguïté.
 */
export function personalizeText(text: string, names: Map<number, string>, theirs: Set<number> = new Set()): string {
  if (theirs.size) {
    // « le 10 de l’adversaire » est déjà clair : on n'y touche pas.
    const re = new RegExp(String.raw`${PRE}(le|du|au)\s+${numRe([...theirs])}(?!\s+de\s+l[’']adversaire)`, 'gi');
    text = text.replace(re, (_m, pre: string, art: string, num: string) => {
      const a = art.toLowerCase();
      const out = a === 'du' ? `de leur ${num}` : a === 'au' ? `à leur ${num}` : `leur ${num}`;
      return pre + (isCap(art) ? capFirst(out) : out);
    });
  }
  if (!names.size) return text;
  const NUM = numRe([...names.keys()]);
  // « les 9 et 17 » → « Antoine et Emanuel » ; « aux » → « à A et à B » ; « des » → « d’A et de B »
  text = text.replace(new RegExp(String.raw`${PRE}(les|aux|des)\s+${NUM}\s+(et|ou)\s+${NUM}`, 'gi'), (_m, pre: string, art: string, a: string, conj: string, b: string) => {
    const x = names.get(+a)!;
    const y = names.get(+b)!;
    const l = art.toLowerCase();
    const out = l === 'aux' ? `à ${x} ${conj} à ${y}` : l === 'des' ? `${de(x)} ${conj} ${de(y)}` : `${x} ${conj} ${y}`;
    return pre + (isCap(art) ? capFirst(out) : out);
  });
  // [que] + (le|du|au|notre|#) + numéro. Jamais de numéro nu, ni « leur 9 » (adversaire).
  const re = new RegExp(String.raw`${PRE}(?:((?:lors|puis)?qu)e\s+)?(?:(le|du|au|notre)\s+|#)${NUM}`, 'gi');
  return text.replace(re, (_m, pre: string, qu: string | undefined, art: string | undefined, num: string) => {
    const name = names.get(Number(num))!;
    const a = (art ?? '').toLowerCase();
    let out = a === 'du' ? de(name) : a === 'au' ? `à ${name}` : name;
    if (qu) out = /^[dà]/.test(out) || !VOWEL.test(out) ? `${qu}e ${out}` : `${qu}’${out}`;
    const first = qu ?? art;
    if (first && isCap(first)) out = capFirst(out);
    return pre + out;
  });
}

/**
 * Nouveau jeu : les jetons de notre équipe prennent tout de suite les joueurs de la ligne choisie
 * (numéros, prénoms, étoile). Les noms sont enregistrés dans le jeu.
 */
export function withMyPlayers(play: Play, lu: Lineup | null): Play {
  if (!lu) return play;
  const assign = assignLineup(play, lu);
  if (!assign.size) return play;
  return {
    ...play,
    pieces: play.pieces.map((p) => {
      const t = assign.get(p.id);
      return t ? { ...p, name: displayName(t, lu.team), number: t.number, star: t.star, shoots: t.shoots } : p;
    }),
  };
}
