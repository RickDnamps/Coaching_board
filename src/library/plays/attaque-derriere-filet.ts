import { away, definePlay, home } from '../dsl';

export default definePlay({
  id: 'derriere-filet-3c3',
  title: 'Jeu derrière le filet',
  description: 'Le porteur contourne derrière le filet : tout le monde le regarde. Un coéquipier arrive dans l’enclave et reçoit la passe pour un tir rapide.',
  category: 'attaque',
  format: '3c3',
  tags: ['derrière le filet', 'enclave', 'tir rapide'],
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
    C: [0.7, 0.36],
    A: [0.94, 0.8],
    D: [0.6, 0.56],
    G: [0.085, 0.5],
    c2: [0.68, 0.62],
    a2: [0.76, 0.4],
    d2: [0.88, 0.68],
    g2: [0.915, 0.5],
  },
  ball: 'A',
  startCaption: 'Le 17 a la balle dans le coin. Le 9 attend en haut, le 4 à la pointe.',
  goodNote: 'Derrière le filet, le porteur attire tous les regards : il faut un coéquipier qui fonce dans l’enclave.',
  steps: [
    {
      caption: 'Le 17 contourne derrière le filet. Le défenseur et le gardien le suivent des yeux.',
      moves: {
        A: [[0.965, 0.64], [0.975, 0.48]],
        d2: [[0.93, 0.64]],
        g2: [[0.915, 0.53]],
        a2: [[0.79, 0.44]],
        C: [[0.72, 0.36]],
        D: [[0.63, 0.52]],
        c2: [[0.68, 0.56]],
      },
    },
    {
      caption: 'Le 9 fonce dans l’enclave, dans le dos de son couvreur. Passe du derrière !',
      moves: {
        A: [[0.955, 0.32]],
        d2: [[0.975, 0.58], [0.975, 0.42]],
        g2: [[0.913, 0.45]],
        C: [[0.77, 0.46], [0.83, 0.47]],
        a2: [[0.8, 0.4]],
      },
      pass: 'C',
      zones: [{ at: [0.82, 0.5], r: 0.045, color: '#22d38a' }],
    },
    {
      caption: 'Tir rapide : le gardien est encore collé sur son poteau. But !',
      moves: { C: [[0.845, 0.48]], g2: [[0.913, 0.47]] },
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Personne ne va dans l’enclave : le porteur derrière le filet n’a aucune option.',
      fromStep: 1,
      steps: [
        {
          caption: 'Le 17 ressort derrière le filet… mais le 9 reste en haut à regarder.',
          moves: {
            A: [[0.955, 0.32]],
            d2: [[0.975, 0.58], [0.975, 0.4]],
            g2: [[0.913, 0.45]],
            C: { to: [[0.71, 0.34]], stop: true },
            a2: [[0.8, 0.38]],
          },
          zones: [{ at: [0.82, 0.5], r: 0.045, color: '#ff4d63' }],
          texts: [{ at: [0.8, 0.6], text: 'Personne dans l’enclave !', color: '#ff4d63' }],
        },
        {
          caption: 'Passe forcée vers le haut… le 22 était là. Interceptée.',
          moves: { a2: [[0.8, 0.33]] },
          pass: [0.8, 0.33],
        },
      ],
    },
  ],
});
