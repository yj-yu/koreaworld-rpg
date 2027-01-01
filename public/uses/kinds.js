// The table of what can be done where: the store of the places, which of them count, how near one has to be for its module to be fetched, and the module.
// A module exports create(K) -> { near(x, z, items, offer), dispose() optional }: near() is asked by the E key, items are the places of its row round the player.
//   offer(x, z, metres, icon, label, run, slots)    K: kit.js
import { store as golf } from '../grounds/golf/real.js';
import { store as plots } from '../grounds/plots/real.js';
import { store as pitches } from '../grounds/pitches/real.js';
import { store as playgrounds } from '../grounds/playgrounds/real.js';
import { store as points } from '../grounds/points/real.js';
import { store as rides } from '../grounds/rides/real.js';
import { store as standing } from '../grounds/standing/real.js';
import { store as training } from '../grounds/training/real.js';

const SEATS = new Set(['bench', 'stool', 'block', 'round']);
const SIGNS = new Set(['guide', 'board', 'map', 'heritage', 'nature', 'trail', 'marker']);
const GOALS = new Set(['soccer', 'yard', 'futsal']);

export const KINDS = [
  { id: 'allotment', store: plots, is: s => s.kind === 'beds', reach: 10, load: () => import('./allotment/index.js') },
  { id: 'hoops', store: pitches, is: s => s.pitch.kind === 'basketball', reach: 14, load: () => import('./ball/hoops.js') },
  { id: 'penalty', store: pitches, is: s => GOALS.has(s.pitch.kind), reach: 14, load: () => import('./ball/penalty.js') },
  { id: 'lap', store: pitches, is: s => s.pitch.kind === 'track', reach: 14, load: () => import('./run/lap.js') },
  { id: 'putt', store: golf, is: s => s.kind === 'green', reach: 14, load: () => import('./golf/putt.js') },
  { id: 'range', store: golf, is: s => s.kind === 'bays', reach: 18, load: () => import('./golf/range.js') },
  { id: 'swing', store: playgrounds, is: s => s.pieces.some(p => p.name === 'swings'), reach: 14, load: () => import('./play/swing.js') },
  { id: 'slide', store: playgrounds, is: s => s.pieces.some(p => p.name === 'tower' || p.name === 'castle' || p.name === 'fort'), reach: 14, load: () => import('./play/slide.js') },
  { id: 'bench', store: points, is: s => SEATS.has(s.kind), reach: 10, load: () => import('./rest/bench.js') },
  { id: 'read', store: points, is: s => SIGNS.has(s.kind), reach: 10, load: () => import('./rest/read.js') },
  { id: 'scope', store: standing, is: s => s.kind === 'deck' && s.look % 3 > 0, reach: 12, load: () => import('./rest/scope.js') },
  { id: 'luge', store: rides, is: s => s.kind === 'chute' || (s.kind === 'track' && s.type === 2), reach: 30, load: () => import('./ride/luge.js') },
  { id: 'coaster', store: rides, is: s => s.kind === 'track' && s.type < 2, reach: 30, load: () => import('./ride/coaster.js') },
  { id: 'school', store: training, is: s => s.kind === 'bar', reach: 40, load: () => import('./school/test.js') },
];
