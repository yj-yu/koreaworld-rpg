// On board the Han river bus (rooms: ../traffic-ext/river-bus-cabin.js, the common part: ./cruiser-aboard.js) and the way on to it: a platform with a
// ramp on the pontoon, a bar that opens to who has paid, and gangplanks that come down when a boat lies alongside. In the morning the boats lie side
// by side and the outermost leaves first: then planks join them and the way leads through the inner boats.
// Known: the stops, the times, the fares. The platform, its height, the bar and the planks, and how many people travel, are ESTIMATES.
import { busAboard, busParts, busRange, BUS_SEATS, BUS_STAND, BUS_CREW, BUS_DOOR } from '../traffic-ext/river-bus-cabin.js';
import { createAboard } from './cruiser-aboard.js';
import { UP } from './bus-platforms.js';
const { sin, cos, floor, min, max, hypot } = Math;

const SHUT = 8, BEFORE = 600, AFTER = 240, SEE = 170; // seconds before departure at which the doors close; from when they are open before a departure and until when after an arrival, at a long stay
const rnd = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
export function company(boat, sailing, hour) {
  const o = [], key = boat * 977 + sailing * 31, n = hour < 10 || hour >= 22 ? 0 : hour < 16 ? .09 : .13; if (!n) return o;
  BUS_SEATS.forEach((s, i) => { if (o.length < 20 && rnd(i * 7 + key) < n) o.push({ id: `${key}/${i}`, at: s.at, yaw: s.yaw, mode: 'sit', seat: i }); });
  BUS_CREW.forEach((c, i) => o.push({ id: `${boat}/crew${i}`, at: c.at, yaw: c.yaw, mode: 'stand', duty: true })); BUS_STAND.forEach((c, i) => { if (rnd(i + key + 500) < .3) o.push({ id: `${key}/s${i}`, at: c.at, yaw: c.yaw, mode: 'stand' }); }); return o;
}
/** Is this boat taking people on or letting them off? held: the player is on it */
export const boards = (s, held = false) => s.pier >= 0 && s.left > SHUT && (held || s.next >= 0 && s.left <= BEFORE || s.since < AFTER);
/** The doors of every bus: sets s.doors = { 1, -1 } (side of the boat, open?) and s.gate (a number that changes with them).
 *  S: states with pier, slot, h, land = +1 or -1, the side towards the pontoon; on: index of the boat with the player */
export function doorsOf(S, on = -1) {
  for (const s of S) { s.far = -1; s.doors ||= {}; }
  S.forEach((s, i) => { if (boards(s, i === on)) for (const q of S) if (q.pier === s.pier && q.berth === s.berth && q.slot <= s.slot) q.far = max(q.far, s.slot); });
  for (const s of S) { s.doors[s.land] = s.far >= 0; s.doors[-s.land] = s.far > s.slot; s.gate = (s.doors[1] ? 1 : 0) + (s.doors[-1] ? 2 : 0); }
}
const short = p => /한강버스 (.+)선착장/.exec(p?.name)?.[1] || '';
export const kindOf = piers => ({
  id: 'bus', name: '한강버스', mesh: 'hangang-bus-aboard', pane: 'hangang-bus-glass', seats: BUS_SEATS, r: 1.7, IN: 60, OUT: 80, company, deck: y => y > 1.5 && y < 1.7,
  build: (outside, coarse) => busAboard(outside, coarse[0]),
  parts: (A, s) => ({ key: s.gate, draw: busRange(A, A.all, 'index', s.doors), pane: busRange(A, A.panes * 3, 'glass', s.doors).map(v => v / 3), solid: busParts(A, s.doors) }),
  tell(on, s, was, say) {
    const k = !on ? '' : s.pier >= 0 ? 'p' + s.pier : 'r' + s.next; if (k === was) return k; const m = max(1, Math.round(s.left / 60));
    if (k[0] === 'p') { const here = short(piers[s.pier]); if (was[0] === 'r') say(s.next >= 0 && s.end !== s.pier && s.left < 900 ? `${here}선착장에 도착했어요. ${m}분 뒤 떠나요.` : `${here}선착장에 도착했어요. 문이 열려 있는 동안 내리세요.`); else if (s.next < 0) say('이 배는 오늘 운항을 마쳤어요.'); else say(`${short(piers[s.end])}행 한강버스예요. ${m}분 뒤 ${short(piers[s.next])}선착장으로 떠나요.`); }
    else if (k[0] === 'r') say(`다음은 ${short(piers[s.next])}선착장이에요.`); return k;
  },
});

/** Everything that moves at the piers. piers: api.piers of han-water.js (with decks, see ./bus-platforms.js); S: states of the buses */
export function createBoarding({ THREE, scene, solids, piers, S }) {
  const G = () => globalThis.__game, MAX = 96, mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .7, metalness: .1 }), MAX), M = new THREE.Matrix4(), B = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Z = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), C = new THREE.Color();
  mesh.name = 'hangang-bus-planks'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false; mesh.count = 0; for (let i = 0; i < MAX; i++) mesh.setColorAt(i, C.set(0xffffff)); scene.add(mesh);
  const L = 2.2, W = 1.9, STEELY = 0xb9bfc3, DARK = 0x4d5459, YEL = 0xe0a21a, RED = 0xd8301c, GREEN = 0x2fae5a;
  // a plank from its hinge towards +ahead: floor and two rails
  const flat = [{ low: -.12, top: 0, pts: [[-W / 2, -.05], [W / 2, -.05], [W / 2, L], [-W / 2, L]] }, ...[-1, 1].map(e => ({ low: -.1, top: 1, see: true, in: true, guard: .5, pts: [[e * W / 2 - .04, 0], [e * W / 2 + .04, 0], [e * W / 2 + .04, L], [e * W / 2 - .04, L]] }))];
  const up = [{ low: -.1, top: 1.15, see: true, in: true, guard: .6, pts: [[-W / 2 - .1, -.06], [W / 2 + .1, -.06], [W / 2 + .1, .06], [-W / 2 - .1, .06]] }], stop = [{ low: 0, top: 1.5, see: true, in: true, pts: [[-.8, -.06], [.8, -.06], [.8, .06], [-.8, .06]] }];
  let cur = -1, spots = [], arms = [], links = [], n = 0, paid = false, was = -1;
  const drop = () => { for (const q of [...spots, ...arms, ...links]) solids.remove(q.body); spots = []; arms = []; links = []; cur = -1; };
  const box = (x, y, z, sx, sy, sz, col) => { if (n >= MAX) return; V.set(x, y, z); Z.set(sx, sy, sz); Q.identity(); B.compose(V, Q, Z).premultiply(M); mesh.setMatrixAt(n, B); mesh.setColorAt(n++, C.set(col)); };
  const plank = (x, y, z, fx, fz, a) => { E.set(-a, Math.atan2(fx, fz), 0); M.compose(V.set(x, y, z), Q.setFromEuler(E), Z.set(1, 1, 1)); box(0, -.06, L / 2, W, .1, L, DARK); for (const e of [-1, 1]) { box(e * W / 2, .98, L / 2, .05, .05, L, STEELY); box(e * W / 2, .52, L / 2, .035, .035, L, STEELY); for (const u of [.05, L - .05]) box(e * W / 2, .49, u, .05, .98, .05, STEELY); } for (const u of [.06, L - .06]) box(0, -.005, u, W - .1, .012, .08, YEL); };
  const bar = (x, y, z, fx, fz, a, go) => { M.makeRotationY(Math.atan2(fx, fz)).setPosition(x, y, z); const c = cos(a * 1.45), s = sin(a * 1.45); for (let k = 0; k < 4; k++) { const r = (k + .5) * .36; box(-.76 + r * c, .98 + r * s, 0, .36 * max(c, .16) + .02, .36 * max(s, .2), .05, k % 2 ? 0xf0f0ee : go ? GREEN : RED); } };
  // what is to be drawn, 8 numbers each; the mesh is only filled again when one of them has changed
  const list = new Float64Array(8 * 24); let at = 0, had = 0, moved = false;
  const show = (kind, x, y, z, fx, fz, a, go) => { if (at >= list.length) return; put(kind); put(x); put(y); put(z); put(fx); put(fz); put(a); put(go); }, put = v => { if (list[at] !== v) { list[at] = v; moved = true; } at++; };
  /** where the door of boat s at its side k stands: x, z and the direction out of it */
  const door = (s, k, o = {}) => { const fx = cos(s.h), fz = sin(s.h); o.fx = fz * k; o.fz = -fx * k; o.x = s.x + BUS_DOOR.z * fx + o.fx * 4.72; o.z = s.z + BUS_DOOR.z * fz + o.fz * 4.72; return o; };
  const D = {}, api = {
    get paid() { return paid; }, set paid(v) { paid = v; }, mesh, get spots() { return spots; }, get arms() { return arms; },
    /** on: index of the boat the player walks on, or -1 */
    update(dt, P, on) {
      if (!P) return; let best = -1, bd = SEE; piers.forEach((p, i) => { if (p.decks) { const d = hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = i; } } });
      if (best !== cur) { drop(); cur = best; if (cur >= 0) for (const k of piers[cur].decks) { for (const d of k.doors) { const body = solids.add(flat); body.parts = up; spots.push({ ...d, body, a: 1, flat: false }); } const body = solids.add(stop); arms.push({ ...k.gate, deck: k, body, a: 0 }); } }
      if (on >= 0 && S[on].pier < 0 && was === on) paid = false; was = on; // used: under way
      if (paid && cur < 0 && on < 0) paid = false;
      mesh.visible = cur >= 0; if (cur < 0) return; at = 0; moved = false; const p = piers[cur], ps = G()?.st, walk = ps?.mode === 'walk';
      const X = P.x - p.x, Zz = P.z - p.z, px = (X * p.ux + Zz * p.uz) * p.side, pz = (Zz * p.ux - X * p.uz) * p.side, high = P.y - p.top; // the player along the pier and towards the river
      for (const q of spots) {
        let hit = null; for (const s of S) if (s.pier === cur && !s.slot && s.doors[s.land]) { door(s, s.land, D); if (hypot(D.x - q.x, D.z - q.z) < 2.6) hit = s; }
        const y = p.top + UP; q.a += max(-dt / 1.6, min(dt / 1.6, (hit ? 0 : 1) - q.a)); const down = q.a < .03; if (down !== q.flat) { q.flat = down; q.body.parts = down ? flat : up; if (!down && walk && ps.pos && hypot(P.x - q.x - q.fx * L / 2, P.z - q.z - q.fz * L / 2) < 1.6 && (P.x - q.x) * q.fx + (P.z - q.z) * q.fz > -.1 && on < 0) { ps.pos.x = q.x - q.fx * .8; ps.pos.z = q.z - q.fz * .8; ps.pos.y = y + .05; } }
        solids.move(q.body, q.x, y, q.z, q.fx, q.fz); show(0, q.x, y, q.z, q.fx, q.fz, q.a * 1.35, 0);
      }
      // between boats that lie side by side
      let j = 0; for (const s of S) if (s.pier === cur && s.slot > 0 && s.doors[s.land]) { door(s, s.land, D); const q = links[j] ||= { body: solids.add(flat) }; j++; const y = s.y + 1.66, x = D.x - D.fx * .3, z = D.z - D.fz * .3; q.body.on = true; solids.move(q.body, x, y, z, D.fx, D.fz); show(0, x, y, z, D.fx, D.fz, 0, 0); } for (; j < links.length; j++) links[j].body.on = false;
      for (const q of arms) {
        const e = q.deck, inner = high > -.4 && high < 3 && pz > e.z0 - .4 && (px - q.s) * q.d < .3 && px > min(e.x0, e.foot) - .3 && px < max(e.x1, e.foot) + .3, near = hypot(P.x - q.x, P.z - q.z) < 2.6, go = near && (paid || inner);
        q.a += max(-dt / .5, min(dt / .5, (go ? 1 : 0) - q.a)); q.body.on = q.a < .5; solids.move(q.body, q.x, p.top, q.z, q.fx, q.fz); q.body.on = q.a < .5;
        show(1, q.x, p.top, q.z, q.fx, q.fz, q.a, go ? 1 : 0);
      }
      if (!moved && at === had) return; had = at; n = 0;
      for (let k = 0; k < at; k += 8) (list[k] ? bar : plank)(list[k + 1], list[k + 2], list[k + 3], list[k + 4], list[k + 5], list[k + 6], list[k + 7]);
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    dispose() { drop(); scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.(); },
  }; return api;
}
export { createAboard };
