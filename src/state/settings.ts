import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CreaseStyle, Format } from '../model/types';

export type RinkStyle = 'hbll' | 'classique';
export type Theme = 'auto' | 'sombre' | 'clair';

export interface Settings {
  homeColor: string;
  awayColor: string;
  /** Contour des jetons (vide = automatique). */
  homeAccent: string;
  /** Thème de l'interface : suit le téléphone, ou forcé sombre / clair. */
  theme: Theme;
  /** Style de la surface : HBLL (Mirabel) ou classique. */
  rinkStyle: RinkStyle;
  awayAccent: string;
  /** Nom de l'équipe dont viennent nos couleurs (affichage). */
  homeColorsFrom: string;
  floorColor: string;
  crease: CreaseStyle;
  /** Multiplicateur de vitesse d'animation (1 = normal). */
  speed: number;
  /** Effets visuels : traînées, « BUT! ». */
  effects: boolean;
  /** Vibrations du téléphone (dessin d'un déplacement, d'une passe, but). */
  haptics: boolean;
  showNames: boolean;
  /** Côté de la barre d'outils cachée en mode « modifier » (droitier : à droite). */
  toolsSide: 'droite' | 'gauche';
  lastFormat: Format;
  lastGoalies: boolean;
}

export const TEAM_COLORS = ['#e53950', '#2f7bff', '#14b37d', '#f5b100', '#8b5cf6', '#ff7a1a', '#f4f4f5', '#111827'];
export const FLOOR_COLORS = [
  { id: '#2d72cc', label: 'Bleu HBLL' },
  { id: '#1d4f91', label: 'Bleu foncé' },
  { id: '#2b3340', label: 'Gris anthracite' },
  { id: '#1f6b4a', label: 'Vert' },
  { id: '#7a2433', label: 'Bourgogne' },
];

export const useSettings = create<Settings & { set: (p: Partial<Settings>) => void }>()(
  persist(
    (set) => ({
      homeColor: '#e53950',
      awayColor: '#f4f4f5',
      homeAccent: '',
      rinkStyle: 'hbll',
      theme: 'auto',
      awayAccent: '',
      homeColorsFrom: '',
      floorColor: '#2d72cc',
      crease: 'rect',
      speed: 1,
      effects: true,
      haptics: false,
      showNames: true,
      toolsSide: 'droite',
      lastFormat: '3c3',
      lastGoalies: true,
      set: (p) => set(p),
    }),
    {
      name: 'coaching-board-settings',
      version: 3,
      // v1 → v2 : surface au style HBLL (bleu vif de Mirabel) si l'ancien bleu par défaut était gardé.
      migrate: (old: unknown) => {
        const s = (old ?? {}) as Record<string, unknown>;
        if (s.floorColor === '#1d4f91') s.floorColor = '#2d72cc';
        delete s.blueLines;
        // v3 : les vibrations deviennent un réglage à part, éteint par défaut.
        s.haptics = false;
        return s as never;
      },
    },
  ),
);

/** Couleur de texte lisible sur une couleur d'équipe. */
export function textOn(hex: string): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? '#0f172a' : '#ffffff';
}

export function shade(hex: string, amount: number): string {
  const h = hex.replace('#', '');
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const out = c.map((v) => Math.max(0, Math.min(255, Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount)))));
  return '#' + out.map((v) => v.toString(16).padStart(2, '0')).join('');
}
