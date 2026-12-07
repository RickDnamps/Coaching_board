import { away, definePlay, home } from '../dsl';

// Point clé : si c'est fermé, ressors et recommence. Pas de hors-jeu au dek : on peut reculer
// autant qu'on veut. On revient ensemble, avec de la vitesse ; le dernier de nos joueurs (le 12)
// est l'option de retour la plus sûre. Suite : « Prolongation 3 contre 3 ».
export default definePlay({
  id: 'regroupement-4c4',
  title: 'Le regroupement : ressors et recommence',
  description: 'Si c’est fermé, on ne force pas : on remet la balle derrière, on change de côté et on revient ensemble, en vitesse.',
  category: 'relance',
  format: '4c4',
  tags: ['regroupement', 'changer de côté', 'vitesse', 'pas de hors-jeu'],
  view: 'full',
  pieces: {
    A1: home('A', 21),
    A2: home('A', 14),
    C: home('C', 8),
    D: home('D', 12),
    G: home('G', 30),
    d1: away('D', 10),
    d2: away('D', 27),
    c2: away('C', 19),
    a2: away('A', 22),
    g2: away('G', 1),
  },
  start: {
    A1: [0.62, 0.2],
    A2: [0.56, 0.55],
    C: [0.44, 0.38],
    D: [0.36, 0.62],
    G: [0.085, 0.5],
    d1: [0.72, 0.3],
    d2: [0.72, 0.56],
    c2: [0.62, 0.38],
    a2: [0.56, 0.72],
    g2: [0.915, 0.5],
  },
  ball: 'A1',
  startCaption: 'Le 21 arrive en haut de la zone avec la balle. Les deux défenseurs l’attendent, alignés et prêts.',
  goodNote: 'Une balle gardée, c’est une attaque qui recommence. Le 14 arrive en pleine vitesse contre un défenseur arrêté.',
  steps: [
    {
      caption: 'Pas d’espace : le 21 tourne et remet la balle au 8.',
      moves: {
        A1: [[0.66, 0.14], [0.6, 0.12]],
        c2: [[0.58, 0.44]],
        A2: [[0.5, 0.74]],
      },
      pass: 'C',
      texts: [{ at: [0.72, 0.08], text: 'Fermé ? On ressort !', color: '#22d38a' }],
    },
    {
      caption: 'Le 8 remet au 12, le dernier de nos joueurs. On cherche l’espace de l’autre côté.',
      moves: {
        C: [[0.42, 0.4]],
        c2: [[0.5, 0.4]],
        A1: [[0.46, 0.2]],
        A2: [[0.46, 0.82]],
        a2: [[0.58, 0.7]],
      },
      pass: 'D',
    },
    {
      caption: 'Le 12 relance au 14 qui arrive à pleine vitesse le long de la bande.',
      moves: {
        A2: [[0.62, 0.88]],
        A1: [[0.58, 0.3]],
        C: [[0.46, 0.48]],
        D: [[0.4, 0.62]],
        a2: [[0.64, 0.5]],
        d2: { to: [[0.74, 0.64]], stop: true },
      },
      pass: 'A2',
    },
    {
      caption: 'En vitesse contre un joueur arrêté : le 14 passe à côté du 27 et lance. But !',
      moves: {
        A2: [[0.77, 0.89], [0.84, 0.62]],
        d2: [[0.77, 0.68]],
        A1: [[0.68, 0.4], [0.86, 0.38]],
        d1: [[0.82, 0.3]],
        a2: [[0.74, 0.5]],
        C: [[0.63, 0.54]],
        c2: [[0.62, 0.42]],
        D: [[0.48, 0.52]],
        g2: [[0.912, 0.565]],
      },
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Le 21 fonce seul dans deux défenseurs, perd la balle, et le 12 se retrouve seul contre deux.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 21 force tout seul contre deux défenseurs. Balle perdue.',
          moves: {
            A1: [[0.68, 0.44]],
            d1: [[0.725, 0.37]],
            d2: [[0.73, 0.48]],
            A2: [[0.68, 0.62]],
            C: [[0.6, 0.45]],
          },
          pass: [0.72, 0.375],
          texts: [{ at: [0.66, 0.22], text: 'Seul contre deux !', color: '#ff4d63' }],
        },
        {
          caption: 'Le 10 relance vite au 19. Trois de nos joueurs sont pris en avant : le 12 est seul en arrière.',
          moves: {
            A1: [[0.66, 0.46]],
            d1: [[0.7, 0.33]],
            c2: [[0.45, 0.34]],
            a2: [[0.45, 0.66]],
            A2: [[0.64, 0.6]],
            C: [[0.58, 0.48]],
          },
          pass: 'c2',
          texts: [{ at: [0.36, 0.2], text: '2 contre 1 contre nous', color: '#ff4d63' }],
        },
        {
          caption: 'Le 12 recule et bloque la passe, mais le 19 a tout son temps : il lance de l’autre côté du gardien. But contre nous.',
          moves: {
            A1: [[0.54, 0.44]],
            c2: [[0.24, 0.36]],
            a2: [[0.22, 0.66]],
            D: { to: [[0.2, 0.54]], style: 'backward' },
            C: [[0.4, 0.48]],
            A2: [[0.46, 0.6]],
            G: [[0.086, 0.47]],
          },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
