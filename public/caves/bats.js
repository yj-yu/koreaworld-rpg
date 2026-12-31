// Bats, only in caves where a source tells of them: some hang from the roof, asleep in winter where that is documented, and now and then a few fly past.
//   ESTIMATED: how many are seen beside the trail and where. The red bat of Donghae is orange, the others grey brown.
import { dice } from './builder.js';
import { roof } from './rock.js';
const { abs, cos, max, min, sin, sqrt } = Math;
const FUR = { '붉은박쥐': [.62, .27, .08] }, BROWN = [.17, .13, .105];
const FLYERS = 4, CORNERS = 12;

/** Metres of the trail over which bats hang */
export function roosts(cave) {
  if (!cave.bats) return [];
  const n = Math.max(1, Math.round(cave.open / 260));
  return Array.from({ length: n }, (_, i) => Math.round(cave.open * (i + .55) / n));
}
export function buildBats(B, R, from, to, asleep) {
  roosts(R.cave).forEach((at, k) => {
    if (at < from || at >= to) return;
    const kind = R.cave.bats[k % R.cave.bats.length], fur = FUR[kind] || BROWN, count = fur === BROWN ? (asleep ? 60 : 9) : 2;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4, d = .075 * Math.sqrt(i) * (asleep ? 1 : 2.4), s = at + d * cos(a), u = 1.6 * (at % 2 ? 1 : -1) * Math.min(1, R.w(at) / 6) + d * sin(a), y = R.y(s) + roof(R, s, u), [x, z] = R.side(s, u);
      // hanging by the feet, wings folded round the body, head and two ears below
      B.as(0).turned(x, z, [[y + .06, .008], [y - .015, .018], [y - .05, .03], [y - .085, .024], [y - .1, .014], [y - .118, .012], [y - .13, .002]], 6, r => fur.map(v => v * (r > 3 ? .8 : 1)), { seed: i, flat: .8 });
    }
  });
}

/** A few bats in the air round the roost that is nearest: one small mesh that is moved here */
export function createFlight(THREE, R, material) {
  const geo = new THREE.BufferGeometry(), P = new Float32Array(FLYERS * CORNERS * 3), n = FLYERS * CORNERS, attr = new THREE.BufferAttribute(P, 3);
  const fur = FUR[R.cave.bats[0]] || BROWN, C = new Uint8Array(n * 4), L = new Uint8Array(n * 4), N = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { C[i * 4 + k] = fur[k] * 255; L[i * 4 + k] = 90; } N[i * 4 + 1] = 127; }
  // Nose, shoulders, back, tail, paired wrists, tips and trailing membranes, belly.
  // Share all twelve vertices so there is still just one position upload per frame.
  const faces = [0,1,3, 0,3,2, 1,4,3, 3,4,2, 0,11,1, 0,2,11, 1,11,4, 2,4,11,
    1,5,9, 5,7,9, 1,9,4, 2,10,6, 6,10,8, 2,4,10];
  const indices = new Uint8Array(FLYERS * faces.length);
  for (let i = 0; i < FLYERS; i++) {
    for (let j = 0; j < faces.length; j++) indices[i * faces.length + j] = i * CORNERS + faces[j];
  }
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  for (const [k, a] of [['normal', N], ['color', C], ['aLight', L]]) geo.setAttribute(k, new THREE.BufferAttribute(a, 4, true));
  const mesh = new THREE.Mesh(geo, material), spots = roosts(R.cave);
  mesh.name = 'cave-bats'; mesh.frustumCulled = false; mesh.visible = false;
  let t = 0;
  function point(o, x, y, z, c, e, a, b, d) {
    P[o] = x + c * a + e * d;
    P[o + 1] = y + b;
    P[o + 2] = z - e * a + c * d;
  }
  return {
    mesh,
    /** s: where the visitor is on the trail; still: they sleep */
    step(dt, s, still) {
      mesh.visible = false;
      if (still) return;
      let at;
      for (let j = 0; j < spots.length; j++) {
        if (abs(spots[j] - s) < 28) { at = spots[j]; break; }
      }
      if (at === undefined) return;
      mesh.visible = true;
      t += dt;
      for (let i = 0; i < FLYERS; i++) {
        // Follow an oval, nose tangent to the path. Fit to the local passage
        // instead of using the width at the roost on both sides of a bottleneck.
        const q = t * (.93 + .08 * i) + i * Math.PI / 2, a = sin(q), b = cos(q);
        const reach = 8.5 - i * .7, along = at + reach * a;
        const width = min(3.4, R.w(along) * .18), u = width * b;
        const h = R.h(along), turn = R.yaw(along);
        const ct = cos(turn), st = sin(turn);
        const x = R.x(along) + ct * u, z = R.z(along) - st * u;
        const y = R.y(along) + max(1.92, h * (.66 + .04 * sin(2 * q + i)));
        const forward = reach * b, across = -width * a;
        const speed = sqrt(forward * forward + across * across);
        const c = (ct * forward - st * across) / speed, e = (st * forward + ct * across) / speed;
        const bank = .05 / (1 + 6 * b * b);
        const cycle = t * (54 + 2 * i) + 2 * i;
        const beat = .7 + .3 * cos(3 * q);
        const wrist = .055 * sin(cycle) * beat, tip = .11 * sin(cycle - .55) * beat;
        const spread = .17 - abs(tip) * .25;
        const o = i * CORNERS * 3;
        point(o, x, y, z, c, e, 0, .004, .052);
        point(o + 3, x, y, z, c, e, -.019, 0, .025);
        point(o + 6, x, y, z, c, e, .019, 0, .025);
        point(o + 9, x, y, z, c, e, 0, .019, 0);
        point(o + 12, x, y, z, c, e, 0, 0, -.065);
        point(o + 15, x, y, z, c, e, -.084, wrist - bank * .5, .042);
        point(o + 18, x, y, z, c, e, .084, wrist + bank * .5, .042);
        point(o + 21, x, y, z, c, e, -spread, tip - bank, -.016);
        point(o + 24, x, y, z, c, e, spread, tip + bank, -.016);
        point(o + 27, x, y, z, c, e, -.071, wrist * .55 - bank * .4, -.032);
        point(o + 30, x, y, z, c, e, .071, wrist * .55 + bank * .4, -.032);
        point(o + 33, x, y, z, c, e, 0, -.017, 0);
      }
      attr.needsUpdate = true;
    },
    dispose() { mesh.removeFromParent(); geo.dispose(); },
  };
}
