import { away, definePlay, home } from '../dsl';

// Leçon : on part quand NOTRE équipe a la balle, pas avant. En défense, on reste avec son joueur
// jusqu'à ce qu'on ait la balle. Dès qu'on l'a, le joueur du côté faible part le premier :
// là, le « pas de hors-jeu » devient une arme.
// L'adversaire attaque vers notre filet (à gauche). Nos joueurs défendent homme à homme.

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'partir-trop-tot-4c4',
  title: 'Partir trop tôt (attends qu’on ait la balle)',
  description: 'Pas de hors-jeu, mais on part en attaque seulement quand on a la balle. Sinon, on défend à 3 contre 4.',
  category: 'erreurs',
  format: '4c4',
  tags: ['patience', 'côté faible', 'contre-attaque', 'hors-jeu', 'repli'],
  view: 'full',
  pieces: {
    D8: home('D', 8),
    D12: home('D', 12),
    C14: home('C', 14),
    A21: home('A', 21),
    G: home('G', 30),
    a22: away('A', 22),
    c19: away('C', 19),
    d10: away('D', 10),
    d27: away('D', 27),
    g2: away('G', 1),
  },
  start: {
    D8: [0.17, 0.3],
    D12: [0.16, 0.56],
    C14: [0.3, 0.34],
    A21: [0.3, 0.72],
    G: [0.085, 0.5],
    a22: [0.2, 0.25],
    c19: [0.2, 0.6],
    d10: [0.35, 0.3],
    d27: [0.35, 0.7],
    g2: [0.915, 0.5],
  },
  ball: 'a22',
  startCaption: 'L’adversaire attaque notre filet. Chacun de nos joueurs couvre le sien. Le 21 est du côté faible (loin de la balle), sur le 27.',
  goodNote: 'Le 21 défend jusqu’à ce que le 12 ait la balle, puis il part. Le 12 file vers le coin et passe le long de la bande.',
  steps: [
    {
      caption: 'Le 21 reste avec son joueur tant que l’adversaire a la balle. Le 22 lance : arrêt du 30.',
      moves: { a22: [[0.22, 0.3]], A21: [[0.3, 0.7]], G: [[0.09, 0.47]] },
      shot: { at: [0.12, 0.44] },
      texts: [{ at: [0.3, 0.86], text: 'Je reste avec le 27', color: GREEN }],
    },
    {
      caption: 'Le 12 ramasse le retour avant le 19.',
      moves: { D12: [[0.135, 0.45]], c19: [[0.18, 0.57]] },
    },
    {
      caption: 'Le 12 a la balle. MAINTENANT le 21 peut partir, le long de la bande.',
      moves: {
        D12: [[0.12, 0.74]],
        c19: [[0.17, 0.68]],
        G: [[0.085, 0.5]],
        A21: [[0.3, 0.8], [0.4, 0.89]],
        d27: [[0.34, 0.74]],
      },
      texts: [{ at: [0.5, 0.8], text: 'On a la balle : GO !', color: GREEN }],
    },
    {
      caption: 'Passe sûre le long de la bande : on part en contre-attaque.',
      moves: { A21: [[0.46, 0.92]], D12: [[0.125, 0.78]], c19: [[0.16, 0.72]], d27: [[0.36, 0.77]] },
      pass: 'A21',
    },
  ],
  bad: [
    {
      note: 'Le 21 part en attaque pendant que l’adversaire a encore la balle : le 27 est seul et lance sans personne sur lui.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 21 part trop tôt. L’adversaire a encore la balle !',
          moves: {
            A21: [[0.34, 0.83], [0.55, 0.86]],
            d27: [[0.22, 0.72]],
            a22: [[0.22, 0.3]],
            G: [[0.09, 0.46]],
          },
          texts: [{ at: [0.3, 0.9], text: '3 contre 4 chez nous', color: RED }],
          zones: [{ at: [0.22, 0.72], r: 0.035, color: RED }],
        },
        {
          caption: 'Le 12 reste devant le 19. Passe au 27 : personne ne le couvre.',
          moves: { D12: [[0.14, 0.54]], c19: [[0.17, 0.58]], G: [[0.09, 0.475]], A21: [[0.62, 0.84]] },
          pass: 'd27',
          texts: [{ at: [0.62, 0.94], text: 'Il attend une passe…', color: RED }],
        },
        {
          caption: 'Tir libre, tout seul près du cercle, au premier poteau : but contre nous. Le 21 attendait une passe qui n’est jamais venue.',
          moves: { d27: [[0.2, 0.7]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
