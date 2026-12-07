import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'erreur-filet-seul-3c3',
  title: 'Le filet laissé seul',
  description: 'Quand la balle est dans notre coin, il faut toujours quelqu’un devant notre filet. Sinon : passe au deuxième poteau et but.',
  category: 'erreurs',
  format: '3c3',
  tags: ['devant le filet', 'deuxième poteau', 'couverture'],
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
    D: [0.14, 0.76],
    C: [0.24, 0.68],
    A: [0.2, 0.4],
    G: [0.09, 0.56],
    c2: [0.08, 0.85],
    a2: [0.28, 0.3],
    d2: [0.36, 0.6],
    g2: [0.915, 0.5],
  },
  ball: 'c2',
  startCaption: 'Leur 19 a la balle dans notre coin. Leur 22 rôde de l’autre côté.',
  goodNote: 'Deux joueurs dans le coin, c’est assez. Le troisième reste devant le filet, quoi qu’il arrive.',
  steps: [
    {
      caption: 'Le 4 et le 9 vont au coin… mais le 17 reste devant notre filet.',
      moves: {
        c2: [[0.12, 0.87]],
        D: [[0.1, 0.81]],
        C: [[0.18, 0.8]],
        a2: [[0.15, 0.36]],
        A: [[0.13, 0.46]],
        d2: [[0.32, 0.62]],
        G: [[0.09, 0.57]],
      },
      zones: [{ at: [0.13, 0.46], r: 0.035, color: GREEN }],
      texts: [{ at: [0.25, 0.46], text: 'Le 17 garde le filet', color: GREEN }],
    },
    {
      caption: 'Passe au deuxième poteau vers le 22 : le 17 est là, il l’intercepte.',
      moves: { A: [[0.13, 0.42]] },
      pass: [0.13, 0.42],
    },
    {
      caption: 'Le 17 sort la balle par le côté libre, le 9 vient en soutien.',
      moves: { A: [[0.2, 0.48], [0.34, 0.28]], C: [[0.34, 0.58]], d2: [[0.36, 0.5]] },
    },
  ],
  bad: [
    {
      note: 'Les trois sont allés dans le coin : personne devant le filet, le 22 marque au deuxième poteau.',
      fromStep: 0,
      steps: [
        {
          caption: 'Tout le monde fonce dans le coin…',
          moves: {
            c2: [[0.12, 0.87]],
            D: [[0.1, 0.81]],
            C: [[0.17, 0.8]],
            A: [[0.2, 0.72]],
            a2: [[0.15, 0.38]],
            d2: [[0.32, 0.62]],
            G: [[0.09, 0.57]],
          },
          texts: [
            { at: [0.3, 0.92], text: 'Tout le monde dans le coin !', color: RED },
            { at: [0.25, 0.48], text: 'Filet seul !', color: RED },
          ],
          zones: [{ at: [0.13, 0.45], r: 0.035, color: RED }],
        },
        {
          caption: 'Passe au deuxième poteau : le 22 est tout seul.',
          moves: { a2: [[0.13, 0.44]] },
          pass: 'a2',
        },
        {
          caption: 'Le 30 glisse trop tard : but contre nous.',
          moves: { G: [[0.09, 0.55]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
