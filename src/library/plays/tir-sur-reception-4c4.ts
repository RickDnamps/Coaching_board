import { away, definePlay, home } from '../dsl';

// Passe au sol d'un côté à l'autre de l'enclave, puis tir sur réception (one-timer) :
// le gardien n'a pas le temps de traverser.
export default definePlay({
  id: 'tir-sur-reception-4c4',
  title: 'Palette au sol, tire tout de suite',
  description:
    'Une passe au sol d’un côté à l’autre de l’enclave, puis un tir tout de suite : le gardien n’a pas le temps de traverser.',
  category: 'attaque',
  format: '4c4',
  tags: ['tir sur réception', 'passe transversale', 'enclave', 'gardien'],
  view: 'right',
  leagueDependent: false,
  pieces: {
    A1: home('A', 14),
    A2: home('A', 21),
    C: home('C', 8),
    D: home('D', 12),
    G: home('G', 30),
    d1: away('D', 10),
    d2: away('D', 27),
    c2: away('C', 19),
    a2: away('A', 22),
    g2: away('G', 1),
  },
  start: {
    A1: [0.78, 0.75],
    A2: [0.8, 0.3],
    C: [0.66, 0.62],
    D: [0.6, 0.42],
    G: [0.085, 0.5],
    d1: [0.84, 0.68],
    d2: [0.84, 0.5],
    c2: [0.64, 0.46],
    a2: [0.7, 0.66],
    g2: [0.915, 0.5],
  },
  ball: 'A1',
  startCaption: 'Le 14 a la balle en bas. Le 21 est de l’autre côté, près du point de mise au jeu.',
  goodNote: 'La passe traverse quand la ligne est libre et le tir part sans contrôle : le gardien arrive trop tard.',
  steps: [
    {
      caption: 'Le 27 et le gardien glissent vers le 14. Le 21 est prêt, palette au sol.',
      moves: {
        A1: [[0.82, 0.74]],
        d1: [[0.865, 0.69]],
        d2: [[0.85, 0.62]],
        g2: [[0.912, 0.56]],
        A2: [[0.82, 0.32]],
      },
      texts: [{ at: [0.82, 0.24], text: 'Palette au sol !', color: '#22d38a' }],
    },
    {
      caption: 'Le 14 recule d’un pas pour ouvrir la ligne, puis passe ferme AU SOL à travers l’enclave.',
      moves: { A1: { to: [[0.79, 0.74]], style: 'backward' } },
      pass: 'A2',
      texts: [{ at: [0.74, 0.8], text: 'Ouvre la ligne', color: '#22d38a' }],
    },
    {
      caption: 'Tir tout de suite, sans arrêter la balle : le gardien glisse encore. But !',
      moves: {
        g2: [[0.912, 0.535]],
        A1: [[0.83, 0.66]],
        d1: [[0.875, 0.645]],
        d2: [[0.86, 0.56]],
      },
      shot: 'but',
      zones: [{ at: [0.82, 0.32], r: 0.03, color: '#22d38a' }],
    },
  ],
  bad: [
    {
      name: 'Pas bon : il arrête la balle',
      note: 'Le 21 arrête la balle et prend son temps : le gardien se replace et fait l’arrêt.',
      fromStep: 2,
      steps: [
        {
          caption: 'Le 21 arrête la balle et la place… Le gardien a le temps de traverser.',
          moves: {
            A2: [[0.81, 0.335]],
            g2: [[0.91, 0.45]],
            d2: [[0.86, 0.48]],
          },
          texts: [{ at: [0.8, 0.24], text: 'Trop lent !', color: '#ff4d63' }],
        },
        {
          caption: 'Le tir arrive sur le gardien, bien placé. Il gèle la balle : mise au jeu.',
          moves: { g2: [[0.908, 0.445]] },
          shot: { at: [0.902, 0.44] },
          texts: [{ at: [0.8, 0.24], text: 'Trop tard', color: '#ff4d63' }],
        },
      ],
    },
    {
      name: 'Pas bon : tir sans angle',
      note: 'Le 14 lance de la ligne des buts alors que le 21 était seul : arrêt facile et la balle est à eux.',
      fromStep: 1,
      steps: [
        {
          caption: 'Le 14 descend jusqu’à la ligne des buts et lance sans angle. Arrêt facile.',
          moves: {
            A1: [[0.905, 0.77]],
            d1: [[0.88, 0.69]],
            g2: [[0.913, 0.57]],
          },
          shot: { at: [0.915, 0.585] },
          texts: [{ at: [0.82, 0.24], text: 'Le 21 était seul !', color: '#ff4d63' }],
        },
        {
          caption: 'Le gardien donne la balle au 10 dans le coin. Le 22 part le long de la bande.',
          moves: {
            d1: [[0.95, 0.7]],
            A1: [[0.86, 0.7]],
            a2: [[0.68, 0.86]],
          },
          pass: 'd1',
        },
        {
          caption: 'Le 10 relance le long de la bande. On a donné la balle pour rien.',
          moves: {
            d1: [[0.93, 0.8]],
            a2: [[0.62, 0.87]],
          },
          pass: 'a2',
        },
      ],
    },
  ],
});
