import { away, definePlay, home } from '../dsl';

export default definePlay({
  id: 'lancer-pointe-4c4',
  title: 'Lancer de la pointe',
  description: 'Le défenseur à la pointe se trouve un couloir et lance BAS à travers la circulation. Un coéquipier devant le filet fait dévier la balle avec sa palette.',
  category: 'attaque',
  format: '4c4',
  tags: ['lancer de la pointe', 'déviation', 'circulation', 'lancer bas'],
  view: 'right',
  pieces: {
    C: home('C', 9),
    A: home('A', 17),
    D1: home('D', 4),
    D2: home('D', 7),
    G: home('G', 30),
    c2: away('C', 19),
    a2: away('A', 22),
    d2: away('D', 3),
    d3: away('D', 5),
    g2: away('G', 1),
  },
  start: {
    C: [0.83, 0.6],
    A: [0.8, 0.2],
    D1: [0.64, 0.36],
    D2: [0.64, 0.66],
    G: [0.085, 0.5],
    c2: [0.7, 0.4],
    a2: [0.77, 0.27],
    d2: [0.86, 0.5],
    d3: [0.74, 0.62],
    g2: [0.915, 0.5],
  },
  ball: 'A',
  startCaption: 'Le 17 a la balle sur la bande. Le 4 et le 7 sont aux pointes, le 9 près du filet.',
  goodNote: 'Un lancer bas qui arrive au filet vaut mieux qu’un boulet bloqué. Palette sur le sol devant le filet !',
  steps: [
    {
      caption: 'Le 17 remonte la balle au 4 à la pointe.',
      moves: { A: [[0.79, 0.17]], a2: [[0.78, 0.22]], D1: [[0.65, 0.38]], c2: [[0.7, 0.36]] },
      pass: 'D1',
    },
    {
      caption: 'Le 4 glisse vers le centre pour avoir un couloir. Le 9 se place à côté du filet, palette au sol.',
      moves: {
        D1: [[0.67, 0.47]],
        c2: [[0.71, 0.42]],
        C: [[0.86, 0.56], [0.865, 0.53]],
        d2: [[0.86, 0.46]],
        D2: [[0.65, 0.62]],
        d3: [[0.73, 0.6]],
      },
      zones: [{ at: [0.865, 0.53], r: 0.025, color: '#22d38a' }],
      texts: [{ at: [0.6, 0.56], text: 'Couloir ouvert', color: '#22d38a' }],
    },
    {
      caption: 'Lancer BAS à travers la circulation, vers la palette du 9…',
      moves: { C: [[0.868, 0.525]], g2: [[0.913, 0.48]] },
      shot: { at: [0.872, 0.522] },
    },
    {
      caption: 'Déviation ! Le gardien était déjà parti. But !',
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Lancer tout de suite, sans couloir : la balle frappe le premier joueur et l’adversaire part en échappée.',
      fromStep: 1,
      steps: [
        {
          caption: 'Le 4 lance tout de suite… directement dans les jambes du 19.',
          moves: { c2: [[0.68, 0.39]], C: [[0.86, 0.56]] },
          shot: { at: [0.678, 0.39] },
          texts: [{ at: [0.68, 0.28], text: 'Lancer bloqué !', color: '#ff4d63' }],
        },
        {
          caption: 'Le 19 récupère et part seul vers notre filet.',
          moves: { c2: [[0.665, 0.45], [0.52, 0.44]], D1: [[0.6, 0.38]], D2: { to: [[0.58, 0.58]], style: 'backward' } },
        },
      ],
    },
  ],
});
