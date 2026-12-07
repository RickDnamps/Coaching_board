import { away, definePlay, home } from '../dsl';

export default definePlay({
  id: 'mise-au-jeu-offensive-4c4',
  title: 'Mise au jeu en zone offensive',
  description: 'Le centre gagne la mise au jeu vers l’arrière, au défenseur à la pointe. Un ailier fonce au filet pendant le lancer pour prendre le retour. Pour les ligues qui font des mises au jeu en zone.',
  category: 'miseaujeu',
  format: '4c4',
  tags: ['mise au jeu', 'pointe', 'retour', 'foncer au filet'],
  view: 'right',
  leagueDependent: true,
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
    C: [0.783, 0.26],
    A: [0.79, 0.38],
    D1: [0.66, 0.22],
    D2: [0.64, 0.56],
    G: [0.085, 0.5],
    c2: [0.817, 0.26],
    a2: [0.81, 0.4],
    d2: [0.86, 0.5],
    d3: [0.74, 0.5],
    g2: [0.915, 0.5],
  },
  ball: [0.8, 0.26],
  startCaption: 'Mise au jeu dans leur zone. Le 4 attend en haut, le 17 est prêt à foncer au filet.',
  startZones: [{ at: [0.66, 0.22], r: 0.035, color: '#22d38a' }],
  goodNote: 'On gagne vers l’arrière, on lance vite, et quelqu’un est TOUJOURS devant le filet pour le retour.',
  steps: [
    {
      caption: 'Le 9 gagne la mise au jeu…',
      moves: { C: [[0.79, 0.262]] },
    },
    {
      caption: '…et la tire vers l’arrière au 4. Le 17 fonce au filet.',
      moves: {
        D1: [[0.67, 0.28]],
        A: [[0.82, 0.45], [0.875, 0.44]],
        a2: [[0.85, 0.4]],
        c2: [[0.81, 0.31], [0.78, 0.33]],
        d2: [[0.86, 0.53]],
        D2: [[0.66, 0.5]],
      },
      pass: 'D1',
    },
    {
      caption: 'Lancer rapide de la pointe. Le gardien bloque… mais laisse un retour.',
      moves: { D1: [[0.68, 0.34]], c2: [[0.72, 0.34]], C: [[0.82, 0.32]], A: [[0.89, 0.43]], g2: [[0.915, 0.485]] },
      shot: { at: [0.895, 0.48] },
    },
    {
      caption: 'Le 17 est déjà là : il pousse le retour dans le filet. But !',
      moves: { A: [[0.88, 0.47]], g2: [[0.915, 0.47]] },
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Personne ne va au filet : le gardien voit tout et gèle la balle. Pas de retour, pas de but.',
      fromStep: 1,
      steps: [
        {
          caption: 'Le 9 tire la balle au 4… mais le 17 reste sur place à regarder.',
          moves: { D1: [[0.67, 0.28]], a2: [[0.82, 0.36]], c2: [[0.81, 0.31], [0.78, 0.33]], d2: [[0.86, 0.53]], D2: [[0.66, 0.5]] },
          pass: 'D1',
          zones: [{ at: [0.86, 0.45], r: 0.035, color: '#ff4d63' }],
          texts: [{ at: [0.86, 0.6], text: 'Personne au filet !', color: '#ff4d63' }],
        },
        {
          caption: 'Lancer de la pointe… le gardien voit tout et gèle la balle.',
          moves: { D1: [[0.68, 0.34]], c2: [[0.72, 0.34]], g2: [[0.913, 0.485]] },
          shot: { at: [0.908, 0.49] },
          texts: [{ at: [0.88, 0.3], text: 'Arrêt facile', color: '#ff4d63' }],
        },
      ],
    },
  ],
});
