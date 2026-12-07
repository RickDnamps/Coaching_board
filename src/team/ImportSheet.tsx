// Assistant « Importer mon équipe depuis Carte Dek » (internet requis, une seule fois).
import { useEffect, useState } from 'react';
import { ChevronLeft, Loader2, Wifi } from 'lucide-react';
import { Sheet } from '../ui/common';
import { carteDek, guessFormat, shortName, type Category, type League, type Menus, type Season, type StandingsRow } from './cartedek';
import type { TeamPlayer, TeamRoster } from './types';
import type { Format } from '../model/types';
import { uid } from '../model/factory';

type Step = 'league' | 'season' | 'category' | 'division' | 'team' | 'loading';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Équipe existante à actualiser (même source) : on garde postes, étoiles et lignes. */
  existing?: TeamRoster;
  onDone: (team: TeamRoster) => void;
}

export function ImportSheet({ open, onClose, existing, onDone }: Props) {
  const [step, setStep] = useState<Step>('league');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [league, setLeague] = useState<League | null>(null);
  const [menus, setMenus] = useState<Menus | null>(null);
  const [season, setSeason] = useState<Season | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [divisionName, setDivisionName] = useState('');
  const [teams, setTeams] = useState<StandingsRow[]>([]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message || 'Erreur');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setStep('league');
    setError(null);
    if (existing?.source) {
      // Actualisation directe
      const ref = JSON.parse(existing.source.ref) as { leagueId: number; seasonId: number; categoryId: number; teamCode: string; teamName: string };
      setStep('loading');
      run(async () => {
        await importRoster(ref, existing.source!.label, existing.format);
      });
      return;
    }
    run(async () => setLeagues(await carteDek.leagues()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const importRoster = async (
    ref: { leagueId: number; seasonId: number; categoryId: number; teamCode: string; teamName: string },
    label: string,
    format: Format,
  ) => {
    const players = await carteDek.roster(ref);
    if (!players.length) throw new Error('Aucun joueur trouvé pour cette équipe.');
    const old = new Map((existing?.players ?? []).map((p) => [p.externalId, p]));
    const list: TeamPlayer[] = players.map((p) => {
      const prev = old.get(p.playerId);
      return {
        id: prev?.id ?? uid('tp'),
        externalId: p.playerId,
        name: shortName(p.fullName),
        number: p.number ? Number(p.number) || undefined : prev?.number,
        position: prev?.position ?? (p.kind === 'goalie' ? 'G' : '?'),
        star: prev?.star,
      };
    });
    // On garde aussi les joueurs ajoutés à la main.
    const manual = (existing?.players ?? []).filter((p) => !p.externalId);
    const all = [...list, ...manual];
    const team: TeamRoster = {
      id: existing?.id ?? uid('t'),
      name: existing?.name ?? ref.teamName,
      format,
      players: all,
      present: existing ? existing.present.filter((id) => all.some((p) => p.id === id)) : all.map((p) => p.id),
      lines: existing?.lines ?? [],
      source: { kind: 'cartedek', label, ref: JSON.stringify(ref), importedAt: Date.now() },
      updatedAt: Date.now(),
    };
    onDone(team);
  };

  const back = () => {
    setError(null);
    if (step === 'season') setStep('league');
    else if (step === 'category') setStep('season');
    else if (step === 'division') setStep('category');
    else if (step === 'team') setStep(category?.divisions.length ? 'division' : 'category');
  };

  const seasons = (menus?.seasons ?? []).slice().sort((a, b) => b.id - a.id);
  const cats = menus && season ? menus.categories.filter((c) => c.seasonIds.includes(season.id)) : [];

  const pickCategory = (c: Category) => {
    setCategory(c);
    if (c.divisions.length) setStep('division');
    else loadTeams(c.id, c.name);
  };
  const loadTeams = (catId: number, divName: string) => {
    setCategoryId(catId);
    setDivisionName(divName);
    run(async () => {
      const q = { leagueId: league!.id, seasonId: season!.id, categoryId: catId };
      let rows = await carteDek.standings(q).catch(() => [] as StandingsRow[]);
      if (!rows.length) rows = (await carteDek.teams(q)).map((code, i) => ({ rank: i + 1, teamCode: code, name: code }));
      setTeams(rows.filter((r) => r.teamCode));
      setStep('team');
    });
  };

  return (
    <Sheet open={open} onClose={onClose} wide>
      <div className="row" style={{ marginBottom: 6 }}>
        {step !== 'league' && step !== 'loading' && (
          <button className="icon-btn" onClick={back} aria-label="Retour">
            <ChevronLeft size={24} />
          </button>
        )}
        <h3 className="display" style={{ margin: 0 }}>
          {existing?.source ? 'Actualiser l’équipe' : 'Importer depuis Carte Dek'}
        </h3>
      </div>
      <p className="sub">
        <Wifi size={14} style={{ verticalAlign: -2 }} /> Internet requis pour l’import. Ensuite, tout reste sur l’appareil, même sans wifi à l’aréna.
      </p>
      {error && (
        <div className="empty" style={{ marginBottom: 12, color: '#ffb3bd' }}>
          {error}
          <div style={{ marginTop: 10 }}>
            <button className="btn small" onClick={() => (existing?.source ? onClose() : step === 'league' ? run(async () => setLeagues(await carteDek.leagues())) : back())}>
              {existing?.source ? 'Fermer' : 'Réessayer'}
            </button>
          </div>
        </div>
      )}
      {busy && (
        <div className="row" style={{ justifyContent: 'center', padding: 24, color: 'var(--muted)' }}>
          <Loader2 className="spin" size={22} /> Chargement…
        </div>
      )}
      {!busy && !error && (
        <div className="pieces-list">
          {step === 'league' &&
            leagues.map((l) => (
              <ChoiceBtn
                key={l.id}
                label={l.name}
                onClick={() => {
                  setLeague(l);
                  run(async () => {
                    setMenus(await carteDek.menus(l.id));
                    setStep('season');
                  });
                }}
              />
            ))}
          {step === 'season' &&
            seasons.map((s) => (
              <ChoiceBtn
                key={s.id}
                label={s.name}
                onClick={() => {
                  setSeason(s);
                  setStep('category');
                }}
              />
            ))}
          {step === 'category' && (cats.length ? cats.map((c) => <ChoiceBtn key={c.id} label={c.name} onClick={() => pickCategory(c)} />) : <div className="empty">Aucune catégorie pour cette saison.</div>)}
          {step === 'division' && category?.divisions.map((d) => <ChoiceBtn key={d.id} label={d.name} onClick={() => loadTeams(d.id, `${category.name} · ${d.name}`)} />)}
          {step === 'team' &&
            (teams.length ? (
              teams.map((t) => (
                <ChoiceBtn
                  key={t.teamCode!}
                  label={t.name}
                  hint={t.teamCode!}
                  onClick={() => {
                    setStep('loading');
                    const format = guessFormat(season!.name, divisionName) ?? '4c4';
                    run(async () => {
                      await importRoster(
                        { leagueId: league!.id, seasonId: season!.id, categoryId: categoryId!, teamCode: t.teamCode!, teamName: t.name },
                        `${league!.name} · ${divisionName}`,
                        format,
                      );
                    });
                  }}
                />
              ))
            ) : (
              <div className="empty">Aucune équipe trouvée.</div>
            ))}
        </div>
      )}
    </Sheet>
  );
}

function ChoiceBtn({ label, hint, onClick }: { label: string; hint?: string; onClick: () => void }) {
  return (
    <button className="btn" style={{ justifyContent: 'space-between', minHeight: 52, textAlign: 'left', whiteSpace: 'normal' }} onClick={onClick}>
      <span>{label}</span>
      {hint && <span className="badge">{hint}</span>}
    </button>
  );
}
