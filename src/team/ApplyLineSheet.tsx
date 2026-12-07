// Dans un jeu : donner aux jetons de notre équipe les prénoms et numéros d'une ligne de « Mon équipe ».
import { useEffect, useState } from 'react';
import { Sheet } from '../ui/common';
import { listTeams } from './teamDb';
import type { Line, TeamRoster } from './types';
import { LINE_KIND_EMOJI, slotRoles, visibleSlots } from './lines';
import { flushSave, useEditor } from '../state/editor';
import { useNav } from '../state/nav';
import { toast } from '../state/toast';
import type { Piece } from '../model/types';

export function ApplyLineSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [teams, setTeams] = useState<TeamRoster[] | null>(null);
  const [teamId, setTeamId] = useState<string>();
  const [att, setAtt] = useState<string>();
  const [def, setDef] = useState<string>();
  const [special, setSpecial] = useState<string>();
  const go = useNav((s) => s.go);

  // Choisir une équipe remet les lignes proposées à celles de cette équipe.
  const selectTeam = (t?: TeamRoster) => {
    setTeamId(t?.id);
    setAtt(t?.lines.find((l) => l.kind === 'att')?.id);
    setDef(t?.lines.find((l) => l.kind === 'def')?.id);
    setSpecial(undefined);
  };

  useEffect(() => {
    if (!open) return;
    listTeams().then((t) => {
      setTeams(t);
      selectTeam(t[0]);
    });
  }, [open]);

  const team = teams?.find((t) => t.id === teamId);
  const pick = (kind: Line['kind']) => team?.lines.filter((l) => l.kind === kind) ?? [];

  const apply = () => {
    if (!team) return;
    const byId = new Map(team.players.map((p) => [p.id, p]));
    // Seulement les cases du format actuel, et seulement des joueurs qui existent encore.
    const known = (id: string | null): id is string => !!id && byId.has(id);
    const lineOf = (lineId?: string) => team.lines.find((l) => l.id === lineId);
    const ids = (lineId?: string) => {
      const line = lineOf(lineId);
      return line ? visibleSlots(line, team.format).filter(known) : [];
    };
    let fwd: string[] = [];
    let dmen: string[] = [];
    const line = special ? lineOf(special) : undefined;
    if (line) {
      // Unité spéciale : on suit le poste de la case (D ou non), pas la position du joueur (souvent « ? »).
      const roles = slotRoles(line.kind, team.format);
      visibleSlots(line, team.format).forEach((id, i) => {
        if (known(id)) (roles[i] === 'D' ? dmen : fwd).push(id);
      });
    } else {
      fwd = ids(att);
      dmen = ids(def);
    }
    const goalie = team.lines.find((l) => l.kind === 'g' && known(l.slots[0]))?.slots[0] ?? team.players.find((p) => p.position === 'G' && team.present.includes(p.id))?.id;
    useEditor.getState().update((d) => {
      const home = d.pieces.filter((p) => p.team === 'home' && p.kind === 'player');
      const queueF = [...fwd];
      const queueD = [...dmen];
      const assign = (piece: Piece, id: string | null | undefined) => {
        const tp = id ? byId.get(id) : undefined;
        if (!tp) return;
        piece.name = tp.name;
        // Sans numéro, le jeton affiche son poste plutôt que le numéro d'un autre joueur.
        piece.number = tp.number;
        piece.star = tp.star;
      };
      for (const p of home) {
        if (p.role === 'G') assign(p, goalie);
        else if (p.role === 'D') assign(p, queueD.shift() ?? queueF.shift());
      }
      for (const p of home) {
        if (p.role !== 'G' && p.role !== 'D') assign(p, queueF.shift() ?? queueD.shift());
      }
    });
    toast('Les jetons portent maintenant les noms de ta ligne', 'success');
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="display">Prendre une ligne</h3>
      <p className="sub">Les jetons de ton équipe prennent les prénoms et les numéros de la ligne choisie.</p>
      {teams && teams.length === 0 && (
        <div className="empty">
          Aucune équipe pour l’instant.
          <div style={{ marginTop: 10 }}>
            <button
              className="btn small"
              onClick={async () => {
                await flushSave();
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
          {teams!.length > 1 && (
            <div className="filters">
              {teams!.map((t) => (
                <button key={t.id} className={'chip' + (t.id === team.id ? ' on' : '')} onClick={() => selectTeam(t)}>
                  {t.name}
                </button>
              ))}
            </div>
          )}
          {team.lines.length === 0 && <div className="empty">Cette équipe n’a pas encore de lignes. Fais-les dans « Mon équipe ».</div>}
          {pick('att').length > 0 && (
            <Choice label="Attaque" lines={pick('att')} value={special ? undefined : att} onChange={(v) => (setAtt(v), setSpecial(undefined))} team={team} />
          )}
          {pick('def').length > 0 && (
            <Choice label="Défense" lines={pick('def')} value={special ? undefined : def} onChange={(v) => (setDef(v), setSpecial(undefined))} team={team} />
          )}
          {[...pick('pp'), ...pick('pk')].length > 0 && <Choice label="Ou une unité spéciale" lines={[...pick('pp'), ...pick('pk')]} value={special} onChange={setSpecial} team={team} />}
          <div className="row end" style={{ marginTop: 8 }}>
            <button className="btn ghost" onClick={onClose}>
              Annuler
            </button>
            <button className="btn primary" onClick={apply} disabled={!team.lines.length}>
              Appliquer
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

function Choice({ label, lines, value, onChange, team }: { label: string; lines: Line[]; value?: string; onChange: (v: string) => void; team: TeamRoster }) {
  const byId = new Map(team.players.map((p) => [p.id, p]));
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="pieces-list">
        {lines.map((l) => (
          <button key={l.id} className={'btn' + (value === l.id ? ' primary' : '')} style={{ justifyContent: 'flex-start', whiteSpace: 'normal', textAlign: 'left' }} onClick={() => onChange(l.id)}>
            {LINE_KIND_EMOJI[l.kind]} <strong>{l.name}</strong>
            <span style={{ opacity: 0.8, fontWeight: 600 }}>
              {visibleSlots(l, team.format)
                .map((id) => (id ? byId.get(id) : undefined))
                .filter(Boolean)
                .map((p) => `${p!.number ?? ''} ${p!.name}`.trim())
                .join(' · ') || '—'}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
