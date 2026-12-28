// The state of every piece for the moment, as short words: what has to be built anew when it changes.
import { clothOut, dyeJars, hanging, inBrine, indigo, lidsOpen, mejuHangs, open, roundOfStill, sogokju, steaming, working } from './calendar.js';
import { firingAt } from './fire/firing.js';

export const kilnOf = piece => (piece.role === 'tunnel' || piece.place.crafts.includes('onggi') ? 'onggi' : 'kiln');
/** One fire for all pieces of a place */
export const fireOf = (piece, t) => firingAt(kilnOf(piece), piece.place.x + piece.place.z, t.now);

const RISE = 6; // steps in which the indigo bed is redrawn as it grows

const STATES = {
  board: (p, t) => (open(p.place, t) ? 'open ' : '') + (p.place.crafts.some(c => c === 'kiln' || c === 'onggi') ? fireOf(p, t).phase : ''),
  kiln(p, t) {
    const { phase, chamber, heat } = fireOf(p, t);
    return phase === 'fire' || phase === 'cool' ? `${phase} ${chamber} ${Math.round(heat / 100)}` : phase;
  },
  wood: (p, t) => fireOf(p, t).phase,
  wheel: (p, t) => fireOf(p, t).phase,
  ware: (p, t) => fireOf(p, t).phase,
  jars: (p, t) => fireOf(p, t).phase,
  steamer: (p, t) => steaming(p.place, t),
  bark: (p, t) => hanging(p.place, t),
  vat: (p, t) => (working(p.place, t) ? 'work' : ''),
  sheets: (p, t) => (!t.rain && open(p.place, t) ? 'out' : ''),
  dyevat: (_, t) => dyeJars(t.day),
  lines: (p, t) => (clothOut(p.place, t) ? 'out' : ''),
  indigo: (_, t) => `${Math.ceil(indigo(t.day) * RISE / .65)}`,
  loom: () => '',
  culms: () => '',
  weaver: () => '',
  forge: (p, t) => (working(p.place, t) ? 'fire' : ''),
  terrace: (_, t) => (lidsOpen(t) ? 'open' : '') + (inBrine(t) ? ' brine' : ''),
  meju: (p, t) => (mejuHangs(p.place, t) ? 'hung' : ''),
  still: (p, t) => (roundOfStill(t) === 'distil' && working(p.place, t) ? 'run' : ''),
  brew: (p, t) => (p.place.crafts.includes('sogokju') ? sogokju(t) : roundOfStill(t) === 'rice' && working(p.place, t) ? 'rice' : 'mash'),
};
STATES.tunnel = STATES.kiln;
export const stateOf = (piece, t) => STATES[piece.role](piece, t);
