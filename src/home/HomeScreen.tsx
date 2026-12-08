import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Plus, Settings2, Sparkles, Users } from 'lucide-react';
import { LIBRARY } from '../library';
import { CATEGORY_EMOJI, CATEGORY_LABEL } from '../library/meta';
import { Thumbnail } from './Thumbnail';
import type { Category, Format, Play } from '../model/types';
import { FORMAT_LABEL, newPlay } from '../model/factory';
import { listPlays, savePlay } from '../state/db';
import { useEditor } from '../state/editor';
import { useNav } from '../state/nav';
import { useSettings } from '../state/settings';
import { Sheet, Switch } from '../ui/common';
import { Board } from '../board/Board';
import { Clock } from '../state/clock';
import { compileVariant } from '../model/timeline';
import { SettingsSheet } from './SettingsSheet';
import { Logo } from '../ui/Logo';
import { useHomeFilters } from '../state/homeFilters';
import { activeLineup, personalize, useLineup, withMyPlayers } from '../team/lineup';
import { LineupChip, LineupSheet } from '../team/LineupSheet';

export function HomeScreen({ initialTab }: { initialTab?: 'library' | 'mine' }) {
  const filters = useHomeFilters();
  const tab = filters.tab;
  const setTab = (t: 'library' | 'mine') => filters.set({ tab: t, scroll: 0 });
  useEffect(() => {
    if (initialTab) useHomeFilters.getState().set({ tab: initialTab });
  }, [initialTab]);
  const [mine, setMine] = useState<Play[] | null>(null);
  const format = filters.format;
  const cat = filters.cat;
  const setFormat = (f: Format | 'all') => filters.set({ format: f });
  const setCat = (c: Category | 'all') => filters.set({ cat: c });
  // Revenir à la même place dans la liste après avoir ouvert un jeu.
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTop = useHomeFilters.getState().scroll;
    return () => useHomeFilters.getState().set({ scroll: el.scrollTop });
  }, []);
  const [newOpen, setNewOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const go = useNav((s) => s.go);

  const reload = () => listPlays().then(setMine).catch(() => setMine([]));
  useEffect(() => {
    reload();
  }, []);

  const lineup = useLineup();
  const lu = activeLineup(lineup);
  const [lineupOpen, setLineupOpen] = useState(false);
  useEffect(() => {
    useLineup.getState().reload();
  }, []);

  const openPlay = (play: Play, edit = false) => {
    // Les jeux de la bibliothèque s'ouvrent « avec mes joueurs » (numéros, prénoms, légendes).
    useEditor.getState().open(personalize(play, activeLineup(useLineup.getState())), { edit });
    go({ name: 'editor' });
  };

  const lib = useMemo(
    () => LIBRARY.filter((p) => (format === 'all' || p.format === format) && (cat === 'all' || p.category === cat)),
    [format, cat],
  );
  const cats = useMemo(() => Array.from(new Set(LIBRARY.map((p) => p.category))), []);

  return (
    <div className="home screen-enter" ref={scroller}>
      <header className="home-head">
        <Logo size={52} />
        <div className="brand" style={{ flex: 1, minWidth: 0 }}>
          <h1 className="display">Coaching Board</h1>
          <p>Tableau tactique de dek hockey</p>
        </div>
        <button className="btn" onClick={() => go({ name: 'team' })} aria-label="Mon équipe">
          <Users size={20} /> <span className="hide-phone">Mon équipe</span>
        </button>
        <button className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label="Réglages">
          <Settings2 size={24} />
        </button>
      </header>

      <Hero onNew={() => setNewOpen(true)} onLibrary={() => setTab('library')} onOpen={openPlay} />

      <div className="section-head">
        <div className="tabs">
          <button className={tab === 'library' ? 'on' : ''} onClick={() => setTab('library')}>
            Bibliothèque <span style={{ opacity: 0.6 }}>{LIBRARY.length}</span>
          </button>
          <button className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>
            Mes jeux <span style={{ opacity: 0.6 }}>{mine?.length ?? ''}</span>
          </button>
        </div>
      </div>

      {tab === 'library' && (
        <>
          <div className="filters">
            <LineupChip onClick={() => setLineupOpen(true)} />
          </div>
          <div className="filters">
            {(['all', '3c3', '4c4', '5c5'] as const).map((f) => (
              <button key={f} className={'chip' + (format === f ? ' on' : '')} onClick={() => setFormat(f)}>
                {f === 'all' ? 'Tous les formats' : FORMAT_LABEL[f]}
              </button>
            ))}
          </div>
          <div className="filters">
            <button className={'chip' + (cat === 'all' ? ' on' : '')} onClick={() => setCat('all')}>
              Toutes
            </button>
            {cats.map((c) => (
              <button key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>
                {CATEGORY_EMOJI[c]} {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
          {lib.length === 0 ? (
            <div className="empty">Aucun jeu pour ce filtre.</div>
          ) : (
            <div className="grid">
              {lib.map((p) => (
                <PlayCard key={p.id} play={lu ? personalize(p, lu) : p} onOpen={() => openPlay(p)} />
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'mine' &&
        (mine && mine.length === 0 ? (
          <div className="empty">
            <Sparkles size={34} style={{ color: 'var(--accent)' }} />
            <p style={{ fontWeight: 800, color: 'var(--text)', fontSize: 18, margin: '10px 0 4px' }}>Aucun jeu pour l’instant</p>
            <p style={{ margin: '0 0 16px' }}>Crée ton premier jeu, ou ouvre un jeu de la bibliothèque et modifie-le : il sera copié ici.</p>
            <button className="btn primary" onClick={() => setNewOpen(true)}>
              <Plus size={20} /> Nouveau jeu
            </button>
          </div>
        ) : (
          <div className="grid">
            {(mine ?? []).map((p) => (
              <PlayCard key={p.id} play={p} onOpen={() => openPlay(p)} mine />
            ))}
          </div>
        ))}

      <button className="btn primary fab" onClick={() => setNewOpen(true)}>
        <Plus size={24} /> Nouveau jeu
      </button>

      <NewPlaySheet
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreate={async (p) => {
          await savePlay(p);
          setNewOpen(false);
          openPlay(p, true);
        }}
      />
      <LineupSheet open={lineupOpen} onClose={() => setLineupOpen(false)} />
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} onRestored={reload} />
    </div>
  );
}

function PlayCard({ play, onOpen, mine }: { play: Play; onOpen: () => void; mine?: boolean }) {
  const bad = play.variants.filter((v) => v.verdict === 'bad').length;
  return (
    <button className="card" onClick={onOpen}>
      <div className="thumb">
        <Thumbnail play={play} />
      </div>
      <div className="body">
        <h4>{play.title}</h4>
        {play.description && <p className="desc">{play.description}</p>}
        <div className="meta">
          <span className="badge">{play.format.replace('c', ' c ')}</span>
          <span className="badge">
            {CATEGORY_EMOJI[play.category]} {CATEGORY_LABEL[play.category]}
          </span>
          {bad > 0 && <span className="badge bad">✗ {bad} pas bon</span>}
          {play.leagueDependent && <span className="badge dek">Selon la ligue</span>}
          {mine && <span className="badge">{new Date(play.updatedAt).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' })}</span>}
        </div>
      </div>
    </button>
  );
}

function Hero({ onNew, onLibrary, onOpen }: { onNew: () => void; onLibrary: () => void; onOpen: (p: Play) => void }) {
  const lineup = useLineup();
  // Le jeu d'origine est ouvert (openPlay le personnalise) : seul l'aperçu est personnalisé ici.
  const base = LIBRARY.find((x) => x.libraryId === 'redonne-3c3') ?? LIBRARY[0];
  const demo = useMemo(() => (base ? personalize(base, activeLineup(lineup)) : base), [base, lineup]);
  const speed = useSettings((s) => s.speed);
  const cv = useMemo(() => (demo ? compileVariant(demo, demo.variants[0], speed) : null), [demo, speed]);
  const clock = useMemo(() => new Clock(), []);
  useEffect(() => {
    if (!cv) return;
    clock.end = cv.total;
    let timer: ReturnType<typeof setTimeout>;
    const loop = () => {
      timer = setTimeout(() => clock.play(0), 1300);
    };
    const off = clock.onEnd(loop);
    timer = setTimeout(() => clock.play(0), 700);
    return () => {
      off();
      clearTimeout(timer);
      clock.pause();
    };
  }, [clock, cv]);

  return (
    <section className="hero">
      <div>
        <h2 className="display">
          Dessine. Anime.
          <br />
          <em>Explique.</em>
        </h2>
        <p>Montre à tes joueurs quoi faire, et quoi ne pas faire, avec des jeux animés sur une vraie surface de dek. Fonctionne sans internet.</p>
        <div className="hero-actions">
          <button className="btn primary" onClick={onNew}>
            <Plus size={20} /> Nouveau jeu
          </button>
          <button className="btn" onClick={() => (base ? onOpen(base) : onLibrary())}>
            ▶ Voir l’exemple
          </button>
        </div>
      </div>
      <div className="hero-art">
        {demo && cv && <Board play={demo} variant={demo.variants[0]} cv={cv} step={-1} clock={clock} live forceRotated={false} forceView="full" />}
      </div>
    </section>
  );
}

function NewPlaySheet({ open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate: (p: Play) => void }) {
  const s = useSettings();
  const [title, setTitle] = useState('');
  const [format, setFormat] = useState<Format>(s.lastFormat);
  const [goalies, setGoalies] = useState(s.lastGoalies);
  const lu = activeLineup(useLineup());
  useEffect(() => {
    if (open) {
      setTitle('');
      // Avec mes joueurs : le format de mon équipe par défaut.
      const team = activeLineup(useLineup.getState())?.team;
      setFormat(team?.format ?? useSettings.getState().lastFormat);
      setGoalies(useSettings.getState().lastGoalies);
    }
  }, [open]);
  return (
    <Sheet open={open} onClose={onClose}>
      <h3 className="display">Nouveau jeu</h3>
      <p className="sub">
        Choisis le format : les joueurs se placent tout seuls.
        {lu ? ` Ton équipe joue avec ${lu.team.name} : ta ligne choisie, avec les vrais numéros et prénoms.` : ''}
      </p>
      <div className="field">
        <label>Nom du jeu</label>
        <input className="text-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ex. Sortie de zone du samedi" />
      </div>
      <div className="field">
        <span className="label">Format</span>
        <div className="seg">
          {(['3c3', '4c4', '5c5'] as const).map((f) => (
            <button key={f} className={format === f ? 'on' : ''} onClick={() => setFormat(f)}>
              <span className="display" style={{ fontSize: 26 }}>
                {f.replace('c', ' c ')}
              </span>
              <small>{FORMAT_LABEL[f]}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="toggle" style={{ marginBottom: 18 }}>
        Avec gardiens de but
        <Switch on={goalies} onChange={setGoalies} />
      </div>
      <div className="row end">
        <button className="btn ghost" onClick={onClose}>
          Annuler
        </button>
        <button
          className="btn primary"
          onClick={() => {
            useSettings.getState().set({ lastFormat: format, lastGoalies: goalies });
            onCreate(withMyPlayers(newPlay({ title: title.trim() || 'Nouveau jeu', format, goalies, crease: useSettings.getState().crease }), activeLineup(useLineup.getState())));
          }}
        >
          Créer le jeu
        </button>
      </div>
    </Sheet>
  );
}
