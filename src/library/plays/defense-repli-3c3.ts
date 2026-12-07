import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'repli-defensif-3c3',
  title: 'Le repli défensif en 3c3',
  description: 'Quand on perd la balle, les trois reviennent fort vers notre filet. Pas de hors-jeu au dek : l’adversaire peut rester haut et partir seul.',
  category: 'defense',
  format: '3c3',
  tags: ['repli', 'transition', 'pas de hors-jeu'],
  view: 'full',
  pieces: {
    C: home('C', 9),
    A: home('A', 17),
    D: home('D', 4),
    G: home('G', 30),
    c2: away('C', 19),
    a2: away('A', 22),
    d2: away('D', 3),
    g2: away('G', 1),
  },
  start: {
    C: [0.8, 0.35],
    A: [0.84, 0.72],
    D: [0.6, 0.48],
    G: [0.085, 0.5],
    d2: [0.86, 0.6],
    c2: [0.76, 0.45],
    a2: [0.5, 0.2],
    g2: [0.915, 0.5],
  },
  ball: 'd2',
  startCaption: 'Leur 3 vient de nous voler la balle dans leur zone. Leur 22 est resté haut : pas de hors-jeu au dek !',
  startTexts: [{ at: [0.5, 0.09], text: 'Pas de hors-jeu : il a le droit' }],
  goodNote: 'Balle perdue = on revient tous, plus vite que l’adversaire. On reprend son homme du côté du filet.',
  steps: [
    {
      caption: 'Longue passe au 22. Tout le monde revient… vite !',
      moves: {
        a2: [[0.34, 0.2]],
        D: [[0.3, 0.36]],
        C: [[0.5, 0.3]],
        A: [[0.66, 0.72]],
        c2: [[0.56, 0.4]],
        d2: [[0.72, 0.64]],
      },
      pass: 'a2',
      texts: [{ at: [0.62, 0.3], text: 'On revient !', color: GREEN }],
    },
    {
      caption: 'On est revenus à 3 contre 3 : chacun reprend son homme, côté filet.',
      moves: {
        a2: [[0.22, 0.26]],
        D: [[0.15, 0.38]],
        c2: [[0.3, 0.55]],
        C: [[0.24, 0.5]],
        d2: [[0.45, 0.66]],
        A: [[0.38, 0.64]],
        G: [[0.09, 0.46]],
      },
    },
    {
      caption: 'Passe vers le 19 : le 9 l’a rattrapé et coupe la passe. Balle à nous !',
      moves: { C: [[0.23, 0.49]], c2: [[0.28, 0.58]], A: [[0.36, 0.66]] },
      pass: [0.23, 0.49],
      zones: [{ at: [0.23, 0.49], r: 0.035, color: GREEN }],
    },
  ],
  bad: [
    {
      note: 'Le 9 est resté en haut, à plat : notre 4 se retrouve seul contre deux attaquants.',
      fromStep: 0,
      steps: [
        {
          caption: 'Longue passe au 22… mais le 9 flâne en haut, à plat.',
          moves: {
            a2: [[0.34, 0.2]],
            D: [[0.3, 0.36]],
            C: { to: [[0.7, 0.38]], stop: true },
            A: [[0.68, 0.72]],
            c2: [[0.52, 0.34]],
            d2: [[0.72, 0.64]],
          },
          pass: 'a2',
          texts: [{ at: [0.72, 0.27], text: 'Le 9 reste en haut !', color: RED }],
        },
        {
          caption: 'Le 19 a pris de l’avance : 2 contre 1 contre notre 4.',
          moves: {
            a2: [[0.2, 0.28]],
            c2: [[0.22, 0.6]],
            D: [[0.15, 0.42]],
            C: [[0.6, 0.42]],
            A: [[0.5, 0.64]],
            d2: [[0.55, 0.66]],
            G: [[0.09, 0.45]],
          },
          texts: [{ at: [0.34, 0.44], text: '2 contre 1 !', color: RED }],
        },
        {
          caption: 'Le 4 doit prendre le porteur… passe au 19, tout seul.',
          moves: { c2: [[0.16, 0.57]], D: [[0.135, 0.34]], C: [[0.48, 0.46]] },
          pass: 'c2',
        },
        {
          caption: 'But contre nous. Le 9 arrive beaucoup trop tard.',
          moves: { G: [[0.09, 0.47]], C: [[0.36, 0.5]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
