import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

// L'adversaire attaque vers notre filet (à gauche). Notre 8 est seul contre deux.
export default definePlay({
  id: 'defendre-2c1-4c4',
  title: 'Défendre le 2 contre 1 : je prends la passe',
  description: 'Seul contre deux, reste au milieu et coupe la passe : ton gardien s’occupe du tireur.',
  category: 'defense',
  format: '4c4',
  tags: ['2 contre 1', 'repli', 'ligne de passe', 'gardien'],
  view: 'left',
  leagueDependent: false,
  pieces: {
    D8: home('D', 8),
    C14: home('C', 14),
    A12: home('A', 12),
    D21: home('D', 21),
    G: home('G', 30),
    a22: away('A', 22),
    c19: away('C', 19),
    d10: away('D', 10),
    d27: away('D', 27),
    g2: away('G', 1),
  },
  start: {
    D8: [0.36, 0.5],
    C14: [0.66, 0.56],
    A12: [0.72, 0.22],
    D21: [0.78, 0.8],
    G: [0.085, 0.5],
    a22: [0.52, 0.35],
    c19: [0.52, 0.68],
    d10: [0.75, 0.4],
    d27: [0.8, 0.62],
    g2: [0.915, 0.5],
  },
  ball: 'a22',
  startCaption: 'Le 22 et le 19 arrivent à deux contre notre 8, tout seul. Le 14 revient de loin.',
  startTexts: [{ at: [0.36, 0.42], text: '2 contre 1', color: RED }],
  goodNote: 'Le 8 reste au milieu, bâton dans la ligne de passe. Le 22 doit lancer de côté et le gardien fait l’arrêt.',
  steps: [
    {
      caption: 'Le 8 recule au milieu, entre les deux. Il ne fonce pas : il attend le 14.',
      moves: {
        a22: [[0.36, 0.36]],
        c19: [[0.36, 0.68]],
        D8: { to: [[0.24, 0.54]], style: 'backward' },
        C14: [[0.43, 0.6]],
        A12: [[0.58, 0.3]],
        D21: [[0.62, 0.72]],
      },
      texts: [{ at: [0.24, 0.45], text: 'Le milieu !', color: GREEN }],
    },
    {
      caption: 'Pas de passe possible : le 22 doit lancer de côté, et le 14 arrive sur le 19. Le gardien prend le tireur et gèle la balle.',
      moves: {
        a22: [[0.2, 0.28]],
        c19: [[0.22, 0.68]],
        D8: { to: [[0.2, 0.56]], style: 'backward' },
        C14: [[0.27, 0.63]],
        G: [[0.09, 0.45]],
      },
      shot: { at: [0.095, 0.44] },
      zones: [{ at: [0.21, 0.5], r: 0.03, color: GREEN }],
      texts: [{ at: [0.14, 0.34], text: 'Arrêt !', color: GREEN }],
    },
    {
      caption: 'Arrêt de jeu, mise au jeu dans notre zone. Pas de but : le 8 a gagné assez de temps pour que le 14 revienne aider.',
      moves: {
        A12: [[0.4, 0.35]],
        D21: [[0.42, 0.7]],
      },
      texts: [{ at: [0.3, 0.2], text: '2 contre 1 défendu !', color: GREEN }],
    },
  ],
  bad: [
    {
      note: 'Le 8 fonce sur le porteur : le 22 passe juste avant et le 19 lance dans un filet presque vide.',
      fromStep: 1,
      steps: [
        {
          caption: 'Le 8 fonce sur le 22… qui passe juste avant qu’il arrive. Le gardien était placé devant le 22.',
          moves: {
            D8: [[0.31, 0.39]],
            a22: [[0.28, 0.34]],
            c19: [[0.24, 0.68]],
            G: [[0.09, 0.45]],
            C14: [[0.36, 0.62]],
            A12: [[0.5, 0.32]],
            D21: [[0.52, 0.7]],
          },
          pass: 'c19',
          texts: [{ at: [0.37, 0.47], text: 'Il fonce !', color: RED }],
        },
        {
          caption: 'Le 19 est seul : le gardien pousse vers lui, mais trop tard. But dans un filet presque vide.',
          moves: {
            c19: [[0.16, 0.62]],
            G: [[0.09, 0.48]],
            D8: [[0.26, 0.46]],
            C14: [[0.29, 0.63]],
          },
          shot: 'butGauche',
          texts: [{ at: [0.2, 0.8], text: 'Filet presque vide', color: RED }],
        },
      ],
    },
  ],
});
