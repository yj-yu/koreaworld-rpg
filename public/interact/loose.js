// Loose things in the street that hands and feet can move: an empty can, a water bottle or a paper cup left by a bench, a
// basketball on a court, a football by a picnic table. They have weight: they roll down a slope, bounce, and skid away from a foot
// that walks into them. E picks one up, E again throws it where the camera looks, into a litter bin or at the hoop if one is near.
// How many lie about and where is an estimate (a hash of the place and the day), not a survey. Nothing carries a brand.
// Sizes are those of the real things: 330 ml can, 500 ml bottle, 12 oz cup, size 7 basketball, size 5 football.
// Drawing: one mesh for everything near the player, rewritten only while something moves.
import { openings } from './bins.js';

const { sin, cos, PI, hypot, max, min, abs, floor, sqrt, atan2, exp } = Math, G9 = 9.81;
const clamp = (x, a, b) => min(b, max(a, x));

// r: radius, h: height (0 a ball), kg, e: bounce, roll: slowing on the ground m/s2, air: drag 1/s, cue: [sound, loudness, pitch]
export const KINDS = {
  can: { r: .033, h: .122, kg: .015, e: .32, roll: 1.1, air: .25, cue: ['can', .5, 1], label: '캔 줍기' },
  bottle: { r: .032, h: .205, kg: .025, e: .30, roll: 1.0, air: .35, cue: ['can', .22, .55], label: '페트병 줍기' },
  cup: { r: .040, h: .110, kg: .012, e: .12, roll: 2.2, air: .9, cue: ['can', .07, .5], label: '종이컵 줍기' },
  basketball: { r: .119, h: 0, kg: .60, e: .76, roll: .35, air: .05, cue: ['ball', .7, 1], label: '농구공 줍기' },
  football: { r: .110, h: 0, kg: .43, e: .64, roll: .55, air: .08, cue: ['ball', .55, 1.25], label: '공 차기' },
};
// where things are left: [model, chance, what, how far from the thing]
const LEFT = [
  ['park-bench-lamp', .35, ['can', 'cup', 'bottle'], .85], ['park-bench-illustrative-front-stretcher-gussets-vc', .35, ['cup', 'can', 'bottle'], .8],
  ['seoul-park-seat-block-illustrative-tapered-supports', .3, ['can', 'cup'], .7], ['seoul-convenience-front', .4, ['cup', 'can', 'bottle'], 2.2],
  ['seoul-park-picnic-table-illustrative-slat-fasteners', .4, ['football'], 2.6], ['pitch-basketball', 1, ['basketball'], 4],
];
const HOOP = { x: 13.62, y: 3.05, r: .225, board: 14.0, low: 2.9, high: 3.95, half: .9 };
const NEAR = 60, FAR = 85, MOST = 14, SEEN = 45;

export function hash(x, z, k = 0) { let h = Math.imul(floor(x * 4) | 0, 374761393) ^ Math.imul(floor(z * 4) | 0, 668265263) ^ Math.imul(k + 1, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
// The throw that goes from a to b: a lob, flatter over a short way. air: the drag it has to make up for
export function lob(a, b, up = .35, air = 0) { const d = hypot(b.x - a.x, b.z - a.z), T = up + d * .085 + max(0, b.y - a.y) * .10, k = air || 1e-3, w = (1 - exp(-k * T)) / k; return { x: (b.x - a.x) / w, y: (b.y - a.y + G9 * (T - w) / k) / w, z: (b.z - a.z) / w, T }; }

// One step of one thing. ground(x, y, z): height there. push(p, r): keeps it out of walls. Returns the speed of a knock, or 0.
export function move(o, dt, ground, push) {
  const K = KINDS[o.kind], n = max(1, Math.ceil(hypot(o.vx, o.vy, o.vz) * dt / .06)), h = dt / n, low = K.r; let hit = 0;
  for (let i = 0; i < n; i++) {
    const drag = exp(-K.air * h); o.vx *= drag; o.vz *= drag; o.vy = o.vy * drag - G9 * h; const x = o.x, z = o.z; o.x += o.vx * h; o.y += o.vy * h; o.z += o.vz * h;
    if (push) { const px = o.x, pz = o.z; push(o, low); const qx = o.x - px, qz = o.z - pz, q = hypot(qx, qz); if (q > 1e-4) { const nx = qx / q, nz = qz / q, v = o.vx * nx + o.vz * nz; if (v < 0) { o.vx -= (1 + K.e) * v * nx; o.vz -= (1 + K.e) * v * nz; hit = max(hit, -v); } } }
    let g = ground(o.x, o.y, o.z); if (!Number.isFinite(g)) g = o.y - low;
    if (g > o.y - low + max(.05, low * .8) && g < o.y + 3) { o.x = x; o.z = z; hit = max(hit, hypot(o.vx, o.vz)); o.vx *= -K.e; o.vz *= -K.e; g = ground(x, o.y, z); }          // a kerb or a step from below
    if (o.y - low <= g) {
      o.y = g + low; const s = .15, sx = (ground(o.x + s, o.y, o.z) - ground(o.x - s, o.y, o.z)) / (2 * s), sz = (ground(o.x, o.y, o.z + s) - ground(o.x, o.y, o.z - s)) / (2 * s), steep = hypot(sx, sz) < .6;
      if (o.vy < -.9) { hit = max(hit, -o.vy); o.vy *= -K.e; o.vx *= .86; o.vz *= .86; } else { o.vy = 0; o.down = true; }
      const f = K.h ? .45 : .7; if (steep) { o.vx -= G9 * sx * h * f; o.vz -= G9 * sz * h * f; }
      const v = hypot(o.vx, o.vz), k = v ? max(0, v - K.roll * h) / v : 0; o.vx *= k; o.vz *= k;
    } else if (o.y - low > g + .03) o.down = false;
    const v = hypot(o.vx, o.vz); if (v > .02) { o.spin += v * h / K.r; const to = atan2(o.vx, o.vz), d = to - o.dir - 2 * PI * Math.round((to - o.dir) / (2 * PI)); o.dir += d * (K.h ? min(1, 5 * h) : 1); }
    o.lie = K.h ? min(1, (o.lie ?? 1) + 6 * h) : 1;
  }
  const v = hypot(o.vx, o.vz); o.still = o.down && v < .04 ? (o.still || 0) + dt : 0; if (o.still > .35) { o.awake = false; o.vx = o.vy = o.vz = 0; }
  return hit;
}
// A ball at the hoop: 'in' when it falls through the ring, 'rim' when it hits it, 'board' when it comes off the board
export function hoop(o, was, H, r = KINDS.basketball.r) {
  const at = (p) => ({ a: (p.x - H.x) * H.fx + (p.z - H.z) * H.fz, b: (p.x - H.x) * H.fz - (p.z - H.z) * H.fx, y: p.y - H.y }), p = at(o), q = at(was), D = HOOP.board - HOOP.x;
  if (q.a + r <= D && p.a + r > D && p.y > HOOP.low - HOOP.y && p.y < HOOP.high - HOOP.y && abs(p.b) < HOOP.half) { const v = o.vx * H.fx + o.vz * H.fz; if (v > 0) { o.vx -= 1.62 * v * H.fx; o.vz -= 1.62 * v * H.fz; const back = p.a + r - D; o.x -= back * H.fx; o.z -= back * H.fz; return 'board'; } }
  if (q.y > 0 && p.y <= 0 && o.vy < 0) { const d = hypot(p.a, p.b); if (d < HOOP.r - r * .35) { o.vx *= .25; o.vz *= .25; o.vy *= .55; return 'in'; } if (d < HOOP.r + r) { const k = 1 / (d || 1), out = d > HOOP.r ? 1 : -1; o.vy = abs(o.vy) * .5; o.vx += (p.a * H.fx + p.b * H.fz) * k * out * 1.1; o.vz += (p.a * H.fz - p.b * H.fx) * k * out * 1.1; o.y = H.y + .02; return 'rim'; } }
  return '';
}

// ---- shapes: [positions, normals, colours, index] about the middle of the thing, its axis up
const lin = c => [c >> 16 & 255, c >> 8 & 255, c & 255].map(v => (v / 255) ** 2.2);
function lathe(rows, n) { const p = [], N = [], c = [], ix = []; rows.forEach(([r, y, col, nr = 1, ny = 0]) => { const C = lin(col); for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI; p.push(sin(a) * r, y, cos(a) * r); const l = hypot(nr, ny); N.push(sin(a) * nr / l, ny / l, cos(a) * nr / l); c.push(...C); } }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } return { p, N, c, ix }; }
function ball(r, colour, nu = 28, nv = 18) { const p = [], N = [], c = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * 2 * PI, e = j / nv * PI, x = sin(a) * sin(e), y = cos(e), z = cos(a) * sin(e); p.push(x * r, y * r, z * r); N.push(x, y, z); c.push(...lin(colour(x, y, z))); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } return { p, N, c, ix }; }
export function shapes() {
  const S = 0xb9bdc2, tint = t => lathe([[0, -.061, S, 0, -1], [.026, -.061, S, 0, -1], [.033, -.054, S], [.033, -.050, t], [.033, .044, t], [.033, .046, S], [.0275, .058, S, 1, .6], [.0275, .061, S, 0, 1], [.025, .0585, S, 0, 1], [0, .0585, 0x9a9ea4, 0, 1]], 14);
  const w = 0xcfe0e6, bottle = lathe([[0, -.1025, w, 0, -1], [.028, -.1025, w, 0, -1], [.032, -.094, w], [.030, -.05, w], [.032, -.045, 0x3f8fb8], [.032, .012, 0x3f8fb8], [.030, .018, w], [.031, .035, w, 1, .3], [.013, .078, w, 1, .7], [.013, .084, w], [.0145, .085, 0xf2f4f5], [.0145, .1025, 0xf2f4f5], [0, .1025, 0xf2f4f5, 0, 1]], 12);
  const cup = lathe([[0, -.055, 0xe9e4da, 0, -1], [.028, -.055, 0xe9e4da, 0, -1], [.034, -.02, 0xe9e4da, 1, -.1], [.0345, -.018, 0x8a5f3f, 1, -.1], [.039, .02, 0x8a5f3f, 1, -.1], [.0395, .022, 0xe9e4da, 1, -.1], [.042, .045, 0xe9e4da, 1, -.1], [.044, .046, 0x2c2a29], [.043, .053, 0x2c2a29, 1, 1], [.034, .055, 0x2c2a29, 0, 1], [0, .053, 0x2c2a29, 0, 1]], 14);
  const seam = (x, y, z) => min(abs(x), abs(y), abs(hypot(x - 1.12 * Math.sign(x || 1), y * 1.0) - .72)) < .035 ? 0x1b1513 : 0xc0601f, f = (1 + sqrt(5)) / 2, k = hypot(1, f), V = []; for (const a of [-1, 1]) for (const b of [-f, f]) V.push([0, a / k, b / k], [a / k, b / k, 0], [b / k, 0, a / k]);
  return { can: [tint(0x2f7d4f), tint(0xb3372e), tint(0x2e5f9c), tint(0xe2e4e6)], bottle: [bottle], cup: [cup], basketball: [ball(.119, seam, 36, 24)], football: [ball(.110, (x, y, z) => V.some(v => v[0] * x + v[1] * y + v[2] * z > .925) ? 0x1c1d1f : 0xeef0ef, 36, 24)] };
}

// Only things placed by a street scan belong to the municipal collection.
export function streetLitter(o) {
  return !!(o?.key && !String(o.key).startsWith('story-') && KINDS[o.kind]?.h);
}

export function createLoose({ st, g, coll, hands, find, T: say, G = () => globalThis.__game }) {
  const P = st.pos, all = [], gone = new Set(), seenAt = new Map(); let held = null, mesh = null, forms = null, scanT = 0, dirty = false, used = '', hoops = [], bins = [], flying = null, hand = null, busy = false, primed = false;
  const day = () => floor(Date.now() / 864e5), ground = (x, y, z) => { const q = G(), h = q?.surfaceAt?.(x, z, y, 1.2), r = coll?.roofAt?.(x, z, y + .25); return max(Number.isFinite(h) ? h : -Infinity, Number.isFinite(r) && r <= y + .3 ? r : -Infinity); };
  const wall = { x: 0, y: 0, z: 0 }, push = (o, r) => { wall.x = o.x; wall.y = o.y; wall.z = o.z; coll?.push?.(wall, r, o.y + .1); if (hypot(wall.x - o.x, wall.z - o.z) < 1) { o.x = wall.x; o.z = wall.z; } };
  const sound = (o, v) => { const [n, gain, rate] = KINDS[o.kind].cue; globalThis.__koopSfx?.cue?.(n, gain * clamp(v / 5, .12, 1), o.x, o.z, { rate: rate * (.94 + Math.random() * .12) }); };
  const wake = o => { o.awake = true; o.still = 0; dirty = true; };
  const spots = (name, near, f) => { const m = find(name), a = m?.count && m.instanceMatrix?.array; if (a) for (let i = 0; i < m.count; i++) { const o = i * 16, x = a[o + 12], z = a[o + 14]; if (hypot(x - P.x, z - P.z) < near) f(x, a[o + 13], z, atan2(a[o + 8], a[o + 10]), (lx, ly, lz) => ({ x: x + a[o] * lx + a[o + 4] * ly + a[o + 8] * lz, y: a[o + 13] + a[o + 1] * lx + a[o + 5] * ly + a[o + 9] * lz, z: z + a[o + 2] * lx + a[o + 6] * ly + a[o + 10] * lz })); } };          // the last one: from the thing's own metres to the world, its size included
  function add(kind, x, y, z, more) { const o = { kind, x, y: y + KINDS[kind].r, z, vx: 0, vy: 0, vz: 0, spin: 0, dir: hash(x, z, 5) * 6.28, lie: 1, look: floor(hash(x, z, 6) * 4), awake: true, still: 0, down: false, ...more }; all.push(o); wake(o); return o; }

  function scan() {
    for (let i = all.length; i--;) { const o = all[i]; if (o !== held && hypot(o.x - P.x, o.z - P.z) > FAR) { all.splice(i, 1); if (!o.moved) gone.delete(o.key); dirty = true; } }
    bins = []; hoops = []; if (st.mode === 'fly' || hypot(P.y - (G()?.surfaceAt?.(P.x, P.z, P.y) ?? P.y)) > 12) return;
    openings(find, P.x, P.z, 14, bins);
    spots('pitch-basketball', 40, (x, y, z, yaw, to) => { for (const s of [1, -1]) hoops.push({ ...to(s * HOOP.x, HOOP.y, 0), fx: s * cos(yaw), fz: -s * sin(yaw) }); });
    for (const [name, chance, what, off] of LEFT) spots(name, NEAR, (x, y, z, yaw) => {
      const key = `${name[0]}${floor(x * 2)},${floor(z * 2)}`; if (gone.has(key) || all.length >= MOST) return; const d = day(); if (hash(x, z, d) > chance) return;
      const a = hash(x, z, d + 1) * 6.28, p = { x: x + sin(a) * off, z: z + cos(a) * off }; if (hypot(p.x - P.x, p.z - P.z) < 6 && seenAt.size) return;          // nothing appears at the player's feet
      const h = ground(p.x, y + .4, p.z); if (!(abs(h - y) < 1)) return; gone.add(key); add(what[floor(hash(x, z, d + 2) * what.length)], p.x, h, p.z, { key });
    });
    seenAt.set(1, 1); if (all.length && !primed) { primed = true; for (const n of ['can', 'ball']) globalThis.__koopSfx?.cue?.(n, .0001); }
  }

  // ---- hands
  const TWO = o => !KINDS[o.kind].h, wrist = side => { const p = g.getPerson?.(); if (!p) return null; if (!hand || !hand.on || !within(hand.on, p)) { hand = { on: null }; p.traverse(b => { if (b.name === 'WristR') { if (within(b, p)) hand.on = hand.R = b; } else if (b.name === 'WristL') hand.L = b; else if (b.name === 'LowerArmR') hand.er = b; else if (b.name === 'LowerArmL') hand.el = b; }); } return hand.on ? hand[side] : null; };
  const within = (b, p) => { let o = b; while (o && o !== p) { if (o.visible === false) return false; o = o.parent; } return !!o; };
  const place = (b, up, len) => { b.updateWorldMatrix(true, false); const e = b.matrixWorld.elements, f = up?.matrixWorld.elements; if (!f) return [e[12], e[13], e[14]]; const x = e[12] - f[12], y = e[13] - f[13], z = e[14] - f[14], l = hypot(x, y, z) || 1; return [e[12] + x / l * len, e[13] + y / l * len, e[14] + z / l * len]; };
  function follow() {
    if (load) return bear(); const o = held, R = wrist('R'), fx = sin(st.yaw), fz = cos(st.yaw); let p;
    if (R) { p = place(R, hand.er, .085); if (TWO(o) && hand.L) { const q = place(hand.L, hand.el, .085); p = p.map((v, i) => (v + q[i]) / 2); } else { p[0] += cos(st.yaw) * .03; p[2] -= sin(st.yaw) * .03; } } else p = [P.x + fx * .35 - cos(st.yaw) * .2, P.y + 1, P.z + fz * .35 + sin(st.yaw) * .2];
    if (abs(p[0] - o.x) + abs(p[1] - o.y) + abs(p[2] - o.z) > .0008) { [o.x, o.y, o.z] = p; dirty = true; } o.dir = st.yaw; o.lie = 0; o.spin = 0;
  }
  // ---- somebody else's thing on the arms: a box, a bag. They own the mesh, this keeps it in the hands. size: { w, h, d, bag }
  let load = null;
  const poseOf = z => (z.bag ? 'carry_bag' : 'carry_box'), armsOf = z => ({ two: !z.bag, wide: z.bag ? .03 : min(z.w / 2, .28), deep: z.d, hold: poseOf(z) });
  function bear() {
    const { mesh: m, size: z } = load, R = wrist('R'), fx = sin(st.yaw), fz = cos(st.yaw); let p;
    if (R) { p = place(R, hand.er, .085); if (!z.bag && hand.L) { const q = place(hand.L, hand.el, .085); p = p.map((v, i) => (v + q[i]) / 2); } } else p = z.bag ? [P.x - cos(st.yaw) * .33, P.y + .75, P.z + sin(st.yaw) * .33] : [P.x + fx * .4, P.y + 1, P.z + fz * .4];
    m.position.set(p[0], p[1] + (z.bag ? -z.h / 2 - .03 : z.h / 2 + .02), p[2]); m.rotation.set(0, st.yaw + (z.bag ? PI / 2 : 0), 0);
  }
  function take(m, z) { lie = lie.filter(b => b.mesh !== m); load = { mesh: m, size: z }; hands.carry(poseOf(z), { arg: armsOf(z) }); }
  const low = (m, z) => ({ x: m.position.x, y: m.position.y - (z.bag ? -z.h / 2 : z.h / 2 - .04), z: m.position.z });
  // Lifts it from where it is (fast: straight into the hand). It always ends in the hands, also when the player walks off early.
  async function lift(m, z, fast) {
    if (load) letGo(); if (held) drop(); if (!fast && !busy) { const at = low(m, z), from = load; busy = true; await hands.do('pick_up', at, { away: z.bag ? .4 : .26 + z.d / 2, arg: armsOf(z), reach: .6, back: .7, hold: .12, touch: d => { d.arg.got = true; take(m, z); } }); busy = false; if (load !== from) return; }
    take(m, z);
  }
  function letGo() { if (load) { load = null; hands.carry(null); } }
  // Puts it down at a point of the ground
  async function put(at, yaw = st.yaw) {
    if (!load) return; const { mesh: m, size: z } = load, mine = load, goal = { x: at.x, y: at.y + z.h / 2 + .01, z: at.z }, set = () => { m.position.set(goal.x, goal.y, goal.z); m.rotation.set(0, yaw, 0); solid(m, z); };
    if (!busy) { busy = true; await hands.do('pick_up', { x: at.x, y: at.y + (z.bag ? z.h : .05), z: at.z }, { away: z.bag ? .4 : .26 + z.d / 2, arg: { ...armsOf(z), got: true }, reach: .6, back: .5, hold: .1, touch: d => { d.arg.got = false; if (load === mine) { letGo(); set(); } } }); busy = false; }
    if (load === mine) { letGo(); set(); }
  }
  // ---- boxes that stand on the ground: they stop a body, and give way a little when somebody walks on against them
  let lie = [];
  function solid(m, z) { if (!z.bag && !lie.some(b => b.mesh === m)) lie.push({ mesh: m, size: z, vx: 0, vz: 0, turn: 0, quiet: 0 }); }
  // A parcel can slide, turn or be picked up between two steps. Read the
  // same live transform as block(), never a box cached at the drop point.
  if (coll) coll.parcelTop = (x, z, limit) => {
    let top = -Infinity;
    for (const {mesh, size} of lie) {
      if (!mesh.parent || mesh.visible === false) continue;
      const m = mesh.position, y = m.y + size.h / 2;
      if (y > limit || y <= top) continue;
      const dx = x - m.x, dz = z - m.z, c = cos(mesh.rotation.y), s = sin(mesh.rotation.y);
      if (abs(dx * c - dz * s) <= size.w / 2 && abs(dx * s + dz * c) <= size.d / 2) top = y;
    }
    return top;
  };
  // Keeps a body of radius r out of them. p: { x, y, z }. The player (v: velocity) also pushes.
  function block(p, r = .26, v = null) {
    for (const b of lie) {
      if (!b.mesh.parent || b.mesh.visible === false) continue;
      const m = b.mesh.position, dx = p.x - m.x, dz = p.z - m.z, hw = b.size.w / 2, hd = b.size.d / 2; if (abs(dx) > hw + hd + r || abs(dz) > hw + hd + r || p.y > m.y + b.size.h / 2 - .06 || p.y < m.y - 1.5) continue;
      const c = cos(b.mesh.rotation.y), s = sin(b.mesh.rotation.y), x = dx * c - dz * s, z = dx * s + dz * c, qx = clamp(x, -hw, hw), qz = clamp(z, -hd, hd); let nx = x - qx, nz = z - qz, d = hypot(nx, nz), out = r - d; if (out <= 0) continue;
      if (d > 1e-4) { nx /= d; nz /= d; } else if (hw - abs(x) < hd - abs(z)) { nx = x < 0 ? -1 : 1; nz = 0; out = r + hw - abs(x); } else { nx = 0; nz = z < 0 ? -1 : 1; out = r + hd - abs(z); }
      const wx = nx * c + nz * s, wz = nz * c - nx * s; p.x += wx * out; p.z += wz * out; if (!v) continue;
      const into = -(v.x * wx + v.z * wz); if (into < .5) continue; const go = min(2.2, into * .6), was = -(b.vx * wx + b.vz * wz); if (was >= go) continue;
      if (!b.quiet) { globalThis.__koopSfx?.cue?.('hit_person_2', clamp(into / 14, .06, .3), m.x, m.z, { rate: 1.3 }); if (into > 3.4) hands.react('bumped', { arg: { x: 0, z: 1, hard: min(.6, into / 9) }, seconds: .8 }); } b.quiet = .5;
      b.vx -= wx * (go - was); b.vz -= wz * (go - was); b.turn = clamp((qx * nz - qz * nx) * go * 4, -2, 2);          // off the middle it turns
    }
  }
  function slide(dt) {
    for (const b of lie) {
      if (!b.mesh.parent) { lie = lie.filter(q => q.mesh.parent); return; } const m = b.mesh.position, v = hypot(b.vx, b.vz), low = b.size.h / 2 + .01; b.quiet = max(0, b.quiet - dt); if (!v && !b.fall) continue;
      const x = m.x, z = m.z, at = { x: x + b.vx * dt, y: m.y - low, z: z + b.vz * dt }; push(at, min(b.size.w, b.size.d) / 2); const h = ground(at.x, m.y - low + .1, at.z);
      if (Number.isFinite(h) && h > m.y - low + .09) b.vx = b.vz = 0; else { m.x = at.x; m.z = at.z; b.mesh.rotation.y += b.turn * dt; if (Number.isFinite(h)) { const y = h + low; b.fall = m.y - y > .005 ? (b.fall || 0) + G9 * dt : 0; m.y = b.fall ? max(y, m.y - b.fall * dt) : y; } }          // stops at a kerb, drops off one
      const k = v ? max(0, v - .35 * G9 * dt) / v : 0; b.vx *= k; b.vz *= k; b.turn *= k;
    }
  }
  const carry = o => hands.carry('carry_thing', { arg: { two: TWO(o), wide: KINDS[o.kind].r } });
  // A kick: up to the ball from behind, then the leg swings through. On the run it is taken in the stride. The camera says where to.
  async function kick(o) {
    if (busy || held || load) return; const v = velocity(), s = hypot(v.x, v.z), vx = -sin(st.camYaw), vz = -cos(st.camYaw), off = clamp(s / 6, 0, 1), hard = .55 + .45 * off; busy = true;
    const shoot = () => { const d = 9 + 11 * off, c = .16 + .16 * Math.random() + clamp(-(st.camPitch || 0) * .4, 0, .35), a = (Math.random() - .5) * (.05 + .10 * off), x = vx * cos(a) - vz * sin(a), z = vz * cos(a) + vx * sin(a); o.vx = x * d * cos(c); o.vz = z * d * cos(c); o.vy = d * sin(c); o.y += .02; o.down = false; o.by = .8; o.moved = true; o.free = false; wake(o); sound(o, d); };
    if (s > 1.6 && hands.react('kick_ball', { arg: { hard }, seconds: .72 })) { strike = { t: .24, o, shoot }; return; }
    await hands.do('kick_ball', () => o, { stand: { x: o.x - vx * .46 - vz * .10, z: o.z - vz * .46 + vx * .10 }, facing: atan2(vx, vz), arg: { hard }, side: 'R', reach: .25, hold: .04, back: .44, touch: shoot }); busy = false;
  }
  let strike = null;
  async function pick(o) {
    if (held || busy || load || !all.includes(o)) return; if (o.kind === 'football') return kick(o); busy = true; o.vx = o.vz = 0; o.awake = false; const arg = { two: TWO(o), wide: KINDS[o.kind].r, k: 0 };
    let spot = null; const ok = await hands.do('pick_up', () => held === o ? spot : (spot = { x: o.x, y: o.y, z: o.z }), { away: TWO(o) ? .42 : .36, arg, reach: .45, back: .5, hold: .1, touch: d => { held = o; d.arg.got = true; o.moved = true; sound(o, 1); carry(o); } });
    busy = false; if (!ok && held !== o) wake(o);
  }
  function drop() { const o = held; if (!o) return; held = null; hands.carry(null); o.vx = velocity().x; o.vz = velocity().z; o.vy = 0; wake(o); }
  const velocity = () => g.velVec || { x: 0, z: 0 };
  // what the throw is for: a bin close by and ahead, the hoop, or simply the way the camera looks
  function aim() {
    const o = held; if (!o) return null; const vx = -sin(st.camYaw), vz = -cos(st.camYaw), ahead = (q, c) => { const d = hypot(q.x - P.x, q.z - P.z); return d < .6 || ((q.x - P.x) * vx + (q.z - P.z) * vz) / d > c; };
    if (o.kind === 'basketball') { const h = hoops.filter(h => { const d = hypot(h.x - P.x, h.z - P.z); return d > .8 && d < 9.5 && (P.x - h.x) * h.fx + (P.z - h.z) * h.fz < .1 && ahead(h, .5); }).sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z))[0]; if (h) return { hoop: h }; }
    if (!TWO(o)) {
      let best, distance = 6;
      for (const b of bins) {
        if (b.hidden || abs(b.y - P.y - .9) >= 1.5) continue;
        const dx = P.x - b.x, dz = P.z - b.z;
        if (!b.round && dx * b.fx + dz * b.fz <= .1) continue;
        const d = hypot(dx, dz);
        if (d < distance && (d < .6 || -dx * vx - dz * vz > .3 * d)) {
          best = b; distance = d;
        }
      }
      if (best) return { bin: best };
    }
    return {};
  }
  // nobody hits every time: the miss grows with the way. About half the free throws go in, as with people who play now and then (estimate)
  const wide = (d, k) => (Math.random() + Math.random() + Math.random() - 1.5) * d * k;
  async function toss() {
    const o = held, a = aim(); if (!o || busy) return; const b = a.bin, h = a.hoop;
    if (b && hypot(b.x - P.x, b.z - P.z) < 1.5) {
      // Approach a top opening from the player's side, outside its body.
      const yaw = b.round && atan2(P.x - b.x, P.z - b.z);
      const stand = b.round ? { x: b.x + sin(yaw) * .72, z: b.z + cos(yaw) * .72 } : { x: b.x + b.fx * .5, z: b.z + b.fz * .5 };
      busy = true; hands.carry(null);
      await hands.do('use_at', b, { stand, hand: 'cup', palm: [-.3, -.9, 0], reach: .4, hold: .1, touch: () => { if (held === o && !b.hidden) bin(o); } });
      busy = false; if (held === o) carry(o); return;
    }
    busy = true; const to = h || b; if (to) hands.look(to); else hands.look({ x: P.x - sin(st.camYaw) * 4, z: P.z - cos(st.camYaw) * 4 });
    hands.carry(null); if (!hands.react('toss', { arg: { two: TWO(o) }, seconds: .9 })) { busy = false; carry(o); return; }
    flying = { o, t: .34, to, b, h };
  }
  function release() {
    const { o, to, b, h } = flying; flying = null; busy = false; if (held !== o) return; held = null; let v;
    if (to) { const d = hypot(to.x - o.x, to.z - o.z), k = h ? .07 : .06, q = { x: to.x + wide(d, k), y: to.y + (h ? .02 : 0), z: to.z + wide(d, k) }; v = lob(o, q, h ? .72 : .3, KINDS[o.kind].air); }
    else { const c = clamp(.32 - (st.camPitch || 0) * .5, .1, .8), s = TWO(o) ? 8 : 9; v = { x: -sin(st.camYaw) * s * cos(c), y: s * sin(c) + 1, z: -cos(st.camYaw) * s * cos(c) }; }
    o.vx = v.x; o.vy = v.y; o.vz = v.z; o.free = !!to; o.aimed = b; o.shot = h; o.down = false; o.lie = .2; o.by = .5; wake(o);
  }
  function bin(o) { if (held === o) { held = null; hands.carry(null); } const i = all.indexOf(o); if (i >= 0) all.splice(i, 1); sound(o, 3); dirty = true; globalThis.dispatchEvent?.(new CustomEvent('koop:log', { detail: { k: 'bin' } })); }

  // ---- feet, people and cars
  function kicks(dt) {
    const v = velocity(), s = hypot(v.x, v.z), foot = st.mode === 'walk' && !st.bike && !hands.busy && !strike && s > .5, car = st.mode === 'drive' ? st.car : null;
    for (const o of all) {
      if (o === held) continue; const K = KINDS[o.kind]; o.by = max(0, (o.by || 0) - dt);
      if (foot && !o.by && o.y - P.y < .45 && o.y - P.y > -.2) {
        const dx = o.x - P.x, dz = o.z - P.z, d = hypot(dx, dz), on = d ? (dx * v.x + dz * v.z) / (d * s) : 1;
        if (d < .24 + K.r && on > 0) { const go = s * 1.35 + .7, side = (hash(o.x, o.z, 9) - .5) * .5, nx = v.x / s, nz = v.z / s; o.vx = (nx * .8 + dx / (d || 1) * .2 - nz * side) * go; o.vz = (nz * .8 + dz / (d || 1) * .2 + nx * side) * go; o.vy = K.h ? .25 * s : .32 * s; o.y += .01; o.by = .3; o.moved = true; o.free = false; wake(o); sound(o, go); }
      }
      if (car && abs(car.speed) > 1 && !o.by && abs(o.y - car.pos.y) < 1) { const fx = -sin(car.yaw), fz = -cos(car.yaw), dx = o.x - car.pos.x, dz = o.z - car.pos.z, a = dx * fx + dz * fz, b = dx * fz - dz * fx; if (abs(a) < 2.4 && abs(b) < .95) { const go = car.speed * (K.h ? .7 : 1.15); o.vx = fx * go + fz * b * 2; o.vz = fz * go - fx * b * 2; o.vy = min(5, abs(car.speed) * .22); o.by = .4; o.moved = true; wake(o); sound(o, abs(go)); } }
      if (o.awake && hypot(o.vx, o.vy, o.vz) > 2.2) struck(o, K);
    }
  }
  function struck(o, K) {
    for (const a of G()?.npc?.active || []) {
      if (a.ab || a.kdT > 0 || a.shv) continue; const dx = o.x - a.x, dz = o.z - a.z, h = o.y - a.y; if (abs(dx) > .4 || abs(dz) > .4 || h < .05 || h > 1.8 || hypot(dx, dz) > .24 + K.r) continue;
      const v = hypot(o.vx, o.vz), y = a.yaw || 0; if (v < 1) continue; const nx = o.vx / v, nz = o.vz / v; a.shv = { t: 0, x: nx * cos(y) - nz * sin(y), z: nx * sin(y) + nz * cos(y), hard: clamp(v * K.kg * .12 + .08, .08, .5), fall: false, front: false, k: 0, rise: false, fresh: true };
      o.vx *= -.3; o.vz *= -.3; o.free = false; o.x += o.vx * .03; o.z += o.vz * .03; sound(o, v); return;
    }
  }

  // ---- drawing
  const VERTS = 9000, INDEX = 26000;
  function draw() {
    dirty = false; const THREE = g.THREE || G()?.THREE; if (!THREE) return; const near = all.filter(o => hypot(o.x - P.x, o.z - P.z) < SEEN || o === held);
    if (!near.length) { if (mesh) mesh.visible = false; return; }
    if (!mesh) {
      forms = shapes(); for (const k in forms) for (const f of forms[k]) for (const n of ['p', 'N', 'c']) f[n] = Float32Array.from(f[n]); const q = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) { const a = new THREE.BufferAttribute(new Float32Array(VERTS * 3), 3); a.usage = 35048; q.setAttribute(n, a); } const ix = new THREE.BufferAttribute(new Uint16Array(INDEX), 1); ix.usage = 35048; q.setIndex(ix);
      q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SEEN + 20); mesh = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0 })); mesh.name = 'loose-things'; mesh.castShadow = mesh.receiveShadow = true; g.scene.add(mesh);
    }
    mesh.visible = true; const q = mesh.geometry, { position, normal, color } = q.attributes, pos = position.array, nor = normal.array, col = color.array, ix = q.index.array, B = mesh.position; let moved = !used;
    if (hypot(B.x - P.x, B.z - P.z) > 20) { B.set(Math.round(P.x), Math.round(P.y), Math.round(P.z)); moved = true; }
    const now = near.map(o => o.kind[0] + o.kind.length + o.look).join(), fresh = now !== used, all3 = fresh ? [position, normal, color] : [position, normal]; used = now; let v = 0, n = 0; // three empties the list of changed parts once it has sent them; out of the picture it would only grow
    for (const a of [position, normal, color]) if (a.updateRanges?.length > 40) { a.clearUpdateRanges(); a.addUpdateRange(0, VERTS * 3); }
    for (const o of near) {
      const F = forms[o.kind], f = F[o.look % F.length], count = f.p.length / 3; if (v + count > VERTS || n + f.ix.length > INDEX) break; const sign = o.x + o.y * 3 + o.z * 7 + o.spin * 11 + o.dir * 13 + o.lie * 17;
      if (fresh || moved || o.sign !== sign) { // only what has moved is written again
        o.sign = sign; frame(o); const p = f.p, N = f.N, x0 = o.x - B.x, y0 = o.y + M[9] - B.y, z0 = o.z - B.z;
        for (let k = 0, m = v * 3, e = count * 3; k < e; k += 3, m += 3) {
          const x = p[k], y = p[k + 1], z = p[k + 2], a = N[k], b = N[k + 1], c = N[k + 2];
          pos[m] = M[0] * x + M[3] * y + M[6] * z + x0; pos[m + 1] = M[1] * x + M[4] * y + M[7] * z + y0; pos[m + 2] = M[2] * x + M[5] * y + M[8] * z + z0;
          nor[m] = M[0] * a + M[3] * b + M[6] * c; nor[m + 1] = M[1] * a + M[4] * b + M[7] * c; nor[m + 2] = M[2] * a + M[5] * b + M[8] * c;
        }
        if (fresh) { col.set(f.c, v * 3); for (let i = 0; i < f.ix.length; i++) ix[n + i] = f.ix[i] + v; }
        for (const a of all3) { a.addUpdateRange?.(v * 3, count * 3); a.needsUpdate = true; }
      }
      v += count; n += f.ix.length;
    }
    q.setDrawRange(0, n); if (fresh) { q.index.needsUpdate = true; }
  }
  // how a thing lies: its own axes in the world (nine numbers) and how far its middle is lifted when it stands
  const M = new Float64Array(10);
  function frame(o) {
    const K = KINDS[o.kind], t = (K.h ? o.lie : 0) * PI / 2, ca = cos(o.dir), sa = sin(o.dir), ct = cos(t), si = sin(t), cs = cos(o.spin), ss = sin(o.spin);
    for (let i = 0; i < 3; i++) {
      let x = +(i === 0), y = +(i === 1), z = +(i === 2), w;
      if (K.h) { w = x * cs - z * ss; z = x * ss + z * cs; x = w * ct + y * si; y = y * ct - w * si; } else { w = y * cs - z * ss; z = y * ss + z * cs; y = w; }          // a can turns about its own axis across the way it rolls, a ball rolls ahead
      M[i * 3] = x * ca + z * sa; M[i * 3 + 1] = y; M[i * 3 + 2] = z * ca - x * sa;
    }
    M[9] = K.h && o !== held ? (K.h / 2 - K.r) * (1 - o.lie) : 0;
  }

  return {
    all, add, pick, toss, drop, aim, kick, lift, put, letGo, solid, block: (p, r, me) => { if (lie.length) block(p, r, me ? velocity() : null); }, get load() { return load?.mesh || null; }, get held() { return held; }, get busy() { return busy; }, get mesh() { return mesh; },
    // Only ordinary street litter. Story props and sports equipment stay in play.
    leaveLitter(key, kind, x, y, z) {
      if (!KINDS[kind]?.h || gone.has(key) || all.length >= MOST) return;
      gone.add(key);
      return add(kind, x, y, z, { key });
    },
    collectLitter(o) {
      if (!streetLitter(o) || o === held || o.awake || busy || !all.includes(o)) return false;
      all.splice(all.indexOf(o), 1);
      dirty = true;
      return true;
    },
    handOver(o) {
      if (!streetLitter(o) || held !== o || busy || !all.includes(o)) return false;
      bin(o);
      return true;
    },
    // for the prompt of city-interact.js
    near(x, z, out) {
      if (busy || load) return; if (held) { const a = aim(); out.push({ kind: 'toss', x: P.x, z: P.z, d: 1.2, r: 2, icon: a.bin ? '🗑️' : a.hoop ? '🏀' : '🫳', label: a.bin ? say.bin : a.hoop ? say.shoot : say.toss, low: a.bin || a.hoop ? 0 : 1 }); return; }
      let best = null, bd = 1.15; for (const o of all) { const d = hypot(o.x - x, o.z - z); if (d < bd && abs(o.y - P.y) < .6 && hypot(o.vx, o.vz) < 1.2) { bd = d; best = o; } }
      if (best) out.push({ kind: 'loose', x: best.x, z: best.z, d: bd + .4, r: 1.2, icon: best.kind === 'basketball' ? '🏀' : best.kind === 'football' ? '⚽' : '🫳', label: KINDS[best.kind].label, thing: best });
    },
    step(dt, hidden) {
      if (!(dt > 0)) return; dt = min(dt, .05); if ((scanT -= dt) <= 0 && !hidden) { scanT = 1.1; scan(); }
      if (held && st.mode !== 'walk') { flying = null; busy = false; drop(); }
      if (load) { if (!load.mesh.parent) letGo(); else { load.mesh.visible = st.mode === 'walk'; bear(); } }
      if (lie.length) slide(dt);
      if (strike && (strike.t -= dt) <= 0) { const { o, shoot } = strike; strike = null; busy = false; if (hypot(o.x - P.x, o.z - P.z) < 1.5) shoot(); }
      if (flying && (flying.t -= dt) <= 0) release();
      if (!all.length) { if (dirty) draw(); return; }
      kicks(dt);
      for (const o of [...all]) {
        if (o === held || !o.awake) continue; const was = { x: o.x, y: o.y, z: o.z }, hit = move(o, dt, ground, o.free && o.aimed ? null : push); dirty = true; if (hit > .9) { sound(o, hit); o.free = o.free && !o.down; }
        if (o.aimed?.hidden) o.aimed = null;
        if (o.aimed) { const b = o.aimed; if (hypot(o.x - b.x, o.z - b.z) < .17 && abs(o.y - b.y) < .2) { bin(o); continue; } if (o.down) o.aimed = null; }
        if (!KINDS[o.kind].h && o.y > P.y + 1.2) for (const H of hoops) if (abs(o.x - H.x) < 2 && abs(o.z - H.z) < 2) { const e = hoop(o, was, H); if (e) { globalThis.__koopSfx?.cue?.(e === 'in' ? 'switch' : 'ball', e === 'in' ? .25 : .4, o.x, o.z, { rate: e === 'in' ? .6 : 1.5 }); if (e === 'in' && o.shot) { o.shot = null; g.toast?.(say.scored); } } }
      }
      if (held) follow(); if (mesh && hidden) mesh.visible = false; else if (dirty) draw(); else if (mesh && !hidden && used) mesh.visible = all.some(o => hypot(o.x - P.x, o.z - P.z) < SEEN);
    },
    // 길 위에서 치운다 (이야기의 공과 캔, street/deeds.js)
    remove(o) { if (held === o) drop(); const i = all.indexOf(o); if (i >= 0) { all.splice(i, 1); dirty = true; } },
  };
}
