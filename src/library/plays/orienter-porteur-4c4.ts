import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'orienter-porteur-4c4',
  title: 'Montre-lui la bande (prendre l’angle)',
  description: 'On n’arrive jamais tout droit sur le porteur : on vient de l’intérieur, on ferme le milieu et on le pousse vers la bande, sans contact.',
  category: 'defense',
  format: '4c4',
  tags: ['angle', 'porteur', 'bande', 'sans contact'],
  view: 'left',
  pieces: {
    A: home('A', 21),
    C: home('C', 14),
    D1: home('D', 12),
    D2: home('D', 8),
    G: home('G', 30),
    a2: away('A', 22),
    b2: away('A', 19),
    c2: away('C', 10),
    d2: away('D', 27),
    g2: away('G', 1),
  },
  start: {
    A: [0.32, 0.6],
    C: [0.38, 0.48],
    D1: [0.16, 0.44],
    D2: [0.24, 0.32],
    G: [0.085, 0.5],
    a2: [0.42, 0.86],
    b2: [0.3, 0.28],
    c2: [0.46, 0.5],
    d2: [0.62, 0.3],
    g2: [0.915, 0.5],
  },
  ball: 'a2',
  startCaption: 'L’adversaire entre dans notre zone. Le 22 a la balle le long de la bande, le 21 est à l’intérieur.',
  goodNote:
    'Le 21 ferme le milieu, ajuste sa vitesse et gagne la balle avec son bâton et sa position, sans jamais toucher le 22. Reste debout et frappe la balle, pas le bâton : pas de glissade ni de croc-en-jambe (puni à la HBLL même si tu touches la balle en premier).',
  steps: [
    {
      caption: 'Le 21 arrive par l’intérieur, entre le 22 et notre filet : il ferme le milieu. Le 22 n’a plus que la bande.',
      moves: {
        A: [[0.3, 0.68], [0.31, 0.76]],
        a2: [[0.34, 0.86]],
        c2: [[0.42, 0.53]],
        C: [[0.35, 0.51]],
      },
      zones: [{ at: [0.3, 0.6], r: 0.05, color: GREEN }],
      texts: [{ at: [0.27, 0.6], text: 'Ferme le milieu', color: GREEN }],
    },
    {
      caption: 'Le 22 n’a plus d’espace. Le 21 frappe la BALLE, pas le bâton, et la reprend.',
      moves: { A: [[0.25, 0.81]], a2: [[0.26, 0.88]] },
      pass: [0.25, 0.82],
      texts: [{ at: [0.4, 0.78], text: 'Côte à côte, sans toucher', color: GREEN }],
    },
    {
      caption: 'On repart avec la balle, sans aucun contact.',
      moves: { A: [[0.4, 0.8]], a2: [[0.29, 0.89]] },
    },
  ],
  bad: [
    {
      name: 'Pas bon : tout droit',
      note: 'Le 21 fonce tout droit sur la balle : une feinte, le 22 le contourne par le milieu et tire de l’enclave avant que le 12 arrive.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 21 court droit sur le 22… qui le contourne par le milieu.',
          moves: {
            A: [[0.42, 0.82]],
            a2: [[0.38, 0.84], [0.32, 0.7]],
            c2: [[0.42, 0.53]],
            C: [[0.35, 0.51]],
          },
          texts: [{ at: [0.47, 0.7], text: 'Tout droit = déjoué', color: RED }],
        },
        {
          caption: 'Le 21 est battu. Le 12 sort, mais trop tard : le 22 tire de l’enclave. But.',
          moves: { a2: [[0.22, 0.58]], A: [[0.38, 0.74]], D1: [[0.2, 0.48]], G: [[0.085, 0.53]] },
          shot: 'butGauche',
          texts: [{ at: [0.3, 0.5], text: 'Le milieu est ouvert !', color: RED }],
        },
      ],
    },
    {
      name: 'Pas bon : trop vite',
      note: 'Le 21 arrive trop vite et dépasse le porteur : le 22 coupe derrière lui.',
      fromStep: 1,
      steps: [
        {
          caption: 'Le 21 fonce trop vite sur la balle et glisse jusqu’à la bande. Le porteur freine…',
          moves: { A: [[0.3, 0.82], [0.26, 0.92]], a2: { to: [[0.33, 0.86]], stop: true } },
          texts: [{ at: [0.18, 0.84], text: 'Trop vite !', color: RED }],
        },
        {
          caption: '… et coupe vers le milieu, dans le dos du 21. Le 12 sort trop tard : but. On accompagne le porteur, on ne le dépasse pas.',
          moves: { a2: [[0.31, 0.76], [0.22, 0.6]], A: [[0.27, 0.86]], D1: [[0.2, 0.49]], G: [[0.085, 0.53]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
