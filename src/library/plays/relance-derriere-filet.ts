import { away, definePlay, home } from '../dsl';

export default definePlay({
  id: 'relance-derriere-filet-3c3',
  title: 'Relance derrière le filet',
  description: 'Notre gardien gèle la balle : on relance de derrière notre filet. Un joueur s’offre le long de la bande, un autre au centre. On joue vite : 3 à 5 secondes selon la ligue.',
  category: 'relance',
  format: '3c3',
  tags: ['relance', 'compte de 5 s', 'sortie de zone', 'bande'],
  view: 'left',
  leagueDependent: true,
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
    C: [0.2, 0.42],
    A: [0.13, 0.8],
    D: [0.035, 0.4],
    G: [0.085, 0.5],
    c2: [0.2, 0.55],
    a2: [0.22, 0.72],
    d2: [0.42, 0.45],
    g2: [0.915, 0.5],
  },
  ball: 'D',
  startCaption: 'Notre gardien a gelé la balle. Le 4 relance de derrière notre filet. Les adversaires reculent.',
  startTexts: [{ at: [0.06, 0.22], text: '3 à 5 s !' }],
  goodNote: 'Deux options tout de suite : une sur la bande, une au centre. Le 4 joue la balle sans attendre.',
  steps: [
    {
      caption: 'Le 17 monte le long de la bande, le 9 se démarque au centre. Le 4 sort du filet.',
      moves: {
        A: [[0.2, 0.86], [0.28, 0.87]],
        C: [[0.26, 0.4], [0.32, 0.46]],
        D: [[0.045, 0.66]],
        a2: [[0.24, 0.7]],
        c2: [[0.26, 0.52]],
      },
      zones: [
        { at: [0.28, 0.87], r: 0.04, color: '#22d38a' },
        { at: [0.32, 0.46], r: 0.04, color: '#22d38a' },
      ],
    },
    {
      caption: 'En moins de 3 secondes : passe au 17 sur la bande.',
      moves: { A: [[0.38, 0.87]], a2: [[0.3, 0.72]], C: [[0.4, 0.5]], c2: [[0.32, 0.54]], d2: [[0.46, 0.42]] },
      pass: 'A',
    },
    {
      caption: 'Le 17 remet au 9 au centre : on sort de zone en vitesse.',
      moves: { A: [[0.45, 0.84]], a2: [[0.38, 0.76]], C: [[0.47, 0.56]], d2: { to: [[0.52, 0.48]], style: 'backward' }, D: [[0.16, 0.62]] },
      pass: 'C',
    },
  ],
  bad: [
    {
      note: 'Tout le monde reste collé derrière et le 4 attend : compte de 5 s, la balle va à l’adversaire.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 4 attend… le 17 et le 9 restent tout près de lui, en bas.',
          moves: {
            A: { to: [[0.12, 0.74]], stop: true },
            C: { to: [[0.14, 0.38]], stop: true },
            a2: [[0.18, 0.68]],
            c2: [[0.18, 0.44]],
          },
          texts: [{ at: [0.06, 0.22], text: '1… 2… 3…', color: '#ff4d63' }],
        },
        {
          caption: 'Personne n’est ouvert, le 4 hésite encore… Trop tard !',
          moves: { D: { to: [[0.04, 0.36]], stop: true }, d2: [[0.32, 0.48]] },
          zones: [{ at: [0.04, 0.37], r: 0.03, color: '#ff4d63' }],
          texts: [{ at: [0.12, 0.2], text: 'Compte de 5 s !', color: '#ff4d63' }],
        },
      ],
    },
  ],
});
