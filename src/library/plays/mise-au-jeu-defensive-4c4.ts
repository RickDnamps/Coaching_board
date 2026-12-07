import { away, definePlay, home } from '../dsl';

// Leçon : avant le sifflet, chacun sait qui il prend. Gagnée : vers l'arrière, puis la bande.
// Perdue : je prends mon joueur TOUT DE SUITE. À la HBLL (4c4 adulte et Dek Junior, règle 2.7),
// il y a une mise au jeu après chaque arrêt de jeu, donc on la pratique souvent.
// Le centre attend que la balle touche le sol.
export default definePlay({
  id: 'mise-au-jeu-defensive-4c4',
  title: 'Mise au jeu dans notre zone',
  description: 'À la HBLL, il y a une mise au jeu après chaque arrêt de jeu : chacun connaît son joueur avant le sifflet.',
  category: 'miseaujeu',
  format: '4c4',
  tags: ['mise au jeu', 'zone défensive', 'couverture', 'sortie de zone', 'bande'],
  view: 'left',
  leagueDependent: true,
  pieces: {
    C: home('C', 14),
    A: home('A', 21),
    D1: home('D', 8),
    D2: home('D', 12),
    G: home('G', 30),
    c2: away('C', 19),
    a2: away('A', 22),
    d2: away('D', 10),
    d3: away('D', 27),
    g2: away('G', 1),
  },
  start: {
    C: [0.188, 0.74],
    A: [0.225, 0.82],
    D1: [0.12, 0.62],
    D2: [0.13, 0.4],
    G: [0.085, 0.5],
    c2: [0.212, 0.74],
    a2: [0.27, 0.89],
    d2: [0.38, 0.6],
    d3: [0.34, 0.3],
    g2: [0.915, 0.5],
  },
  ball: [0.2, 0.74],
  startCaption: 'Mise au jeu dans notre zone. Chacun sait qui il prend : le 21 se place entre le 22 et notre filet.',
  goodNote: 'Chacun a un rôle avant le sifflet : le 14 gagne vers l’arrière, le 21 se place entre le 22 et notre filet, le 8 sort la balle par la bande.',
  steps: [
    {
      caption: 'La balle touche le sol : le 14 la gagne et la tire vers l’arrière. Le 21 colle le 22.',
      moves: { C: [[0.177, 0.713]], A: [[0.235, 0.83]] },
      zones: [{ at: [0.25, 0.86], r: 0.035, color: '#22d38a' }],
    },
    {
      caption: 'Le 14 remet la balle au 8. Le 22 lâche le 21 pour courir après le 8.',
      moves: {
        a2: [[0.24, 0.93], [0.17, 0.8]],
        c2: [[0.23, 0.6]],
        D2: [[0.15, 0.5]],
        d3: [[0.3, 0.36]],
      },
      pass: 'D1',
    },
    {
      caption: 'Le 22 arrive par l’intérieur : le 8 file vers le coin, du côté libre. Le 21 se libère le long de la bande : passe !',
      moves: {
        D1: [[0.11, 0.72], [0.1, 0.8]],
        a2: [[0.145, 0.74]],
        A: [[0.27, 0.855], [0.31, 0.91]],
      },
      pass: 'A',
    },
    {
      caption: 'Le 21 file le long de la bande, le 14 suit en appui. Sortie de zone !',
      moves: {
        A: [[0.46, 0.92]],
        C: [[0.36, 0.66]],
        c2: [[0.3, 0.55]],
        d2: [[0.42, 0.82]],
      },
      zones: [{ at: [0.46, 0.92], r: 0.035, color: '#22d38a' }],
    },
  ],
  bad: [
    {
      note: 'Mise au jeu perdue et le 21 ne prend pas son joueur : le 22 lance seul de l’enclave.',
      fromStep: 0,
      steps: [
        {
          caption: 'Mise au jeu perdue : le 19 tire la balle vers l’arrière. Le 21 reste planté et laisse partir le 22.',
          moves: {
            c2: [[0.222, 0.715]],
            a2: [[0.27, 0.7], [0.2, 0.56]],
          },
          texts: [{ at: [0.23, 0.95], text: 'Le 21 regarde la balle', color: '#ff4d63' }],
        },
        {
          caption: 'Le 19 remet la balle au 10, à la pointe. Le 22 est déjà devant notre filet.',
          pass: 'd2',
          zones: [{ at: [0.2, 0.56], r: 0.035, color: '#ff4d63' }],
        },
        {
          caption: 'Le 10 passe au 22 : il est seul dans l’enclave.',
          moves: { a2: [[0.19, 0.55]] },
          pass: 'a2',
          texts: [{ at: [0.24, 0.47], text: 'Personne sur le 22', color: '#ff4d63' }],
        },
        {
          caption: 'Tir libre et but contre nous. C’était le joueur du 21.',
          moves: { G: [[0.085, 0.53]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
