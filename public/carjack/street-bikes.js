// Motorbikes that stand on the pavement. They belong to the scenery, not to the traffic: shop fronts (props/shop-fronts.js), the
// kerb (props-ext/street-clutter.js) and delivery riders at a door (npc/npc-places.js) each draw their own. Here they are offered to
// carjack.js in the shape of a parked car (traffic.parked), so that a player gets on them the same way. A bike that was taken is
// written down by its place (props/parked-scooter.js takenBikes), and whoever draws it leaves that place empty for the session.
import { bikeKey, takenBikes } from '../props/parked-scooter.js';
import { touch } from '../app-ext/prop-levels.js';
const LAYERS = ['street-clutter-motorbikes', 'shop-fronts-3', 'npc-parked-scooter'], MODEL = 'scooter_125', PART = 5; // PART.moto of street-clutter.js
const { abs, atan2, hypot, max } = Math, EDGE = {};

// The box behind the saddle. In the traffic it takes one of five colours, or that of a red bike (veh.1.glsl reads the material in the
// low bits of the blue: 1 is the box). On the pavement it is always the light grey it was drawn in, so it is marked as plain plastic, 2.
export function lightBox(geo) {
  const c = geo.attributes.color, byte = b => Math.round(Math.abs(b) ** (1 / 2.2) * 255); if (!c) return;
  for (let i = 0; i < c.count; i++) {
    const b = c.getZ(i), n = byte(b);
    if (b >= 0 && (n & 7) === 1 && c.getY(i) < 1.2 * c.getX(i)) c.setZ(i, ((n + 1) / 255) ** 2.2);
  }
}

export function createStreetBikes({ THREE, game }) {
  const known = new Map(), hide = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -9999, 0);
  let layers = [], looked = -1e9, scene = null;
  function meshes() {
    const G = game(), now = performance.now();
    if (G.scene !== scene || now - looked > 2000 || layers.some(m => !m.parent)) { scene = G.scene; looked = now; layers = LAYERS.map(n => scene?.getObjectByName(n)).filter(m => m?.isInstancedMesh); }
    return layers;
  }
  // What it looks like once somebody rides it: the delivery scooter of the traffic is the same drawing
  const twin = () => { const L = game().traffic?.agents || []; return L.find(a => a.kind === 'delivery' && a.model === MODEL)?.im; };
  // Knocked over by a car or moved by it (interact/knock.js): `moved` knows it by the place where it was put down first
  const shifted = (mesh, i) => { const S = scene.userData.clutter; if (S?.moved && mesh === S.mesh(PART)) for (const o of S.moved.values()) if (o.part === PART && o.i === i && o.v === S.version) return o; return null; };

  /** The nearest standing motorbike less than `reach` metres from P, as { d, bike }, or null */
  function near(P, reach) {
    const G = game(), spec = G.fleet?.specs?.[MODEL]; let best = null;
    if (!spec) return null;
    for (const mesh of meshes()) {
      const e = mesh.instanceMatrix.array;
      for (let i = 0, k = 0; i < mesh.count; i++, k += 16) {
        const dx = P.x - e[k + 12], dz = P.z - e[k + 14];
        if (abs(dx) > 9 || abs(dz) > 9 || abs(e[k + 13] - P.y) > 2.2 || e[k + 5] < .8) continue;          // lying on its side, or taken
        const l = hypot(e[k + 8], e[k + 10]) || 1, fx = e[k + 8] / l, fz = e[k + 10] / l;
        const d = hypot(max(0, abs(dx * fx + dz * fz) - spec.length / 2), max(0, abs(dz * fx - dx * fz) - spec.width / 2));
        if (d < reach) { reach = d; best = { mesh, i, k }; }
      }
    }
    const im = best && twin();
    return im ? { d: reach, bike: wrap(best, spec, im) } : null;
  }
  // The same bike stays the same object from one look to the next, also when its place in the mesh changes
  function wrap({ mesh, i, k }, spec, im) {
    const e = mesh.instanceMatrix.array, id = mesh.name + bikeKey(e[k + 12], e[k + 14]); let b = known.get(id);
    if (!b) {
      if (known.size > 60) known.clear();
      known.set(id, b = { motion: new Float64Array(14), edge: EDGE, len: spec.length, wid: spec.width, moto: true, take });
    }
    const m = b.motion, yaw = atan2(e[k + 8], e[k + 10]);
    m[4] = e[k + 12]; m[5] = e[k + 13]; m[6] = e[k + 14]; m[7] = Math.sin(yaw); m[8] = Math.cos(yaw); m[9] = yaw;
    b.mesh = mesh; b.i = 0; b.im = im; b.paint ||= new THREE.Color(1, 1, 1); if (mesh.instanceColor) mesh.getColorAt(i, b.paint);
    return b;
  }
  function take() {
    const e = this.mesh.instanceMatrix.array, m = this.motion; let i = 0;
    while (i < this.mesh.count && !(abs(e[i * 16 + 12] - m[4]) < .02 && abs(e[i * 16 + 14] - m[6]) < .02 && e[i * 16 + 13] > -999)) i++;
    const o = i < this.mesh.count && shifted(this.mesh, i), gone = takenBikes(scene);
    gone.add(o ? o.key : bikeKey(m[4], m[6])); if (gone.size > 400) gone.delete(gone.values().next().value);
    if (i === this.mesh.count) return false;
    this.mesh.setMatrixAt(i, hide); touch(this.mesh.instanceMatrix, i);
    for (const q of game().knock?.all || []) if (q.part === PART && hypot(q.x - m[4], q.z - m[6]) < .5) { q.v = -1; q.live = false; q.S.moved.delete(q.key); }          // nothing left to bump into
    if (o) scene.userData.clutter.moved.delete(o.key);
    return true;
  }
  return { near };
}
