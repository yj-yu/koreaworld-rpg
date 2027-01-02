// What a vehicle's glazing and gloss paint need besides the mesh: the size of the cabin behind the glass and how high the buildings
// beside the car stand (outside the bundle; src/traffic/index.js reaches it through traffic-ext/sign-wheel.js).
// The shader that uses both is scripts/patches/car-cabin.mjs (public/data/traffic-meta.json veh). No draw call, no texture.
const { min, max, abs, round, floor, hypot } = Math;

// Cabin box of one vehicle model in its own axes (x left, y up, z forward, metres), as the shader uniform uCab:
// [half width, belt line, top of the glass, kind, rear end, front end]. kind 1 = car, 2 = city bus, 3 = coach, null = no cabin drawn.
// Cars: the box of the glass vertices that src/fleet/exterior.js marked (aCoat 2); the belt line is read from the side windows only,
// as a windscreen or tailgate glass reaches lower than the doors do.
// City bus: the window band of the bus shader (veh[3] k 3: y 1.66 to 2.42, |z| under 4.55); seat tops at 1.5 m are an estimate.
// Measured once a model: the shader is built again for night, rain and each new kind of light, and by then the model's corners
// rest on the graphics card, where reading them back stalls the frame.
const boxes = new WeakMap();
export function cabinBox(g, name = '') {
  if (name === 'traffic-villageBus') return [1.25, 1.5, 2.46, 2, -4.28, 4.28]; // the shader stretches its length to the city bus room
  if (name === 'traffic-doublecoach') return [1.2, 1.55, 2.95, 4, -6.2, 6.4]; // two decks: the shader shifts each to the coach's window band
  if (/Bus/.test(name)) return [1.25, 1.5, 2.46, 2, -5.2, 5.2];
  if (name.endsWith('coach')) return [1.2, 1.55, 2.95, 3, -5.8, 5.6]; // rows of seats over the luggage hold, side windows y 1.55 to 2.95
  const P = g?.attributes?.position, K = g?.attributes?.aCoat;
  if (!P || !K) return null;
  if (!boxes.has(g)) boxes.set(g, measure(P, K));
  return boxes.get(g)?.slice() || null;
}
function measure(P, K) {
  let hw = 0, top = -9, z0 = 99, z1 = -99, n = 0;
  for (let i = 0; i < P.count; i++) if (K.getX(i) === 2) { hw = max(hw, abs(P.getX(i))); top = max(top, P.getY(i)); z0 = min(z0, P.getZ(i)); z1 = max(z1, P.getZ(i)); n++; }
  if (n < 12 || hw < .4) return null;
  let belt = 9;
  for (let i = 0; i < P.count; i++) if (K.getX(i) === 2 && abs(P.getX(i)) > .72 * hw) belt = min(belt, P.getY(i));
  if (!(top - belt > .2) || !(z1 - z0 > .8)) return null;
  return [hw, belt, top, 1, z0, z1];
}

// Roof line beside a vehicle, as the tangent of its elevation seen from the car: for the left and the right side, the first building
// met on a line straight out from the car (9 to 70 m away, so a car on a wide junction still has a skyline) at five points along it (16 m back to 16 m ahead, the middle weighted
// most, so the value changes smoothly as buildings pass). Heights come from the collision footprints (roofAt), the same boxes the
// player walks on, so an open square or a bridge reads 0 and mirrors only the sky.
const AWAY = [9, 15, 23, 33, 48, 70], ALONG = [-16, -8, 0, 8, 16], WEIGHT = [1, 2, 3, 2, 1], CELL = 4, MAX_TAN = 4;
export function streetSides(coll, version = () => 0) {
  const roofs = new Map(), sides = new Map();
  let seen = NaN, budget = 0, frame = -1;
  const roof = (x, z) => {
    const k = floor(x / CELL) * 1048576 + floor(z / CELL);
    let h = roofs.get(k);
    if (h === undefined) {
      if (budget <= 0) return NaN;
      budget--; h = coll.roofAt((floor(x / CELL) + .5) * CELL, (floor(z / CELL) + .5) * CELL, Infinity);
      roofs.set(k, h = h > -1e8 ? h : -1e9);
    }
    return h;
  };
  // tangent of the roof line on one side: (lx, lz) points away from the car, (fx, fz) along it
  const side = (x, y, z, lx, lz, fx, fz) => {
    let sum = 0;
    for (let a = 0; a < 5; a++) {
      const ox = x + fx * ALONG[a], oz = z + fz * ALONG[a];
      for (let d = 0; d < AWAY.length; d++) {
        const h = roof(ox + lx * AWAY[d], oz + lz * AWAY[d]);
        if (h !== h) return NaN;
        if (h - y > 2.5) { sum += WEIGHT[a] * min(MAX_TAN, (h - y - 1) / AWAY[d]); break; }
      }
    }
    return sum / 9;
  };
  // paint(mesh, count, upload): fills the instanced attribute aStreet of the drawn vehicles (bytes: left, right, driver out (street-dents.js), 0). Four bytes
  // an instance keep the stride a multiple of four, which the Metal backend needs to read the buffer without converting it; the
  // buffer is sent again only when a value changed.
  return function paint(mesh, count, upload, now = (typeof performance !== 'undefined' ? performance.now() : 0)) {
    if (!count || !coll?.roofAt) return;
    const G = mesh.geometry, M = mesh.instanceMatrix;
    let A = G.attributes.aStreet;
    let dirty = false;
    if (!A || A.count < M.count) { A = new M.constructor(new Uint8Array(M.count * 4), 4, true); G.setAttribute('aStreet', A); dirty = true; }
    // newly streamed chunks can put a building where a cell read empty: forget the empty cells and the answers built on them
    const v = version();
    if (v !== seen) { seen = v; sides.clear(); for (const [k, h] of roofs) if (h < -1e8) roofs.delete(k); }
    if (roofs.size > 60000) roofs.clear();
    if (sides.size > 6000) sides.clear();
    // at most 160 new footprint lookups a frame, shared by every batch: after a teleport the values fill in over a few frames
    const f = floor(now / 8); if (f !== frame) { frame = f; budget = 160; }
    const m = M.array, out = A.array;
    for (let i = 0; i < count; i++) {
      const o = i * 16, x = m[o + 12], y = m[o + 13], z = m[o + 14];
      let fx = m[o + 8], fz = m[o + 10]; const L = hypot(fx, fz);
      if (!(L > 1e-6) || y < -9000) { if (out[i * 4] | out[i * 4 + 1]) { out[i * 4] = out[i * 4 + 1] = 0; dirty = true; } continue; }
      fx /= L; fz /= L;
      // a state is the 3 m cell and one of 16 headings: a car driving on reuses its neighbours' answers
      const k = (floor(x / 3) * 65536 + floor(z / 3)) * 16 + (round(Math.atan2(fx, fz) * 2.5465) & 15);
      let s = sides.get(k);
      if (!s) {
        // the model's left is +x, which is (fz, -fx) on the ground for a car heading (fx, fz)
        const l = side(x, y, z, fz, -fx, fx, fz), r = l === l ? side(x, y, z, -fz, fx, fx, fz) : NaN;
        if (r === r) sides.set(k, s = [round(min(1, l / MAX_TAN) * 255), round(min(1, r / MAX_TAN) * 255)]);
      }
      const l = s ? s[0] : 0, r = s ? s[1] : 0;
      if (out[i * 4] !== l || out[i * 4 + 1] !== r) { out[i * 4] = l; out[i * 4 + 1] = r; dirty = true; }
    }
    if (dirty) upload(A, count);
  };
}
