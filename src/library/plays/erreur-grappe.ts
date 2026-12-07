import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'erreur-grappe-3c3',
  title: 'Pas de grappe : tout le monde sur la balle',
  description: 'Quand les trois joueurs courent sur la balle, plus personne n’est en soutien ni en couverture. Un seul va à la balle, les autres se placent.',
  category: 'erreurs',
  format: '3c3',
  tags: ['grappe', 'espacement', 'soutien', 'couverture'],
  view: 'full',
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
    C: [0.55, 0.3],
    A: [0.5, 0.6],
    D: [0.35, 0.5],
    G: [0.085, 0.5],
    c2: [0.34, 0.3],
    a2: [0.55, 0.75],
    d2: [0.66, 0.45],
    g2: [0.915, 0.5],
  },
  ball: [0.45, 0.15],
  startCaption: 'Balle libre le long de la bande. Qui y va ? Et les autres, ils font quoi ?',
  goodNote: 'Un seul joueur va à la balle. Un autre se place en soutien pour une passe, le dernier reste derrière en couverture.',
  steps: [
    {
      caption: 'Le 9 va chercher la balle. Le 17 se place en soutien, le 4 reste derrière.',
      moves: {
        C: [[0.455, 0.17]],
        c2: [[0.415, 0.21]],
        A: [[0.56, 0.42]],
        D: [[0.36, 0.56]],
        a2: [[0.5, 0.72]],
        d2: [[0.66, 0.5]],
      },
      texts: [
        { at: [0.6, 0.08], text: 'Un seul sur la balle', color: GREEN },
        { at: [0.62, 0.34], text: 'Soutien', color: GREEN },
        { at: [0.3, 0.66], text: 'Couverture', color: GREEN },
      ],
    },
    {
      caption: 'Sous pression, le 9 passe au 17, libre dans l’espace.',
      moves: { A: [[0.66, 0.36]], c2: [[0.43, 0.23]], d2: [[0.72, 0.46]] },
      pass: 'A',
    },
    {
      caption: 'On sort avec la balle : 2 contre 1 pour nous !',
      moves: {
        A: [[0.78, 0.4]],
        C: [[0.75, 0.2]],
        D: [[0.5, 0.5]],
        d2: { to: [[0.82, 0.44]], style: 'backward' },
        c2: [[0.57, 0.3]],
        a2: [[0.56, 0.66]],
      },
      texts: [{ at: [0.78, 0.1], text: '2 contre 1 !', color: GREEN }],
    },
  ],
  bad: [
    {
      note: 'Les trois sont allés sur la balle : plus de soutien, plus de couverture. Leur 22 est parti seul.',
      fromStep: 0,
      steps: [
        {
          caption: 'Les trois foncent sur la balle… et leur 19 l’attrape au milieu de la grappe.',
          moves: {
            C: [[0.49, 0.2]],
            A: [[0.47, 0.27]],
            D: [[0.4, 0.2]],
            c2: [[0.445, 0.16]],
            a2: [[0.38, 0.62]],
            d2: [[0.6, 0.4]],
          },
          texts: [{ at: [0.6, 0.09], text: 'La grappe !', color: RED }],
          zones: [{ at: [0.38, 0.62], r: 0.04, color: RED }],
        },
        {
          caption: 'Il sort la balle de la grappe : passe au 22, tout seul.',
          moves: { a2: [[0.3, 0.6]] },
          pass: 'a2',
          texts: [{ at: [0.3, 0.75], text: 'Personne avec lui !', color: RED }],
        },
        {
          caption: 'Personne derrière : il part seul vers notre filet.',
          moves: {
            a2: [[0.17, 0.54]],
            D: [[0.28, 0.42]],
            A: [[0.38, 0.38]],
            C: [[0.42, 0.3]],
            G: [[0.09, 0.52]],
          },
        },
        {
          caption: 'Il feinte et contourne le 30 : but contre nous.',
          moves: { a2: [[0.14, 0.42]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
