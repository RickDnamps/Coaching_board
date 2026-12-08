// Choix de la ligne utilisée dans les jeux de la bibliothèque (« Avec mes joueurs »).
import { useEffect } from 'react';
import { Users } from 'lucide-react';
import { Sheet, Switch } from '../ui/common';
import { activeLineup, displayName, useLineup } from './lineup';
import { visibleSlots, LINE_KIND_EMOJI } from './lines';
import type { Line, TeamRoster } from './types';
import { useNav } from '../state/nav';
import './team.css';
import { useSettings } from '../state/settings';

/** « Antoine, Emanuel · Matéo, Zachary » */
export function lineupSummary(lu: ReturnType<typeof activeLineup>): string {
  if (!lu) return '';
  const byId = new Map(lu.team.players.map((p) => [p.id, p]));
  const names = (l?: Line) =>
    l
      ? visibleSlots(l, lu.team.format)
          .map((id) => { const p = id ? byId.get(id) : undefined; return p ? displayName(p, lu.team) : undefined; })
          .filter(Boolean)
          .join(', ')
      : '';
  return [names(lu.att), names(lu.def)].filter(Boolean).join(' · ');
}

/** Petit bouton qui montre la ligne utilisée et ouvre le choix. */
export function LineupChip({ onClick }: { onClick: () => void }) {
  const s = useLineup();
  const lu = activeLineup(s);
  useEffect(() => {
    if (!useLineup.getState().team) useLineup.getState().reload();
  }, []);
  if (!s.team) return null;
  return (
    <button className={'chip lineup-chip' + (lu ? ' on-lineup' : '')} onClick={onClick}>
      <Users size={16} /> {lu ? `Mes joueurs : ${lineupSummary(lu)}` : 'Utiliser mes joueurs'}
    </button>
  );
}

// L'éditeur suit le store (useLineup.subscribe) : le jeu ouvert se met à jour tout seul.
export function LineupSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useLineup();
  const go = useNav((n) => n.go);
  useEffect(() => {
    if (open) s.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const team = s.team;
  const set = (p: Parameters<typeof s.set>[0]) => s.set(p);
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="display">Avec mes joueurs</h3>
      <p className="sub">Les jeux de la bibliothèque prennent les numéros et les prénoms de la ligne choisie, et les légendes aussi.</p>
      {!team && (
        <div className="empty">
          Fais d’abord ton équipe et tes lignes dans « Mon équipe ».
          <div style={{ marginTop: 10 }}>
            <button
              className="btn small"
              onClick={() => {
                onClose();
                go({ name: 'team' });
              }}
            >
              Aller à « Mon équipe »
            </button>
          </div>
        </div>
      )}
      {team && (
        <>
          <div className="toggle" style={{ marginBottom: 12 }}>
            Utiliser mes joueurs dans les jeux
            <Switch on={s.enabled} onChange={(v) => set({ enabled: v })} />
          </div>
          {s.enabled && (
            <>
              {s.teams.length > 1 && (
                <div className="filters">
                  {s.teams.map((t) => (
                    <button
                      key={t.id}
                      className={'chip' + (t.id === team.id ? ' on' : '')}
                      onClick={async () => {
                        useLineup.setState({ teamId: t.id, attId: undefined, defId: undefined });
                        // « Mon équipe » s'ouvrira aussi sur cette équipe.
                        localStorage.setItem('coaching-board-last-team', t.id);
                        await s.reload();
                        // Mes joueurs = mon équipe : ses couleurs vont aussi sur les jetons.
                        if (t.colors) useSettings.getState().set({ homeColor: t.colors.primary, homeAccent: t.colors.accent, homeColorsFrom: t.name });
                      }}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              )}
              <LineChoice team={team} kind="att" label="Attaque" value={s.attId} onPick={(id) => set({ attId: id })} />
              <LineChoice team={team} kind="def" label="Défense" value={s.defId} onPick={(id) => set({ defId: id })} />
              {!team.lines.some((l) => l.kind === 'att' || l.kind === 'def') && (
                <div className="empty">Pas encore de lignes : utilise « Lignes automatiques » dans « Mon équipe ».</div>
              )}
              <p className="sub" style={{ marginTop: 4 }}>
                En avantage ou en désavantage numérique, ce sont tes unités spéciales qui sont utilisées.
              </p>
            </>
          )}
          <div className="row end">
            <button className="btn primary" onClick={onClose}>
              Terminé
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

function LineChoice({ team, kind, label, value, onPick }: { team: TeamRoster; kind: 'att' | 'def'; label: string; value?: string; onPick: (id: string) => void }) {
  const lines = team.lines.filter((l) => l.kind === kind);
  if (!lines.length) return null;
  const byId = new Map(team.players.map((p) => [p.id, p]));
  // Présences cochées : un absent de la ligne est remplacé par un présent dans les jeux.
  const absent = (id: string) => team.present.length > 0 && !team.present.includes(id);
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="pieces-list">
        {lines.map((l) => (
          <button key={l.id} className={'btn' + (value === l.id ? ' primary' : '')} style={{ justifyContent: 'flex-start', whiteSpace: 'normal', textAlign: 'left' }} onClick={() => onPick(l.id)}>
            {LINE_KIND_EMOJI[l.kind]} <strong>{l.name}</strong>
            <span style={{ opacity: 0.85, fontWeight: 600 }}>
              {visibleSlots(l, team.format)
                .map((id) => (id ? byId.get(id) : undefined))
                .filter(Boolean)
                .map((p) => `${p!.number ?? ''} ${p!.name}`.trim() + (absent(p!.id) ? ' (absent)' : ''))
                .join(' · ') || '—'}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
