import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'echec-avant-1-4c4',
  title: 'L’échec avant : 1 pousse, 2 ferment, 1 couvre',
  description:
    'Un seul de nos joueurs pousse le porteur en angle. Deux autres coupent les passes et le dernier reste en haut contre le joueur qui traîne au centre.',
  category: 'defense',
  format: '4c4',
  tags: ['échec avant', 'pression', 'angle', 'couloir de passe', 'joueur qui traîne'],
  view: 'full',
  leagueDependent: false,
  pieces: {
    F21: home('C', 21),
    F14: home('A', 14),
    F8: home('A', 8),
    D12: home('D', 12),
    G: home('G', 30),
    a10: away('D', 10),
    a27: away('A', 27),
    a19: away('C', 19),
    a22: away('A', 22),
    g2: away('G', 1),
  },
  start: {
    F21: [0.8, 0.34],
    F14: [0.72, 0.72],
    F8: [0.68, 0.46],
    D12: [0.54, 0.42],
    G: [0.085, 0.5],
    a10: [0.975, 0.5],
    a27: [0.84, 0.86],
    a19: [0.8, 0.52],
    a22: [0.6, 0.26],
    g2: [0.915, 0.5],
  },
  ball: 'a10',
  startCaption: 'Leur 10 a la balle derrière son filet. Leur 22 traîne en haut, près du centre.',
  goodNote:
    'Une seule pression, en angle. Les autres ferment les passes et le 12 surveille le joueur qui traîne au centre. À la HBLL, si le porteur reste immobile derrière son filet, l’arbitre compte 5 secondes : ta pression l’oblige à sortir.',
  steps: [
    {
      caption: 'Le 21 arrive en angle et pousse le 10 vers un seul côté.',
      moves: {
        F21: [
          [0.92, 0.37],
          [0.975, 0.46],
        ],
        a10: [[0.975, 0.6]],
        F14: [[0.82, 0.8]],
        F8: [[0.76, 0.58]],
        D12: [[0.54, 0.32]],
      },
      texts: [{ at: [0.7, 0.12], text: '1 pousse, 2 ferment, 1 couvre', color: GREEN }],
    },
    {
      caption: 'Le 10 doit sortir et le 19 descend l’aider. Sa passe vers le 27 frappe le bâton du 14.',
      moves: {
        a10: [[0.92, 0.72]],
        F21: [
          [0.976, 0.56],
          [0.95, 0.65],
        ],
        a19: [[0.9, 0.685]],
        F14: [[0.875, 0.8]],
        g2: [[0.915, 0.56]],
      },
      pass: [0.88, 0.795],
      zones: [{ at: [0.875, 0.8], r: 0.03, color: GREEN }],
    },
    {
      caption: 'Le 14 passe tout de suite au 8 : le 19 a quitté le centre, le 8 est seul dans l’enclave. Le 27 arrive trop tard.',
      moves: {
        F8: [[0.8, 0.5]],
        a27: [[0.88, 0.86]],
      },
      pass: 'F8',
      texts: [{ at: [0.72, 0.42], text: 'Seul !', color: GREEN }],
    },
    {
      caption: 'Le 8 tire dans le coin libre : but ! Tout part de l’échec avant.',
      moves: { F8: [[0.82, 0.5]], g2: [[0.913, 0.525]] },
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Trois de nos joueurs foncent sur le porteur : une seule passe vers le coin les élimine, et l’adversaire part à 2 contre 1 contre le 12.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 21, le 14 et le 8 foncent tous sur le 10. Le 12 reste en haut, seul.',
          moves: {
            F21: [
              [0.92, 0.37],
              [0.975, 0.43],
              [0.975, 0.53],
            ],
            a10: [[0.975, 0.63]],
            F14: [[0.89, 0.67]],
            F8: [
              [0.76, 0.6],
              [0.9, 0.6],
            ],
            D12: [[0.54, 0.36]],
          },
          texts: [{ at: [0.8, 0.2], text: 'Trois sur la balle !', color: RED }],
        },
        {
          caption: 'Le 10 se faufile et passe au 27 dans le coin. Une seule passe et nos trois joueurs sont pris derrière.',
          moves: { a10: [[0.972, 0.68]], a27: [[0.92, 0.93]] },
          pass: 'a27',
        },
        {
          caption: 'L’adversaire part. Le 12 est seul contre deux.',
          moves: {
            a27: [[0.84, 0.88]],
            a19: [[0.68, 0.6]],
            a22: [[0.48, 0.28]],
            F8: [[0.84, 0.56]],
            F14: [[0.88, 0.7]],
          },
          pass: 'a19',
        },
        {
          caption: 'But. Trois joueurs sur la balle, c’est deux de trop.',
          moves: {
            a19: [[0.24, 0.58]],
            a22: [[0.24, 0.3]],
            D12: [[0.2, 0.46]],
            G: [[0.088, 0.535]],
            F8: [[0.62, 0.5]],
            F14: [[0.64, 0.7]],
          },
          shot: 'butGauche',
          texts: [{ at: [0.3, 0.12], text: '2 contre 1 contre nous', color: RED }],
        },
      ],
    },
  ],
});
