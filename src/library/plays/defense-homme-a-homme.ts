import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'homme-a-homme-3c3',
  title: 'Homme à homme en 3c3',
  description: 'Chaque joueur a son homme et reste toujours entre lui et notre filet (« côté filet »). On ne court pas après la balle.',
  category: 'defense',
  format: '3c3',
  tags: ['homme à homme', 'côté filet', 'couverture'],
  view: 'left',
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
    C: [0.31, 0.46],
    A: [0.2, 0.32],
    D: [0.19, 0.65],
    G: [0.085, 0.5],
    c2: [0.25, 0.72],
    a2: [0.27, 0.25],
    d2: [0.38, 0.45],
    g2: [0.915, 0.5],
  },
  ball: 'd2',
  startCaption: 'Ils attaquent notre filet. Le 9 a leur 3, le 17 a leur 22, le 4 a leur 19.',
  startTexts: [{ at: [0.22, 0.08], text: 'Chacun son homme, côté filet' }],
  goodNote: 'Trouve ton homme et reste entre lui et le filet. La balle, c’est le travail de celui qui couvre le porteur.',
  steps: [
    {
      caption: 'Passe au 19 qui descend dans le coin : le 4 le suit, toujours entre lui et le filet.',
      moves: {
        d2: [[0.36, 0.55]],
        c2: [[0.15, 0.8]],
        D: [[0.115, 0.68]],
        C: [[0.3, 0.54]],
        a2: [[0.2, 0.36]],
        A: [[0.14, 0.42]],
        G: [[0.09, 0.55]],
      },
      pass: 'c2',
      texts: [{ at: [0.24, 0.9], text: 'Côté filet', color: GREEN }],
    },
    {
      caption: 'Le 22 coupe vers l’enclave : le 17 reste collé, palette dans le couloir. Passe interceptée !',
      moves: {
        a2: [[0.22, 0.44]],
        A: [[0.175, 0.5]],
        c2: [[0.16, 0.78]],
        D: [[0.12, 0.67]],
        d2: [[0.34, 0.52]],
        C: [[0.29, 0.52]],
      },
      pass: [0.175, 0.5],
      zones: [{ at: [0.18, 0.5], r: 0.05, color: GREEN }],
    },
    {
      caption: 'Balle à nous : le 17 relance au 9 qui part en attaque.',
      moves: { C: [[0.42, 0.38]], d2: [[0.33, 0.58]], a2: [[0.24, 0.42]] },
      pass: 'C',
    },
  ],
  bad: [
    {
      note: 'Le 9 a lâché son homme pour aller sur la balle : leur 3 se retrouve seul dans l’enclave.',
      fromStep: 0,
      steps: [
        {
          caption: 'Passe au 19 dans le coin… et le 9 oublie son homme pour courir vers la balle.',
          moves: {
            d2: [[0.28, 0.54]],
            c2: [[0.15, 0.8]],
            D: [[0.115, 0.68]],
            C: [[0.19, 0.58], [0.17, 0.76]],
            a2: [[0.2, 0.36]],
            A: [[0.14, 0.42]],
            G: [[0.09, 0.55]],
          },
          pass: 'c2',
          texts: [{ at: [0.27, 0.9], text: 'Le 9 suit la balle !', color: RED }],
        },
        {
          caption: 'Leur 3 glisse dans l’enclave, tout seul. Passe !',
          moves: { d2: [[0.2, 0.52]], C: [[0.18, 0.74]] },
          pass: 'd2',
          zones: [{ at: [0.2, 0.52], r: 0.045, color: RED }],
          texts: [{ at: [0.3, 0.62], text: 'Personne sur lui !', color: RED }],
        },
        {
          caption: 'Tir de l’enclave… but contre nous.',
          moves: { C: [[0.2, 0.62]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
