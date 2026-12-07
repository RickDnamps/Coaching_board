import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'echec-avant-3c3',
  title: 'Échec avant en 3c3',
  description: 'Un seul joueur va mettre de la pression avec la palette (pas de contact). Les deux autres ferment les couloirs de passe.',
  category: 'defense',
  format: '3c3',
  tags: ['échec avant', 'pression', 'couloir de passe'],
  view: 'right',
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
    C: [0.8, 0.58],
    A: [0.7, 0.3],
    D: [0.52, 0.66],
    G: [0.085, 0.5],
    d2: [0.965, 0.5],
    c2: [0.8, 0.25],
    a2: [0.56, 0.72],
    g2: [0.915, 0.5],
  },
  ball: 'd2',
  startCaption: 'Leur 3 a la balle derrière leur filet. Leur 22 est resté haut : pas de hors-jeu.',
  goodNote: 'Un seul en échec avant, palette sur la balle. Les autres restent entre leur homme et notre filet.',
  steps: [
    {
      caption: 'Le 9 seul met de la pression avec la palette. Le 17 et le 4 ferment les passes.',
      moves: {
        d2: [[0.93, 0.8]],
        C: [[0.87, 0.72]],
        c2: [[0.78, 0.18]],
        A: [[0.74, 0.26]],
        a2: [[0.58, 0.76]],
        D: [[0.52, 0.7]],
      },
      texts: [
        { at: [0.74, 0.38], text: 'Le 17 couvre la bande', color: GREEN },
        { at: [0.52, 0.56], text: 'Le 4 reste derrière', color: GREEN },
      ],
    },
    {
      caption: 'Sous pression, leur 3 force la longue passe : le 4 l’attendait. Interceptée !',
      moves: { C: [[0.9, 0.75]], D: [[0.6, 0.72]], a2: [[0.61, 0.84]] },
      pass: [0.6, 0.72],
      zones: [{ at: [0.6, 0.72], r: 0.035, color: GREEN }],
    },
    {
      caption: 'Le 4 remet au 9 qui coupe vers l’enclave…',
      moves: { C: [[0.82, 0.52]], A: [[0.84, 0.36]], d2: [[0.88, 0.62]], c2: [[0.76, 0.25]], g2: [[0.912, 0.52]] },
      pass: 'C',
    },
    {
      caption: '…tir rapide. But !',
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Deux joueurs ont plongé dans le coin : une seule passe et ils sont tous les deux hors du jeu. Pas de hors-jeu pour les sauver !',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 9 ET le 17 plongent dans le coin sur la balle…',
          moves: {
            d2: [[0.93, 0.8]],
            C: [[0.88, 0.72]],
            A: [[0.92, 0.65]],
            c2: [[0.76, 0.4]],
            a2: [[0.58, 0.76]],
            D: [[0.52, 0.7]],
          },
          texts: [{ at: [0.8, 0.9], text: 'Deux joueurs creux !', color: RED }],
        },
        {
          caption: 'Longue passe au 19, seul au centre. Nos deux attaquants sont pris derrière.',
          moves: { c2: [[0.62, 0.4]], C: [[0.9, 0.74]] },
          pass: 'c2',
          texts: [{ at: [0.62, 0.3], text: 'Libre !', color: RED }],
        },
        {
          caption: '2 contre 1 contre notre 4, et nos attaquants courent derrière le jeu.',
          moves: {
            c2: [[0.48, 0.44]],
            a2: [[0.47, 0.74]],
            D: { to: [[0.44, 0.6]], style: 'backward' },
            C: [[0.78, 0.62]],
            A: [[0.82, 0.5]],
          },
          texts: [{ at: [0.6, 0.18], text: '2 contre 1 vers notre filet !', color: RED }],
        },
      ],
    },
  ],
});
