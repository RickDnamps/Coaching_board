import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'losange-4c4',
  title: 'Le losange en 4c4',
  description: 'Un joueur devant le filet, deux sur les côtés, un en haut. Le joueur du bas ne quitte jamais le devant du filet.',
  category: 'defense',
  format: '4c4',
  tags: ['losange', 'zone', 'devant le filet'],
  view: 'left',
  pieces: {
    C: home('C', 9),
    A: home('A', 17),
    D: home('D', 4),
    D2: home('D', 7),
    G: home('G', 30),
    c2: away('C', 19),
    a2: away('A', 22),
    d2: away('D', 3),
    e2: away('D', 8),
    g2: away('G', 1),
  },
  start: {
    D: [0.13, 0.5],
    D2: [0.18, 0.28],
    A: [0.2, 0.68],
    C: [0.3, 0.5],
    G: [0.085, 0.5],
    c2: [0.07, 0.2],
    a2: [0.24, 0.62],
    d2: [0.4, 0.35],
    e2: [0.4, 0.68],
    g2: [0.915, 0.5],
  },
  ball: 'c2',
  startCaption: 'Le losange : le 4 devant le filet, le 7 et le 17 sur les côtés, le 9 en haut.',
  startZones: [{ at: [0.13, 0.5], r: 0.035, color: GREEN }],
  startTexts: [{ at: [0.16, 0.38], text: 'Le 4 reste ici', color: GREEN }],
  goodNote: 'Le joueur du bas, c’est le gardien du devant du filet : il laisse les autres aller au coin.',
  steps: [
    {
      caption: 'Le 19 passe derrière le filet : le 7 le suit, le 4 ne bouge pas de devant le filet.',
      moves: {
        c2: [[0.035, 0.42]],
        D2: [[0.08, 0.3]],
        D: [[0.12, 0.48]],
        a2: [[0.16, 0.62]],
        A: [[0.19, 0.7]],
        C: [[0.28, 0.48]],
        d2: [[0.38, 0.38]],
        G: [[0.09, 0.46]],
      },
    },
    {
      caption: 'Il ressort de l’autre côté et cherche le 22 devant le filet : le 4 est là, il prend la balle.',
      moves: {
        c2: [[0.05, 0.62]],
        D2: [[0.06, 0.4]],
        D: [[0.12, 0.6]],
        a2: [[0.165, 0.6]],
        G: [[0.088, 0.54]],
      },
      pass: [0.12, 0.6],
      zones: [{ at: [0.12, 0.6], r: 0.035, color: GREEN }],
    },
    {
      caption: 'Le 4 relance au 9 au centre. On sort de la zone.',
      moves: { C: [[0.32, 0.38]], a2: [[0.21, 0.62]], c2: [[0.08, 0.66]] },
      pass: 'C',
    },
  ],
  bad: [
    {
      note: 'Le 4 a quitté le devant du filet pour chasser le porteur : le 22 est seul au filet.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 19 passe derrière le filet… et le 4 part le chasser.',
          moves: {
            c2: [[0.035, 0.44]],
            D: [[0.11, 0.37], [0.055, 0.34]],
            D2: [[0.12, 0.26]],
            a2: [[0.17, 0.6]],
            A: [[0.19, 0.7]],
            C: [[0.28, 0.48]],
            G: [[0.09, 0.46]],
          },
          texts: [{ at: [0.26, 0.2], text: 'Le 4 quitte le devant du filet !', color: RED }],
          zones: [{ at: [0.13, 0.53], r: 0.035, color: RED }],
        },
        {
          caption: 'Le 19 ressort de l’autre côté et passe au 22, tout seul devant le filet.',
          moves: { c2: [[0.05, 0.62]], D: [[0.03, 0.42]], a2: [[0.14, 0.6]], G: [[0.09, 0.48]] },
          pass: 'a2',
          texts: [{ at: [0.22, 0.48], text: 'Personne devant !', color: RED }],
        },
        {
          caption: 'Tir à bout portant : but contre nous.',
          shot: 'butGauche',
        },
      ],
    },
  ],
});
