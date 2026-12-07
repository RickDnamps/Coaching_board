import { away, definePlay, home } from '../dsl';

export default definePlay({
  id: 'triangle-3c3',
  title: 'Le triangle offensif',
  description: 'En 3c3, on garde toujours un triangle : un joueur en bas, un sur le côté, un à la pointe. Le porteur a toujours 2 options de passe.',
  category: 'attaque',
  format: '3c3',
  tags: ['triangle', 'soutien', 'enclave', 'pointe'],
  view: 'right',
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
    C: [0.88, 0.32],
    A: [0.8, 0.78],
    D: [0.63, 0.5],
    G: [0.085, 0.5],
    c2: [0.7, 0.44],
    a2: [0.83, 0.68],
    d2: [0.86, 0.42],
    g2: [0.915, 0.5],
  },
  ball: 'A',
  startCaption: 'Le 17 a la balle sur la bande. Le 9 est en bas, le 4 à la pointe : un beau triangle.',
  startTexts: [
    { at: [0.6, 0.4], text: 'Option 1', color: '#22d38a' },
    { at: [0.88, 0.22], text: 'Option 2', color: '#22d38a' },
  ],
  goodNote: 'Trois joueurs, trois coins d’un triangle : le porteur a toujours 2 passes possibles.',
  steps: [
    {
      caption: 'Le 17 est pressé : il a 2 options. Il remet au 4 à la pointe.',
      moves: { A: [[0.81, 0.8]], a2: [[0.82, 0.74]], D: [[0.64, 0.46]], c2: [[0.69, 0.4]] },
      pass: 'D',
    },
    {
      caption: 'Le triangle tourne : le 9 monte dans l’enclave, le 17 file au poteau opposé.',
      moves: {
        D: [[0.67, 0.36]],
        c2: [[0.7, 0.44]],
        C: [[0.83, 0.38], [0.8, 0.45]],
        d2: [[0.86, 0.58]],
        A: [[0.88, 0.8], [0.88, 0.64]],
        a2: [[0.85, 0.7]],
      },
      pass: 'C',
      zones: [{ at: [0.8, 0.45], r: 0.045, color: '#22d38a' }],
    },
    {
      caption: 'Tir sur réception de l’enclave. But !',
      moves: { C: [[0.82, 0.46]], d2: [[0.855, 0.56]], g2: [[0.915, 0.475]] },
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Le 9 vient « aider » sur la bande : les deux sont sur la même ligne, un seul défenseur coupe la passe.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 9 descend dans le coin… il se colle sur la même ligne que le 17.',
          moves: { C: [[0.85, 0.5], [0.89, 0.86]], d2: [[0.85, 0.79]], a2: [[0.79, 0.72]], c2: [[0.7, 0.6]] },
          texts: [
            { at: [0.85, 0.93], text: 'Même ligne !', color: '#ff4d63' },
            { at: [0.8, 0.4], text: 'Enclave vide', color: '#ff4d63' },
          ],
        },
        {
          caption: 'Une seule passe possible… le 3 n’a qu’à tendre la palette.',
          moves: { d2: [[0.85, 0.825]] },
          pass: [0.85, 0.825],
          texts: [{ at: [0.72, 0.9], text: 'Plus de triangle !', color: '#ff4d63' }],
        },
      ],
    },
  ],
});
