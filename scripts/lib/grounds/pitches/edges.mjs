// Room round tennis courts and small pitches, and where their fences stand. ESTIMATED: the map rarely names a fence, but in Korea these pitches have one.
import { placer } from '../shapes.mjs';
import { local, shareOn } from './overlap.mjs';
import { isOpen } from './trim.mjs';

/** Metres wanted between the lines and the fence, along and across */
const ROOM = { tennis: [4.5, 2.8], futsal: [1.6, 1.2] };
const LEAST = { tennis: 1.3, futsal: .7 };
const NEXT = 7; // metres to the next court of the same kind: they stand in one cage

/** What lies between the lines and the edge now, on the two axes of the plate */
function margins(p) {
  if (p.kind === 'futsal') return [(p.long - p.lineLong) / 2, (p.wide - p.lineWide) / 2];
  const [a, b, da, db] = p.turned ? [p.courtWide, p.courtLong, p.stepWide, p.stepLong] : [p.courtLong, p.courtWide, p.stepLong, p.stepWide];
  return [(p.long - (p.cols - 1) * da - a) / 2, (p.wide - (p.rows - 1) * db - b) / 2];
}

/** A ring that is only the lines of the court gets the ground round it, as far as nothing stands there */
export function widen(p, near, others) {
  const want = ROOM[p.kind];
  if (!want) return;
  const [ends, sides] = p.turned ? [want[1], want[0]] : want;
  const [a, b] = margins(p);
  for (const k of [1, .7, .4]) {
    const grown = { ...p, long: p.long + 2 * Math.max(0, ends * k - a), wide: p.wide + 2 * Math.max(0, sides * k - b) };
    if (grown.long === p.long && grown.wide === p.wide) return;
    if (!isOpen(grown, near) || others.some(q => q.kind !== 'track' && shareOn(q, grown) > shareOn(q, p) + .01)) continue;
    p.long = grown.long;
    p.wide = grown.wide;
    return;
  }
}

/** Bits of parts.js: sides that do not look at a neighbour of the same kind */
export function fenceOf(p, others) {
  if (!LEAST[p.kind] || Math.min(...margins(p)) < LEAST[p.kind]) return 0;
  const same = others.filter(q => q.kind === p.kind);
  const at = placer(p);
  const [a, b] = [p.long / 2, p.wide / 2];
  const looksAt = (u, v, du, dv) => [1.5, 4, NEXT].some(d => {
    const [x, z] = at(u + du * d, v + dv * d);
    return same.some(q => {
      const [s, t] = local(q, x, z);
      return Math.abs(s) < q.long / 2 && Math.abs(t) < q.wide / 2;
    });
  });
  return [[a, 0, 1, 0], [-a, 0, -1, 0], [0, b, 0, 1], [0, -b, 0, -1]].reduce((bits, side, i) => bits + (looksAt(...side) ? 0 : 1 << i), 0);
}
