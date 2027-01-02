// Which monks there are at a temple and what they do in a part of the day: the round of the dawn, two or more who strike the instruments, the file to the service and
// back (안행, like geese), those who sweep or clear the snow, those at the kimchi. Pure but for the mesh it is given; tested by tests/temples-live.mjs.
// ESTIMATED: how many are shown. Songgwangsa has about 70 monks, four or five of them follow each other at the drum; a phone shows a file of five.
import { AWAIT, SET } from './clock.js';
import { createWalker, routeOf } from './walker.js';

const GAP = 1.35; // metres between two in the file
const [FILE, FILE_LOW] = [7, 5];
export const SWEEP = 3; // of the stretches of the yard
const TUBS = [-.65, .65, -1.9, 1.9]; // metres along the row, pieces/season.js
const KITCHEN = TUBS.length;
const SERVICE = new Set(['dawn', 'late', 'evening']);
const AT_TABLE = new Set(['breakfast', 'lunch', 'supper']);
const SNOW_HOURS = [5.5, 17];
const KIMCHI_HOURS = [8, 16.5];
const EARLY = 12; // metres before the pavilion at which those who strike are first seen
const PACE = { file: .95, round: .75, bell: 1.25, sweep: 1.05, kitchen: 1.05 };

/** groups: [{ what, walkers, dress, tool }] */
export function crewOf(place, { low, kimchi, snow }) {
  const out = [];
  const add = (what, count, look, name = what, placeOf = null) => {
    const route = routeOf(place, name);
    if (route) out.push({ what, route, ...look, walkers: Array.from({ length: count }, (_, i) => createWalker(route, { back: i * GAP, speed: PACE[what], ring: what === 'round', place: placeOf?.(i) })) });
  };
  add('round', 1, { dress: 'robe', tool: 'moktak' });
  add('file', low ? FILE_LOW : FILE, { dress: 'robe' });
  add('bell', low ? 2 : Math.min(4, place.drummers || 2), { dress: 'robe' });
  for (let i = 0; i < SWEEP; i++) add('sweep', 1, { dress: 'work', tool: snow ? 'shovel' : 'broom' }, 'sweep' + i);
  if (kimchi) {
    const { yaw } = place.pieces.find(p => p.role === 'kitchen');
    add('kitchen', low ? 3 : KITCHEN, { dress: 'work' }, 'kitchen', i => ({ x: Math.cos(yaw) * TUBS[i], z: -Math.sin(yaw) * TUBS[i], yaw: yaw + Math.PI }));
  }
  for (const g of out) if (g.what === 'sweep' || g.what === 'kitchen') for (const w of g.walkers) w.stay = true;
  return out;
}

/** Whether a group is wanted at the end of its way. now: { id, seconds, set } of clock.js, t: moment, wet: it rains */
export function wanted(g, now, t, wet, kimchi) {
  const { id } = now;
  switch (g.what) {
    case 'round': return id === 'round';
    case 'bell': return !!SET[id];
    case 'file': {
      if (SERVICE.has(id)) return true;
      if (!now.set) return false;
      const walk = (g.route.length + g.walkers.length * GAP) / PACE.file;
      return now.seconds > now.set.seconds + AWAIT - walk - 4;
    }
    case 'sweep': {
      if (SERVICE.has(id) || AT_TABLE.has(id) || SET[id] || id === 'round' || id === 'night') return false;
      if (t.snow) return t.hour >= SNOW_HOURS[0] && t.hour < SNOW_HOURS[1];
      return (id === 'clean' || id === 'work') && !wet && !kimchi;
    }
    case 'kitchen': return kimchi && t.hour >= KIMCHI_HOURS[0] && t.hour < KIMCHI_HOURS[1] && id !== 'late' && id !== 'lunch';
    default: return false;
  }
}

/** Sends everybody where the moment wants them. arrived: the player has just come, whoever has a place is there already */
export function send(groups, now, t, { wet, kimchi, arrived }) {
  for (const g of groups) {
    const goal = wanted(g, now, t, wet, kimchi) ? 1 : 0;
    for (const w of g.walkers) {
      if (w.goal === goal && !arrived) continue;
      if (arrived) w.send(goal, true);
      else if (g.what === 'bell' && goal) w.send(1, w.s < g.route.length - EARLY, EARLY);
      else w.send(goal);
    }
  }
}
