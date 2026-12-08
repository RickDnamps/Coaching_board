// Filtres de l'accueil (onglet, format, catégorie) et position dans la liste :
// gardés quand on ouvre un jeu et qu'on revient, et d'une fois à l'autre.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Category, Format } from '../model/types';

interface HomeFilters {
  tab: 'library' | 'mine';
  format: Format | 'all';
  cat: Category | 'all';
  /** Position de défilement (non gardée entre deux lancements). */
  scroll: number;
  set: (p: Partial<Omit<HomeFilters, 'set'>>) => void;
}

export const useHomeFilters = create<HomeFilters>()(
  persist(
    (set) => ({ tab: 'library', format: 'all', cat: 'all', scroll: 0, set: (p) => set(p) }),
    { name: 'coaching-board-home-filters', partialize: (s) => ({ tab: s.tab, format: s.format, cat: s.cat }) },
  ),
);
