// Who is at which piece of a craft place at a moment, and where: at the fire by day and night, at everything else only while the hall is at work.
// ESTIMATED: how many, and who does what.
import { working } from '../calendar.js';
import { blue, DYER } from '../cloth/dye.js';
import { SEAT } from '../cloth/loom.js';
import { stirringJar } from '../ferment/terrace.js';
import { DECK } from '../bamboo/yard.js';
import { ANVIL } from '../fire/forge.js';
import { SPEC, middleOf } from '../fire/kiln.js';
import { WHEEL } from '../fire/pots.js';
import { STONES, VAT } from '../paper/vat.js';
import { fireOf, kilnOf } from '../state.js';

const { PI, cos, sin } = Math;
const BACK = PI; // looks to -z of the piece
const REACH = 1.03; // metres from a smith to the middle of the anvil

function atKiln(p, state, t) {
  const kind = kilnOf(p);
  const { half, long } = SPEC[kind];
  const fire = fireOf(p, t);
  const beside = c => ({ u: half + .72, v: middleOf(kind, c), yaw: -PI / 2, floor: p.spot.floor(middleOf(kind, c)) });
  if (fire.phase === 'fire') {
    const stoker = fire.chamber ? beside(fire.chamber) : { u: .05, v: long / 2 + 1, yaw: BACK };
    return [{ role: 'stoker', ...stoker }, { role: 'watcher', u: -1.5, v: long / 2 + 1.7, yaw: BACK - .5 }];
  }
  return (fire.phase === 'load' || fire.phase === 'open') && working(p.place, t) ? [{ role: 'carrier', ...beside(2) }] : [];
}

/** Everybody at a piece: { role, u, v, yaw, floor: height over the foot of the piece or none for the ground, phase: 0 to 1 of the loop, colour of what is carried } */
const CREWS = {
  kiln: atKiln,
  tunnel: atKiln,
  wheel: (p, state) => (state === 'make' || state === 'load' ? [{ role: 'potter', u: WHEEL.seat[0], v: WHEEL.seat[1], yaw: 0, floor: .12 }] : []),
  ware: (p, state) => (state === 'make' || state === 'open' ? [{ role: 'carrier', u: .3, v: .85, yaw: BACK }] : []),
  steamer(p, state) {
    if (state === 'steam') return [{ role: 'tender', u: .2, v: 1.35, yaw: BACK }];
    return state ? [{ role: 'peeler', u: -.7, v: 2.1, yaw: BACK }, { role: 'peeler', u: .6, v: 2.15, yaw: BACK, phase: .4 }] : [];
  },
  bark: (p, state, t) => (state && t.hour < 12 ? [{ role: 'brusher', u: .4, v: .92, yaw: BACK }] : []),
  vat: (p, state) => (state ? [{ role: 'lifter', u: VAT.u, v: VAT.v + VAT.deep / 2 + .3, yaw: BACK, floor: VAT.floor }, { role: 'beater', u: STONES.u + .1, v: STONES.v + .62, yaw: BACK, floor: VAT.floor }] : []),
  sheets: (p, state, t) => (state && t.hour < 12 ? [{ role: 'brusher', u: -.5, v: 1, yaw: BACK }] : []),
  dyevat(p, state, t) {
    const at = { u: DYER.u, v: DYER.v + .68, yaw: BACK, floor: DYER.floor };
    return [state === 'dye' ? { role: 'dyer', ...at, colour: blue(1 + t.hour % 8) } : { role: 'stirrer', ...at }];
  },
  lines: (p, state, t) => (state && t.hour < 12 ? [{ role: 'brusher', u: 1, v: 2.25, yaw: BACK }] : []),
  indigo: (p, state, t) => (+state > 1 && t.hour < 11 ? [{ role: 'sorter', u: -1.2, v: .19, yaw: BACK }] : []),
  loom: () => [{ role: 'weaver', u: SEAT.u, v: SEAT.v, yaw: BACK, floor: SEAT.floor }],
  weaver: () => [{ role: 'splitter', u: 0, v: .05, yaw: 0, floor: DECK }],
  forge: (p, state) => (state ? [
    ...[.45, -1.15, 1.95].map((a, i) => ({ role: 'smith', u: ANVIL.u + REACH * sin(a), v: ANVIL.v + REACH * cos(a), yaw: a + PI, floor: .12, phase: i / 3 })),
    { role: 'holder', u: ANVIL.u - .62, v: ANVIL.v - .62, yaw: PI / 4, floor: .12 },
  ] : []),
  terrace(p, state, t) {
    if (!state.includes('open') || t.hour > 12) return [];
    const jar = stirringJar(p.seed, t.count);
    return jar ? [{ role: 'stirrer', u: jar.u, v: jar.v + .62, yaw: BACK }] : [];
  },
  still: (p, state) => (state ? [{ role: 'tender', u: -.35, v: .85, yaw: BACK, floor: .12 }] : []),
  brew: (p, state) => (state === 'rice' || state === 'brew' ? [{ role: 'sorter', u: .4, v: 1.5, yaw: BACK, floor: .12 }] : []),
};

/** People at the pieces that stand. t: moment */
export function crewOf(p, t) {
  if (!p.spot || !CREWS[p.role]) return [];
  const always = p.role === 'kiln' || p.role === 'tunnel' || p.role === 'steamer';
  if (!always && !working(p.place, t)) return [];
  return CREWS[p.role](p, p.state, t);
}
