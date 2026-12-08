// « Mon équipe » : joueurs, présences du jour et lignes (attaque, défense, avantage, désavantage).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, CloudDownload, MoreVertical, Plus, RefreshCw, Sparkles, Star, Trash2, Tv, UserPlus, X } from 'lucide-react';
import { useNav } from '../state/nav';
import { askText, confirmBox, pushBack, Sheet, Switch } from '../ui/common';
import { deleteTeam, listTeams, saveTeam } from './teamDb';
import type { Line, LineKind, Position, TeamPlayer, TeamRoster } from './types';
import { ImportSheet } from './ImportSheet';
import { assignSlot, autoLines, hiddenByFormat, LINE_KIND_EMOJI, LINE_KIND_LABEL, newLine, parseJersey, POSITION_LABEL, resizeLines, slotRoles, usage, visibleSlots } from './lines';
import { FORMAT_LABEL, uid } from '../model/factory';
import type { Format } from '../model/types';
import { textOn, useSettings } from '../state/settings';
import { toast } from '../state/toast';
import { useEditor } from '../state/editor';
import './team.css';
import { useLineup } from './lineup';
import { TEAM_COLORS } from '../state/settings';
import { contrast } from './colors';

/** Applique les couleurs d'une équipe aux jetons de « nous ». */
export function applyTeamColors(t: TeamRoster) {
  if (!t.colors) return false;
  useSettings.getState().set({ homeColor: t.colors.primary, homeAccent: t.colors.accent, homeColorsFrom: t.name });
  return true;
}

const LAST_KEY = 'coaching-board-last-team';

export function TeamScreen() {
  const go = useNav((s) => s.go);
  const [teams, setTeams] = useState<TeamRoster[] | null>(null);
  const [teamId, setTeamId] = useState<string | null>(() => useLineup.getState().teamId ?? localStorage.getItem(LAST_KEY));
  const [tab, setTab] = useState<'players' | 'lines'>('players');
  const [importOpen, setImportOpen] = useState(false);
  const [refresh, setRefresh] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [bench, setBench] = useState(false);
  const [picker, setPicker] = useState<{ lineId: string; slot: number } | null>(null);
  const [colorsOpen, setColorsOpen] = useState(false);
  const colorsFrom = useSettings((s) => s.homeColorsFrom);

  useEffect(() => {
    listTeams().then(setTeams);
  }, []);
  // Venu de l'éditeur (« Prendre une ligne ») : le retour ramène au jeu encore ouvert.
  const leave = useCallback(() => go(useEditor.getState().play ? { name: 'editor' } : { name: 'home' }), [go]);
  useEffect(() => pushBack(leave), [leave]);

  const team = teams?.find((t) => t.id === teamId) ?? teams?.[0];
  useEffect(() => {
    if (!team) return;
    localStorage.setItem(LAST_KEY, team.id);
    // Pas encore d'équipe « avec mes joueurs » (ou elle n'existe plus) : celle affichée ici.
    // Les lignes choisies ne sont jamais remises à zéro à l'ouverture.
    const cur = useLineup.getState().teamId;
    if (!cur || !teams?.some((t) => t.id === cur)) {
      useLineup.setState({ teamId: team.id, attId: undefined, defId: undefined });
      useLineup.getState().reload();
    }
  }, [team, teams]);

  /** Changer d'équipe ici (bouton) : elle devient aussi celle des jeux « avec mes joueurs ». */
  const selectTeam = (id: string | null) => {
    setTeamId(id);
    if (id) localStorage.setItem(LAST_KEY, id);
    else localStorage.removeItem(LAST_KEY);
    if (useLineup.getState().teamId !== (id ?? undefined)) useLineup.setState({ teamId: id ?? undefined, attId: undefined, defId: undefined });
    useLineup.getState().reload();
  };

  // Modifications + sauvegarde (anti-rebond)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const patch = useCallback(
    (fn: (t: TeamRoster) => TeamRoster) => {
      if (!team) return;
      const next = { ...fn(team), updatedAt: Date.now() };
      setTeams((list) => (list ?? []).map((t) => (t.id === next.id ? next : t)));
      clearTimeout(timer.current);
      timer.current = setTimeout(() => saveTeam(next).then(() => useLineup.getState().reload()), 300);
    },
    [team],
  );

  const addTeam = async (t: TeamRoster) => {
    await saveTeam(t);
    setTeams((list) => [t, ...(list ?? []).filter((x) => x.id !== t.id)]);
    selectTeam(t.id);
  };

  const createManual = async () => {
    const name = await askText('Nom de l’équipe', '', 'ex. Les Raccoons');
    if (!name) return;
    await addTeam({ id: uid('t'), name, format: useSettings.getState().lastFormat, players: [], present: [], lines: [], updatedAt: Date.now() });
  };

  // Les joueurs en trop restent en réserve (cachés) dans les lignes : rien n'est effacé.
  const changeFormat = async (f: Format) => {
    if (!team || f === team.format) return;
    const hidden = hiddenByFormat(team, f) - hiddenByFormat(team, team.format);
    if (
      hidden > 0 &&
      !(await confirmBox(
        `Passer en ${f.replace('c', ' c ')} ?`,
        `${hidden} case${hidden > 1 ? 's' : ''} remplie${hidden > 1 ? 's' : ''} ne ${hidden > 1 ? 'seront' : 'sera'} plus dans les lignes. Les joueurs reviendront si tu remets ${team.format.replace('c', ' c ')}.`,
        'Changer',
      ))
    )
      return;
    patch((t) => ({ ...t, format: f, lines: resizeLines(t, f) }));
  };

  if (teams === null) return <div className="home" />;

  return (
    <div className="home screen-enter team">
      <header className="home-head">
        <button className="icon-btn" onClick={leave} aria-label="Retour">
          <ArrowLeft size={24} />
        </button>
        <div className="brand" style={{ flex: 1, minWidth: 0 }}>
          <h1 className="display">Mon équipe</h1>
          <p>{team ? (team.source ? `Carte Dek · ${team.source.label}` : 'Équipe créée à la main') : 'Joueurs, présences et lignes'}</p>
        </div>
        {team && (
          <button className="icon-btn" onClick={() => setMoreOpen(true)} aria-label="Options">
            <MoreVertical size={22} />
          </button>
        )}
      </header>

      {!team && (
        <div className="empty" style={{ padding: '40px 20px' }}>
          <Sparkles size={36} style={{ color: 'var(--accent)' }} />
          <p style={{ fontWeight: 800, color: 'var(--text)', fontSize: 20, margin: '12px 0 6px' }}>Prépare tes lignes avant le match</p>
          <p style={{ margin: '0 auto 18px', maxWidth: 460 }}>
            Importe ton équipe depuis Carte Dek (avec internet), coche les joueurs présents, puis fais tes lignes. À l’aréna, tout est déjà sur la tablette.
          </p>
          <div className="row wrap" style={{ justifyContent: 'center' }}>
            <button className="btn primary" onClick={() => setImportOpen(true)}>
              <CloudDownload size={20} /> Importer depuis Carte Dek
            </button>
            <button className="btn" onClick={createManual}>
              <UserPlus size={20} /> Créer à la main
            </button>
          </div>
        </div>
      )}

      {team && (
        <>
          {teams.length > 1 && (
            <div className="filters">
              {teams.map((t) => (
                <button key={t.id} className={'chip' + (t.id === team.id ? ' on' : '')} onClick={() => selectTeam(t.id)}>
                  {t.name}
                </button>
              ))}
            </div>
          )}
          <section
            className="team-head"
            style={
              team.colors
                ? { background: `linear-gradient(120deg, ${team.colors.primary}cc, rgba(12,20,40,0.92))`, borderColor: team.colors.accent + '88' }
                : undefined
            }
          >
            {team.logo && <img className="team-logo" src={team.logo} alt="" style={{ borderColor: team.colors?.accent }} />}
            <div style={{ minWidth: 0, flex: 1 }}>
              <h2 className="display" style={{ margin: 0, fontSize: 40, lineHeight: 1 }}>
                {team.name}
              </h2>
              <p className="sub" style={{ margin: '4px 0 0' }}>
                {team.present.length} présent{team.present.length > 1 ? 's' : ''} sur {team.players.length} joueur{team.players.length > 1 ? 's' : ''}
              </p>
              <button className="team-colors" onClick={() => setColorsOpen(true)}>
                {team.colors ? (
                  <>
                    <span className="swatch" style={{ background: team.colors.primary, borderColor: team.colors.accent, borderWidth: 3 }} />
                    {colorsFrom === team.name ? 'Couleurs des jetons ✓' : 'Couleurs de l’équipe'}
                  </>
                ) : (
                  'Choisir les couleurs'
                )}
              </button>
            </div>
            <div className="seg" style={{ minWidth: 240 }}>
              {(['3c3', '4c4', '5c5'] as Format[]).map((f) => (
                <button key={f} className={team.format === f ? 'on' : ''} onClick={() => changeFormat(f)}>
                  {f.replace('c', ' c ')}
                </button>
              ))}
            </div>
          </section>

          <div className="section-head">
            <div className="tabs">
              <button className={tab === 'players' ? 'on' : ''} onClick={() => setTab('players')}>
                Présences
              </button>
              <button className={tab === 'lines' ? 'on' : ''} onClick={() => setTab('lines')}>
                Lignes
              </button>
            </div>
            {tab === 'lines' && (
              <button className="btn" onClick={() => setBench(true)}>
                <Tv size={18} /> Mode banc
              </button>
            )}
          </div>

          {tab === 'players' && <PlayersTab team={team} patch={patch} />}
          {tab === 'lines' && <LinesTab team={team} patch={patch} onPick={(lineId, slot) => setPicker({ lineId, slot })} />}
        </>
      )}

      <ImportSheet
        open={importOpen || refresh}
        existing={refresh ? team : undefined}
        onClose={() => {
          setImportOpen(false);
          setRefresh(false);
        }}
        onDone={async (t) => {
          await addTeam(t);
          setImportOpen(false);
          setRefresh(false);
          const applied = applyTeamColors(t);
          toast(`${t.players.length} joueurs importés de Carte Dek${applied ? ' · couleurs appliquées aux jetons' : ''}`, 'success');
        }}
      />

      {team && (
        <Sheet open={moreOpen} onClose={() => setMoreOpen(false)}>
          <h3 className="display">{team.name}</h3>
          <div className="pieces-list">
            {team.source && (
              <button
                className="btn"
                onClick={() => {
                  setMoreOpen(false);
                  setRefresh(true);
                }}
              >
                <RefreshCw size={18} /> Actualiser depuis Carte Dek
              </button>
            )}
            <button
              className="btn"
              onClick={async () => {
                const name = await askText('Nom de l’équipe', team.name);
                if (name) patch((t) => ({ ...t, name }));
              }}
            >
              Renommer
            </button>
            <button
              className="btn"
              onClick={() => {
                setMoreOpen(false);
                setImportOpen(true);
              }}
            >
              <CloudDownload size={18} /> Importer une autre équipe
            </button>
            <button
              className="btn"
              onClick={() => {
                setMoreOpen(false);
                createManual();
              }}
            >
              <Plus size={18} /> Nouvelle équipe à la main
            </button>
            <button
              className="btn danger"
              onClick={async () => {
                if (!(await confirmBox(`Supprimer « ${team.name} » ?`, 'Les joueurs et les lignes de cette équipe seront effacés de l’appareil.', 'Supprimer', true))) return;
                await deleteTeam(team.id);
                const rest = (teams ?? []).filter((t) => t.id !== team.id);
                setTeams(rest);
                selectTeam(rest[0]?.id ?? null);
                setMoreOpen(false);
              }}
            >
              <Trash2 size={18} /> Supprimer l’équipe
            </button>
          </div>
        </Sheet>
      )}

      {team && picker && (
        <PlayerPicker
          team={team}
          line={team.lines.find((l) => l.id === picker.lineId)!}
          slot={picker.slot}
          onClose={() => setPicker(null)}
          onPick={(playerId) => {
            patch((t) => ({
              ...t,
              lines: t.lines.map((l) => (l.id === picker.lineId ? assignSlot(l, picker.slot, playerId, t.format) : l)),
            }));
            setPicker(null);
          }}
        />
      )}
      {team && colorsOpen && (
        <ColorsSheet
          team={team}
          onClose={() => setColorsOpen(false)}
          onChange={(colors) => {
            patch((t) => ({ ...t, colors, colorsManual: true }));
            if (useSettings.getState().homeColorsFrom === team.name) applyTeamColors({ ...team, colors });
          }}
        />
      )}
      {team && bench && <BenchView team={team} onClose={() => setBench(false)} />}
    </div>
  );
}

// --- Présences -------------------------------------------------------------------
function PlayersTab({ team, patch }: { team: TeamRoster; patch: (fn: (t: TeamRoster) => TeamRoster) => void }) {
  const color = useSettings((s) => s.homeColor);
  const sorted = useMemo(
    () => [...team.players].sort((a, b) => (a.position === 'G' ? 1 : 0) - (b.position === 'G' ? 1 : 0) || (a.number ?? 999) - (b.number ?? 999) || a.name.localeCompare(b.name, 'fr')),
    [team.players],
  );
  const setPlayer = (id: string, p: Partial<TeamPlayer>) => patch((t) => ({ ...t, players: t.players.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  const togglePresent = (id: string) =>
    patch((t) => ({ ...t, present: t.present.includes(id) ? t.present.filter((x) => x !== id) : [...t.present, id] }));
  const unknown = team.players.filter((p) => p.position === '?').length;
  const [editing, setEditing] = useState<string | null>(null);
  const editingPlayer = team.players.find((p) => p.id === editing);

  return (
    <>
      <div className="row wrap" style={{ marginBottom: 12 }}>
        <button className="btn small" onClick={() => patch((t) => ({ ...t, present: t.players.map((p) => p.id) }))}>
          <Check size={16} /> Tous présents
        </button>
        <button
          className="btn small"
          onClick={async () => {
            const n = team.present.length;
            if (n && !(await confirmBox(`Décocher ${n > 1 ? `les ${n} présents` : 'le présent'} ?`, 'Il faudra recocher chaque joueur présent.', 'Tout décocher', true))) return;
            patch((t) => ({ ...t, present: [] }));
          }}
        >
          <X size={16} /> Aucun
        </button>
        <button
          className="btn small"
          onClick={async () => {
            const name = await askText('Ajouter un joueur', '', 'Prénom');
            if (!name) return;
            const id = uid('tp');
            patch((t) => ({ ...t, players: [...t.players, { id, name, position: '?' }], present: [...t.present, id] }));
          }}
        >
          <UserPlus size={16} /> Joueur
        </button>
      </div>
      {unknown > 0 && (
        <p className="sub" style={{ marginTop: -4 }}>
          Choisis la position (A, D, G) des joueurs pour faire de meilleures lignes automatiques.
        </p>
      )}
      {team.players.length === 0 && <div className="empty">Aucun joueur. Ajoute-les ou importe l’équipe depuis Carte Dek.</div>}
      {editingPlayer && <PlayerSheet player={editingPlayer} onClose={() => setEditing(null)} onChange={(p) => setPlayer(editingPlayer.id, p)} />}
      <div className="roster">
        {sorted.map((p) => {
          const here = team.present.includes(p.id);
          return (
            <div key={p.id} className={'roster-row' + (here ? ' here' : '')}>
              <button className="presence" onClick={() => togglePresent(p.id)} aria-label={here ? 'Présent' : 'Absent'}>
                {here ? <Check size={22} strokeWidth={3} /> : null}
              </button>
              <button
                className="jersey"
                style={{ background: color, color: textOn(color) }}
                onClick={async () => {
                  const n = await askText(`Numéro de ${p.name}`, p.number?.toString() ?? '');
                  if (n !== null) setPlayer(p.id, { number: parseJersey(n) });
                }}
              >
                {p.number ?? '#'}
              </button>
              <button className="pname" onClick={() => setEditing(p.id)}>
                {p.name}
                {(p.shoots || p.side) && (
                  <small className="phand">
                    {[p.shoots && `lance ${p.shoots === 'G' ? 'gauche' : 'droite'}`, p.side && `joue à ${p.side === 'G' ? 'gauche' : 'droite'}`].filter(Boolean).join(' · ')}
                  </small>
                )}
              </button>
              <div className="pos">
                {(['A', 'D', 'G'] as Position[]).map((pos) => (
                  <button key={pos} className={p.position === pos ? 'on' : ''} onClick={() => setPlayer(p.id, { position: p.position === pos ? '?' : pos })} title={POSITION_LABEL[pos]}>
                    {pos}
                  </button>
                ))}
              </div>
              <button className={'star' + (p.star ? ' on' : '')} onClick={() => setPlayer(p.id, { star: !p.star })} aria-label="Mon joueur" title="Mon joueur">
                <Star size={20} fill={p.star ? 'currentColor' : 'none'} />
              </button>
              {!p.externalId && (
                <button
                  className="icon-btn"
                  style={{ width: 38, height: 38 }}
                  onClick={async () => {
                    if (await confirmBox(`Retirer ${p.name} ?`, undefined, 'Retirer', true))
                      patch((t) => ({
                        ...t,
                        players: t.players.filter((x) => x.id !== p.id),
                        present: t.present.filter((x) => x !== p.id),
                        lines: t.lines.map((l) => ({ ...l, slots: l.slots.map((s) => (s === p.id ? null : s)) })),
                      }));
                  }}
                  aria-label="Retirer"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

// --- Lignes ---------------------------------------------------------------------------
function LinesTab({ team, patch, onPick }: { team: TeamRoster; patch: (fn: (t: TeamRoster) => TeamRoster) => void; onPick: (lineId: string, slot: number) => void }) {
  const byId = new Map(team.players.map((p) => [p.id, p]));
  const kinds: LineKind[] = ['att', 'def', 'pp', 'pk', 'g'];
  const color = useSettings((s) => s.homeColor);
  return (
    <>
      <div className="row wrap" style={{ marginBottom: 14 }}>
        <button
          className="btn primary"
          onClick={async () => {
            if (!team.present.length) return toast('Coche d’abord les joueurs présents');
            if (team.lines.length && !(await confirmBox('Refaire toutes les lignes ?', 'Les lignes actuelles seront remplacées par des lignes faites avec les joueurs présents.', 'Refaire'))) return;
            patch((t) => ({ ...t, lines: autoLines(t) }));
            toast('Lignes créées avec les joueurs présents', 'success');
          }}
        >
          <Sparkles size={18} /> Lignes automatiques
        </button>
      </div>
      {kinds.map((kind) => {
        const lines = team.lines.filter((l) => l.kind === kind);
        return (
          <section key={kind} style={{ marginBottom: 18 }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <h3 className="display" style={{ margin: 0, fontSize: 26 }}>
                {LINE_KIND_EMOJI[kind]} {LINE_KIND_LABEL[kind]}
              </h3>
              <button className="btn small" onClick={() => patch((t) => ({ ...t, lines: [...t.lines, newLine(kind, t)] }))}>
                <Plus size={16} /> Ligne
              </button>
            </div>
            {lines.length === 0 && <div className="empty" style={{ padding: 14 }}>Aucune ligne.</div>}
            <div className="lines-grid">
              {lines.map((l) => (
                <LineCard
                  key={l.id}
                  line={l}
                  roles={slotRoles(kind, team.format)}
                  byId={byId}
                  color={color}
                  present={team.present}
                  onPick={(slot) => onPick(l.id, slot)}
                  onRename={async () => {
                    const name = await askText('Nom de la ligne', l.name);
                    if (name) patch((t) => ({ ...t, lines: t.lines.map((x) => (x.id === l.id ? { ...x, name } : x)) }));
                  }}
                  onDelete={async () => {
                    if (!(await confirmBox(`Supprimer « ${l.name} » ?`, 'Les joueurs placés dans cette ligne n’y seront plus.', 'Supprimer', true))) return;
                    patch((t) => ({ ...t, lines: t.lines.filter((x) => x.id !== l.id) }));
                  }}
                />
              ))}
            </div>
          </section>
        );
      })}
      <p className="sub">{FORMAT_LABEL[team.format]} : les cases s’adaptent au format choisi en haut.</p>
    </>
  );
}

function LineCard({
  line,
  roles,
  byId,
  color,
  present,
  onPick,
  onRename,
  onDelete,
}: {
  line: Line;
  roles: Position[];
  byId: Map<string, TeamPlayer>;
  color: string;
  present: string[];
  onPick: (slot: number) => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  return (
    <div className={'line-card k-' + line.kind}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <button className="lname" onClick={onRename}>
          {line.name}
        </button>
        <button className="icon-btn line-del" onClick={onDelete} aria-label="Supprimer la ligne">
          <Trash2 size={18} />
        </button>
      </div>
      <div className="slots">
        {line.slots.slice(0, roles.length).map((id, i) => {
          const p = id ? byId.get(id) : undefined;
          const absent = p && !present.includes(p.id);
          return (
            <button key={i} className={'slot' + (p ? ' filled' : '') + (absent ? ' absent' : '')} onClick={() => onPick(i)}>
              <span className="role">{roles[i] ?? '?'}</span>
              {p ? (
                <>
                  <span className="jersey sm" style={{ background: color, color: textOn(color) }}>
                    {p.number ?? '#'}
                  </span>
                  <span className="sname">
                    {p.name}
                    {p.star ? ' ★' : ''}
                  </span>
                </>
              ) : (
                <span className="sname" style={{ color: 'var(--muted)' }}>
                  Choisir…
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PlayerPicker({ team, line, slot, onClose, onPick }: { team: TeamRoster; line: Line; slot: number; onClose: () => void; onPick: (id: string | null) => void }) {
  const role = slotRoles(line.kind, team.format)[slot];
  const color = useSettings((s) => s.homeColor);
  const list = [...team.players].sort((a, b) => {
    const pa = team.present.includes(a.id) ? 0 : 1;
    const pb = team.present.includes(b.id) ? 0 : 1;
    const ma = a.position === role ? 0 : a.position === '?' ? 1 : 2;
    const mb = b.position === role ? 0 : b.position === '?' ? 1 : 2;
    return pa - pb || ma - mb || usage(team, a.id) - usage(team, b.id) || (a.number ?? 99) - (b.number ?? 99);
  });
  return (
    <Sheet open onClose={onClose}>
      <h3 className="display">
        {line.name} · {POSITION_LABEL[role]}
      </h3>
      <p className="sub">Les présents d’abord, puis ceux qui jouent le moins.</p>
      <div className="pieces-list">
        {line.slots[slot] && (
          <button className="btn danger" onClick={() => onPick(null)}>
            Vider la case
          </button>
        )}
        {list.map((p) => {
          const here = team.present.includes(p.id);
          const n = usage(team, p.id);
          // Déjà dans une autre case de cette ligne : les deux cases s'échangent.
          const elsewhere = line.slots[slot] !== p.id && visibleSlots(line, team.format).includes(p.id);
          return (
            <button key={p.id} className="btn" style={{ justifyContent: 'flex-start', minHeight: 52, opacity: here ? 1 : 0.5 }} onClick={() => onPick(p.id)}>
              <span className="jersey sm" style={{ background: color, color: textOn(color) }}>
                {p.number ?? '#'}
              </span>
              <span style={{ flex: 1, textAlign: 'left' }}>
                {p.name}
                {p.star ? ' ★' : ''}
              </span>
              <span className="badge">{p.position === '?' ? '?' : p.position}</span>
              {elsewhere ? <span className="badge">déjà dans la ligne</span> : n > 0 && <span className="badge">{n} ligne{n > 1 ? 's' : ''}</span>}
              {!here && <span className="badge bad">absent</span>}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}

// --- Mode banc : gros caractères pour le match ---------------------------------------------
function BenchView({ team, onClose }: { team: TeamRoster; onClose: () => void }) {
  const byId = new Map(team.players.map((p) => [p.id, p]));
  const color = useSettings((s) => s.homeColor);
  useEffect(() => pushBack(onClose), [onClose]);
  const order: LineKind[] = ['att', 'def', 'g', 'pp', 'pk'];
  return (
    <div className="bench screen-enter">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <h2 className="display" style={{ margin: 0, fontSize: 40 }}>
          {team.name}
        </h2>
        <button className="icon-btn" onClick={onClose} aria-label="Fermer">
          <X size={28} />
        </button>
      </div>
      <div className="bench-grid">
        {order.flatMap((kind) =>
          team.lines
            .filter((l) => l.kind === kind)
            .map((l) => (
              <div key={l.id} className={'bench-card k-' + kind}>
                <div className="bench-title">
                  {LINE_KIND_EMOJI[kind]} {l.name}
                </div>
                {visibleSlots(l, team.format).map((id, i) => {
                  const p = id ? byId.get(id) : undefined;
                  return (
                    <div key={i} className="bench-player">
                      <span className="jersey" style={{ background: color, color: textOn(color) }}>
                        {p?.number ?? '–'}
                      </span>
                      <span>{p ? p.name : '—'}</span>
                    </div>
                  );
                })}
              </div>
            )),
        )}
      </div>
      {team.lines.length === 0 && <div className="empty">Aucune ligne pour l’instant.</div>}
    </div>
  );
}

// --- Couleurs de l'équipe ------------------------------------------------------------
function ColorsSheet({ team, onClose, onChange }: { team: TeamRoster; onClose: () => void; onChange: (c: { primary: string; accent: string }) => void }) {
  const c = team.colors ?? { primary: useSettings.getState().homeColor, accent: '#ffffff' };
  const colorsFrom = useSettings((s) => s.homeColorsFrom);
  const choices = [...new Set([c.primary, c.accent, ...TEAM_COLORS, '#003087', '#ffb81c', '#041e42', '#c8102e', '#006847', '#4f2683'])];
  const readable = contrast(c.accent, c.primary) >= 2.6;
  return (
    <Sheet open onClose={onClose}>
      <h3 className="display">Couleurs de {team.name}</h3>
      <p className="sub">
        {team.logo ? 'Tirées du logo de l’équipe. ' : ''}La couleur du jeton et celle du contour (et du numéro quand il se lit bien).
      </p>
      <div className="row" style={{ gap: 16, marginBottom: 14, alignItems: 'center' }}>
        {team.logo && <img className="team-logo" src={team.logo} alt="" />}
        <svg width="72" height="72" viewBox="0 0 72 72" aria-label="Aperçu du jeton">
          <circle cx="36" cy="38" r="26" fill="rgba(0,0,0,0.35)" />
          <circle cx="34" cy="34" r="26" fill={c.primary} stroke={c.accent} strokeWidth="5" />
          <text x="34" y="43" textAnchor="middle" fontSize="26" fontWeight="900" fill={readable ? c.accent : '#ffffff'} fontFamily="Inter Variable, Inter, sans-serif">
            9
          </text>
        </svg>
      </div>
      <div className="field">
        <span className="label">Jeton</span>
        <div className="row wrap">
          {choices.map((x) => (
            <button key={'p' + x} className={'swatch' + (c.primary === x ? ' on' : '')} style={{ background: x, width: 36, height: 36 }} onClick={() => onChange({ ...c, primary: x })} aria-label={x} />
          ))}
          <input type="color" value={c.primary} onChange={(e) => onChange({ ...c, primary: e.target.value })} aria-label="Autre couleur" />
        </div>
      </div>
      <div className="field">
        <span className="label">Contour</span>
        <div className="row wrap">
          {choices.map((x) => (
            <button key={'a' + x} className={'swatch' + (c.accent === x ? ' on' : '')} style={{ background: x, width: 36, height: 36 }} onClick={() => onChange({ ...c, accent: x })} aria-label={x} />
          ))}
          <input type="color" value={c.accent} onChange={(e) => onChange({ ...c, accent: e.target.value })} aria-label="Autre couleur" />
        </div>
      </div>
      <div className="row end">
        <button
          className={'btn ' + (colorsFrom === team.name ? '' : 'primary')}
          onClick={() => {
            applyTeamColors({ ...team, colors: c });
            toast(`Les jetons ont les couleurs de ${team.name}`, 'success');
            onClose();
          }}
        >
          {colorsFrom === team.name ? 'Déjà sur les jetons ✓' : 'Utiliser pour les jetons'}
        </button>
      </div>
    </Sheet>
  );
}

// --- Fiche d'un joueur : prénom, numéro, position, gaucher/droitier, côté -------------------
function PlayerSheet({ player, onClose, onChange }: { player: TeamPlayer; onClose: () => void; onChange: (p: Partial<TeamPlayer>) => void }) {
  const opt = <T extends string>(label: string, value: T | undefined, choices: [T | undefined, string][], set: (v: T | undefined) => void) => (
    <div className="field">
      <span className="label">{label}</span>
      <div className="seg">
        {choices.map(([v, l]) => (
          <button key={l} className={value === v ? 'on' : ''} onClick={() => set(v)}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <Sheet open onClose={onClose}>
      <h3 className="display">{player.name}</h3>
      <div className="row" style={{ gap: 10, marginBottom: 14 }}>
        <div className="field" style={{ flex: 1, marginBottom: 0 }}>
          <label>Prénom</label>
          <input className="text-input" value={player.name} onChange={(e) => onChange({ name: e.target.value, nameManual: true })} />
        </div>
        <div className="field" style={{ width: 90, marginBottom: 0 }}>
          <label>Numéro</label>
          <input
            className="text-input"
            inputMode="numeric"
            value={player.number ?? ''}
            onChange={(e) => onChange({ number: parseJersey(e.target.value) })}
          />
        </div>
      </div>
      {opt<Position>('Position', player.position, [['A', 'Attaquant'], ['D', 'Défenseur'], ['G', 'Gardien'], ['?', 'À placer']], (v) => onChange({ position: v ?? '?' }))}
      {opt<'G' | 'D'>('Lance de la…', player.shoots, [['G', 'Gauche'], ['D', 'Droite'], [undefined, 'Je ne sais pas']], (v) => onChange({ shoots: v }))}
      {opt<'G' | 'D'>('Joue d’habitude à…', player.side, [['G', 'Gauche'], ['D', 'Droite'], [undefined, 'Les deux']], (v) => onChange({ side: v }))}
      <p className="sub" style={{ marginTop: -6 }}>
        Dans les jeux, il est placé de son côté, et un petit bâton montre de quel côté est sa palette.
      </p>
      <div className="toggle" style={{ marginBottom: 14 }}>
        ★ Mon joueur (mis en évidence)
        <Switch on={!!player.star} onChange={(v) => onChange({ star: v })} />
      </div>
      <div className="row end">
        <button className="btn primary" onClick={onClose}>
          Terminé
        </button>
      </div>
    </Sheet>
  );
}
