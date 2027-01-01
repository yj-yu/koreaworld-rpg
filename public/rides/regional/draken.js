// Gyeongju World, 3 rows of 8. https://www.gjw.co.kr/Contents/contents.php?cmsNo=DB0200/view/14
// The original 63 m landmark defines the rail and covered station. Use its existing location.
// Train dimensions, approach to the brake, speed and colours are estimates.
import { add, spin, STILL } from '../everland/turns.js';
import { raised } from '../cycle.js';
import { chairs } from './seat-faces.js';
import { BULB } from './parts.js';
import { car, nose, duration } from './draken-motion.js';
import { way } from './draken-way.js';

// The generator bakes a stopped train between the catwalk and station. When close, hide
// its triangles and a single strut that would cross the outer seats during the first
// inversion. Restore the exact index ranges before leaving. No geometry ownership changes.
// The steel mesh can stand alone or come first in the combined phone mesh.
export function attach(root) {
  const mesh = root.children.find(m => (m.userData.lmParts?.[0] ?? m.name) === 'gyeongju-world-steel');
  const geo = mesh?.geometry, index = geo?.index;
  if (!index || index.count < 41832 || !geo.attributes.position) return;
  if (globalThis.__koopRest?.whole({ attributes: { position: geo.attributes.position }, index }, []) === false) return;
  const corners = index.array, pos = geo.attributes.position;
  // Reject a changed model, including different ordering, instead of hiding any rail.
  const at = (v, x, y, z) => Math.hypot(
    pos.getX(v) * mesh.scale.x - x, pos.getY(v) * mesh.scale.y - y, pos.getZ(v) * mesh.scale.z - z) < .015;
  if (!at(23264,74.46,43.29,-40.08) || !at(25360,-47.71,63.34,54.61) || !at(25624,-48.64,62.89,51.48) || !at(26632,-24.79,5.36,-61.63)) return;
  const spans = [[34896,34920], [38040,39948]];
  for (const [a,b] of spans) for (let i = a; i < b; i++) {
    if (corners[i] !== Math.floor(i / 6) * 4 + [0,1,2,0,2,3][i % 6]) return;
  }
  // The index is now borrowed. A just-merged shape may still be marked for immediate
  // buffer transfer on first upload (src/spent.js). Keep our live reference restorable.
  if (index._own === corners) index._own = null;
  const original = spans.map(([a,b]) => corners.slice(a,b));
  function changed() {
    for (const [a,b] of spans) index.addUpdateRange?.(a, b - a);
    index.needsUpdate = true;
    // lm-shadow caches merged casters by position version. Refresh one vertex
    // to invalidate its old index list when the train appears or leaves.
    if (mesh.userData.lmParts && pos.addUpdateRange) {
      pos.addUpdateRange(25360 * pos.itemSize, pos.itemSize);
      pos.needsUpdate = true;
    }
  }
  for (const [a,b] of spans) corners.fill(corners[a], a, b);
  changed();
  let leased = true;
  return { mesh, restore() {
    if (!leased || geo.index !== index) return;
    leased = false;
    // After a context loss geometry-rest may refill this attribute with a fresh array.
    // Restore only ranges which still contain our exact collapsed triangles.
    const current = index.array;
    if (current.length !== corners.length || current.constructor !== corners.constructor) return;
    let restored = false;
    spans.forEach(([a,b], i) => {
      if (!current.subarray(a,b).every(v => v === original[i][0])) return;
      current.set(original[i], a);
      restored = true;
    });
    if (restored) changed();
  } };
}

const blue = 0x20435b, gold = 0xffad39, iron = 0x39343a, red = 0x963316;
// Keep the existing shoulder and footing, bending the post toward the outside of the loop.
export const strut = [[75.1,43.2,-40], [72,43,-46], [69,-5,-48]];
const gap = 2.46, width = .69, names = ['draken-1', 'draken-2', 'draken-3'];
const seats = names.flatMap(part => Array.from({ length: 8 }, (_, i) =>
  ({ part, p: [(i - 3.5) * width, 1.89, .05], q: STILL })));

export const draken = {
  kind: 'draken', name: '경주월드 드라켄', at: [35.83754100946372, 129.2833494847894],
  track: 'gyeongju-world', gate: [-29, -46], T: duration, way: true, seats, attach,
  pose(s) {
    const parts = { 'draken-leg': { p: [0,0,0], q: STILL } }, u = nose(s.t), lift = raised(s);
    for (const [i, name] of names.entries()) {
      const { p, q } = parts[name] = car(u - gap * i / way.step);
      parts[name + '-bars'] = { p: lift ? add(p, spin(q, [0, .62 * lift, 0])) : p, q };
    }
    return parts;
  },
  build(model) {
    const { part, box, rod } = model;
    part('draken-leg');
    for (let i = 1; i < strut.length; i++) rod(0xa04424, strut[i-1], strut[i], .63, 4, .63, true);
    for (const name of names) {
      part(name);
      // Two bogies on the rails, a narrow chassis and a wide beam above the lift catwalk.
      for (const side of [-1,1]) {
        const x = side * .82;
        for (const z of [-.65,.65]) rod(iron, [x-.16,.35,z], [x+.16,.35,z], .21, 6, .21, true);
      }
      box(iron, 0, .62, 0, 1.92, .33, 1.97);
      if (name !== names.at(-1)) box(iron, 0, .63, -1.21, .52, .26, .72);
      box(red, 0, 1.14, 0, 1.46, .77, 1.82);
      box(blue, 0, 1.59, 0, 5.67, .26, 1.08);
      box(gold, 0, 1.64, .566, 5.69, .1, .1);
      box(iron, 0, 2.14, -.35, 5.57, .46, .14);
      box(gold, 0, 2.51, -.35, 5.61, .18, .14);
      for (const d of [-1,1]) {
        box(gold, d*2.77, 1.91, 0, .13, .85, 1.11);
        box(BULB, d*2.77, 2.07, .565, .135, .26, .07);
      }
      chairs(model, seats.filter(s => s.part === name), name, i => i < 5 ? iron : i < 10 ? blue : gold,
        i => i < 16 ? 0x2c2d31 : red);
    }
  },
};
