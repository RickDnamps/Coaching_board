import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

// Balle perdue en zone offensive : un presse, un ferme la bande, les deux autres reviennent.
// À retenir : balle perdue = sprint ! Si le presseur ne gagne pas la balle en 2 ou 3 secondes,
// il recule à son tour.
export default definePlay({
  id: 'perte-balle-4c4',
  title: 'Balle perdue : 1 presse, 1 ferme, 2 reviennent',
  description:
    'Les 3 secondes après une perte de balle décident du but : un presse, un ferme la bande, les deux autres reculent pour couvrir le haut et notre filet.',
  category: 'relance',
  format: '4c4',
  tags: ['perte de balle', 'transition', 'repli', 'échec avant', 'bande'],
  view: 'full',
  leagueDependent: false,
  pieces: {
    C: home('C', 14),
    A: home('A', 21),
    D1: home('D', 8),
    D2: home('D', 12),
    G: home('G', 30),
    d10: away('D', 10),
    a27: away('A', 27),
    c19: away('C', 19),
    a22: away('A', 22),
    g2: away('G', 1),
  },
  start: {
    C: [0.84, 0.7],
    A: [0.86, 0.4],
    D1: [0.7, 0.74],
    D2: [0.66, 0.4],
    G: [0.085, 0.5],
    d10: [0.9, 0.82],
    a27: [0.72, 0.9],
    c19: [0.8, 0.55],
    a22: [0.6, 0.28],
    g2: [0.915, 0.5],
  },
  ball: 'd10',
  startCaption: 'On attaque, mais le 10 de l’adversaire vient de nous voler la balle dans le coin. Le chrono part : 3 secondes !',
  startTexts: [{ at: [0.84, 0.6], text: '3 s', color: RED }],
  goodNote: 'Un seul joueur presse par l’intérieur, le 8 ferme la bande et intercepte, le 21 couvre le haut et le 12 protège notre filet.',
  steps: [
    {
      caption: 'Le 14 presse, le 8 ferme la bande. Le 21 recule au haut de la zone et le 12 recule entre le 22 et notre filet.',
      moves: {
        C: [[0.87, 0.775]],
        D1: [[0.78, 0.86]],
        A: [[0.68, 0.52]],
        D2: { to: [[0.5, 0.34]], style: 'backward' },
        c19: [[0.76, 0.6]],
      },
      texts: [{ at: [0.62, 0.66], text: '3 secondes !', color: GREEN }],
      zones: [{ at: [0.79, 0.87], r: 0.035, color: GREEN }],
    },
    {
      caption: 'Le 14 bloque le milieu : le 10 doit passer le long de la bande. Le 8 était là !',
      moves: {
        d10: [[0.89, 0.85]],
        C: [[0.87, 0.79]],
        D1: [[0.79, 0.87]],
        c19: [[0.78, 0.66]],
      },
      pass: [0.79, 0.87],
      texts: [{ at: [0.72, 0.78], text: 'Interception !', color: GREEN }],
    },
    {
      caption: 'Balle reprise : le 8 remet au 21 et on attaque encore. Le 12 est resté en haut, au cas où.',
      moves: {
        A: [[0.7, 0.46]],
        C: [[0.84, 0.48]],
        c19: [[0.81, 0.58]],
        d10: [[0.84, 0.84]],
        D2: [[0.56, 0.4]],
      },
      pass: 'A',
    },
  ],
  bad: [
    {
      note: 'Nos quatre joueurs foncent sur la balle : une passe au milieu et l’adversaire part à trois contre notre gardien.',
      fromStep: 0,
      steps: [
        {
          caption: 'Nos quatre joueurs foncent sur le 10. Personne ne surveille le milieu ni notre filet.',
          moves: {
            C: [[0.88, 0.9]],
            D1: [[0.84, 0.92]],
            A: [[0.875, 0.6], [0.94, 0.72]],
            D2: [[0.82, 0.86]],
            c19: [[0.77, 0.54]],
          },
          texts: [{ at: [0.7, 0.62], text: 'Tout le monde sur la balle', color: RED }],
          zones: [{ at: [0.77, 0.54], r: 0.04, color: RED }],
        },
        {
          caption: 'Le 10 passe au 19, seul au milieu : aucun de nos joueurs n’est là. Le 22 et le 27 partent déjà vers notre filet.',
          moves: {
            c19: [[0.72, 0.55]],
            a22: [[0.5, 0.27]],
            a27: [[0.6, 0.82]],
          },
          pass: 'c19',
        },
        {
          caption: 'Ils partent à trois. Nos quatre joueurs sont derrière le jeu : le gardien est seul contre trois.',
          moves: {
            c19: [[0.24, 0.5]],
            a22: [[0.2, 0.32]],
            a27: [[0.2, 0.68]],
            D2: [[0.5, 0.6]],
            D1: [[0.66, 0.76]],
            C: [[0.72, 0.8]],
            A: [[0.74, 0.62]],
            G: [[0.1, 0.5]],
          },
          pass: 'a27',
          texts: [{ at: [0.3, 0.15], text: '3 contre 0', color: RED }],
        },
        {
          caption: 'Le 27 lance dans le coin libre : le gardien ne peut pas couvrir trois joueurs seul. But contre nous.',
          moves: { G: [[0.09, 0.58]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
