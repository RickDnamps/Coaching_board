import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

// Le banc de nos joueurs est sur la bande du haut, près du centre (porte vers [0,48, 0,03]).
export default definePlay({
  id: 'changement-balle-4c4',
  title: 'On change quand on a la balle',
  description: 'Un joueur fatigué change seulement quand on a la balle, du côté du banc, et le remplaçant attend qu’il soit à la porte.',
  category: 'special',
  format: '4c4',
  tags: ['changement', 'banc', 'présence courte', 'trop de joueurs'],
  view: 'full',
  leagueDependent: false,
  pieces: {
    D1: home('D', 8),
    D2: home('D', 12),
    C: home('C', 14),
    A: home('A', 21),
    S: home('C', 16),
    G: home('G', 30),
    c2: away('C', 19),
    a2: away('A', 22),
    d2: away('D', 10),
    d3: away('D', 27),
    g2: away('G', 1),
  },
  start: {
    D1: [0.3, 0.35],
    D2: [0.28, 0.66],
    C: [0.56, 0.3],
    A: [0.6, 0.7],
    S: [0.48, 0.03],
    G: [0.085, 0.5],
    c2: [0.42, 0.5],
    a2: [0.6, 0.36],
    d2: [0.72, 0.62],
    d3: [0.8, 0.45],
    g2: [0.915, 0.5],
  },
  ball: 'D1',
  startCaption: 'Le 8 a la balle dans notre zone. Le 14 est vidé, et il est du côté du banc. Le 16 attend à la porte.',
  startZones: [{ at: [0.45, 0.04], r: 0.07, color: GREEN }],
  startTexts: [{ at: [0.45, 0.2], text: 'Zone de changement', color: GREEN }],
  goodNote: 'On change pendant qu’on a la balle, un seul joueur à la fois, et le remplaçant attend son coéquipier à la porte.',
  steps: [
    {
      caption: 'On a la balle : le 14 crie « Change ! » et court au banc, de son côté. Le 8 passe au 12.',
      moves: {
        C: [[0.5, 0.15], [0.45, 0.05]],
        D1: [[0.26, 0.4]],
        D2: [[0.26, 0.64]],
        a2: [[0.64, 0.26]],
        c2: [[0.4, 0.56]],
      },
      pass: 'D2',
      texts: [{ at: [0.56, 0.12], text: 'Change !', color: GREEN }],
    },
    {
      caption: 'Le 14 est à 5 pieds de la porte : le 16 entre à pleine vitesse et reçoit la balle.',
      moves: {
        C: [[0.47, 0.02]],
        S: [[0.52, 0.1], [0.5, 0.3]],
        c2: [[0.38, 0.62]],
        a2: [[0.52, 0.42]],
      },
      pass: 'S',
      zones: [{ at: [0.5, 0.3], r: 0.035, color: GREEN }],
    },
    {
      caption: 'Jambes fraîches contre jambes fatiguées : le 16 file vers leur zone, le 22 est trop fatigué pour le rattraper.',
      moves: {
        S: [[0.7, 0.4]],
        a2: [[0.6, 0.47]],
        A: [[0.78, 0.66]],
        d2: [[0.8, 0.58]],
        D1: [[0.44, 0.4]],
        D2: [[0.38, 0.66]],
        c2: [[0.46, 0.56]],
      },
      texts: [{ at: [0.6, 0.2], text: 'Jambes fraîches', color: GREEN }],
    },
  ],
  bad: [
    {
      note: 'La balle est perdue et le 14 continue son changement quand même : on est 3 contre 4, et le 22, celui qu’il devait surveiller, est seul devant notre filet.',
      fromStep: 0,
      steps: [
        {
          caption: 'La balle rebondit sur la palette du 8 : le 19 la vole… et le 14 continue vers le banc.',
          moves: {
            C: [[0.48, 0.1]],
            c2: [[0.345, 0.43]],
            a2: [[0.36, 0.28]],
            d2: [[0.45, 0.62]],
          },
          pass: [0.33, 0.41],
          texts: [{ at: [0.3, 0.27], text: 'Balle perdue !', color: RED }],
        },
        {
          caption: 'Le 14 continue son changement : on est 3 contre 4. Le 10 monte et le 12 doit le prendre. Le 8 se place devant le 19.',
          moves: {
            C: [[0.45, 0.05]],
            c2: [[0.29, 0.5]],
            D1: [[0.21, 0.49]],
            d2: [[0.28, 0.6]],
            D2: [[0.2, 0.58]],
            a2: [[0.3, 0.25], [0.21, 0.3]],
            A: [[0.48, 0.68]],
          },
          texts: [{ at: [0.36, 0.14], text: '3 contre 4', color: RED }],
        },
        {
          caption: 'Personne ne surveille le 22, celui que le 14 devait prendre : le 19 lui passe la balle. Il est seul !',
          pass: 'a2',
          zones: [{ at: [0.21, 0.3], r: 0.035, color: RED }],
        },
        {
          caption: 'Le 22 s’approche et lance. But contre nous. On change quand on a la balle, jamais sur une perte.',
          moves: {
            a2: [[0.17, 0.42]],
            G: [[0.085, 0.44]],
          },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
