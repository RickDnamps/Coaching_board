import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'carre-4c4',
  title: 'Le carré en 4c4',
  description: 'Deux joueurs bas, deux joueurs hauts : le carré protège le milieu et laisse l’extérieur à l’adversaire.',
  category: 'defense',
  format: '4c4',
  tags: ['carré', 'zone', 'enclave'],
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
    D: [0.14, 0.38],
    D2: [0.14, 0.62],
    C: [0.27, 0.38],
    A: [0.27, 0.62],
    G: [0.085, 0.5],
    d2: [0.4, 0.32],
    e2: [0.4, 0.68],
    a2: [0.24, 0.14],
    c2: [0.24, 0.86],
    g2: [0.915, 0.5],
  },
  ball: 'd2',
  startCaption: 'Le carré : le 4 et le 7 en bas, le 9 et le 17 en haut. Le milieu est fermé.',
  startZones: [{ at: [0.2, 0.5], r: 0.075 }],
  startTexts: [{ at: [0.2, 0.5], text: 'Le milieu' }],
  goodNote: 'Le carré garde sa forme : on donne l’extérieur, jamais le milieu.',
  steps: [
    {
      caption: 'Passe sur la bande : le carré glisse un peu vers la balle, mais garde sa forme.',
      moves: {
        a2: [[0.22, 0.12]],
        d2: [[0.38, 0.3]],
        e2: [[0.38, 0.64]],
        c2: [[0.22, 0.8]],
        D: [[0.13, 0.34]],
        C: [[0.25, 0.33]],
        A: [[0.27, 0.56]],
        D2: [[0.14, 0.57]],
        G: [[0.09, 0.46]],
      },
      pass: 'a2',
      texts: [{ at: [0.36, 0.1], text: 'L’extérieur : on le laisse', color: GREEN }],
    },
    {
      caption: 'Le 22 descend le long de la bande et tire sans angle : arrêt facile du 30.',
      moves: {
        a2: [[0.13, 0.14]],
        D: [[0.12, 0.3]],
        C: [[0.22, 0.3]],
        G: [[0.088, 0.47]],
      },
      shot: { at: [0.09, 0.47] },
      zones: [{ at: [0.2, 0.5], r: 0.07, color: GREEN }],
    },
  ],
  bad: [
    {
      note: 'Le carré s’écrase vers la balle : plus personne ne couvre la pointe de l’autre côté.',
      fromStep: 0,
      steps: [
        {
          caption: 'Passe sur la bande… et les quatre s’écrasent vers la balle.',
          moves: {
            a2: [[0.22, 0.12]],
            d2: [[0.38, 0.3]],
            e2: [[0.34, 0.6]],
            c2: [[0.2, 0.72]],
            D: [[0.13, 0.24]],
            C: [[0.23, 0.2]],
            A: [[0.25, 0.34]],
            D2: [[0.14, 0.42]],
            G: [[0.09, 0.44]],
          },
          pass: 'a2',
          texts: [{ at: [0.36, 0.76], text: 'Pointe toute seule !', color: RED }],
        },
        {
          caption: 'Passe de l’autre côté : leur 8 est complètement libre. Le 19 va devant le filet.',
          moves: { e2: [[0.3, 0.58]], A: [[0.25, 0.42]], c2: [[0.13, 0.6]] },
          pass: 'e2',
          zones: [{ at: [0.3, 0.58], r: 0.04, color: RED }],
        },
        {
          caption: 'Tir de la pointe, le 30 est masqué : but contre nous.',
          moves: { G: [[0.09, 0.5]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
