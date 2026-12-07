// Horloge de lecture, hors de React : les jetons sont déplacés directement
// dans Konva à chaque image, sans re-rendu React (60 i/s même sur tablette modeste).

type Listener = (t: number) => void;

export class Clock {
  t = 0;
  playing = false;
  /** Export vidéo en cours : l'affichage montre les effets (traînées, but) comme en lecture. */
  exporting = false;
  /** Fin de la lecture (s). */
  end = 0;
  rate = 1;
  private raf = 0;
  private last = 0;
  private listeners = new Set<Listener>();
  private endListeners = new Set<() => void>();

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }
  onEnd(fn: () => void) {
    this.endListeners.add(fn);
    return () => void this.endListeners.delete(fn);
  }

  seek(t: number) {
    this.t = Math.max(0, Math.min(this.end, t));
    this.emit();
  }

  play(from?: number) {
    if (from !== undefined) this.t = from;
    if (this.t >= this.end - 1e-3) this.t = 0;
    this.playing = true;
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    const tick = (now: number) => {
      if (!this.playing) return;
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.t = Math.min(this.end, this.t + dt * this.rate);
      this.emit();
      if (this.t >= this.end) {
        this.playing = false;
        this.endListeners.forEach((f) => f());
        return;
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
    this.emit();
  }

  pause() {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.emit();
  }

  private emit() {
    this.listeners.forEach((f) => f(this.t));
  }
}
