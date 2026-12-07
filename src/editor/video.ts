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
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const source = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
  output.addVideoTrack(source, { frameRate: FPS });
  await output.start();

  const hold = 0.8; // image figée au début et à la fin
  const frames = Math.ceil((total + hold * 2) * FPS);
  for (let i = 0; i < frames; i++) {
    const t = Math.max(0, Math.min(total, i / FPS - hold));
    clock.seek(t);
    // Laisse React mettre à jour les flèches de l'étape en cours.
    await new Promise((r) => setTimeout(r, 0));
    ctx.fillStyle = '#060a13';
    ctx.fillRect(0, 0, w, h);
    for (const layer of stage.getLayers()) {
      layer.draw();
      ctx.drawImage(layer.getCanvas()._canvas, 0, 0, w, h);
    }
    if (overlay) drawOverlay(ctx, w, h, overlay.title, overlay.captionAt?.(t));
    await source.add(i / FPS, 1 / FPS);
    if (i % 5 === 0) onProgress(i / frames);
  }
  await output.finalize();
  onProgress(1);
  const buf = (output.target as BufferTarget).buffer!;
  return new Blob([buf], { type: 'video/mp4' });
}

function drawOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, title: string, caption?: string) {
  const s = h / 720;
  ctx.save();
  ctx.font = `800 ${Math.round(26 * s)}px "Inter Variable", Inter, sans-serif`;
  ctx.textBaseline = 'top';
  const tw = ctx.measureText(title).width;
  ctx.fillStyle = 'rgba(6,10,19,0.72)';
  roundRect(ctx, 16 * s, 14 * s, tw + 28 * s, 44 * s, 12 * s);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, 30 * s, 24 * s);
  if (caption) {
    ctx.font = `700 ${Math.round(28 * s)}px "Inter Variable", Inter, sans-serif`;
    const cw = Math.min(w - 40 * s, ctx.measureText(caption).width + 40 * s);
    ctx.fillStyle = 'rgba(6,10,19,0.82)';
    roundRect(ctx, (w - cw) / 2, h - 74 * s, cw, 54 * s, 14 * s);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(caption, w / 2, h - 62 * s, cw - 30 * s);
  }
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}
