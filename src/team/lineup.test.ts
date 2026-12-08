import { describe, expect, it } from 'vitest';
import { assignLineup, personalize, personalizeText, withMyPlayers } from './lineup';
import { newPlay } from '../model/factory';
import { LIBRARY } from '../library';
import type { Play } from '../model/types';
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

describe('légendes : règles du français', () => {
  const n4 = new Map([[4, 'Matéo']]);
  it('ne remplace jamais un nombre nu (décompte, score, durée)', () => {
    expect(personalizeText('On est 4 contre 3.', n4)).toBe('On est 4 contre 3.');
    expect(personalizeText('À 3 contre 4, on forme un triangle', n4)).toBe('À 3 contre 4, on forme un triangle');
    expect(personalizeText('1… 2… 3… 4…', n4)).toBe('1… 2… 3… 4…');
    expect(personalizeText('Score 9-1, on mène 1-9, il reste 9 secondes, 17 ans, 9 h 30', names)).toBe(
      'Score 9-1, on mène 1-9, il reste 9 secondes, 17 ans, 9 h 30',
    );
  });
  it('protège « le 2 contre 1 »', () => {
    expect(personalizeText('Le 4 contre 3 se joue vite', n4)).toBe('Le 4 contre 3 se joue vite');
  });
  it('élide « que », « lorsque », « puisque » devant une voyelle', () => {
    expect(personalizeText('sur la même ligne que le 17', names)).toBe('sur la même ligne qu’Emanuel');
    expect(personalizeText('Que le 9 tire', names)).toBe('Qu’Antoine tire');
    expect(personalizeText('lorsque le 17 arrive', names)).toBe('lorsqu’Emanuel arrive');
    expect(personalizeText('puisque le 9 est seul', names)).toBe('puisqu’Antoine est seul');
    expect(personalizeText('jusqu’à ce que le 9 revienne', names)).toBe('jusqu’à ce qu’Antoine revienne');
    expect(personalizeText('pour que le 4 revienne', n4)).toBe('pour que Matéo revienne');
    expect(personalizeText('plus vite que du 4', n4)).toBe('plus vite que de Matéo');
  });
  it('ne traite pas « leur » ni « son » comme un article de chez nous', () => {
    expect(personalizeText('Leur 9 attend', names)).toBe('Leur 9 attend');
    expect(personalizeText('son 9 attend', names)).toBe('son 9 attend');
  });
  it('accorde le pluriel « les / aux / des 9 et 17 »', () => {
    const three = new Map([...names, [4, 'Matéo']]);
    expect(personalizeText('Les 9 et 17 montent', names)).toBe('Antoine et Emanuel montent');
    expect(personalizeText('la passe aux 9 et 17', names)).toBe('la passe à Antoine et à Emanuel');
    expect(personalizeText('le jeu des 9 et 4', three)).toBe('le jeu d’Antoine et de Matéo');
    expect(personalizeText('les 9 ou 17', names)).toBe('Antoine ou Emanuel');
  });
  it('« de Yannick », mais « d’Yves » et « d’Hugo »', () => {
    expect(personalizeText('la palette du 7', new Map([[7, 'Yannick']]))).toBe('la palette de Yannick');
    expect(personalizeText('la palette du 7', new Map([[7, 'Yves']]))).toBe('la palette d’Yves');
    expect(personalizeText('la palette du 7', new Map([[7, 'Hugo']]))).toBe('la palette d’Hugo');
    expect(personalizeText('que le 7 tire', new Map([[7, 'Yoan']]))).toBe('que Yoan tire');
  });
  it('garde les bonnes formes « du / au / notre / # / jusqu’au »', () => {
    expect(personalizeText('arrêt du 30', new Map([[30, 'Olivier']]))).toBe('arrêt d’Olivier');
    expect(personalizeText('Du 4 au 9', new Map([...names, [4, 'Matéo']]))).toBe('De Matéo à Antoine');
    expect(personalizeText('notre 4 et #9', new Map([...names, [4, 'Matéo']]))).toBe('Matéo et Antoine');
    expect(personalizeText('jusqu’au 9', names)).toBe('jusqu’à Antoine');
  });
  it('un adversaire qui porte le numéro d’un de nos joueurs devient « leur 10 »', () => {
    const theirs = new Set([10]);
    expect(personalizeText('Le 10 est seul et marque', names, theirs)).toBe('Leur 10 est seul et marque');
    expect(personalizeText('à travers le bâton du 10, puis au 10', names, theirs)).toBe('à travers le bâton de leur 10, puis à leur 10');
    expect(personalizeText('Le 9 passe au 17', names, theirs)).toBe('Antoine passe à Emanuel');
    expect(personalizeText('le 10 de l’adversaire vole la balle', names, theirs)).toBe('le 10 de l’adversaire vole la balle');
  });
});

describe('placement des joueurs', () => {
  const lib = (id: string) => LIBRARY.find((p) => p.libraryId === id)!;
  const base: TeamRoster = {
    id: 't',
    name: 'Bulldog',
    format: '4c4',
    players: [
      { id: 'a', name: 'Antoine P.', number: 9, position: 'A' },
      { id: 'e', name: 'Emanuel B.', number: 21, position: 'A' },
      { id: 'm', name: 'Matéo L.', number: 55, position: 'D' },
      { id: 'z', name: 'Zachary R.', number: 77, position: 'D' },
      { id: 'h', name: 'Hugo T.', number: 44, position: 'D' },
      { id: 'x', name: 'Xavier V.', number: 88, position: 'A' },
      { id: 'y', name: 'Yan C.', position: '?' },
      { id: 'g', name: 'Anthony R.', number: 29, position: 'G' },
      { id: 'g2', name: 'Olivier S.', number: 31, position: '?' },
    ],
    present: ['a', 'e', 'm', 'z', 'h', 'x', 'y', 'g', 'g2'],
    lines: [
      { id: 'att', kind: 'att', name: 'Duo 1', slots: ['a', 'e'] },
      { id: 'def', kind: 'def', name: 'Paire 1', slots: ['m', 'z'] },
      { id: 'pp', kind: 'pp', name: 'Avantage 1', slots: ['x', 'y', 'h', 'm'] },
      { id: 'pk', kind: 'pk', name: 'Désavantage 1', slots: ['x', 'h', 'z'] },
      { id: 'g1', kind: 'g', name: 'Gardien', slots: ['g'] },
      { id: 'g2l', kind: 'g', name: 'Gardien', slots: ['g2'] },
    ],
    updatedAt: 0,
  };
  const lu = (t: TeamRoster) => ({ team: t, att: t.lines.find((l) => l.id === 'att'), def: t.lines.find((l) => l.id === 'def') });
  const placed = (play: Play, t: TeamRoster) => [...assignLineup(play, lu(t)).values()].map((p) => p.id);
  const homeIds = (play: Play) => play.pieces.filter((p) => p.team === 'home' && p.kind === 'player').map((p) => p.id);

  it('les jeux « special » avec un remplaçant au banc gardent la ligne choisie', () => {
    for (const id of ['changement-balle-4c4', 'prolongation-garder-balle-3c3']) {
      const ids = placed(lib(id), base);
      expect(ids).toContain('a');
      expect(ids).toContain('e');
    }
    // Les vrais jeux d'avantage / de désavantage prennent les unités spéciales.
    expect(placed(lib('avantage-numerique-4c3'), base)).toEqual(expect.arrayContaining(['x', 'y', 'h', 'm']));
    expect(placed(lib('desavantage-numerique-3c4'), base)).toEqual(expect.arrayContaining(['x', 'h', 'z']));
  });

  it('un joueur n’est jamais placé deux fois', () => {
    const t = { ...base, lines: base.lines.map((l) => (l.id === 'def' ? { ...l, slots: ['a', 'z'] } : l)) };
    for (const play of LIBRARY) {
      const ids = placed(play, t);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('le gardien est un gardien présent, jamais un patineur de remplacement', () => {
    const t = { ...base, present: base.present.filter((id) => id !== 'g') };
    const play = lib('redonne-3c3');
    const a = assignLineup(play, lu(t));
    expect(a.get('G')!.id).toBe('g2');
    for (const p of LIBRARY) {
      const out = assignLineup(p, lu(base));
      for (const [pid, tp] of out) if (tp.id === 'g2' || tp.id === 'g') expect(p.pieces.find((x) => x.id === pid)!.role).toBe('G');
    }
  });

  it('les absents de la ligne sont remplacés par des présents', () => {
    const t = { ...base, present: base.present.filter((id) => id !== 'e') };
    const ids = placed(lib('ecran-retour-4c4'), t);
    expect(ids).not.toContain('e');
    expect(ids).toEqual(expect.arrayContaining(['a', 'm', 'z']));
  });

  it('équipe 3c3 dans un jeu 4c4 : le 2e D vient de l’autre ligne de défense, pas de l’attaque', () => {
    const t: TeamRoster = {
      ...base,
      format: '3c3',
      lines: [
        { id: 'att', kind: 'att', name: 'Duo 1', slots: ['a', 'e'] },
        { id: 'def', kind: 'def', name: 'Défenseur 1', slots: ['m'] },
        { id: 'def2', kind: 'def', name: 'Défenseur 2', slots: ['z'] },
      ],
    };
    const play = lib('ecran-retour-4c4');
    const a = assignLineup(play, lu(t));
    const byRole = (role: string) => play.pieces.filter((p) => p.team === 'home' && p.role === role).map((p) => a.get(p.id)?.id);
    expect(byRole('D').sort()).toEqual(['m', 'z']);
    expect([...byRole('C'), ...byRole('A')].sort()).toEqual(['a', 'e']);
  });

  it('présences jamais cochées : tout l’effectif peut remplacer', () => {
    const t = { ...base, present: [] };
    const play = lib('ecran-retour-4c4');
    expect(assignLineup(play, lu(t)).size).toBe(homeIds(play).length);
  });

  it('un joueur sans numéro n’affiche pas celui du jeu', () => {
    const out = personalize(lib('avantage-numerique-4c3'), lu(base));
    const yan = out.pieces.find((p) => p.name === 'Yan')!;
    expect(yan.number).toBeUndefined();
  });

  it('jeton sans joueur : il perd le numéro du jeu si un de nos joueurs le porte', () => {
    const play = lib('ecran-retour-4c4');
    const libNums = play.pieces.filter((p) => p.team === 'home' && p.kind === 'player' && p.role !== 'G').map((p) => p.number!);
    // Une seule joueuse présente, qui porte le numéro d'un des jetons du jeu.
    const t: TeamRoster = { ...base, players: [{ id: 'a', name: 'Antoine P.', number: libNums[1], position: 'A' }], present: ['a'], lines: [{ id: 'att', kind: 'att', name: 'Duo 1', slots: ['a', null] }] };
    const out = personalize(play, lu(t));
    const nums = out.pieces.filter((p) => p.team === 'home' && p.kind === 'player' && p.role !== 'G').map((p) => p.number);
    expect(nums.filter((n) => n === libNums[1]).length).toBe(1);
  });

  it('un vrai numéro identique à celui d’un adversaire : la légende dit « leur »', () => {
    const play = lib('attaque-1-2-3-4c4');
    const away = play.pieces.find((p) => p.team === 'away' && p.kind === 'player' && p.number !== undefined)!.number!;
    const t = { ...base, players: base.players.map((p) => (p.id === 'e' ? { ...p, number: away } : p)) };
    const out = personalize(play, lu(t));
    expect(out.pieces.filter((p) => p.team === 'away')).toEqual(play.pieces.filter((p) => p.team === 'away'));
    const texts = out.variants.flatMap((v) => [v.note ?? '', v.initial.caption ?? '', ...v.steps.map((s) => s.caption ?? '')]).join(' ');
    expect(texts).not.toMatch(new RegExp(String.raw`(^|\s)(le|du|au) ${away}\b`, 'i'));
  });

  it('les numéros de l’adversaire ne changent jamais dans les textes', () => {
    for (const play of LIBRARY) {
      const out = personalize(play, lu(base));
      const away = play.pieces.filter((p) => p.team === 'away' && p.number !== undefined).map((p) => p.number!);
      const all = (p: Play) => JSON.stringify(p.variants.map((v) => [v.note, v.initial.caption, v.steps.map((s) => s.caption)]));
      for (const n of away) {
        const count = (s: string) => (s.match(new RegExp(String.raw`\b${n}\b`, 'g')) ?? []).length;
        expect(count(all(out))).toBeGreaterThanOrEqual(count(all(play)) - 0);
      }
    }
  });
});

describe('nouveau jeu avec mes joueurs', () => {
  it('les jetons de notre équipe prennent la ligne choisie, l’adversaire ne change pas', () => {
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
    const play = newPlay({ title: 'x', format: '4c4', goalies: true });
    const out = withMyPlayers(play, { team, att: team.lines[0], def: team.lines[1] });
    const home = out.pieces.filter((p) => p.team === 'home');
    expect(home.map((p) => p.number).sort()).toEqual([10, 29, 53, 55, 77]);
    expect(home.find((p) => p.number === 55)!.star).toBe(true);
    expect(out.pieces.filter((p) => p.team === 'away')).toEqual(play.pieces.filter((p) => p.team === 'away'));
    expect(out.source).toBe('user');
  });
});

describe('la ligne choisie joue au complet', () => {
  it('attaque à trois en 4c4 : le 2e défenseur de la ligne fait le joueur en retrait (pas un remplaçant)', () => {
    const team: TeamRoster = {
      id: 't',
      name: 'T',
      format: '4c4',
      players: [
        { id: 'em', name: 'Emanuel', number: 91, position: 'A' },
        { id: 'an', name: 'Antoine', number: 19, position: 'A' },
        { id: 'ma', name: 'Matteo', number: 28, position: 'D' },
        { id: 'za', name: 'Zackary', number: 11, position: 'D' },
        { id: 'wi', name: 'William', number: 66, position: 'A' },
        { id: 'ra', name: 'Raphaël', number: 1, position: 'G' },
      ],
      present: ['em', 'an', 'ma', 'za', 'wi', 'ra'],
      lines: [
        { id: 'att', kind: 'att', name: 'Duo 1', slots: ['em', 'an'] },
        { id: 'att2', kind: 'att', name: 'Duo 2', slots: ['wi', null] },
        { id: 'def', kind: 'def', name: 'Paire 1', slots: ['ma', 'za'] },
      ],
      updatedAt: 0,
    };
    const play = LIBRARY.find((p) => p.libraryId === 'attaque-1-2-3-4c4')!;
    const ids = [...assignLineup(play, { team, att: team.lines[0], def: team.lines[2] }).values()].map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(['em', 'an', 'ma', 'za']));
    expect(ids).not.toContain('wi');
  });
});

describe('chacun de son côté', () => {
  it('Antoine (joue à droite) prend le jeton de droite, Bond (joue à gauche) celui de gauche', () => {
    const team: TeamRoster = {
      id: 't',
      name: 'T',
      format: '4c4',
      players: [
        { id: 'an', name: 'Antoine', number: 19, position: 'A', shoots: 'G', side: 'D' },
        { id: 'bo', name: 'Bond', number: 91, position: 'A', shoots: 'D', side: 'G' },
        { id: 'ma', name: 'Matteo', number: 28, position: 'D' },
        { id: 'za', name: 'Zackary', number: 11, position: 'D' },
      ],
      present: ['an', 'bo', 'ma', 'za'],
      lines: [
        { id: 'att', kind: 'att', name: 'Duo 1', slots: ['an', 'bo'] },
        { id: 'def', kind: 'def', name: 'Paire 1', slots: ['ma', 'za'] },
      ],
      updatedAt: 0,
    };
    for (const id of ['cycle-coin-4c4', 'ecran-retour-4c4', 'lancer-pointe-4c4']) {
      const play = LIBRARY.find((p) => p.libraryId === id)!;
      const a = assignLineup(play, { team, att: team.lines[0], def: team.lines[1] });
      const y = (pid: string) => play.variants[0].initial.positions[pid].y;
      const tokenOf = (playerId: string) => [...a.entries()].find(([, p]) => p.id === playerId)?.[0];
      const an = tokenOf('an');
      const bo = tokenOf('bo');
      if (an && bo && play.pieces.find((p) => p.id === an)?.role !== 'D' && play.pieces.find((p) => p.id === bo)?.role !== 'D') {
        expect(y(an), id).toBeGreaterThan(y(bo));
      }
    }
    // Le jeton garde l'info du lancer pour dessiner le bâton
    const out = personalize(LIBRARY.find((p) => p.libraryId === 'cycle-coin-4c4')!, { team, att: team.lines[0], def: team.lines[1] });
    expect(out.pieces.find((p) => p.name === 'Antoine')?.shoots).toBe('G');
  });
});
