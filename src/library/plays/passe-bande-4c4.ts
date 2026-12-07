import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

// Nos joueurs attaquent vers la droite. On vient de reprendre la balle : le 19 et le 22 sont
// restés derrière le jeu. Le 21 se fait une passe à lui-même par la bande pour contourner le 10,
// puis on joue le 2 contre 1 avec le 14 contre le 27, seul en défense.
// Note : la balle ne peut pas rebondir dans l'animation ; la passe vise donc un point collé
// sur la bande, derrière le défenseur, et le 21 la reprend derrière lui.
export default definePlay({
  id: 'passe-bande-4c4',
  title: 'Le une-deux avec la bande',
  description:
    'La bande est un coéquipier qui ne rate jamais : passe-toi la balle par la bande et contourne le défenseur.',
  category: 'attaque',
  format: '4c4',
  tags: ['bande', 'une-deux', 'contourner', '2 contre 1', 'tir sur réception'],
  view: 'full',
  leagueDependent: false,
  pieces: {
    A21: home('A', 21),
    C14: home('C', 14),
    D8: home('D', 8),
    D12: home('D', 12),
    G: home('G', 30),
    a10: away('A', 10),
    c19: away('C', 19),
    a22: away('A', 22),
    d27: away('D', 27),
    g2: away('G', 1),
  },
  start: {
    A21: [0.42, 0.1],
    C14: [0.4, 0.45],
    D8: [0.3, 0.3],
    D12: [0.45, 0.7],
    G: [0.085, 0.5],
    a10: [0.56, 0.16],
    c19: [0.36, 0.56],
    a22: [0.36, 0.8],
    d27: [0.7, 0.42],
    g2: [0.915, 0.5],
  },
  ball: 'A21',
  startCaption:
    'On vient de reprendre la balle. Le 21 monte le long de la bande, le 10 lui bloque le chemin. Le 19 et le 22 sont restés derrière le jeu.',
  goodNote:
    'Vise un point sur la bande derrière le défenseur, jamais sur lui. Passe au sol, basse et ferme : les bandes de dek sont basses et la balle rebondit plus qu’une rondelle. Après la passe, sprinte tout de suite et contourne le défenseur par l’autre côté.',
  steps: [
    {
      caption: 'Feinte vers le milieu : le 10 mord. Passe dans la bande, derrière lui.',
      moves: {
        A21: [[0.49, 0.22]],
        a10: [[0.545, 0.25]],
        C14: [[0.56, 0.44]],
        c19: [[0.48, 0.52]],
        a22: [[0.46, 0.78]],
        D12: [[0.52, 0.66]],
        D8: [[0.36, 0.3]],
      },
      pass: [0.65, 0.03],
      zones: [{ at: [0.65, 0.035], r: 0.025, color: GREEN }],
      texts: [{ at: [0.65, 0.1], text: 'Bande !', color: GREEN }],
    },
    {
      caption: 'Le 21 contourne le 10 par l’autre côté et reprend la balle. Le 10 recule pour la rattraper : trop tard.',
      moves: {
        A21: [[0.58, 0.3], [0.665, 0.07]],
        a10: { to: [[0.565, 0.18], [0.605, 0.1]], style: 'backward' },
        C14: [[0.72, 0.44]],
        c19: [[0.6, 0.52]],
        d27: { to: [[0.8, 0.36]], style: 'backward' },
        a22: [[0.6, 0.72]],
        D8: [[0.46, 0.34]],
        D12: [[0.56, 0.62]],
      },
    },
    {
      caption: '2 contre 1 : le 27 est seul. Il va sur le 21, alors la balle va au 14.',
      moves: {
        A21: [[0.82, 0.22]],
        d27: [[0.86, 0.3]],
        C14: [[0.78, 0.52]],
        c19: [[0.68, 0.52]],
        a22: [[0.7, 0.64]],
        g2: [[0.915, 0.44]],
        D8: [[0.56, 0.36]],
      },
      pass: 'C14',
      texts: [{ at: [0.6, 0.86], text: 'Le 19 et le 22 arrivent en retard', color: GREEN }],
    },
    {
      caption: 'Tir sur réception pendant que le gardien regarde encore le 21. But !',
      moves: {
        C14: [[0.8, 0.52]],
        c19: [[0.72, 0.55]],
        a22: [[0.74, 0.65]],
      },
      shot: 'but',
      zones: [{ at: [0.8, 0.52], r: 0.03, color: GREEN }],
    },
  ],
  bad: [
    {
      note: 'Le 21 force une passe directe à travers le bâton du 10 : interception, et c’est un 2 contre 1 contre nous.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 21 force la passe au 14 à travers le bâton du 10. Interceptée ! Le 12 était monté pour aider.',
          moves: {
            A21: [[0.48, 0.12]],
            a10: [[0.52, 0.26]],
            C14: [[0.56, 0.4]],
            c19: [[0.44, 0.52]],
            a22: [[0.44, 0.78]],
            D12: [[0.64, 0.6]],
            D8: [[0.34, 0.3]],
          },
          pass: [0.515, 0.245],
          texts: [{ at: [0.5, 0.36], text: 'À travers le bâton !', color: RED }],
        },
        {
          caption: 'Contre-attaque : le 21, le 14 et le 12 sont pris en avant. Le 19 et le 22 partent vers notre filet.',
          moves: {
            A21: [[0.45, 0.15]],
            C14: [[0.52, 0.4]],
            a10: [[0.46, 0.24]],
            c19: [[0.36, 0.44]],
            a22: [[0.36, 0.7]],
            D8: { to: [[0.26, 0.46]], style: 'backward' },
            D12: [[0.52, 0.62]],
          },
          pass: 'c19',
        },
        {
          caption: 'Une passe forcée = un 2 contre 1 contre nous. Ouf : le gardien fait l’arrêt et gèle la balle.',
          moves: {
            c19: [[0.2, 0.4]],
            a22: [[0.22, 0.64]],
            A21: [[0.38, 0.2]],
            C14: [[0.44, 0.42]],
            D8: { to: [[0.17, 0.5]], style: 'backward' },
            D12: [[0.36, 0.6]],
            G: [[0.09, 0.45]],
          },
          shot: { at: [0.1, 0.45] },
          texts: [{ at: [0.3, 0.86], text: '2 contre 1 contre nous', color: RED }],
        },
      ],
    },
  ],
});
