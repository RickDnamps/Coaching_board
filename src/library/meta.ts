import type { Category } from '../model/types';

export const CATEGORY_LABEL: Record<Category, string> = {
  attaque: 'Attaque',
  defense: 'Défense',
  relance: 'Relances et sorties',
  miseaujeu: 'Mises au jeu',
  special: 'Avantage / désavantage',
  erreurs: 'Erreurs à éviter',
  autre: 'Autre',
};

export const CATEGORY_EMOJI: Record<Category, string> = {
  attaque: '⚡',
  defense: '🛡️',
  relance: '🔁',
  miseaujeu: '🎯',
  special: '➕',
  erreurs: '🚫',
  autre: '📋',
};
