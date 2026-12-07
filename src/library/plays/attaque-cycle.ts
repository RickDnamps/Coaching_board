import { away, definePlay, home } from '../dsl';

export default definePlay({
  id: 'cycle-coin-4c4',
  title: 'Le cycle en coin',
  description: 'Protège la balle le long de la bande, remonte et redonne au joueur haut. Pendant ce temps, un coéquipier prend ta place en bas.',
  category: 'attaque',
  format: '4c4',
  tags: ['cycle', 'protéger la balle', 'bande', 'pointe'],
  view: 'right',
  pieces: {
    C: home('C', 9),
    A: home('A', 17),
    D1: home('D', 4),
    D2: home('D', 7),
    G: home('G', 30),
    c2: away('C', 19),
    a2: away('A', 22),
    d2: away('D', 3),
    d3: away('D', 5),
    g2: away('G', 1),
  },
  start: {
    C: [0.82, 0.7],
    A: [0.93, 0.84],
    D1: [0.64, 0.78],
    D2: [0.64, 0.32],
    G: [0.085, 0.5],
    c2: [0.78, 0.62],
    a2: [0.7, 0.68],
    d2: [0.9, 0.76],
    d3: [0.85, 0.46],
    g2: [0.915, 0.5],
  },
  ball: 'A',
  startCaption: 'Le 17 a la balle dans le coin, un défenseur sur le dos.',
  goodNote: 'Dos au défenseur, balle loin de lui, on remonte la bande et on redonne en haut.',
  steps: [
    {
      caption: 'Le 17 protège la balle : son corps entre le défenseur et la balle. Il remonte la bande.',
      moves: {
        A: [[0.92, 0.9], [0.84, 0.91]],
        d2: [[0.9, 0.84], [0.87, 0.86]],
        C: [[0.88, 0.76], [0.93, 0.8]],
        c2: [[0.85, 0.7]],
        D1: [[0.66, 0.82]],
        a2: [[0.7, 0.74]],
      },
      texts: [{ at: [0.84, 0.95], text: 'Balle loin du défenseur', color: '#22d38a' }],
    },
    {
      caption: 'Le cycle : le 17 remonte la balle au 4 en haut. Le 9 a pris sa place dans le coin.',
      moves: {
        A: [[0.8, 0.9]],
        d2: [[0.83, 0.86]],
        D1: [[0.66, 0.8]],
        a2: [[0.69, 0.72]],
        C: [[0.9, 0.7], [0.87, 0.6]],
        c2: [[0.85, 0.64]],
        D2: [[0.66, 0.38]],
      },
      pass: 'D1',
    },
    {
      caption: 'Le 4 avance et lance bas. Le 9 est devant le filet : le gardien ne voit rien. But !',
      moves: { D1: [[0.68, 0.7]], a2: [[0.72, 0.76]], C: [[0.875, 0.58]], d3: [[0.86, 0.45]], g2: [[0.915, 0.54]] },
      shot: 'but',
      zones: [{ at: [0.875, 0.58], r: 0.03, color: '#22d38a' }],
    },
  ],
  bad: [
    {
      note: 'Le 17 fonce au filet tout seul depuis le coin : deux défenseurs l’attendent et il perd la balle.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 17 sort du coin et force vers le filet… tout seul.',
          moves: { A: [[0.91, 0.78], [0.87, 0.64]], d2: [[0.88, 0.7], [0.89, 0.59]], d3: [[0.855, 0.56]] },
          texts: [{ at: [0.78, 0.53], text: 'Seul contre 2 !', color: '#ff4d63' }],
        },
        {
          caption: 'Le 5 lui enlève la balle du bâton. Pas de tir, plus de possession.',
          moves: { d3: [[0.855, 0.585]] },
          pass: [0.855, 0.585],
        },
        {
          caption: 'Et ça repart de l’autre côté pendant que nos joueurs sont en bas.',
          moves: { d3: [[0.78, 0.5]], c2: [[0.66, 0.55]], C: [[0.8, 0.66]], D1: { to: [[0.6, 0.72]], style: 'backward' } },
          pass: 'c2',
        },
      ],
    },
  ],
});
