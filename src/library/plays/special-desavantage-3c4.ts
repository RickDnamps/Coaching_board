import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'desavantage-numerique-3c4',
  title: 'Désavantage numérique 3 contre 4',
  description: 'À 3 contre 4, on forme un petit triangle serré autour de l’enclave. On laisse les tirs de loin et on dégage dès qu’on a la balle.',
  category: 'special',
  format: '4c4',
  tags: ['désavantage numérique', 'triangle', 'enclave', 'dégagement'],
  view: 'left',
  pieces: {
    C: home('C', 9),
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
    D: [0.13, 0.52],
    D2: [0.22, 0.36],
    C: [0.22, 0.64],
    G: [0.085, 0.5],
    d2: [0.38, 0.5],
    a2: [0.26, 0.15],
    c2: [0.26, 0.85],
    e2: [0.13, 0.66],
    g2: [0.915, 0.5],
  },
  ball: 'd2',
  startCaption: 'On est 3 contre 4. Le triangle : le 4 devant le filet, le 7 et le 9 en haut. L’enclave est à nous.',
  startZones: [{ at: [0.18, 0.5], r: 0.06 }],
  goodNote: 'À court d’un joueur, personne ne court après la balle : le triangle reste serré et on dégage à la première chance.',
  steps: [
    {
      caption: 'Passe sur la bande : le triangle tourne, mais reste serré autour de l’enclave.',
      moves: {
        a2: [[0.24, 0.16]],
        d2: [[0.37, 0.46]],
        D2: [[0.2, 0.3]],
        C: [[0.24, 0.5]],
        D: [[0.12, 0.56]],
        e2: [[0.12, 0.64]],
        G: [[0.09, 0.46]],
      },
      pass: 'a2',
      zones: [{ at: [0.18, 0.5], r: 0.06, color: GREEN }],
      texts: [{ at: [0.36, 0.1], text: 'On lui laisse la bande', color: GREEN }],
    },
    {
      caption: 'Tir de loin, sans danger : arrêt du 30, le 7 ramasse le retour.',
      moves: { D2: [[0.17, 0.42], [0.12, 0.45]], a2: [[0.22, 0.2]] },
      shot: { at: [0.095, 0.43] },
    },
    {
      caption: 'Dégagement jusqu’au bout ! Pas de dégagement refusé au dek : on gagne du temps.',
      moves: { D2: [[0.14, 0.44]], a2: [[0.18, 0.28]], d2: [[0.32, 0.52]] },
      pass: [0.8, 0.3],
    },
  ],
  bad: [
    {
      note: 'Le 9 a quitté le triangle pour courir après la balle : à 3 contre 4, ça ouvre l’enclave tout de suite.',
      fromStep: 0,
      steps: [
        {
          caption: 'Passe sur la bande… et le 9 part chasser le porteur.',
          moves: {
            a2: [[0.24, 0.16]],
            C: [[0.26, 0.22]],
            D2: [[0.2, 0.3]],
            D: [[0.12, 0.6]],
            d2: [[0.37, 0.46]],
            e2: [[0.12, 0.68]],
            G: [[0.09, 0.46]],
          },
          pass: 'a2',
          texts: [{ at: [0.38, 0.28], text: 'Le 9 court après la balle !', color: RED }],
        },
        {
          caption: 'Leur 3 glisse dans le trou : passe dans l’enclave.',
          moves: { d2: [[0.25, 0.5]], C: [[0.27, 0.26]] },
          pass: 'd2',
          zones: [{ at: [0.23, 0.5], r: 0.05, color: RED }],
          texts: [{ at: [0.32, 0.62], text: 'Enclave ouverte !', color: RED }],
        },
        {
          caption: 'Tir de l’enclave : le 30 n’a pas le temps de glisser, but contre nous.',
          shot: 'butGauche',
        },
      ],
    },
  ],
});
