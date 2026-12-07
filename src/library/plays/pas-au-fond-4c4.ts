import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

// Règle HBLL 2.8 (adulte et Dek Junior) : une balle dégagée de notre zone qui se rend
// à la ligne des buts adverse = arrêt de jeu et mise au jeu dans NOTRE zone.
export default definePlay({
  id: 'pas-au-fond-4c4',
  title: 'Ne lance pas la balle au fond (règle HBLL)',
  description: 'Règle HBLL : une balle dégagée au fond donne une mise au jeu dans notre zone. Passe-la plutôt à un coéquipier.',
  category: 'erreurs',
  format: '4c4',
  tags: ['dégagement', 'icing', 'sortie de zone', 'lève la tête', 'HBLL'],
  view: 'full',
  leagueDependent: true,
  pieces: {
    A8: home('A', 8),
    A21: home('A', 21),
    C14: home('C', 14),
    D12: home('D', 12),
    G: home('G', 30),
    c19: away('C', 19),
    a22: away('A', 22),
    d10: away('D', 10),
    d27: away('D', 27),
    g2: away('G', 1),
  },
  start: {
    A8: [0.18, 0.3],
    A21: [0.3, 0.12],
    C14: [0.35, 0.5],
    D12: [0.15, 0.6],
    G: [0.085, 0.5],
    c19: [0.26, 0.36],
    a22: [0.3, 0.62],
    d10: [0.55, 0.42],
    d27: [0.6, 0.65],
    g2: [0.915, 0.5],
  },
  ball: 'A8',
  startCaption: 'Le 8 vient de récupérer la balle dans notre zone. Le 19 arrive sur lui.',
  goodNote: 'La balle reste à nous : deux passes et on traverse la surface sans rien donner.',
  steps: [
    {
      caption: 'Le 8 lève la tête et passe au 21 sur la bande. Une passe à quelqu’un, pas au fond.',
      moves: {
        A21: { to: [[0.32, 0.08]], stop: true },
        C14: [[0.42, 0.44]],
        A8: [[0.2, 0.24]],
        c19: [[0.24, 0.32]],
      },
      pass: 'A21',
      texts: [{ at: [0.4, 0.2], text: 'Une passe, pas au fond', color: GREEN }],
    },
    {
      caption: 'Le 21 remet au 14 qui arrive en vitesse au centre.',
      moves: {
        A21: [[0.38, 0.1]],
        C14: [[0.5, 0.34]],
        c19: [[0.3, 0.18]],
        a22: [[0.36, 0.55]],
        d10: { to: [[0.6, 0.44]], style: 'backward' },
      },
      pass: 'C14',
    },
    {
      caption: 'On traverse la surface avec la balle et on attaque.',
      moves: {
        C14: [[0.7, 0.4]],
        A21: [[0.62, 0.14]],
        A8: [[0.4, 0.34]],
        D12: [[0.35, 0.58]],
        c19: [[0.42, 0.22]],
        a22: [[0.52, 0.56]],
        d10: { to: [[0.78, 0.44]], style: 'backward' },
        d27: { to: [[0.76, 0.64]], style: 'backward' },
      },
    },
  ],
  bad: [
    {
      note: 'Le 8 dégage la balle au fond au lieu de passer au 21 : sifflet, mise au jeu dans notre zone, et l’adversaire marque.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 8 ne lève pas la tête et lance la balle au fond, même si le 21 est libre sur la bande. Elle franchit la ligne des buts : dégagement refusé. Sifflet !',
          moves: { A8: [[0.2, 0.24]], c19: [[0.24, 0.32]], g2: [[0.918, 0.43], [0.945, 0.33]] },
          pass: [0.968, 0.3],
          texts: [
            { at: [0.55, 0.18], text: 'Dégagement !', color: RED },
            { at: [0.3, 0.06], text: 'Libre !', color: GREEN },
          ],
        },
        {
          caption: 'L’arbitre ramène la balle au point de mise au jeu, dans NOTRE zone… et le 19 gagne la mise au jeu.',
          moves: {
            C14: [[0.3, 0.36], [0.168, 0.26]],
            c19: [[0.217, 0.26]],
            A8: [[0.15, 0.3]],
            A21: [[0.22, 0.16]],
            a22: [[0.26, 0.18]],
            D12: [[0.16, 0.6]],
            d10: [[0.34, 0.34]],
            d27: [[0.32, 0.52]],
          },
          pass: [0.2, 0.26],
          zones: [{ at: [0.2, 0.26], r: 0.04, color: RED }],
          texts: [{ at: [0.2, 0.08], text: 'Mise au jeu chez nous', color: RED }],
        },
        {
          caption: 'Il la remet à la pointe au 10. Le 27 va se placer devant notre gardien.',
          moves: { d27: [[0.14, 0.42]], D12: [[0.16, 0.54]] },
          pass: 'd10',
        },
        {
          caption: '…tir de la pointe avec le 27 devant notre gardien : but. Le dégagement nous a coûté cher.',
          moves: { G: [[0.085, 0.47]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
