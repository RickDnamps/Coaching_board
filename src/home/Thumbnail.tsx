// Aperçu SVG léger d'un jeu (cartes de la bibliothèque et de « Mes jeux »).
import { memo, useMemo } from 'react';
import type { Play } from '../model/types';
import { goalLineHalfSpan, rinkGeom, rinkOutlinePath } from '../model/rink';
import { compileVariant } from '../model/timeline';
import { arrowShape } from '../board/arrows';
import { shade, textOn, useSettings } from '../state/settings';
import { contrast } from '../team/colors';

export const Thumbnail = memo(function Thumbnail({ play, variantIndex = 0 }: { play: Play; variantIndex?: number }) {
  const settings = useSettings();
  const data = useMemo(() => {
    const v = play.variants[variantIndex] ?? play.variants[0];
    const cv = compileVariant(play, v);
    const g = rinkGeom(cv.dims.L, cv.dims.W, play.rink.crease);
    return { cv, g };
  }, [play, variantIndex]);
  const { cv, g } = data;
  const { L, W } = cv.dims;
  let x0 = -2.5;
  let x1 = L + 2.5;
  if (play.view === 'left') x1 = L / 2 + 10;
  if (play.view === 'right') x0 = L / 2 - 10;
  const color = (team?: string) => (team === 'away' ? settings.awayColor : settings.homeColor);
  const R = 3.2 * (play.view === 'full' ? 1 : 0.8);
  const span = goalLineHalfSpan(g);
  const clipId = 'rk' + play.id;

  return (
    <svg viewBox={`${x0} -2.5 ${x1 - x0} ${W + 5}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <clipPath id={clipId}>
          <path d={rinkOutlinePath(g)} />
        </clipPath>
        <radialGradient id={clipId + 'l'} cx="50%" cy="50%" r="60%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="1" stopColor="#000" stopOpacity="0.25" />
        </radialGradient>
      </defs>
      <path d={rinkOutlinePath(g, -1.4)} fill="#dfe6ef" />
      <path d={rinkOutlinePath(g)} fill={settings.floorColor} />
      <g clipPath={`url(#${clipId})`}>
        <rect x={0} y={0} width={L} height={W} fill={`url(#${clipId}l)`} />
        {settings.rinkStyle === 'hbll' && g.blueLines.map((x) => <rect key={'b' + x} x={x - 0.6} y={0} width={1.2} height={W} fill="#f5c518" />)}
        <rect x={L / 2 - 0.5} y={0} width={1} height={W} fill="#e3343f" />
        <circle cx={L / 2} cy={W / 2} r={settings.rinkStyle === 'hbll' ? g.centerCircleR + 1.5 : g.centerCircleR} fill="none" stroke={settings.rinkStyle === 'hbll' ? '#f5c518' : '#e3343f'} strokeWidth={settings.rinkStyle === 'hbll' ? 1 : 0.5} />
        {[g.goalLineX, L - g.goalLineX].map((x) => (
          <line key={x} x1={x} x2={x} y1={W / 2 - span} y2={W / 2 + span} stroke="#e3343f" strokeWidth={0.4} />
        ))}
        {[g.goalLineX, L - g.goalLineX - g.creaseDepth].map((x) => (
          <rect key={x} x={x} y={W / 2 - g.creaseHalfW} width={g.creaseDepth} height={2 * g.creaseHalfW} fill="rgba(120,200,255,0.55)" stroke="#fff" strokeWidth={0.3} />
        ))}
      </g>
      {[-1, 1].map((side) => {
        const gx = side < 0 ? g.goalLineX : L - g.goalLineX;
        return <rect key={side} x={side < 0 ? gx - g.netD : gx} y={W / 2 - g.netW / 2} width={g.netD} height={g.netW} fill="rgba(255,255,255,0.3)" stroke="#e3343f" strokeWidth={0.45} rx={1} />;
      })}
      {cv.steps.map((s, si) => {
        const op = 0.45 + (0.55 * (si + 1)) / cv.steps.length;
        return (
          <g key={si} opacity={op}>
            {s.moves.map((m) => {
              const piece = play.pieces.find((p) => p.id === m.pieceId);
              const shape = arrowShape(m.track.pts, m.carrying ? 'carry' : m.action.style === 'backward' ? 'backward' : 'skate', { stop: m.action.stop, scale: 1.1 });
              const c = shade(color(piece?.team), 0.25);
              return (
                <g key={m.action.id}>
                  {shape.lines.map((l, i) => (
                    <polyline key={i} points={l.points.join(' ')} fill="none" stroke={c} strokeWidth={0.75} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={l.dash?.join(' ')} />
                  ))}
                  {shape.head && <polygon points={shape.head.join(' ')} fill={c} />}
                  {shape.bar && <polyline points={shape.bar.join(' ')} stroke={c} strokeWidth={1.1} />}
                </g>
              );
            })}
            {s.ballFrom && s.ballTo && (
              <g>
                {(() => {
                  const shape = arrowShape([s.ballFrom, s.ballTo], s.ballAction?.type === 'shot' ? 'shot' : 'pass', { scale: 1.1 });
                  return (
                    <>
                      {shape.lines.map((l, i) => (
                        <polyline key={i} points={l.points.join(' ')} fill="none" stroke="#fff6c2" strokeWidth={0.7} strokeDasharray={l.dash?.join(' ')} />
                      ))}
                      {shape.head && <polygon points={shape.head.join(' ')} fill="#fff6c2" />}
                    </>
                  );
                })()}
              </g>
            )}
          </g>
        );
      })}
      {play.pieces.map((p) => {
        const pos = cv.initial[p.id];
        if (!pos) return null;
        if (p.kind === 'cone') return <polygon key={p.id} points={`${pos.x},${pos.y - 2} ${pos.x + 1.6},${pos.y + 1.4} ${pos.x - 1.6},${pos.y + 1.4}`} fill="#ff8a1f" />;
        const c = color(p.team);
        const acc = (p.team === 'away' ? settings.awayAccent : settings.homeAccent) || undefined;
        return (
          <g key={p.id}>
            <circle cx={pos.x + 0.4} cy={pos.y + 0.6} r={R} fill="rgba(0,0,0,0.35)" />
            <circle cx={pos.x} cy={pos.y} r={R} fill={c} stroke={p.role === 'G' ? '#0f172a' : acc ?? '#fff'} strokeWidth={p.role === 'G' ? 0.8 : acc ? 0.7 : 0.45} />
            <text x={pos.x} y={pos.y + R * 0.38} textAnchor="middle" fontSize={R * 1.05} fontWeight={800} fill={acc && contrast(acc, c) >= 2.6 ? acc : textOn(c)} fontFamily="Inter Variable, Inter, sans-serif">
              {p.number}
            </text>
          </g>
        );
      })}
      <circle cx={cv.initialBall.x} cy={cv.initialBall.y} r={1.1} fill="#ff8a1f" stroke="#7a3200" strokeWidth={0.2} />
    </svg>
  );
});
