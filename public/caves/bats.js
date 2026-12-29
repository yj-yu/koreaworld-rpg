// Bats, only in caves where a source tells of them: some hang from the roof, asleep in winter where that is documented, and now and then a few fly past.
//   ESTIMATED: how many are seen beside the trail and where. The red bat of Donghae is orange, the others grey brown.
import { dice } from './builder.js';
import { roof } from './rock.js';
const { cos, sin, PI } = Math;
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
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  for (const [k, a, signed] of [['normal', N, 1], ['color', C, 0], ['aLight', L, 0]]) geo.setAttribute(k, new THREE.BufferAttribute(a, 4, true));
  const mesh = new THREE.Mesh(geo, material), spots = roosts(R.cave);
  mesh.name = 'cave-bats'; mesh.frustumCulled = false; mesh.visible = false;
  let t = 0;
  return {
    mesh,
    /** s: where the visitor is on the trail; still: they sleep */
    step(dt, s, still) {
      const at = spots.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a));
      mesh.visible = !still && Math.abs(at - s) < 28;
      if (!mesh.visible) return;
      t += dt;
      for (let i = 0, o = 0; i < FLYERS; i++) {
        const long = Math.max(3, R.w(at)), q = t * (1.1 + .13 * i) + i * 1.9, along = at + 9 * sin(q * .62 + i), u = sin(q) * Math.min(long * .3, 3.4), h = R.h(along), y = R.y(along) + h * (.66 + .1 * sin(q * 1.7)), [x, z] = R.side(along, u);
        const yaw = R.yaw(along) + (cos(q * .62 + i) > 0 ? 0 : PI) + .5 * cos(q), flap = sin(t * 62 + i * 2) * .075, c = cos(yaw), e = sin(yaw);
        const put = (a, b, d) => { P[o++] = x + c * a + e * d; P[o++] = y + b; P[o++] = z - e * a + c * d; };
        for (const w of [-1, 1]) { put(0, 0, .05); put(w * .09, flap * .7, .03); put(0, 0, -.045); put(w * .09, flap * .7, .03); put(w * .17, flap * 1.6, -.03); put(0, 0, -.045); }
      }
      attr.needsUpdate = true;
    },
    dispose() { mesh.removeFromParent(); geo.dispose(); },
  };
}
