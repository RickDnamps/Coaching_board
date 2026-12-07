import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';
const YELLOW = '#ffd23f';

// Le « traîneux » : un joueur adverse qui reste au centre pour attendre une longue passe.
// Pas de hors-jeu au dek : notre dernier joueur doit rester plus haut que la balle,
// entre le traîneux et notre filet.
export default definePlay({
  id: 'joueur-haut-4c4',
  title: 'Toujours un joueur en haut (contre le traîneux)',
  description:
    'Pas de hors-jeu au dek : un adversaire peut attendre au centre. Notre dernier joueur reste plus haut que la balle, entre lui et notre filet.',
  category: 'erreurs',
  format: '4c4',
  tags: ['dernier joueur', 'traîneux', 'longue passe', 'pas de hors-jeu', 'repli'],
  view: 'full',
  leagueDependent: false,
  pieces: {
    A: home('A', 21),
    C: home('C', 14),
    D1: home('D', 8),
    D2: home('D', 12),
    G: home('G', 30),
    a10: away('A', 10),
    c27: away('C', 27),
    d19: away('D', 19),
    t22: away('A', 22),
    g2: away('G', 1),
  },
  start: {
    A: [0.9, 0.82],
    C: [0.84, 0.56],
    D1: [0.7, 0.72],
    D2: [0.6, 0.45],
    G: [0.085, 0.5],
    a10: [0.88, 0.76],
    c27: [0.86, 0.4],
    d19: [0.72, 0.62],
    t22: [0.44, 0.3],
    g2: [0.915, 0.5],
  },
  ball: 'A',
  startCaption:
    'On attaque. Le 21 a la balle dans le coin. Leur 22 ne revient pas : il traîne au centre et attend une longue passe. C’est le « traîneux ». Notre 12 est notre dernier joueur.',
  goodNote:
    '« Qui est le dernier ? » doit toujours avoir une réponse. On attaque à trois ; le dernier reste plus haut que la balle, entre le traîneux et notre filet. Si tu descends, un coéquipier monte prendre ta place.',
  steps: [
    {
      caption:
        'Le 21 protège la balle dans le coin. Le 12 voit le 22 derrière lui : il recule entre le 22 et notre filet AVANT qu’on perde la balle.',
      moves: {
        D2: [[0.4, 0.36]],
      },
      zones: [{ at: [0.4, 0.36], r: 0.04, color: GREEN }],
      texts: [{ at: [0.4, 0.15], text: 'Qui est le dernier ?', color: YELLOW }],
    },
    {
      caption:
        'Le 21 se fait voler la balle par leur 10. Le 12 est déjà à la bonne place, le corps tourné pour voir la balle ET le 22.',
      moves: {
        A: [[0.91, 0.87]],
        a10: [[0.87, 0.84]],
      },
      pass: [0.87, 0.84],
      texts: [{ at: [0.4, 0.15], text: 'Le 12 est prêt', color: GREEN }],
    },
    {
      caption: 'Leur 10 tente la longue passe vers le 22. Le 12 voit la balle venir : il avance et l’intercepte !',
      moves: {
        D2: [[0.48, 0.35]],
        A: [[0.9, 0.8]],
        D1: [[0.62, 0.66]],
        C: [[0.8, 0.6]],
        d19: [[0.74, 0.5]],
      },
      pass: [0.48, 0.35],
      texts: [{ at: [0.48, 0.22], text: 'Interception !', color: GREEN }],
    },
    {
      caption: 'Le 12 remet la balle au 8 en zone et reste en haut, toujours entre le 22 et notre filet. On attaque encore.',
      moves: {
        D2: [[0.45, 0.38]],
        D1: [[0.66, 0.6]],
        C: [[0.82, 0.56]],
        d19: [[0.72, 0.56]],
        t22: [[0.55, 0.26]],
      },
      pass: 'D1',
    },
  ],
  bad: [
    {
      name: 'Pas bon : tout le monde en bas',
      note: 'Nos quatre joueurs sont descendus sous les cercles : une seule longue passe et le 22 part seul en échappée.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 12 descend « pour aider » et le 8 aussi. Le 21 perd la balle : nos quatre joueurs sont en bas. Personne ne surveille le 22.',
          moves: {
            D2: [[0.8, 0.62]],
            D1: [[0.84, 0.7]],
            A: [[0.91, 0.87]],
            a10: [[0.87, 0.84]],
          },
          pass: [0.87, 0.84],
          zones: [{ at: [0.44, 0.3], r: 0.04, color: RED }],
          texts: [{ at: [0.44, 0.15], text: 'Qui est le dernier ?', color: RED }],
        },
        {
          caption: 'Au dek, il n’y a pas de hors-jeu : la longue passe est permise. Le 22 est tout seul.',
          moves: {
            t22: [[0.32, 0.4]],
            D2: [[0.7, 0.55]],
          },
          pass: 't22',
          texts: [{ at: [0.36, 0.2], text: 'Pas de hors-jeu !', color: RED }],
        },
        {
          caption: 'Échappée. Le 12 court derrière, beaucoup trop loin. But contre nous.',
          moves: {
            t22: [[0.16, 0.48]],
            D2: [[0.45, 0.47]],
            G: [[0.085, 0.48]],
          },
          shot: 'butGauche',
        },
      ],
    },
    {
      name: 'Pas bon : du mauvais côté',
      note: 'Le 12 reste en haut, mais du mauvais côté du 22 : le 22 part le premier vers notre filet et le 12 ne le rattrape jamais.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 12 est resté en haut… mais il est à côté du 22, plus loin de notre filet que lui. Le 21 perd la balle.',
          moves: {
            D2: [[0.5, 0.28]],
            D1: [[0.64, 0.56]],
            A: [[0.91, 0.87]],
            a10: [[0.87, 0.84]],
          },
          pass: [0.87, 0.84],
          zones: [{ at: [0.5, 0.28], r: 0.04, color: RED }],
          texts: [{ at: [0.5, 0.14], text: 'Mauvais côté', color: RED }],
        },
        {
          caption: 'Longue passe : le 22 part vers notre filet le premier. Le 12 doit se retourner : il a trois pas de retard.',
          moves: {
            t22: [[0.3, 0.36]],
            D2: [[0.44, 0.3]],
          },
          pass: 't22',
        },
        {
          caption: 'But. Rester en haut, c’est bien. Rester DU BON CÔTÉ (entre lui et notre filet), c’est mieux.',
          moves: {
            t22: [[0.16, 0.46]],
            D2: [[0.26, 0.4]],
            G: [[0.085, 0.47]],
          },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
