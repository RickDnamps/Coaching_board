import { away, definePlay, home } from '../dsl';

// La porte arrière : le gardien glisse vers la balle, le joueur côté faible arrive
// au 2e poteau en même temps que la passe.
export default definePlay({
  id: 'porte-arriere-4c4',
  title: 'La passe au 2e poteau (la porte arrière)',
  description: 'Le gardien glisse vers la balle : le joueur côté faible arrive au poteau d’en face au moment de la passe.',
  category: 'attaque',
  format: '4c4',
  tags: ['2e poteau', 'porte arrière', 'côté faible', 'timing', 'zone du gardien'],
  view: 'right',
  leagueDependent: false,
  pieces: {
    n14: home('A', 14),
    n21: home('A', 21),
    n12: home('C', 12),
    n8: home('D', 8),
    G: home('G', 30),
    e10: away('D', 10),
    e22: away('D', 22),
    e27: away('C', 27),
    e19: away('A', 19),
    g2: away('G', 1),
  },
  start: {
    n14: [0.88, 0.78],
    n21: [0.87, 0.27],
    n12: [0.62, 0.44],
    n8: [0.68, 0.72],
    G: [0.085, 0.5],
    e10: [0.9, 0.84],
    e22: [0.82, 0.34],
    e27: [0.86, 0.54],
    e19: [0.7, 0.62],
    g2: [0.915, 0.5],
  },
  ball: 'n14',
  startCaption: 'Le 14 a la balle dans le coin du bas. Le 21 est loin, de l’autre côté (le côté faible).',
  goodNote: 'Le 21 arrive au poteau au moment de la passe, pas avant, et il s’arrête juste à l’extérieur de la zone du gardien.',
  steps: [
    {
      caption: 'Le 14 sort du coin. Le 27 et le gardien glissent vers lui. Le 22 regarde la balle.',
      moves: {
        n14: [[0.8, 0.68]],
        e10: [[0.84, 0.75]],
        e27: [[0.76, 0.62]],
        g2: [[0.912, 0.555]],
        e22: [[0.78, 0.46]],
      },
      texts: [{ at: [0.87, 0.19], text: 'J’attends loin…', color: '#22d38a' }],
    },
    {
      caption: 'Le 14 fait une feinte de tir. Le 21 arrive au 2e poteau EN MÊME TEMPS que la passe, juste à côté de la zone du gardien.',
      moves: { n21: [[0.9, 0.41]], n14: [[0.805, 0.67]] },
      pass: 'n21',
      texts: [{ at: [0.9, 0.33], text: 'Go !', color: '#22d38a' }],
      zones: [{ at: [0.9, 0.41], r: 0.02, color: '#22d38a' }],
    },
    {
      caption: 'La balle va plus vite que le gardien. But !',
      moves: { g2: [[0.91, 0.53]], n14: [[0.84, 0.62]] },
      shot: 'but',
    },
  ],
  bad: [
    {
      note: 'Le 21 arrive trop tôt et attend sans bouger : le 22 le voit, se place devant lui et coupe la passe. L’adversaire part en échappée.',
      fromStep: 0,
      steps: [
        {
          caption: 'Le 21 est déjà au poteau… et il attend. Le 22 le voit et va vers lui.',
          moves: {
            n21: { to: [[0.9, 0.4]], stop: true },
            e22: [[0.85, 0.39]],
            n14: [[0.8, 0.68]],
            e10: [[0.84, 0.75]],
            e27: [[0.76, 0.62]],
            g2: [[0.912, 0.555]],
          },
          texts: [{ at: [0.9, 0.31], text: 'J’attends…', color: '#ff4d63' }],
        },
        {
          caption: 'Le 22 se place entre le 14 et le 21. Le 14 passe quand même… la balle frappe le bâton du 22.',
          moves: { e22: [[0.885, 0.45]], n14: [[0.805, 0.67]] },
          pass: [0.893, 0.46],
          texts: [{ at: [0.8, 0.42], text: 'Coupée !', color: '#ff4d63' }],
        },
        {
          caption: 'Le 22 relance tout de suite au 19. Il part seul vers notre filet : nos deux joueurs de pointe sont battus.',
          moves: {
            e19: [[0.5, 0.55]],
            e22: [[0.8, 0.44]],
            n8: [[0.62, 0.66]],
            n12: { to: [[0.56, 0.4]], style: 'backward' },
          },
          pass: 'e19',
          texts: [{ at: [0.44, 0.45], text: 'Échappée !', color: '#ff4d63' }],
        },
        {
          caption: 'Le 19 file seul vers notre gardien. Nos joueurs courent derrière lui : trop tard pour le rattraper.',
          moves: {
            e19: [[0.26, 0.5]],
            n12: [[0.38, 0.42]],
            n8: [[0.42, 0.62]],
          },
        },
      ],
    },
    {
      note: 'Le 21 va trop loin, jusque dans la zone du gardien. Collé sur le filet, il n’a plus d’angle pour tirer : le gardien n’a qu’à fermer son poteau.',
      fromStep: 1,
      steps: [
        {
          caption: 'Le 21 ne s’arrête pas à côté de la zone : il fonce jusque dedans, collé sur le gardien.',
          moves: { n21: [[0.903, 0.45]], n14: [[0.805, 0.67]] },
          pass: 'n21',
          zones: [{ at: [0.903, 0.45], r: 0.018, color: '#ff4d63' }],
          texts: [{ at: [0.86, 0.33], text: 'Trop loin !', color: '#ff4d63' }],
        },
        {
          caption: 'Trop près du filet, il n’a plus d’angle. Le gardien ferme son poteau et bloque la balle.',
          moves: { g2: [[0.918, 0.5]] },
          shot: { at: [0.921, 0.487], goal: false },
          texts: [{ at: [0.86, 0.33], text: 'Pas d’angle !', color: '#ff4d63' }],
        },
      ],
    },
  ],
});
