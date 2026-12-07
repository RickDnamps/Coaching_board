import type { Play } from '../model/types';

// Chaque fichier de ./plays exporte par défaut un jeu (ou une liste de jeux).
const modules = import.meta.glob<{ default: Play | Play[] }>('./plays/*.ts', { eager: true });

const ORDER = ['attaque', 'defense', 'relance', 'miseaujeu', 'special', 'erreurs', 'autre'];

export const LIBRARY: Play[] = Object.values(modules)
  .flatMap((m) => (Array.isArray(m.default) ? m.default : [m.default]))
  .sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category) || a.title.localeCompare(b.title, 'fr'));

export const libraryPlay = (libraryId: string) => LIBRARY.find((p) => p.libraryId === libraryId);
