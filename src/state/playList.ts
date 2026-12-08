// Liste des jeux pour passer de l'un à l'autre sans revenir à l'accueil :
// la même liste (et les mêmes filtres) que l'accueil.
import type { Play } from '../model/types';
import { LIBRARY } from '../library';
import { listPlays } from './db';
import { useHomeFilters } from './homeFilters';

export const samePlay = (a: Play, b: Play) => (a.source === 'library' && b.source === 'library' ? a.libraryId === b.libraryId : a.id === b.id);

export async function playList(current: Play): Promise<Play[]> {
  if (current.source === 'library') {
    const { format, cat } = useHomeFilters.getState();
    const list = LIBRARY.filter((p) => (format === 'all' || p.format === format) && (cat === 'all' || p.category === cat));
    // Le jeu ouvert n'est pas dans les filtres actuels : toute la bibliothèque.
    return list.some((p) => samePlay(p, current)) ? list : LIBRARY;
  }
  return listPlays();
}
