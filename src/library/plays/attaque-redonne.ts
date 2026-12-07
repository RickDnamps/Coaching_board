import { away, definePlay, home } from '../dsl';

// Exemple de référence pour écrire les autres jeux.
export default definePlay({
  id: 'redonne-3c3',
  title: 'La redonne (passe et va)',
  description: 'Passe à ton coéquipier et fonce tout de suite vers le filet : il te remet la balle dans l’enclave.',
  category: 'attaque',
  format: '3c3',
  tags: ['une-deux', 'passe et va', 'enclave'],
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
    C: [0.6, 0.4],
    A: [0.62, 0.76],
    D: [0.45, 0.52],
    G: [0.085, 0.5],
    c2: [0.67, 0.66],
    a2: [0.54, 0.28],
    d2: [0.73, 0.42],
    g2: [0.915, 0.5],
  },
  ball: 'C',
  startCaption: 'Le 9 entre en zone avec la balle, le 17 est ouvert sur le côté.',
  goodNote: 'Après la passe, on ne regarde pas : on fonce au filet.',
  steps: [
    {
      caption: 'Le 9 attire le défenseur… et passe au 17.',
      moves: { C: [[0.665, 0.38]], A: [[0.68, 0.77]], d2: [[0.71, 0.38]], c2: [[0.72, 0.66]] },
      pass: 'A',
    },
    {
      caption: 'La redonne : le 9 fonce derrière le défenseur, le 17 lui remet la balle.',
      moves: { C: [[0.75, 0.33], [0.82, 0.45]], A: [[0.71, 0.79], [0.745, 0.8], [0.78, 0.79]], d2: { to: [[0.705, 0.43]], stop: true }, c2: [[0.735, 0.68]], D: [[0.55, 0.52]] },
      pass: 'C',
      zones: [{ at: [0.82, 0.5], r: 0.05, color: '#22d38a' }],
    },
    {
      caption: 'Tir rapide de l’enclave. But !',
      moves: { C: [[0.85, 0.48]], g2: [[0.915, 0.475]] },
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Le 9 regarde sa passe au lieu de foncer : il n’est plus une option.',
      fromStep: 1,
      steps: [
        {
          caption: 'Le 9 s’arrête et regarde… le défenseur reste entre lui et le filet.',
          moves: { C: { to: [[0.68, 0.4]], stop: true }, A: [[0.8, 0.8]], d2: [[0.74, 0.47]], c2: [[0.77, 0.73]] },
          texts: [{ at: [0.68, 0.3], text: 'Il regarde la balle !', color: '#ff4d63' }],
        },
        {
          caption: 'Le 17 est enfermé : passe forcée au centre… interceptée.',
          moves: { d2: [[0.79, 0.53]] },
          pass: [0.785, 0.54],
        },
      ],
    },
  ],
});
