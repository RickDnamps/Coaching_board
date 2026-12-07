import { away, definePlay, home } from '../dsl';

// Point clé : le bâton de ton adversaire est ta responsabilité. Ton corps côté filet, un peu de côté
// pour ne pas cacher ton gardien, et tu soulèves son bâton au moment du tir, sans frapper ni accrocher.
// Le retour va dans le coin. Ne te couche jamais sur la balle dans la zone du gardien (HBLL 7.10).

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'devant-filet-defense-4c4',
  title: 'Devant notre filet : occupe-toi de son bâton',
  description:
    'Le joueur adverse devant notre filet ne doit pas dévier le tir : on soulève son bâton, sans le retenir, et on envoie le retour dans le coin.',
  category: 'defense',
  format: '4c4',
  tags: ['devant le filet', 'bâton', 'déviation', 'retour', 'zone du gardien'],
  view: 'left',
  pieces: {
    D1: home('D', 12),
    D2: home('D', 8),
    C: home('C', 14),
    A: home('A', 21),
    G: home('G', 30),
    d2: away('D', 10),
    c2: away('C', 19),
    a2: away('A', 22),
    d3: away('D', 27),
    g2: away('G', 1),
  },
  start: {
    D1: [0.13, 0.62],
    D2: [0.2, 0.72],
    C: [0.3, 0.56],
    A: [0.32, 0.7],
    G: [0.09, 0.5],
    d2: [0.37, 0.4],
    c2: [0.17, 0.52],
    a2: [0.2, 0.82],
    d3: [0.38, 0.78],
    g2: [0.915, 0.5],
  },
  ball: 'd2',
  startCaption: 'Leur 10 a la balle à la pointe. Leur 19 est planté devant notre filet, juste hors de la zone du gardien.',
  goodNote: 'Le 12 garde la bonne position, soulève le bâton du 19 au moment du tir et sort le retour vers la bande.',
  steps: [
    {
      caption: 'Le 12 monte du poteau du bas et se place entre le 19 et le filet, un peu en bas pour ne pas cacher son gardien. Le 14 presse le tireur de côté.',
      moves: {
        D1: [[0.15, 0.56]],
        c2: [[0.17, 0.5]],
        d2: [[0.34, 0.42]],
        C: [[0.33, 0.5]],
      },
      texts: [{ at: [0.2, 0.63], text: 'Entre le 19 et ton filet', color: GREEN }],
    },
    {
      caption: 'Au moment du tir, le 12 soulève le bâton du 19, sans le retenir : pas de déviation. Arrêt du gardien.',
      moves: {
        D1: [[0.155, 0.535]],
        G: [[0.095, 0.49]],
      },
      shot: { at: [0.105, 0.465] },
      texts: [{ at: [0.24, 0.62], text: 'Bâton soulevé !', color: GREEN }],
    },
    {
      caption: 'Le retour sort de côté : le 12 le ramasse avant le 19.',
      moves: {
        D1: [[0.13, 0.59]],
        c2: [[0.17, 0.6]],
        a2: [[0.19, 0.76]],
        D2: [[0.27, 0.8], [0.3, 0.92]],
      },
      pass: [0.12, 0.58],
    },
    {
      caption: 'Le 12 file vers le coin et passe au 8 le long de la bande. Jamais au milieu !',
      moves: {
        D1: [[0.1, 0.76]],
        a2: [[0.15, 0.72]],
      },
      pass: 'D2',
      texts: [{ at: [0.3, 0.84], text: 'Coin et bande', color: GREEN }],
    },
  ],
  bad: [
    {
      note: 'Le 12 recule jusque sur son filet et regarde le tireur : le 19 a le bâton libre et dévie le tir.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 12 recule jusqu’au poteau et regarde le tireur. Le 19 est seul devant le filet : son bâton est libre.',
          moves: {
            D1: [[0.105, 0.6]],
            c2: [[0.15, 0.47]],
            d2: [[0.34, 0.42]],
            C: [[0.33, 0.5]],
            G: [[0.09, 0.455]],
          },
          texts: [
            { at: [0.12, 0.67], text: 'Trop collé au filet', color: RED },
            { at: [0.17, 0.41], text: 'Bâton libre !', color: RED },
          ],
        },
        {
          caption: 'Le 10 lance… la balle arrive sur le bâton libre du 19.',
          moves: { c2: [[0.147, 0.462]] },
          shot: { at: [0.139, 0.44] },
        },
        {
          caption: 'Le 19 la dévie dans l’autre coin : le gardien ne peut rien faire. But contre nous.',
          shot: 'butGauche',
        },
      ],
    },
    {
      note: 'Le 12 se couche sur la balle dans la zone du gardien : à la HBLL, c’est un tir de pénalité contre nous. Laisse ton gardien la couvrir.',
      fromStep: 2,
      steps: [
        {
          caption: 'Le retour reste dans la zone du gardien et le 12 se couche dessus. C’est un tir de pénalité contre nous ! Laisse ton gardien la couvrir, ou pousse-la avec ton bâton.',
          moves: {
            D1: [[0.105, 0.565]],
            c2: [[0.17, 0.6]],
          },
          pass: [0.098, 0.55],
          zones: [{ at: [0.087, 0.5], r: 0.035, color: RED }],
          texts: [
            { at: [0.12, 0.66], text: 'Couché sur la balle !', color: RED },
            { at: [0.22, 0.36], text: 'Tir de pénalité !', color: RED },
          ],
        },
      ],
    },
  ],
});
