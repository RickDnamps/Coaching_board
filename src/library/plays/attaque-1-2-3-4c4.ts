import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

// Nos joueurs attaquent vers la droite en 3 contre 2. Le 12 est le dernier joueur : il reste en haut.
export default definePlay({
  id: 'attaque-1-2-3-4c4',
  title: 'L’attaque à trois : au filet, 2e poteau, en retrait',
  description:
    'En 3 contre 2, le porteur attaque le poteau proche, un coéquipier va au 2e poteau et un autre arrive en retrait. Le 4e joueur reste en haut.',
  category: 'attaque',
  format: '4c4',
  tags: ['3 contre 2', 'entrée de zone', '2e poteau', 'en retrait', 'profondeur'],
  view: 'full',
  leagueDependent: false,
  pieces: {
    A21: home('AG', 21),
    A14: home('AD', 14),
    C8: home('C', 8),
    D12: home('D', 12),
    G: home('G', 30),
    d10: away('D', 10),
    d27: away('D', 27),
    c19: away('C', 19),
    a22: away('A', 22),
    g2: away('G', 1),
  },
  start: {
    A21: [0.55, 0.22],
    A14: [0.55, 0.62],
    C8: [0.45, 0.45],
    D12: [0.36, 0.5],
    G: [0.085, 0.5],
    d10: [0.72, 0.36],
    d27: [0.72, 0.62],
    c19: [0.4, 0.3],
    a22: [0.34, 0.72],
    g2: [0.915, 0.5],
  },
  ball: 'A21',
  startCaption: 'Le 21 entre avec la balle. Nos joueurs sont trois contre deux défenseurs ; le 19 et le 22 reviennent de loin.',
  goodNote:
    'Un au filet, un au 2e poteau, un en retrait : trois couloirs et de la profondeur. Le joueur en retrait est une option de tir ET le premier à revenir. Le dernier joueur (ici le 12) ne descend pas.',
  steps: [
    {
      caption: 'Le 21 attaque le filet, le 14 file au 2e poteau, le 8 arrive en retrait. Le 12, le dernier, reste en haut.',
      moves: {
        A21: [[0.78, 0.24]],
        d10: { to: [[0.84, 0.36]], style: 'backward' },
        A14: [[0.8, 0.69], [0.87, 0.69], [0.89, 0.64]],
        d27: { to: [[0.845, 0.6]], style: 'backward' },
        C8: [[0.66, 0.46]],
        D12: [[0.5, 0.5]],
        c19: [[0.54, 0.3]],
        a22: [[0.5, 0.7]],
      },
      texts: [{ at: [0.66, 0.54], text: 'En retrait !', color: GREEN }],
    },
    {
      caption:
        'Les deux défenseurs ont reculé avec le 21 et le 14 : le haut de l’enclave est libre. Le 21 remet la balle en retrait au 8. Le 14 quitte le 2e poteau et va se placer devant le gardien.',
      moves: {
        A21: [[0.83, 0.28]],
        d10: { to: [[0.87, 0.4]], style: 'backward' },
        c19: [[0.6, 0.36]],
        C8: [[0.7, 0.46]],
        A14: [[0.87, 0.47]],
        g2: [[0.915, 0.48]],
      },
      pass: 'C8',
      zones: [{ at: [0.7, 0.46], r: 0.04, color: GREEN }],
    },
    {
      caption:
        'Tir bas tout de suite, avant que le 19 arrive. Le 14 cache la vue du gardien (les pieds hors de la zone du gardien). But !',
      moves: {
        d27: [[0.82, 0.58]],
        A21: [[0.86, 0.32]],
        c19: [[0.64, 0.4]],
      },
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Les trois foncent au filet en ligne et le 12 descend aussi : la passe est coupée et l’adversaire part à trois contre notre gardien.',
      fromStep: 0,
      steps: [
        {
          caption: 'Tout le monde fonce au filet. Plus personne en arrière.',
          moves: {
            A21: [[0.82, 0.24]],
            A14: [[0.84, 0.6]],
            C8: [[0.84, 0.44]],
            D12: [[0.78, 0.54]],
            d10: { to: [[0.85, 0.36]], style: 'backward' },
            d27: { to: [[0.86, 0.56]], style: 'backward' },
            c19: [[0.5, 0.34]],
            a22: [[0.48, 0.7]],
          },
          texts: [{ at: [0.62, 0.4], text: 'Personne en retrait', color: RED }],
        },
        {
          caption: 'Le 21 veut passer au 8 au milieu… la balle frappe le bâton du 10.',
          moves: { d10: [[0.83, 0.34]] },
          pass: [0.83, 0.32],
        },
        {
          caption: 'Quatre de nos joueurs sont en bas : l’adversaire part à trois. Le 21 et le 12 se retournent trop tard.',
          moves: {
            c19: [[0.34, 0.36]],
            a22: [[0.34, 0.66]],
            d10: [[0.6, 0.4]],
            D12: [[0.66, 0.54]],
            A21: [[0.74, 0.26]],
          },
          pass: 'c19',
          texts: [{ at: [0.3, 0.24], text: '3 contre 0 !', color: RED }],
        },
        {
          caption: 'Notre gardien est seul contre trois. But contre nous.',
          moves: {
            c19: [[0.18, 0.44]],
            a22: [[0.22, 0.64]],
            d10: [[0.38, 0.48]],
            D12: [[0.48, 0.52]],
            C8: [[0.66, 0.46]],
            A21: [[0.6, 0.32]],
            G: [[0.088, 0.455]],
          },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
