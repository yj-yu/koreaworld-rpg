// What stands where along a beach: every stretch of SEG metres has its own list, told by its number and the state of the beach. Pure.
// A piece: { shape, a: metres along the stretch from its middle, d: metres from the water, or back: metres behind the last sand (below 0: before it),
//   turn, r, rough, low: see hand.js, o: what its shape wants to know }.
// ESTIMATED: all distances. Towers stand 120 m apart, one shower house is at the middle of the beach and one more every 480 m.
import { hash } from '../nature/kit.js';

export const SEG = 40;
export const HALF = SEG / 2;

export const stretches = b => Math.max(1, Math.floor(b.long / SEG));
/** Metres along the line of the middle of a stretch */
export const middleOf = (b, i) => (i + .5) * b.long / stretches(b);

/** Metres along the line of the middle of the water that is kept for surfers, and half its width: no bathers and no buoys there */
export const surfSpot = b => Math.min(b.long - 30, middleOf(b, Math.floor(stretches(b) / 2)) + 100);
export const SURFED = 70;
export const surfed = (b, s, more = 0) => b.has('surf') && Math.abs(s - surfSpot(b)) < SURFED + more;

const every = (i, mid, n) => (i - mid) % n === 0;

/** What a stretch is: numbers that never change */
export function rolesOf(b, i) {
  const n = stretches(b);
  const mid = n >> 1;
  const surf = b.has('surf');
  return {
    seed: b.index * 1000 + i,
    tower: !!b.season && every(i, mid, 3),
    post: every(i, mid, 5),
    speaker: !!b.season && every(i, mid + 1, 5),
    wash: !!b.season && every(i, mid, 12),
    huts: !!b.season && every(i, mid + 1, 12),
    stall: !!b.season && !b.has('pebble') && every(i, mid - 1, 6),
    rules: i === mid,
    rack: surf && (i === mid + 2 || n > 20 && i === mid - 6),
    lesson: surf && i === mid + 3,
    report: surf && i === mid + 1,
    walk: b.id === 'sinduri' && i > 0 && i < 13, // the dune lies behind the north of the beach, houses behind the south
    pine: b.has('pine'),
    dune: b.has('dune') && (b.id !== 'sinduri' || i < n * .6),
    fence: b.has('fence'),
  };
}

/** Pieces of a stretch. now: { state (calendar.js), flag, md, surf: { sea, mm, words, out } or null } */
export function piecesOf(b, i, now) {
  const w = rolesOf(b, i);
  const { state, md } = now;
  const { seed } = w;
  const summer = state.phase === 'summer';
  const out = [];
  const add = (shape, a, at, o = {}, more = {}) => out.push({ shape, a, ...at, o: { seed: seed * 7 + out.length, ...o }, ...more });
  const draw = q => hash(seed, q, 77);

  if (w.tower && !state.stored) add('tower', 0, { d: 13 }, { flag: state.swim ? now.flag : null }, { r: 1.3, rough: .5 });
  if (w.tower && state.stored) add('stacks', -4, { back: -5 }, {}, { r: 1.6, rough: .5 });
  if (w.post) add('lifePost', 9, { back: -3 }, {}, { r: .6 });
  if (w.speaker) add('speaker', -12, { back: 0 }, {}, { r: .4 });
  if (w.wash) {
    add('showers', 8, { back: 4 }, { open: state.swim }, { r: 3.4, rough: .8 });
    add('footTaps', -1, { back: -1 }, { wrapped: md >= 1115 || md <= 315 }, { r: 1.1, rough: .4 });
  }
  if (w.huts && summer) add('huts', -4, { back: -2 }, {}, { r: 1.9, rough: .5 });
  if (w.stall && state.swim) add('stall', 3, { back: -7 }, {}, { r: 2.6, rough: .5 });
  if (w.rules) add('rules', -9, { back: 1 }, { name: `${b.name}해수욕장`, hours: [state.from, state.to], open: summer }, { r: 1, turn: Math.PI });

  if (w.rack) add('rack', 6, { back: -4 }, {}, { r: 1.5, rough: .5 });
  if (w.lesson && now.surf?.out && !state.night) add('lesson', 0, { d: 14 }, {}, { r: 3, rough: 1 });
  if (w.report && now.surf) add('report', -5, { back: -2 }, { ...now.surf, name: b.name }, { r: .8, turn: Math.PI });

  if (w.fence && state.traps) add('trap', 0, { back: -4 }, { legs: 14 }, { r: .6, rough: 1.2 });
  if (w.dune) {
    add('sedge', -9, { back: 1 }, { md, n: 11, wide: 9 }, { r: .4, rough: 2 });
    add('sedge', 9, { back: 4 }, { md, n: 11, wide: 9 }, { r: .4, rough: 2 });
    add('vitex', 1, { back: 6 }, { md }, { r: .4, rough: 2 });
    if (!w.fence) add('ropeFence', 0, { back: -2 }, {}, { r: .3, rough: 2 });
  }
  if (w.walk) add('boardWalk', 0, { back: 16 }, {}, { r: 1, rough: 2.5 });
  if (w.pine) {
    add('grove', 0, { back: 9 }, { n: 6 }, { r: .5, rough: 3 });
    if (i % 2) add('resting', 5, { back: 7 }, {}, { r: 1.9, rough: .8 });
  }

  // what the sea brings: every few stretches a log in winter, taken away before the season
  if (b.has('pebble')) return out;
  const storms = md >= 1101 || md <= 415;
  add('wrack', 0, { d: 5.5 }, { much: summer ? .12 : storms ? .8 : .45 }, { r: .3, rough: 1, low: 0 });
  add('shells', 0, { d: 4 }, {}, { r: .3, rough: 1, low: 0 });
  add('ripples', (draw(1) - .5) * 24, { d: 2.4 }, {}, { r: .3, rough: 1, low: 0 });
  if (storms && draw(2) < .45) add('driftwood', (draw(3) - .5) * 30, { d: 9 + 6 * draw(4) }, {}, { r: .7, rough: .8, turn: (draw(5) - .5) * 1.4 });
  return out;
}

/** Parasols of a stretch: rows along the shore, the front one 11 m from the water. deep: metres of sand. share: of the places that are taken */
export function shadesOf(b, i, deep, share, open) {
  const w = rolesOf(b, i);
  const rows = Math.max(0, Math.min(4, Math.floor((deep - 18) / 4)));
  const cols = 11;
  const out = [];
  // a gap for the way to the water beside every tower, and the section of one renter keeps its colour
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (w.tower && Math.abs(c - 5) < 2 || c === 0) continue;
      const q = hash(w.seed, r, c);
      out.push({ a: (c - (cols - 1) / 2) * 3.4, d: 15 + r * 4, seed: w.seed * 50 + r * 12 + c, section: Math.floor(i / 3), open, taken: q < share });
    }
  }
  return out;
}
