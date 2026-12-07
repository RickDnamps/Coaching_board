import { away, definePlay, home } from '../dsl';

export default definePlay({
  id: '2-contre-1-3c3',
  title: 'Le 2 contre 1',
  description: 'Le porteur attaque large et fonce vers le filet pour forcer le défenseur à choisir. S’il le prend, passe en travers au coéquipier au poteau opposé.',
  category: 'attaque',
  format: '3c3',
  tags: ['2 contre 1', 'surnombre', 'passe en travers'],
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
    C: [0.52, 0.28],
    A: [0.5, 0.62],
    D: [0.34, 0.52],
    G: [0.085, 0.5],
    c2: [0.4, 0.38],
    a2: [0.36, 0.66],
    d2: [0.72, 0.48],
    g2: [0.915, 0.5],
  },
  ball: 'C',
  startCaption: 'Le 9 et le 17 partent à 2 contre 1 : un seul défenseur devant eux.',
  goodNote: 'Le porteur oblige le défenseur à choisir. Il le prend ? Passe. Il recule sur l’autre ? Tir.',
  steps: [
    {
      caption: 'Le 9 attaque large avec la balle. Le 17 reste à la même hauteur, bien écarté.',
      moves: {
        C: [[0.66, 0.26]],
        A: [[0.64, 0.6]],
        d2: { to: [[0.78, 0.46]], style: 'backward' },
        c2: [[0.52, 0.36]],
        a2: [[0.48, 0.62]],
        D: [[0.42, 0.52]],
      },
      zones: [{ at: [0.64, 0.6], r: 0.04, color: '#22d38a' }],
    },
    {
      caption: 'Le 9 fonce vers le filet : le défenseur doit le prendre… il s’engage sur lui.',
      moves: {
        C: [[0.78, 0.28]],
        d2: [[0.8, 0.34]],
        A: [[0.78, 0.58]],
        c2: [[0.64, 0.38]],
        a2: [[0.62, 0.6]],
        D: [[0.48, 0.5]],
      },
      texts: [{ at: [0.86, 0.72], text: 'Seul au poteau', color: '#22d38a' }],
    },
    {
      caption: 'Le 9 descend plus bas que le défenseur et passe en travers. Le gardien a suivi le 9.',
      moves: { C: [[0.83, 0.24], [0.86, 0.27]], d2: [[0.82, 0.33]], g2: [[0.912, 0.44]], A: [[0.85, 0.6]], a2: [[0.7, 0.6]] },
      pass: 'A',
    },
    {
      caption: 'Le 17 a le filet ouvert. But !',
      moves: { A: [[0.865, 0.58]], g2: [[0.912, 0.48]] },
      shot: 'but',
    },
  ],
  bad: [
    {
      name: 'Pas bon : passe trop tôt',
      note: 'Passe trop tôt : le défenseur n’a pas eu à choisir, il glisse simplement sur le 17.',
      fromStep: 1,
      steps: [
        {
          caption: 'Le 9 passe tout de suite, de loin… le défenseur n’a pas eu à choisir.',
          moves: { C: [[0.68, 0.27]], A: [[0.72, 0.58]], d2: { to: [[0.8, 0.53]], style: 'backward' }, c2: [[0.58, 0.36]], a2: [[0.54, 0.6]] },
          pass: 'A',
          texts: [{ at: [0.66, 0.18], text: 'Passe trop tôt !', color: '#ff4d63' }],
        },
        {
          caption: 'Le 3 est déjà devant le 17 : le lancer frappe sa palette.',
          moves: { A: [[0.76, 0.56]], d2: [[0.795, 0.535]], c2: [[0.66, 0.4]], a2: [[0.64, 0.6]] },
          shot: { at: [0.795, 0.54] },
        },
      ],
    },
    {
      name: 'Pas bon : collés',
      note: 'Les deux attaquants sont collés : un seul défenseur couvre les deux, le 2 contre 1 devient un 1 contre 1.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 17 se rapproche du 9… ils sont collés dans le même couloir.',
          moves: {
            C: [[0.68, 0.27]],
            A: [[0.6, 0.5], [0.69, 0.37]],
            d2: { to: [[0.76, 0.31]], style: 'backward' },
            c2: [[0.54, 0.34]],
            a2: [[0.5, 0.58]],
          },
          zones: [{ at: [0.8, 0.62], r: 0.05, color: '#22d38a' }],
          texts: [
            { at: [0.72, 0.18], text: 'Collés : 1 défenseur pour 2 !', color: '#ff4d63' },
            { at: [0.8, 0.75], text: 'Espace vide', color: '#22d38a' },
          ],
        },
        {
          caption: 'Le 17 se décolle trop tard : le 3 est entre les deux et coupe la passe. Interceptée.',
          moves: { A: [[0.73, 0.45]], d2: [[0.721, 0.357]] },
          pass: [0.721, 0.357],
        },
      ],
    },
  ],
});
