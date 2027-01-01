// Viewpoints. The map gives the place alone, sometimes the direction. ESTIMATED: what stands there, a deck, a pavilion, a railing or just the board that names what one sees.
import { NOTE } from '../../../../public/grounds/standing/format.js';
import { onBuilding } from '../clear.mjs';
import { facing } from './across.mjs';
import { smallestRect } from '../shapes.mjs';

const WINDS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const SIZE = { deck: [5.4, 3.6], pavilion: [3.6, 3.6], rail: [4.5, .3], board: [1.7, .4] };
const FOREST = 1;

/** Degrees from the north, clockwise: one direction or the middle of a range that is not a whole turn; null else */
export function directionOf(text) {
  if (!text) return null;
  const read = t => (WINDS.includes(t) ? WINDS.indexOf(t) * 22.5 : t !== '' && Number.isFinite(Number(t)) ? Number(t) : null);
  const one = read(text);
  if (one !== null) return (one + 360) % 360;
  const [a, b] = text.split(/(?<=.)-/).map(read);
  if (a == null || b == null) return null;
  const span = (b - a + 360) % 360;
  return b - a >= 360 || !span ? null : (a + span / 2) % 360;
}

export function viewpoint({ x, z, points, tags, way, cover, seed }, { room }) {
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  if (onBuilding(x, z)) return { why: 'the building stands' };
  const draw = seed(1);
  const hill = cover === FOREST;
  const box = points.length > 2 ? smallestRect(points) : null;
  if (box && box.long > 60) return { why: 'the outline of a place' };
  let kind = draw < .36 ? 'deck' : draw < .68 ? 'board' : draw < (hill ? .92 : .86) ? 'rail' : 'pavilion';
  let [wide, deep] = SIZE[kind];
  if (box && box.wide > 2.4) {
    kind = 'deck';
    [wide, deep] = [Math.min(9, box.long), Math.min(6, box.wide)];
  }
  const direction = directionOf(tags.direction);
  // clear of the path, and smaller where there is no room
  for (const [k, w, d] of [[kind, wide, deep], ['rail', ...SIZE.rail], ['board', ...SIZE.board]]) {
    const r = Math.hypot(w, d) / 2;
    const off = way && way.d < d / 2 + .9 ? d / 2 + .9 - way.d : 0;
    const side = seed(2) < .5 ? -1 : 1;
    const at = [side, -side].map(e => room.settle(x - (way ? way.uz : 0) * off * e, z + (way ? way.ux : 0) * off * e, r, off ? .8 : 3)).find(Boolean);
    if (!at) continue;
    // away from the way; on a slope the game turns it downhill (public/grounds/standing/views.js)
    const back = way ? [at[0] - x - way.x, at[1] - z - way.z] : [Math.sin(seed(3) * 6.28), Math.cos(seed(3) * 6.28)];
    const yaw = direction === null ? facing(...back) : Math.PI - direction * Math.PI / 180;
    return { kind: k, x: at[0], z: at[1], yaw, wide: w, deep: d, high: 1.2, look: Math.floor(seed(9) * 16), notes: NOTE.size + (direction === null ? 0 : NOTE.told) };
  }
  return { why: 'no room' };
}
