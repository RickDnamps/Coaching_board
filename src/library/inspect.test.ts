// Aide pour écrire les jeux : affiche chaque jeu, variante et étape (positions, porteur, chevauchements).
// N'affiche rien sauf si INSPECT=1. Exemples (Git Bash) :
//   INSPECT=1 npx vitest run src/library/inspect.test.ts --silent=false
//   INSPECT=1 PLAY=2-contre-1 npx vitest run src/library/inspect.test.ts --silent=false   (filtre sur l'id du jeu)

import { describe, expect, it } from 'vitest';
import { LIBRARY } from './index';
import { describePlay, formatOverlap, playOverlaps } from './inspect';

const enabled = import.meta.env.INSPECT === '1';
const filter = import.meta.env.PLAY;

describe('inspection des jeux', () => {
  it.skipIf(!enabled)('affiche les jeux de la bibliothèque', () => {
    const plays = LIBRARY.filter((p) => !filter || (p.libraryId ?? p.id).includes(filter));
    expect(plays.length).toBeGreaterThan(0);
    for (const play of plays) console.log(describePlay(play) + '\n');
    const all = plays.flatMap((play) => playOverlaps(play).map((o) => formatOverlap(play, o)));
    console.log(all.length ? `CHEVAUCHEMENTS (${all.length}) :\n${all.join('\n')}` : 'Aucun chevauchement.');
  });
});
