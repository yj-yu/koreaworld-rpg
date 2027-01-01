// Bridges that stand in the game as models of their own (public/models/heroes). Nothing is drawn twice here: they get their hours, tickets and board, the
// fountain of Yedang lake, and a floor to walk on where the model has only a picture of one.
import { makeKit } from '../visit/kit.js';
import { strip } from '../nature/index.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { along } from './cable.js';
import { createGuide } from './guide.js';

const { PI, cos, sin } = Math, RAIL = 1.15;
const hung = (half, w, y, before = [], after = []) => ({ w, line: [...before, ...along(y, -half, half, 6), ...after] });

/** Floors in the frame of the model, x along it: [x, height], the deck lines of the scripts that made the models (scripts/regional-landmarks/chungcheong/south-chungnam.mjs) */
export const FLOORS = {
  'sky-nonsan-tapjeong-bridge': { ry: -.899, parts: [
    hung(288, 2.2, x => 7 + 4.2 * (1 - (x / 288) ** 2), [[-293.4, 6.95]], [[293.4, 6.95]]),
    { w: 3.2, from: [-291, -5], to: [-303.6, -21.8], line: [[0, 6.93], [10.5, 7.12], [21, 7.3]] }, // the deck on piers from the north landing to the road
  ] },
  'sky-cheongyang-cheonjang-bridge': { ry: -.6364, parts: [
    hung(84, 1.5, x => 13 - 15.5 * (x + 84) / 168 - 1.2 * sin(PI * (x + 84) / 168), [[-98, 12.98]], [[88, -2.52], [97.6, -7.62]]),
  ] },
};

/** The strips of one floor in the world. base: [x, y, z] of the model */
export function floorStrips({ ry, parts }, [bx, by, bz]) {
  const out = [], world = (x, z) => [bx + cos(ry) * x + sin(ry) * z, bz - sin(ry) * x + cos(ry) * z];
  for (const { w, line, from = [0, 0], to = [1, 0] } of parts) {
    const l = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / l, dz = (to[1] - from[1]) / l;
    const [ax, az] = world(...from), [cx, cz] = world(from[0] + dx, from[1] + dz), fx = cx - ax, fz = cz - az;
    for (const { t, parts: solid } of strip(line, w / 2, RAIL)) out.push([solid, ax + fx * t, by, az + fz * t, fx, fz]);
  }
  return out;
}

export function createKnown({ THREE, scene }, b) {
  const g = () => globalThis.__game, K = makeKit({ THREE, scene, place: { id: 'skywalk-' + b.id } });
  const guide = createGuide(K, b, b, [-1, 1].map(e => [e * b.len / 2, 0, 9])), floor = FLOORS[b.id];
  let laid = null, at = '', show = null, left = 0, dead = false;
  const lift = () => { for (const s of laid || []) solidsOf()?.remove(s); laid = null; at = ''; };
  /** the floor follows the model: it is there only while the model is, and moves when the ground under it comes in finer */
  function lay() {
    const m = scene.getObjectByName('lm-near-' + b.id), p = m?.visible && m.children.length ? m.position : null, now = p ? p.toArray().join() : '';
    if (now === at) return;
    lift(); at = now;
    if (p) laid = floorStrips(floor, p.toArray()).map(([parts, ...place]) => { const s = solidsOf().add(parts); solidsOf().move(s, ...place); return s; });
  }
  if (b.show) import('./fountain.js').then(m => { if (!dead) show = m.createFountain(K, b); });
  return {
    get state() { return { guide, laid, show }; },
    step(dt) {
      guide.step(dt);
      if (floor && (left -= dt) <= 0) { left = .5; lay(); }
      show?.step(dt, guide.day, guide.state === 'wind');
    },
    near(x, z, out) { guide.offers(x, z, out); },
    dispose() { dead = true; lift(); show?.dispose(); K.clear(); },
  };
}
