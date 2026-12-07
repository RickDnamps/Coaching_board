import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'proteger-enclave-3c3',
  title: 'Protéger l’enclave',
  description: 'Reste entre la balle et le filet, palette dans les couloirs de passe. On laisse le porteur sur la bande, on ferme l’enclave.',
  category: 'defense',
  format: '3c3',
  tags: ['enclave', 'couloir de passe', 'palette'],
  view: 'left',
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
    D: [0.14, 0.64],
    C: [0.26, 0.55],
    A: [0.23, 0.36],
    G: [0.09, 0.54],
    c2: [0.17, 0.86],
    a2: [0.3, 0.3],
    d2: [0.36, 0.6],
    g2: [0.915, 0.5],
  },
  ball: 'c2',
  startCaption: 'Le 19 a la balle sur la bande. L’enclave (en jaune), c’est l’endroit le plus dangereux.',
  startZones: [{ at: [0.18, 0.5], r: 0.06 }],
  startTexts: [{ at: [0.17, 0.5], text: 'Enclave' }],
  goodNote: 'Un tir de la bande, c’est rarement un but. Un tir de l’enclave, souvent. Protège l’enclave !',
  steps: [
    {
      caption: 'Le 19 longe la bande : le 4 reste entre la balle et le filet, il ne court pas après.',
      moves: {
        c2: [[0.25, 0.88]],
        D: [[0.18, 0.68]],
        d2: [[0.28, 0.6]],
        C: [[0.23, 0.58]],
        a2: [[0.27, 0.38]],
        A: [[0.21, 0.42]],
        G: [[0.09, 0.55]],
      },
      zones: [{ at: [0.18, 0.5], r: 0.06 }],
      texts: [{ at: [0.38, 0.8], text: 'Entre la balle et le filet', color: GREEN }],
    },
    {
      caption: 'Il tente la passe dans l’enclave : la palette du 9 est dans le couloir. Interceptée !',
      moves: { C: [[0.25, 0.62]], d2: [[0.25, 0.52]], A: [[0.24, 0.29]] },
      pass: [0.25, 0.62],
      zones: [{ at: [0.18, 0.5], r: 0.06, color: GREEN }],
    },
    {
      caption: 'Le 9 relance au 17. On sort de la zone !',
      moves: { A: [[0.38, 0.3]], d2: [[0.2, 0.5]], c2: [[0.25, 0.8]] },
      pass: 'A',
    },
  ],
  bad: [
    {
      note: 'Le 4 a couru après le porteur jusqu’à la bande : l’enclave est vide et leur 3 s’y installe.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 4 court après le 19 jusqu’à la bande… l’enclave se vide.',
          moves: {
            c2: [[0.25, 0.88]],
            D: [[0.21, 0.87]],
            d2: [[0.25, 0.67], [0.165, 0.63]],
            C: [[0.23, 0.58]],
            a2: [[0.27, 0.38]],
            A: [[0.21, 0.42]],
            G: [[0.09, 0.56]],
          },
          texts: [{ at: [0.36, 0.78], text: 'Le 4 court à la bande !', color: RED }],
        },
        {
          caption: 'Passe dans l’enclave : leur 3 est seul.',
          moves: { d2: [[0.16, 0.58]] },
          pass: 'd2',
          zones: [{ at: [0.18, 0.5], r: 0.06, color: RED }],
          texts: [{ at: [0.34, 0.48], text: 'Enclave ouverte !', color: RED }],
        },
        {
          caption: 'Tir de l’enclave : but contre nous.',
          shot: 'butGauche',
        },
      ],
    },
  ],
});
