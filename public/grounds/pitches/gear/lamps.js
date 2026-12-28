// A floodlight mast for pitches that the map calls lit. Its lamps glow at night by the shared mesh; they throw no light. Heights are ESTIMATED.
import { STEEL } from '../colours.js';

const LAMP = [.95, .95, .88];

export function buildMast(f, out, { u, v, high, turn }) {
  const S = f.put(out.far, u, v, turn); // +z looks at the pitch
  const wide = high > 9 ? 1.9 : 1;
  S.bar([0, -.2, 0], [0, high, 0], high / 75, high / 130, 6, STEEL);
  S.box(0, high - .1, 0, wide, .1, .1, STEEL);
  for (const x of wide > 1 ? [-.7, 0, .7] : [-.35, .35]) {
    S.box(x, high, .1, .45, .38, .16, STEEL);
    S.mark(0, 1).quad([x - .19, high + .04, .185], [x + .19, high + .04, .185], [x + .19, high + .34, .185], [x - .19, high + .34, .185], LAMP).mark();
  }
  f.solid(out, u, v, .25, high);
}
