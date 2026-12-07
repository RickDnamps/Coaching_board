// Côte à côte : la bonne version et une version « Pas bon » jouent en même temps,
// synchronisées étape par étape (chaque étape attend la plus longue des deux).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Pause, Play as PlayIcon, RotateCcw } from 'lucide-react';
import { Board } from '../board/Board';
import { Clock } from '../state/clock';
import { useEditor } from '../state/editor';
import { useNav } from '../state/nav';
import { useSettings } from '../state/settings';
import { compileVariant, type CompiledVariant } from '../model/timeline';
import { pushBack } from '../ui/common';

/** Ligne du temps commune : début et durée de chaque étape synchronisée. */
function syncTimeline(cvs: CompiledVariant[]) {
  const n = Math.max(...cvs.map((c) => c.steps.length));
  const starts: number[] = [];
  const durs: number[] = [];
  let t = 0;
  for (let i = 0; i < n; i++) {
    const d = Math.max(...cvs.map((c) => c.steps[i]?.duration ?? 0));
    starts.push(t);
    durs.push(d);
    t += d;
  }
  return { starts, durs, total: t };
}

export function CompareScreen() {
  const play = useEditor((s) => s.play)!;
  const speed = useSettings((s) => s.speed);
  const go = useNav((s) => s.go);
  const good = play.variants.find((v) => v.verdict === 'good') ?? play.variants[0];
  const bads = play.variants.filter((v) => v.id !== good.id);
  const [badId, setBadId] = useState(bads[0]?.id);
  const bad = bads.find((v) => v.id === badId) ?? bads[0];

  const cvGood = useMemo(() => compileVariant(play, good, speed), [play, good, speed]);
  const cvBad = useMemo(() => (bad ? compileVariant(play, bad, speed) : null), [play, bad, speed]);
  const sync = useMemo(() => syncTimeline(cvBad ? [cvGood, cvBad] : [cvGood]), [cvGood, cvBad]);
  const clock = useMemo(() => new Clock(), []);
  clock.end = sync.total;
  const [playing, setPlaying] = useState(false);
  const [stepIdx, setStepIdx] = useState(-1);

  const mapFor = useCallback(
    (cv: CompiledVariant) => (t: number) => {
      // Temps global → temps propre à la variante.
      for (let i = sync.starts.length - 1; i >= 0; i--) {
        if (t >= sync.starts[i]) {
          const s = cv.steps[i];
          if (!s) return cv.total;
          return s.start + Math.min(t - sync.starts[i], s.duration - 1e-3);
        }
      }
      return 0;
    },
    [sync],
  );
  const mapGood = useMemo(() => mapFor(cvGood), [mapFor, cvGood]);
  const mapBad = useMemo(() => (cvBad ? mapFor(cvBad) : undefined), [mapFor, cvBad]);

  useEffect(() => {
    const off1 = clock.onEnd(() => setPlaying(false));
    const off2 = clock.subscribe((t) => {
      let idx = -1;
      sync.starts.forEach((s, i) => {
        if (t >= s) idx = i;
      });
      setStepIdx(t <= 0 ? -1 : idx);
    });
    const timer = setTimeout(() => {
      clock.play(0);
      setPlaying(true);
    }, 500);
    return () => {
      off1();
      off2();
      clearTimeout(timer);
      clock.pause();
    };
  }, [clock, sync]);

  const back = useCallback(() => {
    clock.pause();
    go({ name: 'editor' });
  }, [clock, go]);
  useEffect(() => pushBack(back), [back]);

  const toggle = () => {
    if (playing) {
      clock.pause();
      setPlaying(false);
    } else {
      clock.play();
      setPlaying(true);
    }
  };

  const capGood = stepIdx >= 0 ? good.steps[stepIdx]?.caption : good.initial.caption;
  const capBad = bad ? (stepIdx >= 0 ? bad.steps[stepIdx]?.caption : bad.initial.caption) : undefined;

  return (
    <div className="compare screen-enter">
      <div className="ed-top">
        <button className="icon-btn" onClick={back} aria-label="Retour">
          <ArrowLeft size={24} />
        </button>
        <div className="ed-title">
          <strong style={{ fontSize: 18, padding: '0 4px' }}>{play.title}</strong>
          <small>Côte à côte : bon jeu contre pas bon</small>
        </div>
        {bads.length > 1 && (
          <div className="variants">
            {bads.map((v) => (
              <button key={v.id} className={`vtab bad${v.id === bad?.id ? ' on' : ''}`} onClick={() => setBadId(v.id)}>
                ✗ {v.name}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="compare-boards">
        <Pane verdict="good" title="Bon" note={good.note} caption={capGood}>
          <Board play={play} variant={good} cv={cvGood} step={-1} clock={clock} live timeMap={mapGood} />
        </Pane>
        {bad && cvBad && (
          <Pane verdict="bad" title="Pas bon" note={bad.note} caption={capBad}>
            <Board play={play} variant={bad} cv={cvBad} step={-1} clock={clock} live timeMap={mapBad} />
          </Pane>
        )}
      </div>
      <div style={{ padding: '10px 10px 12px', display: 'flex', justifyContent: 'center', gap: 12, alignItems: 'center' }}>
        <button className="icon-btn" onClick={() => clock.seek(0)} aria-label="Recommencer">
          <RotateCcw size={22} />
        </button>
        <button className="play-btn" onClick={toggle} aria-label={playing ? 'Pause' : 'Lecture'}>
          {playing ? <Pause size={26} fill="currentColor" /> : <PlayIcon size={26} fill="currentColor" style={{ marginLeft: 3 }} />}
        </button>
        <span className="badge" style={{ height: 32, fontSize: 14 }}>
          {stepIdx < 0 ? 'Départ' : `Étape ${stepIdx + 1} / ${sync.starts.length}`}
        </span>
      </div>
    </div>
  );
}

function Pane({ verdict, title, note, caption, children }: { verdict: 'good' | 'bad'; title: string; note?: string; caption?: string; children: React.ReactNode }) {
  return (
    <div className={'cmp-pane ' + verdict}>
      <div className="cmp-head">
        <span className="display verdict" style={{ color: verdict === 'good' ? 'var(--green)' : 'var(--red)' }}>
          {verdict === 'good' ? '✓' : '✗'} {title}
        </span>
        {note && <span className="note">{note}</span>}
      </div>
      <div className="cmp-board">{children}</div>
      <div className="cmp-caption" key={caption ?? ''}>
        {caption ?? ''}
      </div>
    </div>
  );
}
