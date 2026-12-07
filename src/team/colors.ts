// Couleurs d'équipe : tirées du logo (Carte Dek) ou, à défaut, du nom de l'équipe.
//   primary = couleur du jeton, accent = contour (et numéro quand il est lisible).

export interface TeamColors {
  primary: string;
  accent: string;
}

type RGB = [number, number, number];

const hex = (c: RGB) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const fromHex = (h: string): RGB => {
  const s = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)) as RGB;
};

function hsl([r, g, b]: RGB): { s: number; l: number } {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { s, l };
}

const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function luminance([r, g, b]: RGB) {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** Rapport de contraste WCAG entre deux couleurs. */
export function contrast(a: string, b: string): number {
  const la = luminance(fromHex(a));
  const lb = luminance(fromHex(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Deux couleurs dominantes et contrastées d'une image (logo). */
export async function paletteFromImage(blob: Blob): Promise<TeamColors | null> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const N = 48;
    const canvas = document.createElement('canvas');
    canvas.width = N;
    canvas.height = N;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, N, N);
    const data = ctx.getImageData(0, 0, N, N).data;
    // Regroupe les pixels par teinte approchée (4 bits par canal).
    const buckets = new Map<number, { n: number; sum: RGB }>();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 140) continue; // transparent
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const k = buckets.get(key) ?? { n: 0, sum: [0, 0, 0] as RGB };
      k.n++;
      k.sum[0] += r;
      k.sum[1] += g;
      k.sum[2] += b;
      buckets.set(key, k);
    }
    // Fusionne les groupes voisins pour obtenir de vraies « couleurs ».
    const raw = [...buckets.values()].map((b) => ({ n: b.n, c: b.sum.map((v) => v / b.n) as RGB })).sort((a, b) => b.n - a.n);
    const clusters: { n: number; c: RGB }[] = [];
    for (const x of raw) {
      const near = clusters.find((cl) => dist(cl.c, x.c) < 30);
      if (near) {
        const n = near.n + x.n;
        near.c = near.c.map((v, i) => (v * near.n + x.c[i] * x.n) / n) as RGB;
        near.n = n;
      } else clusters.push({ ...x });
    }
    clusters.sort((a, b) => b.n - a.n);
    if (!clusters.length) return null;
    const vivid = (c: RGB) => {
      const { s, l } = hsl(c);
      return s > 0.22 && l > 0.1 && l < 0.85;
    };
    // Couleur principale : la plus présente parmi les couleurs franches (sinon la plus présente).
    const primary = clusters.find((c) => vivid(c.c) && c.n > 0.04 * N * N) ?? clusters[0];
    // Contour : la plus présente qui tranche nettement avec la principale.
    const accent =
      clusters
        .filter((c) => c !== primary && dist(c.c, primary.c) > 110)
        .map((c) => ({ c: c.c, score: c.n * (vivid(c.c) ? 1.6 : 1) * (1 + 4 * Math.abs(hsl(c.c).l - hsl(primary.c).l)) }))
        .sort((a, b) => b.score - a.score)[0]?.c ??
      (hsl(primary.c).l > 0.6 ? ([15, 23, 42] as RGB) : ([255, 255, 255] as RGB));
    return { primary: hex(primary.c), accent: hex(accent) };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Réduit un logo en petite image (data URL) pour l'afficher hors ligne. */
export async function logoThumbnail(blob: Blob, size = 128): Promise<string | null> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = size / Math.max(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Noms d'équipe courants dans les ligues de dek (souvent empruntés à la LNH).
const BY_NAME: [RegExp, TeamColors][] = [
  [/sabre/i, { primary: '#003087', accent: '#ffb81c' }],
  [/bruin/i, { primary: '#111111', accent: '#ffb81c' }],
  [/canadien|habs/i, { primary: '#af1e2d', accent: '#192168' }],
  [/leaf/i, { primary: '#00205b', accent: '#ffffff' }],
  [/penguin|pingouin/i, { primary: '#111111', accent: '#fcb514' }],
  [/ranger/i, { primary: '#0038a8', accent: '#ce1126' }],
  [/red ?wing/i, { primary: '#ce1126', accent: '#ffffff' }],
  [/blackhawk/i, { primary: '#cf0a2c', accent: '#000000' }],
  [/flyer/i, { primary: '#f74902', accent: '#000000' }],
  [/oiler/i, { primary: '#041e42', accent: '#ff4c00' }],
  [/flame/i, { primary: '#c8102e', accent: '#f1be48' }],
  [/canuck/i, { primary: '#00205b', accent: '#00843d' }],
  [/jets?\b/i, { primary: '#041e42', accent: '#ac162c' }],
  [/senator|sens\b/i, { primary: '#c52032', accent: '#c2912c' }],
  [/nordique/i, { primary: '#0055a4', accent: '#ffffff' }],
  [/lightning|eclair|éclair/i, { primary: '#002868', accent: '#ffffff' }],
  [/panther|panthère/i, { primary: '#c8102e', accent: '#b9975b' }],
  [/capital/i, { primary: '#041e42', accent: '#c8102e' }],
  [/islander/i, { primary: '#00539b', accent: '#f47d30' }],
  [/devil|diable/i, { primary: '#ce1126', accent: '#000000' }],
  [/king|roi/i, { primary: '#111111', accent: '#a2aaad' }],
  [/shark|requin/i, { primary: '#006d75', accent: '#ea7200' }],
  [/duck|canard/i, { primary: '#f47a38', accent: '#111111' }],
  [/kraken/i, { primary: '#001628', accent: '#99d9d9' }],
  [/avalanche|avs\b/i, { primary: '#6f263d', accent: '#236192' }],
  [/star|étoile/i, { primary: '#006847', accent: '#ffffff' }],
  [/blues\b/i, { primary: '#002f87', accent: '#fcb514' }],
  [/wild/i, { primary: '#154734', accent: '#a6192e' }],
  [/predator/i, { primary: '#ffb81c', accent: '#041e42' }],
  [/hurricane|ouragan/i, { primary: '#ce1126', accent: '#111111' }],
  [/blue ?jacket/i, { primary: '#002654', accent: '#ce1126' }],
  [/knight|chevalier/i, { primary: '#333f42', accent: '#b4975a' }],
  [/coyote/i, { primary: '#8c2633', accent: '#e2d6b5' }],
  [/viking/i, { primary: '#4f2683', accent: '#ffc62f' }],
  [/raccoon|ratons?/i, { primary: '#4b5563', accent: '#e5e7eb' }],
  [/bulldog/i, { primary: '#3b1f5c', accent: '#cfd2dc' }],
  [/tigre|tiger/i, { primary: '#f26c22', accent: '#111111' }],
  [/lion/i, { primary: '#c9a227', accent: '#3b2a14' }],
  [/loup|wolf|wolves/i, { primary: '#374151', accent: '#d1d5db' }],
  [/aigle|eagle/i, { primary: '#5c3a1e', accent: '#f5c542' }],
  [/requin|shark/i, { primary: '#006d75', accent: '#ffffff' }],
];

export function paletteFromName(name: string): TeamColors | null {
  for (const [re, c] of BY_NAME) if (re.test(name)) return c;
  return null;
}
