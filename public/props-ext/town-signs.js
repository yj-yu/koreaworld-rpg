// What the boards of the guessed shop fronts outside Seoul say (props/town-fronts.js, props/corner-stores.js give the places, __townShops).
//   A bay under the sign of a real shop gets no second board. A real shop of the data that found no wall for its sign (most low houses are too
//   low for one) gets the bay next to its point. The others carry a plain trade word, an estimate, never a made-up shop name. A word does not
//   come twice within APART metres. floor-signs.js draws the boards with the maker of the street signs, in its own mesh: no draw call.
import { sample } from './facade-relief.js';
import { REACH, WORDS, tradeCat } from './shop-words.js';

const APART = 60, NEAR = 8;
const ALL = Object.values(WORDS).flat();

// Places by layer. set() keeps the old list when nothing has moved, so that the signs are not built again.
export const places = globalThis.__townShops ||= { lists: new Map(), set(key, rows) { rows.length ? this.lists.set(key, rows) : this.lists.delete(key); }, near(x, z, r = REACH) { return [...this.lists.values()].flat().filter(q => Math.hypot(q.x - x, q.z - z) < r); } };
export const stamp = rows => rows.length + ':' + rows.reduce((s, q) => (s + Math.round(q.x * 8) * 31 + Math.round(q.z * 8)) | 0, 0);

// town-fronts.js leaves .3 m between adjacent boards on one continuous row.
// A spare on another storey, around a corner or across an alley cannot stand in.
function adjacent(a, b) {
  if (a.nx !== b.nx || a.nz !== b.nz || a.w !== b.w || a.y !== b.y) return false;
  const dx = b.x - a.x, dz = b.z - a.z;
  return Math.abs(dx * a.nx + dz * a.nz) < .01 && Math.abs(Math.abs(dx * a.nz - dz * a.nx) - a.w - .3) < .01;
}

// rows: { x, z, nx, nz, d, w, y, h, word, letters } on the wall, d in front of it, y the middle of the board. letters: height of the letters
// on a board that is already there.
// rects: signs in place, seven numbers each (see floor-signs.js). shops: [x, z, yaw, trade, name] of the data, named: names with a sign.
// Returns [{ ...row, name, cat, real }].
export function nameBoards(rows, rects, shops, named) {
  const free = rows.filter(q => {
    for (let i = 0; i < rects.length; i += 7) {
      const dx = rects[i] - q.x, dz = rects[i + 1] - q.z;
      if (Math.abs(dx * q.nx + dz * q.nz) < 1.2 && rects[i + 5] * q.nx + rects[i + 6] * q.nz > .9 && rects[i + 3] > q.y - q.h / 2 && rects[i + 2] < q.y + q.h / 2 + .6 &&
        Math.abs(dx * q.nz - dz * q.nx) < rects[i + 4] + q.w / 2 - .3) return false;
    }
    return true;
  });
  const pairs = [], own = new Map(), used = new Set(named);
  for (const s of shops) if (s[3] < 6 && s[4]?.length < 13 && !used.has(s[4])) for (const q of free) {
    const dx = s[0] - q.x, dz = s[1] - q.z, out = dx * q.nx + dz * q.nz;
    if (out >= 2.5 || out <= -NEAR) continue;
    const far = Math.hypot(Math.max(0, Math.abs(dx * q.nz - dz * q.nx) - q.w / 2), out);
    if (far < NEAR) pairs.push([far, q, s]);
  }
  for (const [, q, s] of pairs.sort((a, b) => a[0] - b[0])) if (!own.has(q) && !used.has(s[4])) { own.set(q, s); used.add(s[4]); }
  // Two neighbouring shops sometimes compete for one bay. Give the displaced shop that bay
  // only if the winner can move directly to a spare on the same facade. No cascading moves.
  const spare = new Map();
  for (const [, q, s] of pairs) if (!own.has(q) && !spare.has(s)) spare.set(s, q);
  if (spare.size) for (const [, q, s] of pairs) {
    if (used.has(s[4])) continue;
    const winner = own.get(q), next = spare.get(winner);
    if (!next || own.has(next) || !adjacent(q, next)) continue;
    own.set(next, winner);
    own.set(q, s);
    used.add(s[4]);
  }
  const said = [];
  return free.flatMap(q => {
    const s = own.get(q);
    if (s) return [{ ...q, name: s[4], cat: s[3], real: true }];
    const at = Math.floor(sample(Math.round(q.x * 2), Math.round(q.z * 2), 43) * ALL.length);
    let name;
    for (let i = -1; i < ALL.length; i++) {
      const word = i < 0 ? q.word : ALL[(at + i) % ALL.length];
      if (!said.some(o => o[2] === word && Math.hypot(o[0] - q.x, o[1] - q.z) < APART)) { name = word; break; }
    }
    if (!name) return [];
    said.push([q.x, q.z, name]);
    return [{ ...q, name, cat: tradeCat(name), real: false }];
  });
}
