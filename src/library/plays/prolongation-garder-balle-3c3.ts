import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

// Prolongation à 3 contre 3. Le banc de nos joueurs est sur la bande du haut, porte vers [0,45, 0,03] (zone de banc x 0,30-0,46).
export default definePlay({
  id: 'prolongation-garder-balle-3c3',
  title: 'Prolongation 3 contre 3 : la balle vaut de l’or',
  description: 'En prolongation à 3, on ne force rien : on recule, on change et on revient en vitesse quand c’est ouvert.',
  category: 'special',
  format: '3c3',
  tags: ['prolongation', '3c3', 'garder la balle', 'changement', 'regroupement'],
  view: 'full',
  leagueDependent: false,
  pieces: {
    A: home('A', 21),
    C: home('C', 14),
    D: home('D', 8),
    S: home('A', 16),
    G: home('G', 30),
    d2: away('D', 10),
    c2: away('C', 19),
    a2: away('A', 22),
    g2: away('G', 1),
  },
  start: {
    A: [0.72, 0.2],
    C: [0.62, 0.6],
    D: [0.5, 0.45],
    S: [0.44, 0.03],
    G: [0.085, 0.5],
    d2: [0.78, 0.28],
    c2: [0.7, 0.58],
    a2: [0.56, 0.36],
    g2: [0.915, 0.5],
  },
  ball: 'A',
  startCaption: 'Prolongation à 3 contre 3 : le prochain but gagne. Le 21 entre en zone, mais chacun de nos joueurs est bien couvert. Le 16 attend à la porte du banc.',
  startZones: [{ at: [0.44, 0.04], r: 0.06, color: GREEN }],
  startTexts: [{ at: [0.36, 0.1], text: 'Banc', color: GREEN }],
  goodNote: 'On garde la balle, on change pendant qu’on l’a et on revient en vitesse. Le 8 reste toujours en arrière de la balle (entre la balle et notre filet). En prolongation à 3, si ce n’est pas une bonne chance, on recule et on recommence.',
  steps: [
    {
      caption: 'Rien d’ouvert : le 21 tourne et revient le long de la bande jusqu’à notre porte. Il remet la balle au 8.',
      moves: {
        A: [[0.7, 0.12], [0.5, 0.04], [0.465, 0.075]],
        D: { to: [[0.44, 0.5]], style: 'backward' },
        d2: [[0.72, 0.24]],
        a2: [[0.58, 0.44]],
      },
      pass: 'D',
      texts: [{ at: [0.44, 0.64], text: 'On ressort', color: GREEN }],
    },
    {
      caption: 'On a la balle, donc on change. Le 21 est à 5 pieds de la porte : le 16 saute, frais. Le 8 tourne avec la balle et relance au 14, qui monte en vitesse le long de la bande du bas.',
      moves: {
        A: [[0.465, 0.02]],
        S: [[0.44, 0.12], [0.52, 0.18], [0.62, 0.18]],
        C: [[0.57, 0.78], [0.63, 0.82]],
        D: [[0.4, 0.54], [0.44, 0.6]],
        d2: [[0.7, 0.3]],
        c2: [[0.7, 0.64]],
        a2: [[0.56, 0.46]],
      },
      pass: 'C',
      texts: [{ at: [0.62, 0.08], text: 'Change !', color: GREEN }],
    },
    {
      caption: 'On revient en vitesse. Le 19 va sur le 14, le 10 regarde la balle : le 16 est seul au 2e poteau.',
      moves: {
        C: [[0.74, 0.84], [0.81, 0.74]],
        S: [[0.74, 0.2], [0.86, 0.38]],
        D: [[0.6, 0.5]],
        c2: [[0.88, 0.71]],
        d2: [[0.74, 0.42]],
        a2: [[0.64, 0.42]],
        g2: [[0.915, 0.555]],
      },
      pass: 'S',
      zones: [{ at: [0.86, 0.38], r: 0.035, color: GREEN }],
    },
    {
      caption: 'Leur gardien revient trop tard. But en prolongation !',
      moves: { g2: [[0.915, 0.525]] },
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Le 21 force la passe dans l’enclave : interception. Le 14 fonçait au filet, il est pris en avant, et le 8, resté seul en arrière, se retrouve contre deux. En prolongation, une balle perdue peut finir le match.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 14 fonce au filet. Le 21 force une passe dans l’enclave pour lui… le 19 se place devant et l’intercepte.',
          moves: {
            A: [[0.8, 0.24]],
            d2: [[0.86, 0.32]],
            C: [[0.78, 0.66]],
            c2: [[0.787, 0.5]],
          },
          pass: [0.787, 0.5],
          zones: [{ at: [0.787, 0.5], r: 0.035, color: RED }],
          texts: [{ at: [0.68, 0.42], text: 'Passe forcée !', color: RED }],
        },
        {
          caption: 'Le 21 et le 14 sont pris en avant : ils reviennent à fond, mais trop tard. Le 8 recule, seul contre deux.',
          moves: {
            c2: [[0.46, 0.58]],
            a2: [[0.4, 0.28]],
            D: { to: [[0.32, 0.44]], style: 'backward' },
            A: [[0.76, 0.2], [0.54, 0.27]],
            C: [[0.8, 0.7], [0.74, 0.7], [0.52, 0.64]],
          },
          texts: [{ at: [0.36, 0.14], text: '2 contre 1 contre nous', color: RED }],
        },
        {
          caption: 'Le 8 ne peut pas couvrir les deux : le 19 l’attire et passe au 22, seul de l’autre côté.',
          moves: {
            c2: [[0.24, 0.6]],
            a2: [[0.22, 0.34]],
            D: [[0.28, 0.52]],
            A: [[0.36, 0.3]],
            C: [[0.34, 0.64]],
          },
          pass: 'a2',
        },
        {
          caption: 'But contre nous : le match est fini. Une passe forcée coûte cher en prolongation.',
          moves: { G: [[0.09, 0.44]], D: [[0.25, 0.47]] },
          shot: 'butGauche',
        },
      ],
    },
  ],
});
