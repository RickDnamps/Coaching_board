import { away, definePlay, home } from '../dsl';

export default definePlay({
  id: 'longue-passe-3c3',
  title: 'La longue passe',
  description: 'Au dek, pas de hors-jeu : un coéquipier peut attendre derrière le dernier défenseur. Une longue passe et c’est l’échappée. Mais en 3c3, quelqu’un reste toujours derrière.',
  category: 'attaque',
  format: '3c3',
  tags: ['pas de hors-jeu', 'longue passe', 'échappée', 'repli'],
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
    C: [0.28, 0.5],
    A: [0.66, 0.18],
    D: [0.12, 0.3],
    G: [0.085, 0.5],
    c2: [0.2, 0.36],
    a2: [0.3, 0.66],
    d2: [0.55, 0.56],
    g2: [0.915, 0.5],
  },
  ball: 'D',
  startCaption: 'Le 4 récupère la balle dans notre zone. Le 17 est resté haut, derrière leur dernier défenseur.',
  startTexts: [{ at: [0.66, 0.08], text: 'Pas de hors-jeu !', color: '#22d38a' }],
  goodNote: 'Pas de hors-jeu au dek : la longue passe est permise. Mais en 3c3, le 9 reste en repli pour protéger notre filet.',
  steps: [
    {
      caption: 'Le 4 sort du coin et lève la tête : le 17 est seul en haut.',
      moves: {
        D: [[0.18, 0.24]],
        c2: [[0.2, 0.3]],
        A: [[0.7, 0.2]],
        d2: [[0.6, 0.5]],
        a2: [[0.28, 0.6]],
        C: [[0.27, 0.5]],
      },
      zones: [{ at: [0.7, 0.2], r: 0.05, color: '#22d38a' }],
    },
    {
      caption: 'Longue passe ! Le 17 l’attrape en pleine course. Le 9 reste derrière.',
      moves: { A: [[0.8, 0.22], [0.86, 0.38]], d2: [[0.7, 0.44]], c2: [[0.22, 0.35]], C: [[0.3, 0.48]] },
      pass: 'A',
      texts: [{ at: [0.3, 0.6], text: 'Le 9 reste en repli', color: '#22d38a' }],
    },
    {
      caption: 'Échappée : le 17 seul contre le gardien. But !',
      moves: { A: [[0.865, 0.43]], d2: [[0.78, 0.44]], g2: [[0.912, 0.45]] },
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'En 3c3, si notre dernier joueur monte aussi, une seule passe ratée et notre filet est seul.',
      fromStep: 1,
      steps: [
        {
          caption: 'Le 9 et le 4 montent aussi… et le 3 a lu la longue passe.',
          moves: { D: [[0.3, 0.26]], C: [[0.5, 0.42]], A: [[0.74, 0.22]], d2: [[0.6, 0.25]], c2: [[0.24, 0.34]], a2: [[0.26, 0.58]] },
          pass: [0.6, 0.25],
          texts: [{ at: [0.6, 0.15], text: 'Interception !', color: '#ff4d63' }],
        },
        {
          caption: 'Contre-attaque : 2 contre 0. Plus personne devant notre filet !',
          moves: { d2: [[0.45, 0.3]], a2: [[0.2, 0.44]], c2: [[0.18, 0.3]], C: [[0.42, 0.42]], D: [[0.34, 0.3]] },
          pass: 'a2',
          zones: [{ at: [0.13, 0.5], r: 0.06, color: '#ff4d63' }],
          texts: [{ at: [0.16, 0.7], text: 'Filet seul !', color: '#ff4d63' }],
        },
        {
          caption: 'Le 22 est seul devant notre gardien. But contre nous.',
          moves: { a2: [[0.14, 0.46]], G: [[0.088, 0.45]], C: [[0.34, 0.44]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
