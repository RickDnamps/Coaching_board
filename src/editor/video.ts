// Export vidéo MP4 du jeu animé, image par image (WebCodecs via mediabunny).
// Déterministe : chaque image est rendue au temps exact, sans saccade, même sur un appareil lent.
import type Konva from 'konva';
import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH, canEncodeVideo } from 'mediabunny';
import type { Clock } from '../state/clock';

const FPS = 30;

export interface VideoOverlay {
  title: string;
  captionAt?: (t: number) => string | undefined;
}

export async function exportVideo(
  stage: Konva.Stage,
  clock: Clock,
  total: number,
  onProgress: (p: number) => void,
  overlay?: VideoOverlay,
): Promise<Blob> {
  if (typeof VideoEncoder === 'undefined' || !(await canEncodeVideo('avc'))) throw new Error('H.264 indisponible');

  const ratio = Math.min(2, Math.max(1, 1280 / stage.width()));
  const w = Math.floor((stage.width() * ratio) / 2) * 2;
  const h = Math.floor((stage.height() * ratio) / 2) * 2;
  // Bande sous la surface pour le titre et les sous-titres : ils ne cachent jamais les joueurs.
  const band = overlay ? Math.round(Math.max(64, h * 0.13) / 2) * 2 : 0;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h + band;
  const ctx = canvas.getContext('2d')!;

  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const source = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
  output.addVideoTrack(source, { frameRate: FPS });
  await output.start();

  const hold = 0.8; // image figée au début et à la fin
  const frames = Math.ceil((total + hold * 2) * FPS);
  // Les effets (traînées, lueur de la balle, « BUT! ») suivent l'horloge comme en lecture.
  clock.exporting = true;
  try {
    for (let i = 0; i < frames; i++) {
      const t = Math.max(0, Math.min(total, i / FPS - hold));
      clock.seek(t);
      // Laisse React mettre à jour les flèches de l'étape en cours.
      await new Promise((r) => setTimeout(r, 0));
      ctx.fillStyle = '#060a13';
      ctx.fillRect(0, 0, w, h + band);
      for (const layer of stage.getLayers()) {
        layer.draw();
        ctx.drawImage(layer.getCanvas()._canvas, 0, 0, w, h);
      }
      if (overlay) drawBand(ctx, w, h, band, overlay.title, overlay.captionAt?.(t));
      await source.add(i / FPS, 1 / FPS);
      if (i % 5 === 0) onProgress(i / frames);
    }
  } finally {
    clock.exporting = false;
  }
  await output.finalize();
  onProgress(1);
  const buf = (output.target as BufferTarget).buffer!;
  return new Blob([buf], { type: 'video/mp4' });
}

function drawBand(ctx: CanvasRenderingContext2D, w: number, top: number, band: number, title: string, caption?: string) {
  const s = band / 80;
  ctx.save();
  ctx.fillStyle = '#0d1424';
  ctx.fillRect(0, top, w, band);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, top, w, Math.max(2, 3 * s));
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(17 * s)}px "Inter Variable", Inter, sans-serif`;
  ctx.fillStyle = '#94a0b8';
  ctx.fillText(title, 18 * s, top + 22 * s, w * 0.9);
  ctx.font = `800 ${Math.round(24 * s)}px "Inter Variable", Inter, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  if (caption) ctx.fillText(caption, w / 2, top + 54 * s, w - 36 * s);
  ctx.restore();
}
