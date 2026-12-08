import { describe, expect, it } from 'vitest';
import { personalize, personalizeText } from './lineup';
import { LIBRARY } from '../library';
import type { TeamRoster } from './types';

const names = new Map([
  [9, 'Antoine'],
  [17, 'Emanuel'],
]);

describe('légendes avec mes joueurs', () => {
  it('remplace les numéros de notre équipe avec les bons mots', () => {
    expect(personalizeText('Le 9 attire le défenseur… et passe au 17.', names)).toBe('Antoine attire le défenseur… et passe à Emanuel.');
    expect(personalizeText('La passe du 9 arrive.', names)).toBe('La passe d’Antoine arrive.');
    expect(personalizeText('Notre 17 est seul', names)).toBe('Emanuel est seul');
  });
  it('ne touche pas aux autres nombres', () => {
    expect(personalizeText('Compte de 5 s ! Leur 19 attend. 2 contre 1', names)).toBe('Compte de 5 s ! Leur 19 attend. 2 contre 1');
    expect(personalizeText('À 0,9 s du but, 19 joueurs', names)).toBe('À 0,9 s du but, 19 joueurs');
  });
});

describe('jeux avec mes joueurs', () => {
  const team: TeamRoster = {
    id: 't',
    name: 'Bulldog',
    format: '4c4',
    players: [
      { id: 'a', name: 'Antoine P.', number: 53, position: 'A' },
      { id: 'e', name: 'Emanuel B.', number: 10, position: 'A' },
      { id: 'm', name: 'Matéo L.', number: 55, position: 'D', star: true },
      { id: 'z', name: 'Zachary R.', number: 77, position: 'D' },
      { id: 'g', name: 'Anthony R.', number: 29, position: 'G' },
    ],
    present: ['a', 'e', 'm', 'z', 'g'],
    lines: [
      { id: 'l1', kind: 'att', name: 'Duo 1', slots: ['a', 'e'] },
      { id: 'l2', kind: 'def', name: 'Paire 1', slots: ['m', 'z'] },
    ],
    updatedAt: 0,
  };
  const lu = { team, att: team.lines[0], def: team.lines[1] };

  it('donne les vrais numéros et prénoms aux jetons de notre équipe', () => {
    const play = LIBRARY.find((p) => p.libraryId === 'redonne-3c3')!;
    const out = personalize(play, lu);
    const c = out.pieces.find((p) => p.id === 'C')!;
    const d = out.pieces.find((p) => p.id === 'D')!;
    const g = out.pieces.find((p) => p.id === 'G')!;
    expect([c.name, c.number]).toEqual(['Antoine', 53]);
    expect([d.name, d.number, d.star]).toEqual(['Matéo', 55, true]);
    expect(g.name).toBe('Anthony');
    expect(out.variants[0].steps[0].caption).toContain('Antoine');
    // L'adversaire ne change pas
    expect(out.pieces.filter((p) => p.team === 'away')).toEqual(play.pieces.filter((p) => p.team === 'away'));
    // Le jeu d'origine n'est pas modifié
    expect(play.pieces.find((p) => p.id === 'C')!.name).toBeUndefined();
  });

  it('fonctionne pour toute la bibliothèque sans erreur', () => {
    for (const play of LIBRARY) {
      const out = personalize(play, lu);
      expect(out.pieces.length).toBe(play.pieces.length);
    }
  });
});
