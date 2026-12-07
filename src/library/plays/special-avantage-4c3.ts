import { away, definePlay, home } from '../dsl';

const RED = '#ff4d63';
const GREEN = '#22d38a';

export default definePlay({
  id: 'avantage-numerique-4c3',
  title: 'Avantage numérique 4 contre 3',
  description: 'Le parapluie : un joueur en haut, deux sur les côtés, un devant le filet. La balle bouge vite jusqu’à ce qu’un joueur soit libre pour tirer.',
  category: 'special',
  format: '4c4',
  tags: ['avantage numérique', 'parapluie', 'tir sur réception'],
  view: 'right',
  pieces: {
    C: home('C', 9),
    A: home('A', 17),
    D: home('D', 4),
    D2: home('D', 7),
    G: home('G', 30),
    c2: away('C', 19),
    a2: away('A', 22),
    d2: away('D', 3),
    g2: away('G', 1),
  },
  start: {
    D: [0.63, 0.5],
    D2: [0.74, 0.2],
    C: [0.74, 0.8],
    A: [0.87, 0.6],
    G: [0.085, 0.5],
    d2: [0.85, 0.48],
    c2: [0.76, 0.38],
    a2: [0.76, 0.62],
    g2: [0.915, 0.5],
  },
  ball: 'D',
  startCaption: 'On est 4 contre 3. Le parapluie : le 4 en haut, le 7 et le 9 sur les côtés, le 17 devant le filet.',
  startTexts: [{ at: [0.63, 0.38], text: 'Le parapluie' }],
  goodNote: 'En avantage, c’est la balle qui travaille : passes rapides, et on tire dès qu’un joueur est libre.',
  steps: [
    {
      caption: 'Passe rapide au 9 : leur triangle doit glisser de son côté.',
      moves: {
        C: [[0.76, 0.78]],
        a2: [[0.79, 0.71]],
        c2: [[0.74, 0.5]],
        d2: [[0.86, 0.54]],
        D2: [[0.75, 0.24]],
      },
      pass: 'C',
    },
    {
      caption: 'Le 9 remet tout de suite au 4 en haut. Ils courent encore.',
      moves: { D: [[0.65, 0.42]], c2: [[0.72, 0.45]], a2: [[0.77, 0.66]] },
      pass: 'D',
    },
    {
      caption: 'Le 4 envoie au 7, complètement libre du côté faible. Le 17 va se placer devant le gardien.',
      moves: { D2: [[0.75, 0.27]], c2: [[0.73, 0.4]], A: [[0.885, 0.5], [0.875, 0.42]], d2: [[0.85, 0.52]] },
      pass: 'D2',
      zones: [{ at: [0.75, 0.27], r: 0.035, color: GREEN }],
      texts: [{ at: [0.75, 0.13], text: 'Libre !', color: GREEN }],
    },
    {
      caption: 'Tir sur réception, le 17 fait écran (sans entrer dans la zone du gardien). But !',
      moves: { g2: [[0.915, 0.46]] },
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Tout le monde est resté planté : la défense n’a jamais eu à bouger et aucun couloir de tir ne s’est ouvert.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 4 garde la balle… et personne ne bouge.',
          moves: {
            D: { to: [[0.64, 0.52]], stop: true },
            c2: [[0.7, 0.47]],
            a2: [[0.77, 0.68]],
            d2: [[0.85, 0.5]],
          },
          texts: [
            { at: [0.76, 0.92], text: 'Personne ne bouge !', color: RED },
            { at: [0.7, 0.34], text: 'Couloir de tir fermé', color: RED },
          ],
        },
        {
          caption: 'Passe lente au 9, toujours planté : leur 22 est déjà sur lui.',
          moves: { a2: [[0.77, 0.76]] },
          pass: 'C',
        },
        {
          caption: 'Tir dans les jambes du 22 : bloqué, balle perdue.',
          moves: { a2: [[0.785, 0.74]] },
          shot: { at: [0.785, 0.74] },
        },
        {
          caption: 'Ils dégagent la balle (pas de dégagement refusé au dek) : avantage gaspillé.',
          moves: { D: [[0.58, 0.5]] },
          pass: [0.25, 0.45],
        },
      ],
    },
  ],
});
