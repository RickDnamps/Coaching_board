import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

// L'adversaire attaque vers notre filet (à gauche). Trois attaquants contre nos deux défenseurs,
// le 14 revient de loin par le milieu.
export default definePlay({
  id: 'defendre-3c2-4c4',
  title: 'Défendre le 3 contre 2',
  description: 'Les deux défenseurs ferment le milieu ensemble, et celui qui revient prend le joueur libre en coupant la passe.',
  category: 'defense',
  format: '4c4',
  tags: ['3 contre 2', 'repli', 'milieu', 'ligne de passe'],
  view: 'left',
  leagueDependent: false,
  pieces: {
    D8: home('D', 8),
    D12: home('D', 12),
    C14: home('C', 14),
    A21: home('A', 21),
    G: home('G', 30),
    c22: away('C', 22),
    a19: away('A', 19),
    a10: away('A', 10),
    d27: away('D', 27),
    g2: away('G', 1),
  },
  start: {
    D8: [0.34, 0.38],
    D12: [0.34, 0.62],
    C14: [0.62, 0.42],
    A21: [0.8, 0.3],
    G: [0.085, 0.5],
    c22: [0.52, 0.5],
    a19: [0.5, 0.2],
    a10: [0.5, 0.8],
    d27: [0.75, 0.5],
    g2: [0.915, 0.5],
  },
  ball: 'c22',
  startCaption: 'L’adversaire arrive à 3 contre 2 : le 22, le 19 et le 10 contre notre 8 et notre 12. Le 14 revient de loin.',
  startTexts: [{ at: [0.34, 0.5], text: '3 contre 2', color: RED }],
  goodNote: 'On défend d’abord le milieu, puis chacun prend un joueur. Le 14 revient vers notre filet, pas vers la balle, et met son bâton dans la ligne de passe vers le 19.',
  steps: [
    {
      caption: 'Le 8 et le 12 reculent ensemble au milieu. Le 14 revient par le centre.',
      moves: {
        D8: { to: [[0.24, 0.42]], style: 'backward' },
        D12: { to: [[0.24, 0.6]], style: 'backward' },
        c22: [[0.38, 0.5]],
        a19: [[0.32, 0.2]],
        a10: [[0.32, 0.8]],
        C14: [[0.42, 0.4]],
        A21: [[0.6, 0.32]],
        d27: [[0.62, 0.55]],
      },
      zones: [{ at: [0.24, 0.51], r: 0.035, color: GREEN }],
      texts: [{ at: [0.16, 0.36], text: 'Le milieu d’abord !', color: GREEN }],
    },
    {
      caption: 'Le 12 prend le 10, le 8 reste devant le porteur, et le 14 revient se placer entre le 22 et le 19, bâton dans la ligne de passe.',
      moves: {
        c22: [[0.3, 0.46]],
        D8: { to: [[0.23, 0.46]], style: 'backward' },
        D12: [[0.2, 0.69]],
        a10: [[0.22, 0.76]],
        a19: [[0.22, 0.24]],
        C14: [[0.26, 0.33]],
        A21: [[0.42, 0.32]],
        d27: [[0.48, 0.55]],
      },
      texts: [{ at: [0.32, 0.27], text: 'Je coupe la passe', color: GREEN }],
    },
    {
      caption: 'Le 22 essaie de passer au 19… la passe frappe le bâton du 14. 3 contre 2 défendu !',
      moves: {
        C14: [[0.25, 0.32]],
        a19: [[0.215, 0.27]],
      },
      pass: [0.25, 0.32],
      texts: [{ at: [0.3, 0.2], text: 'Interception !', color: GREEN }],
    },
    {
      caption: 'Le 14 relance tout de suite au 21 : on repart à l’attaque.',
      moves: {
        C14: [[0.28, 0.31]],
        A21: [[0.5, 0.3]],
        c22: [[0.33, 0.44]],
      },
      pass: 'A21',
    },
  ],
  bad: [
    {
      note: 'Le 8 et le 12 vont tous les deux sur le porteur : le 10 est seul et marque.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 8 et le 12 foncent tous les deux sur le 22. Les côtés sont vides.',
          moves: {
            D8: [[0.37, 0.42]],
            D12: [[0.37, 0.49]],
            c22: [[0.42, 0.52]],
            a19: [[0.26, 0.2]],
            a10: [[0.26, 0.8]],
            C14: [[0.44, 0.4]],
            A21: [[0.6, 0.32]],
            d27: [[0.62, 0.55]],
          },
          texts: [{ at: [0.37, 0.33], text: 'Deux sur le porteur', color: RED }],
        },
        {
          caption: 'Une passe et le 10 est seul sur le côté, personne avec lui. Le 12 se retourne trop tard.',
          moves: {
            c22: [[0.41, 0.55]],
            a10: [[0.18, 0.76]],
            D12: [[0.35, 0.5]],
            C14: [[0.4, 0.34], [0.32, 0.33]],
          },
          pass: 'a10',
          texts: [{ at: [0.18, 0.88], text: 'Seul !', color: RED }],
        },
        {
          caption: 'Le 10 coupe devant le filet et lance dans le haut. But contre nous.',
          moves: {
            a10: [[0.15, 0.56]],
            G: [[0.088, 0.55]],
            D12: [[0.24, 0.63]],
            D8: [[0.3, 0.47]],
          },
          shot: 'butGauche',
          texts: [{ at: [0.2, 0.3], text: 'But contre nous', color: RED }],
        },
      ],
    },
  ],
});
