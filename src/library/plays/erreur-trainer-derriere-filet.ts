import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'erreur-trainer-derriere-filet-3c3',
  title: 'Traîner derrière son filet',
  description: 'Derrière notre filet, on décide vite. Dans plusieurs ligues, l’arbitre compte 5 secondes : après, la balle va à l’adversaire.',
  category: 'erreurs',
  format: '3c3',
  tags: ['compte de 5 s', 'relance', 'derrière le filet', 'sortie de zone'],
  view: 'left',
  leagueDependent: true,
  pieces: {
    C: home('C', 9),
    A: home('A', 17),
    D: home('D', 4),
    G: home('G', 30),
    c2: away('C', 19),
    a2: away('A', 22),
    d2: away('D', 3),
    g2: away('G', 1),
  },
  start: {
    D: [0.03, 0.5],
    C: [0.16, 0.16],
    A: [0.3, 0.5],
    G: [0.085, 0.5],
    c2: [0.17, 0.62],
    a2: [0.3, 0.25],
    d2: [0.45, 0.6],
    g2: [0.915, 0.5],
  },
  ball: 'D',
  startCaption: 'Le 4 relance derrière notre filet. Attention : dans plusieurs ligues, 5 secondes maximum !',
  goodNote: 'Derrière ton filet : lève la tête, choisis une option et vas-y. Pas plus de 5 secondes.',
  steps: [
    {
      caption: 'Le 4 sort tout de suite (moins de 5 s) et passe au 9 sur la bande.',
      moves: {
        D: [[0.05, 0.3]],
        C: [[0.18, 0.12]],
        c2: [[0.12, 0.4]],
        a2: [[0.26, 0.3]],
        A: [[0.32, 0.42]],
      },
      pass: 'C',
      texts: [{ at: [0.16, 0.74], text: 'Décision rapide', color: GREEN }],
    },
    {
      caption: 'Le 9 remet au 17 qui file au centre.',
      moves: { A: [[0.42, 0.42]], a2: [[0.2, 0.2]], d2: [[0.48, 0.55]] },
      pass: 'A',
    },
    {
      caption: 'Sortie de zone réussie, sans jamais être pressé.',
      moves: { A: [[0.56, 0.45]], C: [[0.45, 0.12]], D: [[0.28, 0.4]], d2: { to: [[0.6, 0.52]], style: 'backward' } },
    },
  ],
  bad: [
    {
      note: 'Le 4 a attendu derrière le filet : les options se sont fermées, et le compte de 5 s l’a forcé à donner la balle.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 4 attend derrière le filet… pendant ce temps, ils ferment toutes les options.',
          moves: {
            D: { to: [[0.03, 0.55]], stop: true },
            c2: [[0.07, 0.68]],
            a2: [[0.1, 0.25]],
            d2: [[0.33, 0.46]],
          },
          texts: [{ at: [0.22, 0.5], text: '1… 2… 3… 4…', color: RED }],
        },
        {
          caption: '« Compte de 5 s ! » Pressé, le 4 lance la balle le long de la bande : interceptée.',
          moves: { D: [[0.05, 0.33]], a2: [[0.12, 0.24]], G: [[0.085, 0.45]] },
          pass: [0.12, 0.24],
          texts: [{ at: [0.3, 0.08], text: 'Compte de 5 s !', color: RED }],
        },
        {
          caption: 'Leur 22 trouve le 19 dans l’enclave…',
          moves: { c2: [[0.17, 0.55]], D: [[0.07, 0.38]] },
          pass: 'c2',
        },
        {
          caption: '…et c’est le but contre nous.',
          shot: 'butGauche',
        },
      ],
    },
  ],
});
