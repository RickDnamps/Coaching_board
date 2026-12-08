import { forwardRef } from 'react';
import { Circle, Group, Label, Line, Tag, Text } from 'react-konva';
import type Konva from 'konva';
import type { Piece } from '../model/types';
import { shade, textOn } from '../state/settings';
import { contrast } from '../team/colors';

interface TokenProps {
  piece: Piece;
  color: string;
  /** Couleur de contour de l'équipe (sinon : blanc ou foncé selon le fond). */
  accent?: string;
  R: number;
  /** Rotation à appliquer au texte pour qu'il reste droit (surface pivotée). */
  textRotation: number;
  showName: boolean;
  ghost?: boolean;
  selected?: boolean;
  x?: number;
  y?: number;
  /** Référence vers le petit triangle d'orientation. */
  wedgeRef?: React.Ref<Konva.Group>;
}

/** Manche puis palette : vers l'avant, du côté du lancer (s = -1 gauche, +1 droite, y vers le bas). */
function stickPoints(R: number, s: number) {
  return [R * 0.7, s * R * 0.7, R * 1.75, s * R * 1.3, R * 2.15, s * R * 1.05];
}

export const Token = forwardRef<Konva.Group, TokenProps>(function Token(
  { piece, color, accent, R, textRotation, showName, ghost, selected, x, y, wedgeRef },
  ref,
) {
  if (piece.kind === 'cone') {
    return (
      <Group ref={ref} x={x} y={y} opacity={ghost ? 0.45 : 1} listening={false}>
        <Circle radius={R * 0.62} x={R * 0.12} y={R * 0.16} fill="rgba(0,0,0,0.35)" />
        <Line
          points={[0, -R * 0.75, R * 0.6, R * 0.5, -R * 0.6, R * 0.5]}
          closed
          fill="#ff8a1f"
          stroke="#fff"
          strokeWidth={R * 0.08}
          rotation={textRotation}
        />
      </Group>
    );
  }
  // Numéro dans la couleur de contour de l'équipe quand elle se lit bien (ex. Sabres : bleu et or).
  const fg = accent && contrast(accent, color) >= 2.6 ? accent : textOn(color);
  const ring = accent ?? (textOn(color) === '#ffffff' ? 'rgba(255,255,255,0.95)' : 'rgba(15,23,42,0.85)');
  const isGoalie = piece.role === 'G';
  const label = piece.number !== undefined ? String(piece.number) : piece.role ?? '';
  return (
    <Group ref={ref} x={x} y={y} opacity={ghost ? 0.42 : 1} listening={false}>
      {piece.star && !ghost && (
        <Circle
          radius={R * 1.75}
          fillRadialGradientStartPoint={{ x: 0, y: 0 }}
          fillRadialGradientEndPoint={{ x: 0, y: 0 }}
          fillRadialGradientStartRadius={R * 0.9}
          fillRadialGradientEndRadius={R * 1.75}
          fillRadialGradientColorStops={[0, 'rgba(255,210,63,0.75)', 1, 'rgba(255,210,63,0)']}
        />
      )}
      {selected && <Circle radius={R * 1.45} stroke="#ffd23f" strokeWidth={R * 0.16} dash={[R * 0.4, R * 0.25]} />}
      {/* ombre (sans flou : rapide) */}
      {!ghost && <Circle radius={R} x={R * 0.14} y={R * 0.22} fill="rgba(0,0,0,0.38)" />}
      {/* orientation */}
      <Group ref={wedgeRef}>
        <Line points={[R * 1.05, -R * 0.42, R * 1.55, 0, R * 1.05, R * 0.42]} closed fill={ghost ? color : '#ffffff'} opacity={0.9} />
        {/* Bâton du côté où il lance (gaucher : à sa gauche) — tourne avec le joueur. */}
        {piece.shoots && !ghost && (
          <Group>
            <Line
              points={stickPoints(R, piece.shoots === 'G' ? -1 : 1)}
              stroke="rgba(255,255,255,0.85)"
              strokeWidth={R * 0.34}
              lineCap="round"
              lineJoin="round"
            />
            <Line points={stickPoints(R, piece.shoots === 'G' ? -1 : 1)} stroke="#1f2937" strokeWidth={R * 0.17} lineCap="round" lineJoin="round" />
          </Group>
        )}
      </Group>
      <Circle
        radius={R}
        fillRadialGradientStartPoint={{ x: -R * 0.35, y: -R * 0.4 }}
        fillRadialGradientEndPoint={{ x: 0, y: 0 }}
        fillRadialGradientStartRadius={0}
        fillRadialGradientEndRadius={R * 1.1}
        fillRadialGradientColorStops={[0, shade(color, 0.35), 0.7, color, 1, shade(color, -0.25)]}
        stroke={isGoalie ? '#0f172a' : ring}
        strokeWidth={isGoalie ? R * 0.22 : accent ? R * 0.17 : R * 0.12}
        dash={ghost ? [R * 0.35, R * 0.2] : undefined}
      />
      <Group rotation={textRotation}>
        <Text
          text={label}
          fontFamily="Inter Variable, Inter, system-ui, sans-serif"
          fontStyle="800"
          fontSize={label.length > 1 ? R * 0.98 : R * 1.12}
          fill={fg}
          width={R * 2}
          height={R * 2}
          offsetX={R}
          offsetY={R * 0.96}
          align="center"
          verticalAlign="middle"
        />
        {isGoalie && (
          <Group x={R * 0.78} y={-R * 0.78}>
            <Circle radius={R * 0.42} fill="#0f172a" stroke="#fff" strokeWidth={R * 0.07} />
            <Text text="G" fontStyle="800" fontSize={R * 0.5} fill="#fff" width={R} height={R} offsetX={R / 2} offsetY={R / 2 - R * 0.02} align="center" verticalAlign="middle" />
          </Group>
        )}
        {piece.star && !ghost && (
          <Text text="★" fontSize={R * 0.9} fill="#ffd23f" x={-R * 1.35} y={-R * 1.45} shadowColor="#000" shadowBlur={2} shadowOpacity={0.6} />
        )}
        {showName && piece.name && !ghost && (
          <Label y={R * 1.3} x={0}>
            <Tag fill="rgba(8,12,24,0.78)" cornerRadius={R * 0.3} pointerDirection="up" pointerWidth={R * 0.5} pointerHeight={R * 0.25} />
            <Text text={piece.name} fontFamily="Inter Variable, Inter, sans-serif" fontStyle="700" fontSize={R * 0.62} fill="#fff" padding={R * 0.2} />
          </Label>
        )}
      </Group>
    </Group>
  );
});

export const Ball = forwardRef<Konva.Group, { r: number; glowRef?: React.Ref<Konva.Circle> }>(function Ball({ r, glowRef }, ref) {
  return (
    <Group ref={ref} listening={false}>
      <Circle
        ref={glowRef}
        radius={r * 2.6}
        opacity={0}
        fillRadialGradientStartPoint={{ x: 0, y: 0 }}
        fillRadialGradientEndPoint={{ x: 0, y: 0 }}
        fillRadialGradientStartRadius={r * 0.8}
        fillRadialGradientEndRadius={r * 2.6}
        fillRadialGradientColorStops={[0, 'rgba(255,170,60,0.85)', 1, 'rgba(255,170,60,0)']}
      />
      <Circle radius={r} x={r * 0.25} y={r * 0.35} fill="rgba(0,0,0,0.4)" />
      <Circle
        radius={r}
        fillRadialGradientStartPoint={{ x: -r * 0.35, y: -r * 0.35 }}
        fillRadialGradientEndPoint={{ x: 0, y: 0 }}
        fillRadialGradientStartRadius={0}
        fillRadialGradientEndRadius={r * 1.1}
        fillRadialGradientColorStops={[0, '#ffd08a', 0.55, '#ff8a1f', 1, '#d9620a']}
        stroke="#7a3200"
        strokeWidth={r * 0.12}
      />
    </Group>
  );
});
