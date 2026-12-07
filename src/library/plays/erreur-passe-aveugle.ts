import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'erreur-passe-aveugle-4c4',
  title: 'Passe à l’aveugle en zone défensive',
  description: 'Dans notre zone, jamais de passe en travers sans regarder. La passe sûre, c’est le long de la bande vers l’ailier du même côté.',
  category: 'erreurs',
  format: '4c4',
  tags: ['lève la tête', 'sortie de zone', 'passe en travers'],
  view: 'left',
  pieces: {
    C: home('C', 9),
    A: home('A', 17),
    D: home('D', 4),
    D2: home('D', 7),
    G: home('G', 30),
    c2: away('C', 19),
    a2: away('A', 22),
    d2: away('D', 3),
    e2: away('D', 8),
    g2: away('G', 1),
  },
  start: {
    D: [0.07, 0.2],
    A: [0.22, 0.1],
    C: [0.3, 0.5],
    D2: [0.14, 0.72],
    G: [0.085, 0.47],
    c2: [0.14, 0.3],
    a2: [0.24, 0.52],
    d2: [0.42, 0.32],
    e2: [0.42, 0.7],
    g2: [0.915, 0.5],
  },
  ball: 'D',
  startCaption: 'Le 4 récupère la balle dans notre coin. Leur 19 arrive sur lui, leur 22 rôde au milieu.',
  goodNote: 'Lève la tête avant de passer. Dans notre zone, la bande est ton amie ; le milieu, c’est leur zone de tir.',
  steps: [
    {
      caption: 'Le 4 lève la tête : passe sûre le long de la bande au 17.',
      moves: { A: [[0.25, 0.08]], c2: [[0.1, 0.24]], a2: [[0.22, 0.48]] },
      pass: 'A',
      texts: [{ at: [0.32, 0.2], text: 'Le long de la bande', color: GREEN }],
    },
    {
      caption: 'Le 17 sort de la zone par la bande, le 9 l’appuie au centre.',
      moves: {
        A: [[0.45, 0.1]],
        C: [[0.48, 0.33]],
        d2: { to: [[0.55, 0.25]], style: 'backward' },
        D: [[0.18, 0.3]],
        D2: [[0.25, 0.65]],
        c2: [[0.2, 0.2]],
      },
    },
  ],
  bad: [
    {
      note: 'Passe en travers de notre zone sans regarder : leur 22 l’intercepte en plein dans l’enclave.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 4 garde la tête basse et lance en travers vers le 7… à l’aveugle.',
          moves: { c2: [[0.1, 0.16]], a2: [[0.135, 0.55]], G: [[0.085, 0.45]] },
          pass: [0.13, 0.56],
          texts: [{ at: [0.32, 0.38], text: 'Passe à l’aveugle !', color: RED }],
        },
        {
          caption: 'Leur 22 tire tout de suite, en plein milieu de notre zone : but.',
          shot: 'butGauche',
          zones: [{ at: [0.135, 0.55], r: 0.04, color: RED }],
        },
      ],
    },
  ],
});
