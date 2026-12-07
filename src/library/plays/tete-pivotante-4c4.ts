import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'tete-pivotante-4c4',
  title: 'Regarde la balle ET ton joueur',
  description:
    'Devant notre filet, la tête tourne : balle, joueur, balle, joueur. Sinon, l’adversaire qui se glisse au 2e poteau marque.',
  category: 'erreurs',
  format: '4c4',
  tags: ['tête pivotante', 'côté filet', '2e poteau', 'défense'],
  view: 'left',
  pieces: {
    p8: home('D', 8),
    p12: home('D', 12),
    p14: home('C', 14),
    p21: home('A', 21),
    G: home('G', 30),
    a22: away('A', 22),
    a27: away('A', 27),
    a19: away('C', 19),
    a10: away('D', 10),
    g2: away('G', 1),
  },
  start: {
    p8: [0.14, 0.76],
    p12: [0.16, 0.52],
    p14: [0.28, 0.6],
    p21: [0.32, 0.36],
    G: [0.085, 0.5],
    a22: [0.1, 0.82],
    a27: [0.26, 0.22],
    a19: [0.32, 0.66],
    a10: [0.36, 0.3],
    g2: [0.915, 0.5],
  },
  ball: 'a22',
  startCaption: 'L’adversaire attaque notre filet. Le 22 a la balle dans notre coin, le 8 le presse. Le 27 est loin, de l’autre côté.',
  goodNote:
    'Le 12 vérifie par-dessus son épaule, garde le 27 du bon côté et coupe la passe. Le 14 et le 21 font pareil avec leur joueur. « Balle-joueur, balle-joueur » : regarde ton joueur toutes les une ou deux secondes, et parle : « J’ai le 27 ! »',
  steps: [
    {
      caption: 'Balle, joueur, balle, joueur : le 12 tourne la tête et voit le 27 arriver. Il se place entre lui et le filet.',
      moves: {
        a27: [[0.16, 0.36]],
        p12: [[0.13, 0.44]],
        a22: [[0.14, 0.81]],
        p8: [[0.115, 0.765]],
        p14: [[0.26, 0.62]],
        p21: [[0.3, 0.36]],
      },
      texts: [{ at: [0.09, 0.3], text: 'J’ai le 27 !', color: GREEN }],
      zones: [{ at: [0.16, 0.36], r: 0.035, color: GREEN }],
    },
    {
      caption: 'Le 22 tente la passe au 27… elle frappe le bâton du 12.',
      moves: { p12: [[0.155, 0.44]], a27: [[0.17, 0.38]] },
      pass: [0.155, 0.44],
    },
    {
      caption: 'Le 12 sort la balle le long de la bande, loin du milieu. Le 21 la prend et on repart.',
      moves: { p12: [[0.12, 0.32]], a27: [[0.18, 0.42]], p21: [[0.32, 0.06]], a10: [[0.38, 0.14]] },
      pass: 'p21',
    },
  ],
  bad: [
    {
      note: 'Le 12 garde les yeux sur la balle et va aider le 8 : il ne voit pas le 27 arriver au 2e poteau. But contre nous.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 12 regarde seulement la balle et va aider le 8. Le 27 se glisse dans son dos.',
          moves: {
            p12: [[0.19, 0.735]],
            a27: [[0.115, 0.405]],
            a22: [[0.16, 0.8]],
            p8: [[0.13, 0.765]],
            p14: [[0.26, 0.62]],
            p21: [[0.3, 0.36]],
          },
          texts: [
            { at: [0.3, 0.88], text: '2 joueurs sur le 22', color: RED },
            { at: [0.17, 0.31], text: 'Personne sur le 27 !', color: RED },
          ],
          zones: [{ at: [0.115, 0.405], r: 0.035, color: RED }],
        },
        {
          caption: 'Passe au 2e poteau : le 27 est tout seul. Notre gardien est collé sur l’autre poteau.',
          moves: { G: [[0.09, 0.56]] },
          pass: 'a27',
          zones: [{ at: [0.115, 0.405], r: 0.04, color: RED }],
        },
        {
          caption: 'Tir au 2e poteau… but. Le 12 se retourne, trop tard : personne ne l’a vu venir.',
          moves: { p12: [[0.17, 0.54]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
