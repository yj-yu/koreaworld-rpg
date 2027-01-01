// Entrance of a cave that has no model in the game: a mouth of the published or estimated size (mouth: [wide, high]) in a low crag, a ticket window and a board beside
// it, a gate leaf that stands shut while the cave is closed. ESTIMATED: shape of the crag, the booth, the exact spot (data/caves/caves.json, near).
import { sculpt } from '../nature/kit.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { cos, max, PI, sin } = Math;
const STONE = [.55, .52, .46], DARK = [.05, .05, .055], TIMBER = [.45, .32, .2], ROOF = [.3, .33, .35], IRON = [.22, .23, .24], PAPER = [.88, .86, .78], CONCRETE = [.66, .65, .62];

export function* portalShape(S, { mouth: [w, h], mine }) {
  const deep = 5, a = w / 2, rock = mine ? CONCRETE : STONE;
  // the opening: an arch of dark rings that runs into the crag
  const arch = (r, z) => Array.from({ length: 13 }, (_, i) => { const t = PI * i / 12, c = cos(t), v = sin(t); return [r * a * Math.sign(c) * Math.abs(c) ** .7, max(0, h * r * v ** .75), z]; });
  const A = arch(1, 0), B = arch(.8, -deep), O = arch(1.75, .15);
  for (let i = 0; i < 12; i++) {
    S.quad(A[i], A[i + 1], B[i + 1], B[i], DARK);
    S.quad(O[i], O[i + 1], A[i + 1], A[i], rock);
    S.tri([0, h * .3, -deep], B[i], B[i + 1], [.015, .015, .018]);
  }
  yield;
  if (mine) S.box(-a - 1.1, 0, -1.1, 2, h + 1.3, 2.2, CONCRETE).box(a + 1.1, 0, -1.1, 2, h + 1.3, 2.2, CONCRETE).box(0, h * 1.33, -1.1, w + 4.4, .7, 2.3, CONCRETE);
  for (let i = 0; i < 13; i++) { // blocks of the crag round it, never before the opening
    const t = PI * i / 12, c = cos(t), v = sin(t), r = 1.4 + .5 * ((i * 7) % 4) / 3;
    S.rock(c * (a + r + .5), v * (h + r * .4), -1.7 - (i % 3) * .5, r, r * 1.1, r * 1.3, i % 2 ? STONE : [.48, .46, .4], { seed: i + 3, rough: .4, sunk: .35 });
  }
  for (let i = 0; i < 7; i++) S.rock((i - 3) * (a + 2) / 2.4, h * .5, -deep - 3.4, 2.4, h * .7 + 1, 2.4, [.42, .44, .33], { seed: i + 40, rough: .35, sunk: .5 });
  yield;
  // ticket booth and board
  const x = a + 3.4;
  S.box(x, 0, 2.4, 2.2, 2.4, 1.9, [.8, .77, .7]).box(x, 2.4, 2.4, 2.8, .16, 2.5, ROOF).box(x, .95, 3.37, 1.5, .06, .3, TIMBER);
  S.mark(0, .7).box(x, 1.1, 3.36, 1.3, .8, .03, [.95, .88, .7]).mark();
  for (const e of [-.75, .75]) S.box(-x + e, 0, 2.6, .1, 2, .1, TIMBER);
  S.box(-x, .85, 2.62, 1.6, 1.1, .06, PAPER).box(-x, 1.95, 2.6, 1.9, .1, .3, TIMBER);
  for (const e of [-1, 1]) { S.bar([e * (a + .3), 0, 3.6], [e * (a + .3), 1, 3.6], .04, .04, 5, IRON); S.bar([e * (a + .3), 1, .4], [e * (a + .3), 1, 3.6], .03, .03, 5, IRON); }
}
function leafShape(S, [w, h]) {
  const n = Math.round(w / .3);
  for (let i = 0; i <= n; i++) { const x = (i / n - .5) * w * .96, y = h * max(.2, 1 - (2 * x / w) ** 2) ** .5; S.bar([x, 0, .2], [x, y * .94, .2], .022, .022, 4, IRON); }
  for (const y of [.3, h * .55]) S.bar([-w * .46, y, .2], [w * .46, y, .2], .025, .025, 4, IRON);
}

/** gate: { x, z, yaw, mouth } with the mouth at (x, z), looking along yaw. Built in small steps by step() */
export function createPortal(K, { gate, rock }) {
  const { THREE: T } = K, out = { mesh: null, leaf: null, base: 0 }, solids = [], shape = { mouth: gate.mouth, mine: rock === 'mine' };
  let job = null;
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  function meshOf(S, name) {
    const o = S.done(gate.x, gate.z), geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(o.p, 3));
    geo.setAttribute('normal', new T.BufferAttribute(o.v, 4, true));
    geo.setAttribute('color', new T.BufferAttribute(o.c, 4, true));
    geo.computeBoundingSphere();
    const m = new T.Mesh(geo, mat);
    m.name = name; m.position.set(gate.x, 0, gate.z); m.receiveShadow = true;
    K.scene.add(m); m.updateMatrixWorld();
    return m;
  }
  function* build() {
    const y = K.G().heightAt(gate.x, gate.z), S = sculpt().at(gate.x, y - .05, gate.z, gate.yaw), F = sculpt().at(gate.x, y - .05, gate.z, gate.yaw);
    yield* portalShape(S, shape);
    out.base = y;
    out.mesh = meshOf(S, 'cave-portal');
    yield;
    leafShape(F, gate.mouth);
    out.leaf = meshOf(F, 'cave-gate');
    const all = solidsOf(), a = gate.mouth[0] / 2;
    if (!all) return;
    // Match the ticket roof and the two handrails, keeping the middle open.
    const parts = [[-a - 4, a + 4, -8, -.2, 6], [a + 2.3, a + 4.5, 1.45, 3.35, 2.56]];
    for (const x of [-a - .3, a + .3]) parts.push([x - .04, x + .04, .4, 3.6, 1]);
    for (const [x0, x1, z0, z1, h] of parts) {
      const solid = all.add([{ low: -2, top: h - .05, in: true, see: true, guard: .3, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] }]);
      all.move(solid, gate.x, y, gate.z, sin(gate.yaw), cos(gate.yaw));
      solids.push(solid);
    }
  }
  function clear() {
    for (const m of [out.mesh, out.leaf]) if (m) { m.removeFromParent(); m.geometry.dispose(); }
    for (const solid of solids.splice(0)) solidsOf()?.remove(solid);
    out.mesh = out.leaf = job = null;
  }
  return Object.assign(out, {
    step(shut) {
      if (out.leaf) { out.leaf.visible = shut; return; }
      job ||= build();
      job.next();
    },
    /** finer ground has come in under it */
    settle() { if (out.leaf && Math.abs(K.G().heightAt(gate.x, gate.z) - out.base) > .3) clear(); },
    dispose() { clear(); mat.dispose(); },
  });
}
