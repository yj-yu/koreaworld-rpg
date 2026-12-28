// The lift at the east end of the covered way of Yeongju station (opened 3 March 2026): from the road in Hyucheon 3-dong up to the bridge.
//   The tower, its walls and door openings are the model yeongju-station-link (scripts/lib/r4-north/yeongju-link.mjs, LIFT); this file adds what
//   moves: the car, its doors and the doors of the two floors. The car opens to the street in the east and to the bridge in the west.
//   ESTIMATED: size of the car, 1 m/s, door times. Real: a lift and a folded stair at this end (press photographs of March 2026).
import { shapes } from './shapes.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { abs, max, min, sin, cos, sqrt, PI } = Math;

/** Middle of the shaft in world metres, direction of the bridge, heights of the floors over the street, metres */
export const LIFT = { x: 145591.8, z: 83743.51, yaw: .404813, floors: [.1, 7.7] };
const S = sin(LIFT.yaw), C = cos(LIFT.yaw), W = 1.3, H = 2.35, G = .75, SHAFT = 1.45;
/** Metres along the bridge (east) and across it from the middle of the shaft */
export const toL = (x, z) => { const a = x - LIFT.x, b = z - LIFT.z; return [a * C - b * S, a * S + b * C]; };
export const toW = (s, t) => [LIFT.x + s * C + t * S, LIFT.z - s * S + t * C];

/** Car and doors without any drawing: at is the floor or -1 on the way, open 0 to 1 */
export function motion(on = () => {}) {
  let y = LIFT.floors[0], v = 0, at = 0, to = 0, open = 1, wait = 9;
  return {
    get y() { return y; }, get at() { return at; }, get to() { return to; }, get open() { return open; }, get moving() { return at < 0; },
    call(i) { if (at === i) wait = 0; to = i; },
    tick(dt, blocked) {
      wait += dt;
      if (at >= 0) {
        const go = to !== at && wait > 1.2; if (go && blocked) { wait = .4; return false; }
        const o = open; open = max(0, min(1, open + (go ? -dt : dt) / 1.4)); if (go && !open) { at = -1; v = 0; on('go'); return true; } return o !== open;
      }
      const d = LIFT.floors[to] - y; v = min(1, v + dt * .5, sqrt(abs(d)) + .03); y += Math.sign(d) * min(abs(d), v * dt);
      if (abs(LIFT.floors[to] - y) < .004) { y = LIFT.floors[to]; at = to; wait = 0; on('stop'); } return true;
    },
  };
}

export async function create(K) {
  const g = K.g, T = K.THREE, near = toW(-3, 0); let base = null;
  // the bridge comes in with its model
  for (; !K.closed;) { const h = g.heightAt(...near), q = g.surfaceAt(near[0], near[1], h + 9.5, 1.2); if (q - h > 6 && q - h < 9.4) { base = q - LIFT.floors[1]; break; } await new Promise(r => setTimeout(r, 400)); }
  if (K.closed || base == null) return { dispose() {} };
  const R = solidsOf(K.coll()), box = (x0, x1, z0, z1, low, top, o) => ({ low, top, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], in: true, see: true, air: true, ...o });
  const put = (b, y) => R.move(b, LIFT.x, base + y, LIFT.z, S, C);
  const car = R.add([{ low: -.2, top: 0, pts: [[-SHAFT, -W], [SHAFT, -W], [SHAFT, W], [-SHAFT, W]], see: true }, box(-W, W, -W, -W + .06, -.1, H), box(-W, W, W - .06, W, -.1, H)]);
  const shut = R.add([box(-W, -W + .06, -W, W, -.1, H), box(W - .06, W, -W, W, -.1, H)]);
  const gates = LIFT.floors.map((h, i) => { const s = i ? -1 : 1, b = R.add([box(s * SHAFT - .05, s * SHAFT + .05, -G, G, 0, 2.2)]); put(b, h); return b; });

  // one mesh for all that moves: parts are written into it in the frame of the shaft
  const P = shapes(T), part = {}; let from = 0;
  const add = (name, f) => { f(); const q = P.geometry(), n = q.attributes.position.count; q.dispose(); part[name] = [from, n]; from = n; };
  const steel = '#aeb4b8', dark = '#4a5156', pale = '#dfe2e3', glass = '#9fb6c4';
  add('car', () => {
    P.box(0, -.14, 0, W * 2, .14, W * 2, dark).box(0, 0, 0, W * 2 - .06, .012, W * 2 - .06, '#77746c').box(0, H, 0, W * 2, .1, W * 2, pale).box(0, H - .03, 0, 1.5, .03, 1.2, '#ffffff');
    for (const z of [-1, 1]) P.box(0, 0, z * (W - .03), W * 2, H, .05, steel).box(0, .9, z * (W - .1), W * 1.6, .05, .05, dark).box(0, 1.15, z * (W - .06), W * 1.5, .95, .02, glass);
    for (const x of [-1, 1]) for (const z of [-1, 1]) P.box(x * (W - .03), 0, z * (G + (W - G) / 2), .05, H, W - G, steel);
    for (const x of [-1, 1]) P.box(x * (W - .03), 2.1, 0, .05, H - 2.1, G * 2, steel); P.box(W - .35, .95, W - .1, .3, .4, .05, dark).box(W - .35, 1.05, W - .13, .08, .08, .02, '#f0b64a').box(W - .35, 1.18, W - .13, .08, .08, .02, '#f0b64a');
  });
  const leaf = (name, x, h, c) => { for (const s of [-1, 1]) add(name + (s > 0 ? 'b' : 'a'), () => { P.box(x, .02, s * G / 2, .035, h, G - .01, c).box(x, .5, s * G / 2, .05, h - .75, G - .3, glass); }); };
  leaf('w', -W + .01, 2.1, steel); leaf('e', W - .01, 2.1, steel); leaf('g0', SHAFT - .04, 2.18, pale); leaf('g1', -SHAFT + .04, 2.18, pale);
  const geo = P.geometry(), pos = geo.attributes.position, P0 = pos.array.slice(), mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .15, emissive: '#ffffff', emissiveIntensity: 0 });
  pos.setUsage(T.DynamicDrawUsage); geo.boundingSphere = new T.Sphere(new T.Vector3(0, 5, 0), 9);
  const mesh = new T.Mesh(geo, mat); mesh.name = 'place-yeongju-lift'; mesh.userData.place = 'yeongju-station'; mesh.position.set(LIFT.x, base, LIFT.z); mesh.rotation.y = LIFT.yaw; mesh.receiveShadow = true; K.add(mesh);
  const set = (name, y, z = 0) => { const [a, b] = part[name], A = pos.array; for (let i = a * 3; i < b * 3; i += 3) { A[i + 1] = P0[i + 1] + y; A[i + 2] = P0[i + 2] + z; } };
  const M = motion(k => { const [x, z] = toW(0, 0); K.cue(k === 'go' ? 'switch' : 'lift_ding', k === 'go' ? .3 : .5, x, z); });
  const draw = () => {
    const y = M.y, k = M.open * (G - .06); set('car', y);
    // only the side of the floor it stands at opens, together with the door of that floor
    for (const [n, i] of [['e', 0], ['w', 1]]) for (const [l, s] of [['a', -1], ['b', 1]]) { const o = M.at === i ? s * k : 0; set(n + l, y, o); set('g' + i + l, LIFT.floors[i], o); }
    pos.needsUpdate = true; put(car, y);
    if (M.at >= 0 && M.open > .5) { const far = M.at ? 1 : 0; shut.on = false; side.forEach((b, i) => { if (i === far) put(b, y); else b.on = false; }); } else { put(shut, y); side.forEach(b => { b.on = false; }); }
    gates.forEach((b, i) => { b.on = !(M.at === i && M.open > .5); });
  };
  // with the car at a floor the opposite doors stay shut: [west side, east side]
  const side = [box(-W, -W + .06, -W, W, -.1, H), box(W - .06, W, -W, W, -.1, H)].map(b => R.add([b]));
  const inside = p => { const [s, t] = toL(p.x, p.z); return abs(s) < W && abs(t) < W && abs(p.y - base - M.y) < .7; };
  const call = i => { g.hands?.react?.('press', { seconds: 1 }); K.cue('kiosk_tap', .35); M.call(i); };
  const at = (s, i) => { const [x, z] = toW(s, 0); return { x, z, r: 1.7, icon: '🛗', label: '승강기 부르기', ok: () => abs(K.p.y - base - LIFT.floors[i]) < 1.2 && !inside(K.p) && M.at !== i && M.to !== i, run: () => { call(i); K.toast('승강기가 오고 있어요'); } }; };
  const calls = [at(3.9, 0), at(-2.6, 1)], ride = { r: 2, icon: '🛗', label: '', run: () => call(M.at ? 0 : 1) };
  draw();
  return {
    near(x, z, out) {
      if (!K.onFoot()) return;
      if (M.at >= 0 && inside(K.p)) { ride.x = x; ride.z = z; ride.label = M.at ? '승강기 타고 내려가기' : '승강기 타고 보행교로 올라가기'; K.prompt(out, ride); return; }
      for (const q of calls) K.prompt(out, q);
    },
    tick(dt) {
      const p = K.p, [s, t] = toL(p.x, p.z), d = Math.hypot(s, t); mesh.visible = d < 260; if (d > 120 && !M.moving && M.to === M.at) return;
      const e = .05 + .5 * K.dark(); if (abs(mat.emissiveIntensity - e) > .02) mat.emissiveIntensity = e;
      const sill = abs(t) < G + .2 && abs(abs(s) - SHAFT) < .5 && abs(p.y - base - M.y) < 1.2; if (M.tick(min(dt, .1), sill)) draw();
    },
    test: { M, inside, base, mesh, toL, toW },
    dispose() { for (const b of [car, shut, ...side, ...gates]) R.remove(b); },
  };
}
