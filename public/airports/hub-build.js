// Builds the inside of a big terminal (hubs.js) when somebody walks up to its doors, and takes it away again.
// Two kinds of shop, counters, scanners and signs are generic: no airline, brand or real picture is copied. Finishes follow
// photographs of each terminal (granite and louvres in Incheon 1, oak and white slats in Incheon 2, marble and a low coffered
// ceiling at Gimpo). Sizes of furniture are estimates.
import { kit, atlas } from './hub-kit.js';
import { assets } from './hub-assets.js';
import { GROUND, MIDDLE, UPPER, DEPTH, gap, within } from './hubs.js';
const MAIN = /void\s+main\s*\(\s*\)\s*\{/; // the build takes the spaces out of the shaders (scripts/vite-glsl-minify.mjs)
const TILE = 40;
const { min, max, abs, floor, ceil, round, hypot, cos, sin, PI } = Math;
const steel = 0xaab4ba, dark = 0x23282d, ink = 0x14181c, glassy = 0xa9cdd6, warm = 0xfff3dc, cool = 0xf2fbff, belt = 0x2f3439;
const looks = {
  stone: { shine: .85, floor: 0x9da09f, wall: 0xb9b6ab, trim: 0x7d8183, ceil: 0xc6cacb, end: 0x5d5e60, letter: '#ffd23c', accent: 0x2b6f86, column: 0x9b9a95 },
  wood: { shine: .5, floor: 0xb3a083, wall: 0xd6cfc0, trim: 0xa98a5c, ceil: 0xdcd6ca, end: 0x4a3526, letter: '#ffc61a', accent: 0x1f8fb5, column: 0xe8e6e0 },
  marble: { shine: .8, floor: 0xaea698, wall: 0xc9c2b3, trim: 0x8a857b, ceil: 0xcac7bf, end: 0x31444f, letter: '#ffd23c', accent: 0x2d6a9f, column: 0xcfcabd },
  plain: { shine: .7, floor: 0xa5abae, wall: 0xcaccca, trim: 0x7f8f99, ceil: 0xcdd0d0, end: 0x2c4a63, letter: '#ffd23c', accent: 0x3076a8, column: 0xd7dad9 },
};

function tiles(T, draw, size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.scale?.(size / 512, size / 512); draw(x, 512);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const speckle = (x, n, joint) => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, n, n);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { const v = 226 + rnd() * 26 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 1.5, 1); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = rnd() * .075; x.fillStyle = `rgba(0,0,0,${v})`; x.fillRect(i * n / 4, j * n / 4, n / 4, n / 4); }
  x.fillStyle = 'rgba(40,42,44,.17)'; x.fillRect(0, 0, 16, n); x.fillRect(16, 0, n - 16, 16); // a darker band round every sixteen slabs
  x.fillStyle = joint; x.fillRect(16, 0, 1, n); x.fillRect(0, 16, n, 1); for (let i = 0; i < 4; i++) { x.fillRect(i * n / 4, 0, 1, n); x.fillRect(0, i * n / 4, n, 1); }
};
const planks = (x, n) => {
  x.fillStyle = '#e6e3db'; x.fillRect(0, 0, n, n);
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 24; i++) for (let j = 0; j < 4; j++) { const v = 230 + rnd() * 25 | 0; x.fillStyle = `rgb(${v},${v - 3},${v - 9})`; x.fillRect((j - i % 3 / 3) * n / 3, i * n / 24, n / 3 + 1, n / 24); x.fillStyle = 'rgba(60,40,20,.16)'; x.fillRect((j - i % 3 / 3) * n / 3, i * n / 24, 1, n / 24); }
  for (let i = 0; i < 24; i++) { x.fillStyle = 'rgba(60,40,20,.14)'; x.fillRect(0, i * n / 24, n, 1); }
};
const slats = (gapTone, every) => (x, n) => { x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.fillStyle = gapTone; for (let i = 0; i < n; i += n / every) x.fillRect(0, i, n, n / every * .16); };
const coffer = (x, n) => { x.fillStyle = '#e8e6e0'; x.fillRect(0, 0, n, n); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const a = i * n / 2 + 10, b = j * n / 2 + 10, w = n / 2 - 20; x.fillStyle = '#c2bfb7'; x.fillRect(a, b, w, w); x.fillStyle = '#fffdf6'; x.fillRect(a + 14, b + 14, w - 28, w - 28); } };

// Four quiet landscapes for the light boxes: hills at dawn, the sea, tiled roofs, a city at night.
function picture(x, w, h, i) {
  const g = x.createLinearGradient(0, 0, 0, h), sky = [['#f7b77a', '#fbe7c6'], ['#6db7e6', '#dff2fb'], ['#a9c9e8', '#f3efe3'], ['#0d1b3d', '#374f86']][i]; g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (i < 2) { x.fillStyle = i ? '#fff8e0' : '#fff1c9'; x.beginPath(); x.arc(w * .72, h * .3, h * .1, 0, 7); x.fill(); }
  if (i === 0 || i === 1) for (let l = 0; l < 4; l++) { x.fillStyle = (i ? ['#4aa0c9', '#3288b4', '#23719c', '#185a80'] : ['#b58ba0', '#8b6c8e', '#5f5277', '#3b3b5c'])[l]; x.beginPath(); x.moveTo(0, h); for (let a = 0; a <= w; a += 6) x.lineTo(a, h * (.5 + l * .13) - (i ? 3 : 26 - l * 4) * Math.sin(a / (i ? 9 : 34 + l * 12) + l * 2)); x.lineTo(w, h); x.fill(); }
  if (i === 2) for (let l = 0; l < 3; l++) for (let a = -1; a < 5; a++) { const u = a * w * .26 + l * 40, v = h * (.52 + l * .17); x.fillStyle = '#e8dcc6'; x.fillRect(u + 14, v, w * .2, h * .2); x.fillStyle = ['#5d6470', '#4a515c', '#3a4049'][l]; x.beginPath(); x.moveTo(u, v + 4); x.quadraticCurveTo(u + w * .1, v - 34, u + w * .13, v - 34); x.quadraticCurveTo(u + w * .16, v - 34, u + w * .27, v + 4); x.fill(); }
  if (i === 3) for (let a = 0; a < 26; a++) { const b = 18 + a * 37 % 90; x.fillStyle = a % 2 ? '#14234a' : '#0a1533'; x.fillRect(a * w / 26, h - b - 20, w / 26 + 1, b + 20); x.fillStyle = '#ffd98a'; for (let y = h - b - 12; y < h; y += 9) for (let q = 2; q < w / 26 - 3; q += 5) if ((a * 7 + y + q | 0) % 3) x.fillRect(a * w / 26 + q, y, 2, 4); }
}

// The bridge in the frame of its gate: x along the wall, z towards the terminal, the wall at z = -18.5 (boarding.js). The floor slopes
// from the departure level to the sill of the aircraft door, then turns left into the cab.
export const slope = z => SILL + (UPPER - SILL) * max(0, min(1, (z + 57) / 38));
const G = { to: (s, q) => [s, -18.5 - q] }, SILL = 3.45, ELBOW = -60.3, END = -ELBOW - 18.5;
function tunnel(k, full, say) {
  const step = full ? 3 : 10, wall = 0xd9dddf, floorTone = 0x59636d, y = q => slope(-18.5 - q), P = (s, q, h) => [s, y(q) + h, -18.5 - q];
  for (let q = 0; q < END + 1.4; q += step) {
    const e = min(q + step, END + 1.5);
    k.quad(P(-1.5, q, 0), P(1.5, q, 0), P(1.5, e, 0), P(-1.5, e, 0), floorTone, 1); k.quad(P(-1.6, q, -.3), P(1.6, q, -.3), P(1.6, e, -.3), P(-1.6, e, -.3), 0x8a949b, .7);
    k.quad(P(-1.6, q, 2.7), P(1.6, q, 2.7), P(1.6, e, 2.7), P(-1.6, e, 2.7), wall, .95); if (!full) k.quad(P(-1.6, q, 2.95), P(1.6, q, 2.95), P(1.6, e, 2.95), P(-1.6, e, 2.95), 0xe8eaea, 1);
    for (const s of [-1, 1]) {
      if (s < 0 && q > END - 3 + (full ? 0 : -9)) continue; // the turn into the cab
      const b = s * 1.52, f = s < 0 ? min(e, END - 1.5) : e, at = (h, u) => [b, y(u) + h, -18.5 - u];
      k.quad(at(-.3, q), at(-.3, f), at(.8, f), at(.8, q), wall, full ? .82 : .9); k.quad(at(2.35, q), at(2.35, f), at(2.95, f), at(2.95, q), wall, .9); k.quad(at(.8, q), at(.8, f), at(2.35, f), at(2.35, q), full ? glassy : 0x5f7c8a, 1, full ? 'glass' : 'solid');
      if (full) { k.quad(at(0, q), at(0, q + .12), at(2.7, q + .12), at(2.7, q), 0xf2f4f4, .9); const c = s * 1.42, r = h => [c, y(q) + h, -18.5 - q], w = h => [c, y(f) + h, -18.5 - f]; k.quad(r(.92), w(.92), w(1), r(1), 0x2b3238, 1); const g = s * 1.02; k.quad([g - .04, y(q) + .01, -18.5 - q], [g + .04, y(q) + .01, -18.5 - q], [g + .04, y(f) + .01, -18.5 - f], [g - .04, y(f) + .01, -18.5 - f], 0xffd23c, 1); }
    }
    if (full) { k.quad(P(-.7, q + .6, 2.66), P(.7, q + .6, 2.66), P(.7, q + .85, 2.66), P(-.7, q + .85, 2.66), 0xffffff, 1); k.quad(P(-1.5, q, .008), P(1.5, q, .008), P(1.5, q + .07, .008), P(-1.5, q + .07, .008), 0x343c44, 1); }
  }
  k.quad(P(-1.6, END + 1.5, 0), P(1.6, END + 1.5, 0), P(1.6, END + 1.5, 2.75), P(-1.6, END + 1.5, 2.75), 0x33424f, .9);
  for (const q of [13, 28, 39]) { k.box(G, 0, q, .8, .9, 0, y(q) - .3, 0x9aa5ac); k.box(G, 0, q, 3.4, .5, y(q) - .55, .3, 0x9aa5ac); }
  if (full) { const c = say('←  항공기 입구  Aircraft', {}), x = say('나가는 곳  Way out  →', {}); k.box(G, 0, END + 1.42, 2.7, .06, SILL + 1.7, .5, ink); k.sign(G, 0, END + 1.38, 2.6, SILL + 1.73, .44, c); k.box(G, 1.44, END, .05, 2.2, SILL + 1.7, .5, ink); k.quad([1.4, SILL + 1.73, ELBOW - 1.05], [1.4, SILL + 1.73, ELBOW + 1.05], [1.4, SILL + 2.17, ELBOW + 1.05], [1.4, SILL + 2.17, ELBOW - 1.05], 0xffffff, 1, 'sign', [x[0], x[1], x[2], x[1], x[2], x[3], x[0], x[3]]); }
  else { k.box(G, -5, END, 7, 2.9, SILL - .2, 2.9, wall, { open: 'b' }); k.box(G, -8.4, END, .5, 3.1, SILL - .1, 2.7, 0x333c48); }
}
/** The arm that swings to the aircraft door, separate because it draws back at departure. */
function cab(k) {
  const len = 7, mid = -4.9; k.box(G, mid, END, len, 2.94, SILL - .22, .23, 0x59636d); k.box(G, mid, END, len, 2.94, SILL + 2.34, .22, 0xcad3db);
  for (const s of [-1, 1]) { k.box(G, mid, END + s * 1.39, len, .16, SILL, 2.4, 0xaab5bb); k.box(G, -7.96, END + s * .96, .69, .8, SILL, 2.1, 0x333c48); for (let i = 0; i < 6; i++) k.box(G, -6.6 + i * .22, END + s * 1.25, .1, .14, SILL, 2.36, 0x35414a); }
  k.box(G, -8.2, END, 1.1, 2.9, SILL + 1.96, .5, 0x333c48); for (let i = 2; i < 8; i += 1.5) { k.box(G, -i, END, .15, .8, SILL + 2.3, .04, 0xffffff, { name: 'light' }); k.box(G, -i, END, .05, 2.6, SILL + .01, .01, 0xffd23c); }
}

/** t: the terminal of layout.js, plan: its floor plan. The group hangs in the airport's root, at the field's level. */
export function buildHub(T, t, plan, root) {
  const K = kit(TILE), A = atlas(T, plan.gates.length > 20 ? 2048 : 1536, .62), look = plan.stone ? looks.stone : plan.wood ? looks.wood : plan.marble ? looks.marble : looks.plain;
  const { box, sign, quad, at } = K, spots = [], people = [], stands = [], bags = [], taken = [];
  const group = new T.Group(); group.name = 'airport-hub-' + t.label; group.visible = false;
  const X = t.x - root.position.x, Z = t.z - root.position.z;
  group.matrixAutoUpdate = false; group.matrix.set(t.u, 0, -t.v, X, 0, 1, 0, 0, t.v, 0, t.u, Z, 0, 0, 0, 1);
  const say = (text, o) => A.cell(text, o), piece = assets({ look, plan, say });
  /** Put a piece of hub-assets.js at (s, tt) of a frame, turned by `turn`; solid: [width, depth] keeps walkers out. */
  function stand(name, f, s, tt, y, { turn = 0, solid = null, ...extra } = {}) {
    const [d, k] = f.to(s, tt), e = f.to(s + 1, tt), a = e[0] - d, b = e[1] - k, c = cos(turn), n = sin(turn);
    stands.push({ p: piece(name, extra), d, k, y, c: a * c + b * n, n: b * c - a * n }); if (solid) K.block(f, s, tt, ...solid, y);
  }
  // A hanging or standing board with the same words on both faces.
  function board(f, s, tt, y, h, text, o = {}) {
    const c = say(text, o), w = o.width || h * c.aspect; box(f, s, tt, w + .1, .1, y - .05, h + .1, ink);
    sign(f, s, tt - .056, w, y, h, c); if (!o.one) sign(f, s, tt + .056, w, y, h, o.back ? say(o.back, o) : c, -1);
    if (o.hang) for (const e of [-w * .38, w * .38]) box(f, s + e, tt, .03, .03, y + h, o.hang, steel);
    return w;
  }
  const keep = (f, s, tt, r) => { const p = f.to(s, tt); taken.push([...p, r]); };
  const spare = (d, k, r, y) => K.free(d, k, y, r) && taken.every(p => hypot(p[0] - d, p[1] - k) > p[2] + r);
  function person(f, s, tt, y, turn, o = {}) {
    // turn: 0 looks along +t of the frame. The drawn person faces +z of the terminal at yaw 0.
    const [d, k] = f.to(s, tt), [e, g] = f.to(s + sin(turn), tt + cos(turn)), n = people.length;
    people.push({ d, k, y, yaw: Math.atan2(e - d, g - k), age: o.age || 22 + n * 17 % 45, sex: n % 2 ? '남자' : '여자', col: o.staff ?? null, duty: o.staff != null && (o.role || true), task: o.task, taskY: o.taskY, mode: o.sit ? 'sit' : 'stand', seatHeight: o.sit, line: o.line });
  }

  const luggage = (f, s, tt, y) => { const n = stands.length; if (n % 4) stand('suitcase', f, s, tt, y, { turn: n % 3 * .3 - .3, tone: n % 5 }); };

  // ---- shells ----
  const zones = plan.zones, stairs = plan.escalators;
  for (const z of zones) if (!z.escalator) {
    const holes = z.holes, low = stairs.filter(e => abs(e.y - z.y) < .1 && within(z, ...e.f.to(0, 0), 0)).map(e => ({ f: e.f, s0: -2.1, s1: 2.1, t0: 1.4, t1: e.run + .1 }));
    const tone = z.name === 'baggage' || z.name === 'customs' ? 0xa2a5a5 : look.floor;
    K.slab(z, z.y, true, z.clear ? 0x9aa2a7 : tone, 'floor', holes);
    K.slab(z, z.y + z.tall, false, look.ceil, 'ceil', low);
    if (z.y > 1) K.slab(z, z.y - .45, false, 0x9a9da0, 'solid', holes);
    for (const h of low) for (const s of [h.s0, h.s1]) { // walls of the well between two storeys
      const y0 = z.y + z.tall, y1 = zones.find(o => o !== z && !o.escalator && o.y > z.y + .5 && gap(o, ...h.f.to(0, h.t1 + 1)) < 0)?.y ?? UPPER;
      quad(at(h.f, s, h.t0, y0), at(h.f, s, h.t1, y0), at(h.f, s, h.t1, y1), at(h.f, s, h.t0, y1), look.wall, .8);
    }
    for (const h of low) { const y0 = z.y + z.tall, e = stairs.find(q => q.f === h.f), y1 = e.y + e.rise; quad(at(h.f, h.s0, h.t0, y0), at(h.f, h.s1, h.t0, y0), at(h.f, h.s1, h.t0, y1), at(h.f, h.s0, h.t0, y1), look.wall, .72); }
    for (const e of K.edges(z)) {
      const [ad, ak] = e.a, [bd, bk] = e.b, md = (ad + bd) / 2, mk = (ak + bk) / 2, L = hypot(bd - ad, bk - ak), nd = -(bk - ak) / L, nk = (bd - ad) / L;
      // Point the normal out of the area.
      const out = gap(z, md + nd * .3, mk + nk * .3) > gap(z, md, mk) ? 1 : -1, od = nd * out, ok = nk * out;
      const next = K.inside(zones, z, md + od * .25, mk + ok * .25), y0 = z.y, y1 = z.y + z.tall, p = (q, y) => [q[0], y, q[1]];
      if (next) { if (next.tall < z.tall - .05) quad(p(e.a, y0 + next.tall), p(e.b, y0 + next.tall), p(e.b, y1), p(e.a, y1), look.wall, .86); continue; }
      if (stairs.some(q => abs(q.y - z.y) < .1 && within(q, md, mk, .2) || abs(q.y + q.rise - z.y) < .1 && within(q, md, mk, .2))) continue;
      const gate = z.air && plan.gates.find(g => hypot(g.d - md, g.k - mk) < 5.4);
      if (gate) continue; // the gate's own front stands here
      const pane = z.air && z.name !== 'mall' && !zones.some(o => !o.air && !o.escalator && gap(o, md + od * 6, mk + ok * 6) < 0) && !(z.f?.R && e.side === 'near') && !(plan.marble && e.side === 'end' && z.f.to(0, 0)[1] > -60) || z.wall === 'front' && e.side === 'near';
      if (pane) {
        quad(p(e.a, y0), p(e.b, y0), p(e.b, y0 + .35), p(e.a, y0 + .35), look.trim, .8);
        quad(p(e.a, y0 + .35), p(e.b, y0 + .35), p(e.b, y1 - .5), p(e.a, y1 - .5), glassy, 1, 'glass');
        const deep = p([ad - od * .1, ak - ok * .1], y0 - .5), wide = p([bd - od * .1, bk - ok * .1], y0 - .5), up = 1.2 - z.tall; if (look.shine) quad(deep, wide, [wide[0], y0 + up, wide[2]], [deep[0], y0 + up, deep[2]], [1, look.shine], .5, 'shine', [.5, 0, .5, 0, .5, 1, .5, 1]);
        quad(p(e.a, y1 - .5), p(e.b, y1 - .5), p(e.b, y1), p(e.a, y1), look.wall, .84);
        const w = [ad - od * .08, ak - ok * .08], v = (q, m) => [q[0] - od * m, q[1] - ok * m];
        quad([w[0] - nd * 0 - (bd - ad) / L * .05, y0, w[1] - (bk - ak) / L * .05], [w[0] + (bd - ad) / L * .05, y0, w[1] + (bk - ak) / L * .05], [w[0] + (bd - ad) / L * .05, y1, w[1] + (bk - ak) / L * .05], [w[0] - (bd - ad) / L * .05, y1, w[1] - (bk - ak) / L * .05], 0xd4dadd, .8);
        for (const y of [y0 + .32, y0 + 1.05, y0 + (y1 - y0) * .62]) quad(p(v(e.a, .06), y), p(v(e.b, .06), y), p(v(e.b, .06), y + .07), p(v(e.a, .06), y + .07), 0xd4dadd, .86);
      } else {
        quad(p(e.a, y0), p(e.b, y0), p(e.b, y1), p(e.a, y1), z.name === 'baggage' ? 0xd2d6d6 : look.wall, [.74, .74, .9, .9], 'wall');
        quad(p([ad - od * .04, ak - ok * .04], y0), p([bd - od * .04, bk - ok * .04], y0), p([bd - od * .04, bk - ok * .04], y0 + .18), p([ad - od * .04, ak - ok * .04], y0 + .18), look.trim, .7);
        if (plan.stone && z.tall > 6) for (let y = y0 + 3.2; y < y1; y += .55) quad(p([ad - od * .05, ak - ok * .05], y), p([bd - od * .05, bk - ok * .05], y), p([bd - od * .05, bk - ok * .05], y + .2), p([ad - od * .05, ak - ok * .05], y + .2), 0xdddcd4, .92);
      }
    }
    // Lamps in lines along the area.
    const tall = z.y + z.tall - .06;
    if (z.f && !z.plain) for (let q = z.t0 + 3; q < z.t1 - 1; q += z.tall > 7 ? 9 : 6) for (let s = z.s0 + 4; s < z.s1 - 3; s += 9) {
      const [d, k] = z.f.to(s, q); if ([...low, ...holes].some(h => { const c = h.f.from(d, k); return c[0] > h.s0 - 4 && c[0] < h.s1 + 4 && c[1] > h.t0 - 4 && c[1] < h.t1 + 4; })) continue;
      const f = z.f.at(s, q); quad(at(f, -2.7, .14, tall), at(f, 2.7, .14, tall), at(f, 2.7, -.14, tall), at(f, -2.7, -.14, tall), z.air || z.clear ? cool : warm, 1, 'light');
      const m = z.y - z.tall; quad(at(f, -3.1, -.42, m), at(f, 3.1, -.42, m), at(f, 3.1, .42, m), at(f, -3.1, .42, m), [0, look.shine], z.tall, 'shine', [0, 0, 1, 0, 1, 1, 0, 1]);
    }
    // Roof beams over the high halls.
    if (z.tall > 6 && z.f) for (let s = z.s0 + 5.75; s < z.s1; s += 11.5) {
      const f = z.f.at(s, 0), a = z.t0, b = z.t1; if (z.clear) continue;
      if (plan.wood && z.name === 'checkin') { for (const e of [-1.6, 0, 1.6]) box(f, e, (a + b) / 2, .28, b - a, z.y + z.tall - .7, .7, 0xd9b98a); }
      else { const n = max(1, round((b - a) / 6)), L = (b - a) / n; for (let i = 0; i < n; i++) stand('truss', f, 0, a + (i + .5) * L, z.y + z.tall, { long: round(L * 100) / 100 }); }
    }
  }
  // ---- stairs that move ----
  const treads = [];
  for (const e of stairs) {
    const { f, run, y, rise } = e, h = u => y + rise * max(0, min(1, u / run));
    keep(f, 0, -1, 5); keep(f, 0, run + 1, 5); keep(f, 0, run / 2, 6);
    for (const s of [-1, 1]) {
      quad(at(f, s * .95 - .5, 0, h(0) - .05), at(f, s * .95 + .5, 0, h(0) - .05), at(f, s * .95 + .5, run, h(run) - .05), at(f, s * .95 - .5, run, h(run) - .05), 0x50565b, .8);
      quad(at(f, s * .95 - .7, 0, y - .3), at(f, s * .95 + .7, 0, y - .3), at(f, s * .95 + .7, run, y + rise - .5), at(f, s * .95 - .7, run, y + rise - .5), 0x8a9095, .8);
      for (let i = 0; i < run / .4; i++) treads.push([f, s * .95, i * .4, e, s]);
      for (const b of [s * .95 - .62, s * .95 + .62]) {
        quad(at(f, b, -.9, y + .1), at(f, b, 0, y + .1), at(f, b, 0, y + .92), at(f, b, -.9, y + .92), glassy, 1, 'glass'); quad(at(f, b, 0, y), at(f, b, run, y + rise), at(f, b, run, y + rise + .92), at(f, b, 0, y + .92), glassy, 1, 'glass');
        for (const [u, v] of [[-.9, 0], [0, run], [run, run + .9]]) for (const w of [.92, .0]) quad(at(f, b - .05, u, h(u) + w), at(f, b + .05, u, h(u) + w), at(f, b + .05, v, h(v) + w), at(f, b - .05, v, h(v) + w), w ? 0x1b1d1f : steel, 1);
        for (const [u, v] of [[-.9, 0], [0, run], [run, run + .9]]) quad(at(f, b, u, h(u) + .84), at(f, b, v, h(v) + .84), at(f, b, v, h(v) + .95), at(f, b, u, h(u) + .95), 0x1b1d1f, 1);
        // Side cheek below the glass.
        quad(at(f, b, 0, y - .3), at(f, b, run, y + rise - .5), at(f, b, run, y + rise + .1), at(f, b, 0, y + .1), 0xb4babd, .85);
      }
    }
    // Rail round the well on the upper floor, open where the stairs arrive.
    const yy = y + rise;
    for (const s of [-2.15, 2.15]) { box(f, s, run / 2 - .2, .06, run + .4, yy + .1, .85, glassy, { name: 'glass' }); box(f, s, run / 2 - .2, .1, run + .4, yy + .95, .07, steel); K.block(f, s, run / 2 - .2, .1, run + .4, yy); }
    box(f, 0, -.45, 4.3, .06, yy + .1, .85, glassy, { name: 'glass' }); box(f, 0, -.45, 4.3, .1, yy + .95, .07, steel); K.block(f, 0, -.45, 4.3, .1, yy);
  }

  // ---- ground floor ----
  const D = plan.door, name = say(plan.en.replace('Airport ', ''), { h: 64, bg: '#123553', fg: '#ffffff' });
  for (const s of [-7, 0, 7]) { // sliding doors to the road
    box(D, s, -.35, 5, .5, GROUND + 2.6, .5, steel); for (const e of [-2.5, 2.5]) box(D, s + e, -.35, .16, .5, GROUND, 2.6, steel);
    sign(D, s, .1, 3, GROUND + 2.62, .42, say(s ? '출입문 Entrance' : '나가는 곳 Way out', { h: 64 }), -1);
    keep(D, s, 3, 3.5);
  }
  const info = (f, s, tt, y) => { stand('info', f, s, tt, y, { solid: [5.8, 2] }); board(f, s, tt, y + 2.45, .5, 'i  안내 Information', { hang: .8 }); for (const e of [-1.1, 1]) person(f, s + e, tt + .82, y, PI, { staff: 0x1f6f78, role: 'air-guide', sit: .46, task: e < 0 ? 'till' : null, taskY: .8 }); keep(f, s, tt, 4); };
  info(D, 20, 14, GROUND);
  board(D, 0, 8.6, GROUND + 2.45, .55, plan.stone || plan.wood ? '↑ 출발 3층  Departures 3F' : '↑ 출발 2층, 3층  Departures 2F, 3F', { hang: .3 });
  board(D, plan.exit.s, 28.4, GROUND + 2.5, .5, '도착 Arrivals', { hang: .3 });
  for (const s of [-1, 1]) box(plan.exit.f, plan.exit.s + s * 2.9, 31.5, .2, 5, GROUND, 2.9, look.wall);
  board(plan.exit.f, plan.exit.s, 34.4, GROUND + 2.35, .5, '세관 Customs', { back: '나가는 곳 Way out', hang: .4 });
  const loops = [];
  for (const b of plan.belts) { // baggage carousels: a long oval
    const f = b.f.at(b.s, b.t);
    stand('carousel', f, 0, 0, GROUND, { solid: [3.3, 14] }); stand('cart', f, 4.6, -8.6, GROUND, { solid: [.7, 1.8] }); stand('cart', f, 5.5, -8.6, GROUND, { solid: [.7, 1.8] }); board(f, 0, 0, GROUND + 2.35, .62, `수하물 ${b.no} Baggage`, { hang: .2 }); keep(f, 0, 0, 8.5); loops.push(f);
    for (let i = 0; i < 7; i++) bags.push({ f, phase: i / 7 + b.no * .03, tint: i * 5 + b.no });
    for (let i = 0; i < 5; i++) person(f, i % 2 ? 2.5 : -2.5, -5 + i * 2.4, GROUND, i % 2 ? -PI / 2 : PI / 2);
  }
  const arr = stairs.find(e => e.name === 'arrivals'); board(arr.f, 0, arr.run + 3.4, UPPER + 2.5, .55, '↓ 수하물 찾는 곳, 나가는 곳  Baggage claim, Exit', { hang: 1.6 });
  board(plan.exit.f, plan.exit.s, 40, GROUND + 2.4, .5, '나가는 곳 Way out ↑', { hang: .3, one: false });

  // ---- counters, kiosks, bag drop ----
  const screens = [], scales = [], posters = [0, 1, 2, 3].map(i => A.picture(150, 270, (x, w, h) => picture(x, w, h, i)));
  function desk(f, s, tt, y, letter, drop) { // one check-in desk, its customer standing at lower t
    stand(drop ? 'drop' : 'desk', f, s, tt, y);
    scales.push({ from: f.to(s - 1.35, tt - .45), to: f.to(s - 1.35, tt + 2.1), y, letter });
    screens.push([f, s - .3, tt + 1.84, y + 2.37, letter]);
  }
  for (const c of plan.counters) {
    const mark = say(c.letter, { h: 96, bg: plan.wood ? '#3b2a1e' : plan.stone ? '#4b4c4e' : '#22333d', fg: look.letter, w: 96 });
    const y = plan.stone || plan.wood ? UPPER : MIDDLE;
    if (c.length) { // an island square to the road, desks along both sides
      const f = c.f, L = c.length, n = floor((L - 5) / 3.1);
      for (const side of [-1, 1]) {
        const e = turned(f, side);
        for (let i = 0; i < n; i++) { const u = 4 + i * 3.1; const self = i > n - 5; desk(e, side * u, -3.4, y, c.letter, self); if (!self) person(e, side * u + .3, -2.72, y, PI, { staff: [0x2a4e78, 0x7a3b45, 0x35614f][c.letter.charCodeAt(0) % 3], role: 'air-ground', task: 'till', taskY: .8 }); else if (i === n - 2) person(e, side * u + 1.1, -4.5, y, PI * .86, { staff: [0x2a4e78, 0x7a3b45, 0x35614f][c.letter.charCodeAt(0) % 3], role: 'air-ground' }); if (i % 3 === 1 && !self) for (let q = 0; q < 2 + i % 2; q++) { person(e, side * u, -4.6 - q, y, 0, { line: true }); luggage(e, side * u + .45, -4.7 - q, y); } }
        spots.push(spot(e, side * (4 + (n - 4) * 3.1 / 2), -4.6, y, 'counter', c.letter, n * 1.35), spot(e, side * (4 + (n - 2) * 3.1), -4.6, y, 'drop', c.letter, 4.2));
        board(e, side * (4 + (n - 2) * 3.1), -3.79, y + 3.05, .5, '셀프 수하물 위탁  Self bag drop', { bg: '#0f6fa8', fg: '#ffffff', one: true });
      }
      box(f, 0, 3 + L / 2 - .5, .5, L - 4, y, 3.5, look.wall, { shade: .92 }); box(f, 0, 3 + L / 2 - .5, 1.6, L - 4, y, .5, belt); box(f, 0, 3 + L / 2 - .5, 7.4, L - 3, y + 2.98, .22, plan.wood ? 0xf0ebe0 : 0xd8dad9);
      K.block(f, 0, 3 + L / 2 - .8, 7.9, L - 3, y);
      // The head of the island carries the letter.
      stand('head', f, 0, 1.4, y, { solid: [6.6, .7] }); sign(f, 0, .985, 2.1, y + 1.95, 2.1, mark); sign(f, 0, 1.82, 1.2, y + 3.0, 1.2, mark, -1);
      for (const s of [-2.3, 2.3]) sign(f, s, .985, 1.3, y + 1.0, 2.35, posters[(c.letter.charCodeAt(0) + (s > 0)) % 4]);
      for (const s of [-3.1, -1.05, 1.05, 3.1]) kiosk(f, s, -1.9, y);
      spots.push(spot(f, 0, -3, y, 'kiosk', c.letter, 4.4));
      board(f, 0, -1.9, y + 2.6, .42, '셀프 체크인  Self check-in', { hang: plan.wood ? 3 : 1.6 });
      for (const s of [-6.2, 6.2]) for (let i = 0; i < 5; i++) post(f, s, 6 + i * 2.2, y, i < 4 ? 2.2 : 0);
    } else {
      const f = c.f, W = c.line, n = floor(W / 3.1);
      for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * 3.1; const self = i > n - 4; desk(f, s, 0, y, c.letter, self); if (!self) person(f, s + .3, .68, y, PI, { staff: [0x2a4e78, 0x7a3b45, 0x35614f][c.letter.charCodeAt(0) % 3], role: 'air-ground', task: 'till', taskY: .8 }); else if (i === n - 2) person(f, s + 1.1, -1.1, y, PI * .86, { staff: [0x2a4e78, 0x7a3b45, 0x35614f][c.letter.charCodeAt(0) % 3], role: 'air-ground' }); if (i % 3 === 1 && !self) for (let q = 0; q < 3; q++) { person(f, s, -1.2 - q, y, 0, { line: true }); luggage(f, s + .45, -1.3 - q, y); } }
      box(f, 0, 2.3, W + 2.6, .3, y, 3.2, look.wall); K.block(f, 0, .7, W + 1, 2.4, y);
      box(f, 0, -.2, W, .5, y + 2.98, .2, look.end); board(f, -W / 2 - 1.1, -.6, y + 2, 1.05, c.letter, { h: 96, bg: '#22333d', fg: look.letter, w: 96 });
      spots.push(spot(f, -1.6, -1.2, y, 'counter', c.letter, n * 1.15), spot(f, (n - 2.3) / 2 * 3.1 + .3, -1.2, y, 'drop', c.letter, 3));
      board(f, ((n - 1) / 2 - .5) * 3.1, -.5, y + 2.52, .36, '셀프 수하물 위탁  Self bag drop', { bg: '#0f6fa8', fg: '#ffffff', one: true });
      for (const s of [-3, -1, 1, 3]) kiosk(f, s, -9.5, y); spots.push(spot(f, 0, -10.6, y, 'kiosk', c.letter, 4.2)); board(f, 0, -9.5, y + 2.35, .4, '셀프 체크인  Self check-in', { hang: .4 });
      for (let i = 0; i < 4; i++) post(f, -W / 2 + .3, -2 - i * 1.5, y, i < 3 ? 1.5 : 0);
    }
    keep(c.f, 0, c.length ? c.length / 2 : -4, c.length ? c.length / 2 + 6 : 12);
  }
  function turned(f, side) { // a frame whose +t looks from the side aisle towards the island's middle
    const o = f.to(0, 0), a = f.turn - side * PI / 2, c = cos(a), n = sin(a), d = o[0], k = o[1];
    const g = { turn: a, to: (s, q) => [d + s * c + q * n, k + s * n - q * c], from: (x, z) => [(x - d) * c + (z - k) * n, (x - d) * n - (z - k) * c] }; g.at = f.at; return g;
  }
  function spot(f, s, tt, y, kind, letter, r) { const [d, k] = f.to(s, tt); return { d, k, y, kind, letter, r }; }
  function kiosk(f, s, tt, y) { stand('kiosk', f, s, tt, y, { solid: [.62, .5] }); }
  function post(f, s, tt, y, span) { stand('post', f, s, tt, y); if (span) { const a = at(f, s, tt, y + .885), b = at(f, s, tt + span, y + .885); quad(a, b, [b[0], b[1] + .055, b[2]], [a[0], a[1] + .055, a[2]], look.belt || 0x1f4e79, .9); } }

  // ---- departure halls: pass check, scanners, passport gates ----
  const checks = [];
  for (const c of plan.clear) {
    const { f, lanes, half, passports } = c, y = UPPER, title = c.no ? `출국장 ${c.no}  Departure hall` : `${c.name}  Departures`;
    box(f, 0, -1.7, half * 2 + 1, .7, y + 3, 1.5, plan.wood ? 0x0f7fb8 : ink);
    const big = say(title, { h: 96, bg: plan.wood ? '#0f7fb8' : '#14181c', fg: plan.wood ? '#ffffff' : '#ffd23c' }); sign(f, 0, -2.06, min(half * 1.7, 1.2 * big.aspect), y + 3.15, min(half * 1.7 / big.aspect, 1.2), big);
    for (const s of [-1, 1]) box(f, s * (half + .1), DEPTH / 2, .2, DEPTH + 3, y, 4.2, look.wall);
    const lane = i => (i - (lanes - 1) / 2) * 5.4;
    for (let i = 0; i < lanes; i++) {
      const s = lane(i), w = s + 1.25; // people walk at w, their trays run at s - 1.1
      // Pass readers with their glass leaves.
      stand('pass', f, w, 1.6, y); for (const e of [-.75, .75]) K.block(f, w + e, 1.6, .24, 1.3, y);
      for (const q of [4.2, 6, 7.8]) { post(f, w - 1.15, q, y, q < 7 ? 1.8 : 0); post(f, w + 1.15, q, y, q < 7 ? 1.8 : 0); }
      // Tray belt, scanner tunnel, roller table.
      stand('lane', f, s - 1.1, 14.5, y, { solid: [1.25, 11.2] }); K.block(f, s - 2.6, 15.8, .7, 1.6, y);
      // Metal detector and body scanner by turns; both let people through at the same place.
      stand(i % 2 ? 'booth' : 'arch', f, w, 13.6, y); for (const e of [-.78, .78]) K.block(f, w + e, 13.6, .3, .75, y); stand('repack', f, s + 2.5, 19, y, { solid: [.7, 2.8] });
      box(f, w, 11.3, 1.1, .14, y + .012, .01, 0xffd23c); K.block(f, s + 2.65, 13.6, .9, .4, y); box(f, s + 2.65, 13.6, .9, .06, y + .1, 1.1, glassy, { name: 'glass' });
      board(f, s, 10, y + 2.6, .42, `보안검색 ${i + 1}  Security`, { hang: 1 });
      const guard = { staff: 0x24344f, role: 'air-security' };
      person(f, s - 3.2, 15.8, y, PI / 2, { ...guard, sit: .46, task: 'till', taskY: .8 }); person(f, w + .15, 15.5, y, PI, guard); person(f, s - 2.15, 9.7, y, PI / 2, { ...guard, task: 'serve' }); if (i % 2) for (let q = 0; q < 3; q++) person(f, w - .05, 9.6 - q * 1.1, y, 0, { line: true });
      checks.push({ f, s: w, c, i, bay: s - 1.1 });
      if (passports) { // automatic passport gates
        stand('autogate', f, w, 27.5, y); for (const e of [-.62, .62]) K.block(f, w + e, 27.5, .24, 2.6, y); K.block(f, s - 1.9, 27.5, 3.8, .5, y); stand('officer', f, s - 1.2, 27.2, y); box(f, s - 2.75, 27.5, .9, .06, y + .1, 1, glassy, { name: 'glass' });
        if (i % 2 === 0) person(f, s - 1.2, 27.7, y + .12, PI, { staff: 0x27364d, role: 'air-officer', sit: .46, task: 'till', taskY: .84 });
      }
    }
    if (passports) board(f, 0, 25.6, y + 2.6, .5, '출국심사  Passport control', { hang: .9 });
    // Edge fillers so that nobody walks round the readers or the arches.
    const L = lane(0) + .5, R = lane(lanes - 1) + 2; for (const q of [1.6, 13.6]) for (const [a, b] of [[-half, q < 5 ? L - .1 : lane(0) - 1.7], [q < 5 ? R + .1 : R + 1.1, half]]) if (b - a > .2) { K.block(f, (a + b) / 2, q, b - a, .3, y); box(f, (a + b) / 2, q, b - a, .06, y + .1, 1, glassy, { name: 'glass' }); }
    for (let i = 1; i < lanes; i++) { const a = lane(i - 1) + 2.1, b = lane(i) + .4; K.block(f, (a + b) / 2, 1.6, b - a, .3, y); box(f, (a + b) / 2, 1.6, b - a, .06, y + .1, 1, glassy, { name: 'glass' }); }
    if (passports) K.block(f, half - .5, 27.5, half - (lane(lanes - 1) + 2), .5, y);
    const [x0] = f.to(0, DEPTH), low = plan.gates.filter(g => g.d < x0).map(g => g.no), high = plan.gates.filter(g => g.d >= x0).map(g => g.no), range = l => l.length ? `${min(...l)} - ${max(...l)}` : '';
    board(f, 0, DEPTH + 2.6, y + 2.75, .75, `${low.length ? '← ' + range(low) : ''}   탑승구 Gates   ${high.length ? range(high) + ' →' : ''}`, { hang: 1.2 });
    keep(f, 0, -5, half); keep(f, 0, DEPTH + 4, 7); keep(f, 0, DEPTH / 2, 8);
  }

  // ---- shops ----
  const goods = [0xc94f4f, 0x3f79b8, 0xe0b23a, 0x4c9c6b, 0xd9d4c8, 0x7a5aa6, 0xd97f3f];
  function shop(f, w, ko, en, y, back) {
    const m = back ? -1 : 1, q = 6.5, eat = /Cafe|Food/.test(en), free = /Duty/.test(en);
    box(f, 0, m * .15, w, .2, y, 3.1, eat ? 0x5a4435 : 0xd9d3c6); for (const s of [-1, 1]) box(f, s * w / 2, m * q / 2, .25, q, y, 3.1, 0xe7e4dc, { solid: true });
    box(f, 0, m * q / 2, w, q, y + 3.1, .5, 0xf1efe9); box(f, 0, m * q, w + .2, .3, y + 2.75, .85, free ? 0x2a2023 : eat ? 0x3a2f28 : 0x244a63);
    const c = say(`${ko}  ${en}`, { h: 96, bg: free ? '#2a2023' : eat ? '#3a2f28' : '#244a63', fg: free ? '#f3dcae' : '#ffffff' }); sign(f, 0, m * (q + .17), min(w * .8, .7 * c.aspect), y + 2.83, min(w * .8 / c.aspect, .7), c, back ? 1 : -1);
    K.block(f, 0, m * .3, w, .8, y);
    for (let i = 0; i < 3; i++) box(f, (i - 1) * w / 3, m * q / 2, w / 4, .22, y + 3.02, .06, warm, { name: 'light' });
    if (eat) {
      stand('bar', f, 0, m * 2, y, { turn: back ? 0 : PI, solid: [4.1, .85] }); if (w > 9) for (const e of [-1, 1]) stand('till', f, e * 3.1, m * 2, y, { turn: back ? 0 : PI, solid: [1.9, .7] });
      for (const e of [-1.45, .6]) person(f, e, m * 1.2, y, back ? PI : 0, { staff: 0x4b3527, role: 'cafe', task: e < 0 ? 'till' : 'prep', taskY: 1.1 });
      for (let i = 0; i < floor(w / 3); i++) { const s = (i + .5) * w / floor(w / 3) - w / 2; stand('table', f, s, m * 4.9, y, { solid: [2, .8] }); if (i % 3 < 2) person(f, s + .75, m * 4.9, y, -PI / 2, { sit: .46 }); if (i % 4 === 1) person(f, s - .75, m * 4.9, y, PI / 2, { sit: .46 }); }
    } else for (let r = 0; r < 2; r++) for (let i = 0; i < floor(w / 3.4); i++) {
      const s = (i + .5) * w / floor(w / 3.4) - w / 2, mid = floor(w / 3.4) >> 1; if (r && i === mid) { stand('till', f, s, m * 3.4, y, { turn: back ? 0 : PI, solid: [1.9, .7] }); person(f, s + .3, m * 2.5, y, back ? PI : 0, { staff: free ? 0x23262d : 0x1f5f8b, role: 'air-shop', task: 'till', taskY: 1.04 }); continue; }
      stand(r ? 'gondola' : 'wallshelf', f, s, m * (r ? 4.3 : .55), y, { turn: back ? 0 : PI, seed: (i * 2 + r) % 4, solid: r ? [2.3, .7] : null }); if (r && free && i === mid + 2) person(f, s, m * 3.5, y, back ? PI : 0, { staff: 0x23262d, role: 'air-shop' });
    }
    keep(f, 0, m * 4, w / 2 + 2);
  }
  for (const s of plan.shops) shop(s.f, s.w, s.ko, s.en, UPPER, false);
  for (const s of plan.stores || []) shop(s.f, s.w, s.ko, s.en, UPPER, true);

  // ---- moving walkways ----
  for (const m of plan.walkways) {
    const L = m.s1 - m.s0, f = m.f, c = (m.s0 + m.s1) / 2, y = UPPER;
    for (const s of [-1, 1]) { box(f, c, s * .85, L, 1.1, y + .004, .025, 0x4b5156); for (let i = 0; i < L; i += 1.2) box(f, m.s0 + i, s * .85, .04, 1.1, y + .03, .003, 0x9aa1a5); for (const e of [m.s0, m.s1]) box(f, e, s * .85, .35, 1.1, y + .03, .006, 0xffd23c); }
    for (const q of [-1.55, 0, 1.55]) { box(f, c, q, L, .06, y + .08, .8, glassy, { name: 'glass' }); box(f, c, q, L + .6, .16, y + .88, .09, 0x1b1d1f); box(f, c, q, L, .2, y, .1, steel); K.block(f, c, q, L + .4, .2, y); }
    keep(f, c, 0, 5); for (let i = 0; i <= L; i += 8) keep(f, m.s0 + i, 0, 3.4);
  }

  // ---- gates ----
  for (const g of plan.gates) {
    const f = gateLocal(g), y = UPPER, no = say(String(g.no), { h: 80, bg: '#14181c', fg: '#ffd23c', w: 126, pad: 4 }); g.f = f;
    // Front of the bridge: a dark portal between glass panels.
    for (const s of [-1, 1]) { box(f, s * 4.4, 0, 6, .1, y + .35, 2.75, glassy, { name: 'glass' }); box(f, s * 4.4, 0, 6, .12, y, .35, look.trim); box(f, s * 1.3, -.1, .3, .5, y, 2.8, dark, { solid: true }); box(f, s * 5.35, 0, .16, .2, y, 4.5, 0xd4dadd); K.block(f, s * 4.4, .1, 6, .3, y); }
    const roof = (zones.find(z => z.air && gap(z, ...f.to(0, -3)) < 0)?.tall || 6.4); box(f, 0, 0, 14.8, .3, y + 2.8, .35, dark); box(f, 0, 0, 14.8, .1, y + 3.15, roof - 3.65, glassy, { name: 'glass' }); box(f, 0, -.05, 14.8, .1, y + roof - .5, .5, look.wall);
    { const a = y - .5, b = y + 1.2 - roof, p = (s, h) => at(f, s, -.1, h); for (const s of [-1, 1]) quad(p(s * 1.5, a), p(s * 7.4, a), p(s * 7.4, b), p(s * 1.5, b), [1, look.shine], .5, 'shine', [.5, 0, .5, 0, .5, 1, .5, 1]); }
    // The number everyone looks for, on a lit panel over the door and on a totem beside the seats.
    box(f, 0, -.55, 3.7, .3, y + 2.85, 1.35, ink); sign(f, 0, -.71, 1.9, y + 2.92, 1.2, no); 
    for (const s of [-1, 1]) sign(f, s * 1.42, -.71, .8, y + 3.2, .5, say(s < 0 ? '탑승구' : 'Gate', { h: 64, w: 104, pad: 4 }));
    stand('totem', f, -4.6, -4, y, { solid: [.6, .6] }); sign(f, -4.6, -4.262, .44, y + 2.6, .5, no); sign(f, -4.6, -3.738, .44, y + 2.6, .5, no, -1); for (const s of [-1, 1]) quad(at(f, -4.6 + s * .262, -4.22, y + 2.6), at(f, -4.6 + s * .262, -3.78, y + 2.6), at(f, -4.6 + s * .262, -3.78, y + 3.1), at(f, -4.6 + s * .262, -4.22, y + 3.1), 0xffffff, 1, 'sign', s > 0 ? [no[0], no[1], no[2], no[1], no[2], no[3], no[0], no[3]] : [no[2], no[1], no[0], no[1], no[0], no[3], no[2], no[3]]);
    // Desk with the pass readers.
    stand('podium', f, 2.9, -2.4, y, { solid: [2.1, .8] }); for (const e of [-1.15, 1.2]) stand('reader', f, e, -1.7, y, { solid: [.28, .56] }); stand('notice', f, 5.4, -1.3, y, { solid: [.8, .4] });
    const crew = { staff: [0x2a4e78, 0x7a3b45, 0x35614f][g.no % 3], role: 'air-ground' }; person(f, 2.35, -1.68, y, PI, { ...crew, task: 'till', taskY: .82 }); if (g.no % 2) person(f, -1.7, -2.1, y, PI * .9, crew);
    keep(f, 0, -5, 3.4); keep(f, 0, -2, 4.5);
    zones.push({ name: 'door', f, s0: -1.35, s1: 1.35, t0: -1.2, t1: 2.2, y, holes: [], tall: 2.8, door: g });
  }
  // Rows of seats on both sides of each gate, wherever the floor is free.
  for (const g of plan.gates) for (const side of [-1, 1]) for (let r = 0; r < 4; r++) for (const u of [7.6, 10.6, 13.6]) {
    const tt = -2.6 - r * 2.3, [d, k] = g.f.to(side * u, tt); if (!zones.some(z => z.air && within(z, d, k, 2.2)) || ![-1.2, 0, 1.2].every(e => { const p = g.f.to(side * u + e, tt); return spare(p[0], p[1], .75, UPPER); })) continue;
    stand('seats', g.f, side * u, tt, UPPER, { turn: r % 2 ? PI : 0, solid: [2.6, .7] });
    if ((g.no * 7 + r * 3 + u | 0) % 3 === 0 && r % 2 === 0) luggage(g.f, side * u + ((g.no + r) % 3 - 1) * .62 + .3, tt - .62, UPPER); if ((g.no * 7 + r * 3 + u | 0) % 3 === 0) person(g.f, side * u + ((g.no + r) % 3 - 1) * .62, tt + (r % 2 ? .04 : -.04), UPPER, r % 2 ? 0 : PI, { sit: .45 });
  }
  function gateLocal(g) { // +t looks out over the apron
    const n = g.nd, c = -g.nk, d = g.d, k = g.k, turn = Math.atan2(n, c);
    return { turn, to: (s, q) => [d + s * c + q * n, k + s * n - q * c], from: (x, z) => [(x - d) * c + (z - k) * n, (x - d) * n - (z - k) * c] };
  }
  // Columns, planters and a second look at free floor.
  for (const z of zones) if (z.f && !z.escalator && !z.clear && !z.door && z.s1 - z.s0 > 40) {
    const w = z.t1 - z.t0; for (let s = z.s0 + 11.5; s < z.s1 - 6; s += 23) for (const q of w > 40 ? [z.t0 + w * .3, z.t0 + w * .72] : w > 20 ? [z.t0 + w * .24, z.t0 + w * .76] : []) {
      const f = z.f.at(s, q), [d, k] = f.to(0, 0); if (!spare(d, k, 1.5, z.y)) continue;
      stand('column', f, 0, 0, z.y, { tall: z.tall, solid: [.95, .95] }); taken.push([d, k, .8]);
    }
  }
  // Planters and benches in the public halls, pictures on the plain walls.
  let extras = 0; const scenes = [0, 1, 2, 3].map(i => A.picture(384, 224, (x, w, h) => picture(x, w, h, i)));
  for (const z of zones) if (z.f && !z.escalator && /lobby|baggage|checkin|upper|mall|air/.test(z.name)) for (let s = z.s0 + 7; s < z.s1 - 5; s += z.air ? 10 : 9) for (const q of z.air ? z.t1 - z.t0 > 30 ? [z.t0 + (z.t1 - z.t0) * .36, z.t0 + (z.t1 - z.t0) * .64] : [] : [z.t0 + 4.5, z.t1 - 4.5, (z.t0 + z.t1) / 2]) {
    const f = z.f.at(s, q), [d, k] = f.to(0, 0), i = abs(round(s + q)) % 3; if (!spare(d, k, 2, z.y)) continue;
    if (i) { stand('seats', f, 0, 0, z.y, { turn: i & 1 ? PI : 0, solid: [2.6, .7] }); if (i > 1) person(f, .3, .04, z.y, i & 1 ? 0 : PI, { sit: .45 }); taken.push([d, k, 1.6]); continue; }
    const n = extras++ % 9; // what fills the free floor, by turns
    if ((n === 0 || plan.wood && n % 3 === 0) && z.tall > 4.2 && spare(d, k, 1.9, z.y)) stand('tree', f, 0, 0, z.y, { seed: n, solid: [2.5, 2.5] });
    else if (n === 1 || n === 5) stand('bins', f, 0, 0, z.y, { solid: [1.4, .5] }); else if (n === 2) stand('water', f, 0, 0, z.y, { solid: [1, .5] }); else if (n === 4) stand('notice', f, 0, 0, z.y, { solid: [.8, .4] });
    else if (n === 7) { stand('trolley', f, -.72, -.05, z.y, { turn: .1, solid: [.6, 1.1] }); stand('wet', f, .9, -.9, z.y); person(f, 0, -.05, z.y, -PI / 2, { staff: 0x7fa7b8, role: 'air-clean', task: 'wipe', taskY: .99 }); }
    else stand('plant', f, 0, 0, z.y, { seed: n, solid: [1.6, .7] });
    taken.push([d, k, 1.2]);
  }
  for (const z of zones) if (z.f && /lobby|baggage|checkin|mall/.test(z.name)) for (const [q, out] of [[z.t1, 1], [z.t0, -1]]) if (!(z.wall === 'front' && out < 0)) for (let s = z.s0 + 9, i = 0; s < z.s1 - 6; s += 13, i++) {
    const f = z.f.at(s, q), [d, k] = f.to(0, -out * .1); if (!spare(d, k, 2.6, z.y) || K.inside(zones, z, ...f.to(-3, out)) || K.inside(zones, z, ...f.to(3, out))) continue;
    const y = z.y + .75, h = 1.9; box(f, 0, -out * .06, 3.5, .1, y - .08, h + .16, ink); sign(f, 0, -out * .115, 3.3, y, h, scenes[i % 4], out); if (i % 3 === 1) stand('safety', f, 2.7, -out * .14, z.y, { turn: out > 0 ? 0 : PI });
  }
  const middle = zones.find(z => z.name === 'checkin');
  // Departure boards: over the check-in hall, after security, by the walkways.
  const boards = [];
  const big = (f, s, tt, y, hang) => { box(f, s, tt, 6.6, .24, y, 2.2, ink); boards.push([f, s, tt - .13, 1, y, 6.4], [f, s, tt + .13, -1, y, 6.4]); if (hang > .1) for (const e of [-2.6, 2.6]) box(f, s + e, tt, .06, .06, y + 2.2, hang, steel); };
  const top = middle.y + middle.tall; for (const s of plan.stone ? [-207, -69, 23, 115, 207] : plan.wood ? [-156, -58, 58, 156] : [-50, 0, 50]) { const h = middle.tall > 5 ? 3.6 : .85; if (abs(s) < (middle.s1 - 6)) big(middle.f.at(s, middle.tall > 5 ? middle.t0 + 9 : middle.t1 - 26), 0, 0, middle.y + h, 0 && top); }
  for (const c of plan.clear) big(c.f, c.half * .5 + 8, DEPTH + 7.5, UPPER + 2.5, 1.2);
  big(D, -16, 16, GROUND + 1, 0); K.block(D, -16, 16, 6.6, .4, GROUND);

  // ---- hand over to three ----
  const mats = {
    solid: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), light: null,
    glass: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .2, depthWrite: false }),
    leaf: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .45, depthWrite: false }),
    sign: new T.MeshBasicMaterial({ map: A.tex, side: T.DoubleSide }),
  };
  mats.light = mats.solid; const own = [];
  // Moving or repeated pieces: bags, treads, leaves of the gates.
  const small = (draw, n, name) => {
    const k = kit(); draw(k); const g = { pos: [], col: [], idx: [] };
    for (const l of k.tiles.values()) { const o = g.pos.length / 3; g.pos.push(...l.pos); g.col.push(...l.col); for (const i of l.idx) g.idx.push(i + o); }
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(g.pos, 3)); b.setAttribute('color', new T.Float32BufferAttribute(g.col, 3)); b.setIndex(g.idx); own.push(b);
    const m = new T.InstancedMesh(b, mats.solid, max(1, n)); if (name === 'hub-leaves') { m.material = mats.leaf; m.renderOrder = 4; } m.name = name; m.count = n; m.frustumCulled = false; group.add(m); return m;
  };
  const O = { to: (s, q) => [s, -q] }, M = new T.Matrix4(), tint = new T.Color();
  const put = (m, i, f, s, q, y, turn = 0, scale = 1) => { const [d, k] = f.to(s, q); M.makeRotationY(-(f.turn || 0) + turn); if (scale !== 1) M.scale({ x: scale, y: scale, z: scale }); M.setPosition(d, y, k); m.setMatrixAt(i, M); };
  // Suitcases on the belts, the last one the player's own, and those that walkers pull, their handles out.
  const hull = out => k => { const g = piece('suitcase', { tone: -1, out })[1][0], c = g.col, l = k.layer('solid', 0, 0); l.pos.push(...g.pos); for (let i = 0; i < c.length; i++) if (i % 4 < 3) l.col.push((c[i] / 255) ** 2); l.idx.push(...g.idx); }, cases = small(hull(false), bags.length + 1, 'hub-bags'), rolls = small(hull(true), 9, 'hub-rolls');
  const shades = [0x24476b, 0x8c2f39, 0x2d2f33, 0xb8bcc0, 0x3f6b4f, 0xc58a2e]; bags.forEach((b, i) => cases.setColorAt(i, tint.set(shades[b.tint % 6]))); cases.setColorAt(bags.length, tint.set(0xe0742c)); for (let i = 0; i < 9; i++) rolls.setColorAt(i, tint.set(shades[i % 6]));
  /** A walker's suitcase: i from 0, at (d, k) on the floor y, turned by yaw; without a place it is put away. */
  const pull = (i, d, k, y, yaw) => { if (d == null) M.makeScale(0, 0, 0); else { M.makeRotationY(yaw); M.setPosition(d, y, k); } rolls.setMatrixAt(i, M); rolls.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < 9; i++) pull(i);
  const steps = small(k => { k.box(O, 0, 0, .98, .4, 0, .06, 0x6d7479); k.box(O, 0, -.19, .98, .03, .055, .008, 0xf0c63c); }, treads.length, 'hub-treads');
  const leaves = small(k => { k.box(O, .3, 0, .58, .05, .15, .85, 0x9fe3ff); }, checks.length * (plan.passports ? 6 : 4), 'hub-leaves');
  const trays = small(k => { k.box(O, 0, 0, .62, .46, 0, .05, 0x5b7f95); for (const s of [-.3, .3]) k.box(O, s, 0, .03, .46, .05, .08, 0x86aabd); for (const q of [-.22, .22]) k.box(O, 0, q, .62, .03, .05, .08, 0x86aabd); k.box(O, 0, 0, .42, .3, .05, .16, 0x3a4148); }, checks.length * 2, 'hub-trays');
  const arrows = small(k => { for (const s of [-1, 1]) k.quad([0, .02, -.42], [s * .42, .02, .1], [s * .42, .02, .36], [0, .02, -.14], 0x35d0ff); }, 16, 'hub-arrows'); arrows.count = 0;

  // Boarding bridges: a plain one at every gate, painted into the same mesh, and the one that can be walked through, moved to the gate in use.
  const spans = plan.gates.map((g, i) => {
    const k = kit(); tunnel(k, false); const out = { name: 'solid', gate: i, up: true, pos: [], col: [], idx: [] }, { cos: c, sin: n } = { cos: cos(g.f.turn || 0), sin: sin(g.f.turn || 0) }, [d, z] = g.f.to(0, 0);
    for (const l of k.tiles.values()) { const o = out.pos.length / 3; for (let j = 0; j < l.pos.length; j += 3) out.pos.push(d + l.pos[j] * c - l.pos[j + 2] * n, l.pos[j + 1], z + l.pos[j] * n + l.pos[j + 2] * c); out.col.push(...l.col); for (const j of l.idx) out.idx.push(j + o); }
    return out;
  });
  const walkIn = new T.Group(); walkIn.name = 'hub-bridge'; walkIn.matrixAutoUpdate = false; walkIn.visible = false;
  /** Layers drawn with the plain material, put together. */
  const join = k => { const all = [...k.tiles.values()], [first, ...rest] = all.filter(l => l.name !== 'glass' && l.name !== 'sign'); for (const l of rest) { const o = first.pos.length / 3; first.pos.push(...l.pos); first.col.push(...l.col); for (const i of l.idx) first.idx.push(i + o); } return all.filter(l => !rest.includes(l)); };
  const pieces = draw => { const k = kit(), made = []; draw(k); for (const l of join(k)) { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(l.pos, 3)); if (l.name === 'sign') b.setAttribute('uv', new T.Float32BufferAttribute(l.uv, 2)); else b.setAttribute('color', new T.Float32BufferAttribute(l.col, 3)); b.setIndex(l.idx); own.push(b); const m = new T.Mesh(b, l.name === 'glass' ? mats.glass : l.name === 'sign' ? mats.sign : mats.solid); m.frustumCulled = false; if (l.name === 'glass') m.renderOrder = 3; made.push(m); } return made; };
  for (const m of pieces(k => tunnel(k, true, say))) { m.matrixAutoUpdate = false; walkIn.add(m); }
  const sleeve = new T.Group(); for (const m of pieces(cab)) { m.matrixAutoUpdate = false; sleeve.add(m); } walkIn.add(sleeve); root.add(walkIn);

  // Boards with changing words.
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 768; const ctx = canvas.getContext('2d'), tex = new T.CanvasTexture(canvas); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; ctx.scale?.(.75, .75);
  const bp = [], bu = [], bi = [], face = (f, s, tt, out, y, w, h, u0, v0, u1, v1) => { const n = bp.length / 3; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const p = f.to(s + a * out * w / 2, tt); bp.push(p[0], y + b * h, p[1]); bu.push(a < 0 ? u0 : u1, b ? v1 : v0); } bi.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const [f, s, tt, out, y, w] of boards) face(f, s, tt, out, y + .06, w, 2.08, 0, 1 - 640 / 1024, 1, 1);
  // The desks of an island share one strip: which flights it takes now.
  const order = plan.counters.map(c => c.letter); for (const [f, s, tt, y, letter] of screens) { const i = order.indexOf(letter), r = 640 + (i >> 2) * 96, c = (i & 3) * 256; face(f, s, tt, 1, y, 2.8, .58, c / 1024, 1 - (r + 94) / 1024, (c + 254) / 1024, 1 - (r + 2) / 1024); }
  const panels = { name: 'board', pos: bp, uv: bu, idx: bi, up: null };
  // Two meshes in all: what is solid and what is seen through. A vertex is kept small: its colour as
  // square roots in 8 bits with the picture to use as the fourth number, and its place on the picture in 16 bits.
  // The buffers hold only the tiles in view, and small things only when they are near: a whole terminal would be 14 MB.
  const floors = tiles(T, plan.wood ? planks : (x, n) => speckle(x, n, plan.marble ? '#b8b0a0' : '#aeb1b2'), 384), ceils = tiles(T, plan.wood ? slats('#c9ab7c', 12) : plan.marble ? coffer : slats('#cdd0d1', 8), 256);
  const KIND = { floor: 1, ceil: 2, sign: 3, board: 4, wall: 5, shine: 1 }, RANGE = { fine: 70, sign: 230, shine: 110 }, FAR = { suitcase: 36, column: 170, truss: 130, head: 170, totem: 120, desk: 110, drop: 110, info: 110, tree: 110, carousel: 110, lane: 90 }, DETAIL = 9000, layers = [];
  // What a polished face mirrors, by the direction r in which the eye is thrown back: floor below, bright ceiling with lines of lamps above.
  const mirror = 'float hall(vec3 r) { vec2 q = r.xz / max(r.y, .12); float lamps = smoothstep(.82, .98, cos(q.x * 1.7)) * smoothstep(-.2, .5, cos(q.y * .8)) * smoothstep(.1, .3, r.y); return mix(.3, .74, smoothstep(-.35, .3, r.y)) + .4 * lamps; }';
  const picked = (options, map, others) => {
    const clear = !others.length;
    const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, map, ...options });
    m.onBeforeCompile = shader => {
      others.forEach((t, i) => { shader.uniforms['more' + i] = { value: t }; });
      let v = shader.vertexShader.replace(MAIN, 'varying float vKind; varying vec3 vEye;\nvoid main() { vKind = floor(color.a * 255. + .5);').replace('#include <project_vertex>', '#include <project_vertex>\nvEye = mvPosition.xyz;')
        .replace('#include <uv_vertex>', clear ? 'vMapUv = uv;' : 'vMapUv = vKind < 2.5 || vKind > 4.5 ? uv * 128. : uv;');
      // The mirror image of a lamp or a window hangs under the floor (red: how far, in 20 m); each corner is drawn where the line from the eye to it goes through the floor.
      v = clear ? v.replace('#include <color_vertex>', 'vColor = vKind < .5 ? vec4(color.rgb * color.rgb, .2) : vec4(0., 0., 0., .5);').replace('#include <begin_vertex>', `#include <begin_vertex>
        if (vKind > .5 && vKind < 1.5) { vec3 eye = transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz); float ground = position.y + color.r * 20., t = eye.y > ground + .1 ? (eye.y - ground) / (eye.y - position.y) : 0.; transformed = mix(eye, position, t); transformed.y = ground + .009;
          float up = normalize(eye - transformed).y; vColor = vec4(color.g > .5 ? vec3(.72, .86, 1.) : vec3(1., .985, .95), t > 0. ? color.b * (.16 + .8 * pow(1. - up, 2.5)) : 0.); }`)
        : v.replace('#include <color_vertex>', 'vColor = vec4(color.rgb * color.rgb, 1.);');
      shader.vertexShader = v;
      const eye = 'vec3 e = normalize(vEye), n = normalize(cross(dFdx(vEye), dFdy(vEye))); if (dot(n, e) > 0.) n = -n; float rim = 1. + dot(n, e);';
      shader.fragmentShader = shader.fragmentShader.replace(MAIN, others.map((t, i) => `uniform sampler2D more${i};`).join(' ') + ' varying float vKind; varying vec3 vEye;\n' + mirror + '\nvoid main() {')
        .replace('#include <map_fragment>', clear ? `if (vKind < .5) { ${eye} diffuseColor.a = .1 + .5 * rim * rim * rim; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, .95), rim); } else { vec2 q = abs(vMapUv * 2. - 1.); diffuseColor.a *= (1. - smoothstep(.25, 1., q.x)) * (1. - smoothstep(.25, 1., q.y)); }`
          : `vec2 gx = dFdx(vMapUv), gy = dFdy(vMapUv); ${eye}
        if (vKind > .5 && vKind < 1.5) { diffuseColor *= textureGrad(map, vMapUv, gx, gy); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.7), ${(look.shine * .5).toFixed(2)} * rim * rim * rim * rim); }` + others.map((t, i) => ` else if (vKind > .5 && vKind < ${i + 2}.5) diffuseColor *= textureGrad(more${i}, vMapUv, gx, gy);`).join('') + `
        else if (vKind > 4.5 && vKind < 5.5) { vec2 u = vMapUv * vec2(1., .5), w = max(abs(gx) + abs(gy), vec2(.0001)) * vec2(1., .5), q = abs(fract(u) - .5), l = smoothstep(.5 - .006 - w, vec2(.5) - .003, q); diffuseColor.rgb *= 1. - .2 * max(l.x, l.y) * (1. - smoothstep(.1, .5, max(w.x, w.y))); }
        else if (vKind > 5.5) { vec3 r = (vec4(reflect(e, n), 0.) * viewMatrix).xyz; float h = hall(r); diffuseColor.rgb = vKind < 6.5 ? diffuseColor.rgb * (.3 + 1.05 * h) : mix(diffuseColor.rgb, vec3(h * h), .035 + .4 * rim * rim * rim); }`);
    };
    m.customProgramCacheKey = () => 'hub' + others.length + look.shine; return m;
  };
  mats.all = picked({}, floors, [ceils, A.tex, tex]); mats.clear = picked({ transparent: true, depthWrite: false }, floors, []);
  let count = 0; const every = [...K.tiles.values(), panels, ...spans], through = g => g.name === 'glass' || g.name === 'shine';
  for (const clear of [false, true]) {
    const list = every.filter(g => through(g) === clear).sort((p, q) => (p.name === 'glass') - (q.name === 'glass'));
    for (const g of list) {
      const n = g.pos.length / 3, kind = KIND[g.name] || 0, tiled = kind && !clear && (kind < 3 || kind === 5), per = !tiled ? 1 : kind === 5 ? 1.2 : g.name === 'ceil' && plan.marble ? 4 : 4.8, white = g.name === 'sign' || g.name === 'shine' || g.name === 'board', uv = new Int16Array(n * 2), col = new Uint8Array(n * 4).fill(255);
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i < n; i++) {
        const x = g.pos[i * 3], z = g.pos[i * 3 + 2]; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); col[i * 4 + 3] = kind;
        if (g.name === 'shine') for (let j = 0; j < 3; j++) col[i * 4 + j] = round(g.col[i * 3 + j] * 255); else if (!white) for (let j = 0; j < 3; j++) col[i * 4 + j] = round(Math.sqrt(min(1, g.col[i * 3 + j])) * 255);
        // A picture that repeats may start at any whole tile: each face of four corners starts near nought.
        if (kind) for (let j = 0; j < 2; j++) { const q = i & ~3, from = tiled ? round((g.uv[q * 2 + j] + g.uv[q * 2 + 4 + j]) / 2 / per) : 0; uv[i * 2 + j] = round((g.uv[i * 2 + j] / per - from) / (tiled ? 128 : 1) * 32767); }
      }
      g.d = (x0 + x1) / 2; g.k = (z0 + z1) / 2; g.r = hypot(x1 - x0, z1 - z0) / 2; g.pos = Float32Array.from(g.pos); g.idx = Uint32Array.from(g.idx); g.uv = uv; g.col = col; count += g.idx.length / 3;
    }
    const mesh = new T.Mesh(new T.BufferGeometry(), clear ? mats.clear : mats.all); mesh.name = clear ? 'hub-clear' : 'hub-solid'; mesh.matrixAutoUpdate = mesh.frustumCulled = mesh.visible = false; if (clear) mesh.renderOrder = 3; group.add(mesh); layers.push({ tiles: list, mesh, verts: 0, faces: 0 });
  }
  /** Buffers of a mesh with room for so many corners and index numbers. They grow when a view needs more. */
  function room(l, verts, faces) {
    l.mesh.geometry.dispose(); l.verts = ceil(verts * 1.1); l.faces = ceil(faces * 1.1);
    const b = l.mesh.geometry = new T.BufferGeometry(), a = l.all = [new T.BufferAttribute(new Float32Array(l.verts * 3), 3), new T.BufferAttribute(new Uint8Array(l.verts * 4), 4, true), new T.BufferAttribute(new Int16Array(l.verts * 2), 2, true), new T.BufferAttribute(new Uint32Array(l.faces), 1)];
    for (const q of a) q.setUsage(T.DynamicDrawUsage); b.setAttribute('position', a[0]); b.setAttribute('color', a[1]); b.setAttribute('uv', a[2]); b.setIndex(a[3]);
  }
  let skip = -1;
  /** The gate whose plain bridge is left out, because the one to walk through stands there. */
  const without = i => { if (skip !== i) { skip = i; seen.d = 1e9; } };
  const seen = { d: 1e9, k: 0, y: 0, a: 0, wide: 0 };
  /** Fill the buffers for somebody at (d, k, y) looking along the angle a (radians, atan2(d, k)) with half the picture `wide`. */
  function aim(d, k, y, a, wide) {
    const turn = abs(Math.atan2(sin(a - seen.a), cos(a - seen.a))); if (hypot(d - seen.d, k - seen.k) < 6 && turn < .2 && abs(y - seen.y) < 1 && abs(wide - seen.wide) < .05) return false;
    Object.assign(seen, { d, k, y, a, wide }); const low = y < 3, x = sin(a), z = cos(a), limit = wide + .34;
    // The pieces near by: the nearest in full detail while the allowance lasts, others standard, far ones plain.
    const near = []; for (const o of stands) { const e = o.d - d, f = o.k - k, r = hypot(e, f), b = o.p.r; if (r > (FAR[o.p.name] || 72) + b || abs(o.y - y) > 9 && r > 40 || abs(o.y - y) > 2.5 && r > 90) continue; if (r > b + 9 && Math.acos(max(-1, min(1, (e * x + f * z) / r))) > limit + Math.asin(min(1, b / r))) continue; o.r = r; near.push(o); }
    near.sort((p, q) => p.r - q.r); let left = DETAIL; for (const o of near) { const n = o.p[2][0].idx.length / 3; o.level = o.r - o.p.r < 11 && left > n ? 2 : o.r < 19 ? 1 : 0; if (o.level > 1) left -= n; }
    for (const [which, l] of layers.entries()) {
      let n = 0, m = 0; for (const o of near) { const g = o.p[o.level][which]; n += g.pos.length / 3; m += g.idx.length; } const list = l.tiles.filter(g => {
        if (g.gate === skip) return false; const e = g.d - d, f = g.k - k, r = hypot(e, f); if (r > (RANGE[g.name] || 420) + g.r) return false;
        if (g.up === low && r > 50 + g.r) return false;
        if (r > g.r + 14 && Math.acos(max(-1, min(1, (e * x + f * z) / r))) > limit + Math.asin(min(1, g.r / r))) return false;
        n += g.pos.length / 3; m += g.idx.length; return true;
      });
      l.mesh.visible = m > 0; if (!m) continue; if (n > l.verts || m > l.faces) room(l, n, m);
      const [pos, col, uv, idx] = l.all; n = m = 0;
      for (const g of list) { pos.array.set(g.pos, n * 3); col.array.set(g.col, n * 4); uv.array.set(g.uv, n * 2); for (let i = 0; i < g.idx.length; i++) idx.array[m + i] = g.idx[i] + n; n += g.pos.length / 3; m += g.idx.length; }
      for (const o of near) {
        const g = o.p[o.level][which], p = g.pos, a = pos.array, N = p.length; if (!N) continue; let j = n * 3;
        for (let i = 0; i < N; i += 3, j += 3) { const s = p[i], t = p[i + 2]; a[j] = o.d + s * o.c + t * o.n; a[j + 1] = p[i + 1] + o.y; a[j + 2] = o.k + s * o.n - t * o.c; }
        col.array.set(g.col, n * 4); uv.array.set(g.uv, n * 2); for (let i = 0; i < g.idx.length; i++) idx.array[m + i] = g.idx[i] + n; n += N / 3; m += g.idx.length;
      }
      for (const [q, w] of [[pos, n * 3], [col, n * 4], [uv, n * 2], [idx, m]]) { q.clearUpdateRanges?.(); q.addUpdateRange?.(0, w); q.needsUpdate = true; }
      l.mesh.geometry.setDrawRange(0, m);
    }
    return true;
  }
  let shown = '';
  /** rows: next departures. taking(letter) lists the flights that a counter takes. */
  function flights(rows, taking) {
    const en = document.documentElement?.lang === 'en', key = en + rows.map(r => r.number + r.gate + r.note).join(); if (key === shown) return; shown = key;
    const put = (s, x, y, size, c, w) => { ctx.font = `bold ${size}px "Pretendard Variable",system-ui,sans-serif`; ctx.fillStyle = c; ctx.fillText(s, x, y, w); };
    ctx.fillStyle = '#0b0d10'; ctx.fillRect(0, 0, 1024, 1024); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#17324a'; ctx.fillRect(0, 0, 1024, 66);
    [['시각', 'Time', 22], ['행선지', 'To', 150], ['편명', 'Flight', 470], ['카운터', 'Counter', 640], ['탑승구', 'Gate', 756], ['상태', 'Remarks', 860]].forEach(([k, e, x]) => { put(k, x, 23, 25, '#ffffff', 110); put(e, x, 50, 18, '#9fc4de', 110); });
    rows.slice(0, 9).forEach((r, i) => { const y = 98 + i * 63; ctx.fillStyle = i % 2 ? '#0f1418' : '#161d23'; ctx.fillRect(0, y - 31, 1024, 62); put(r.time, 22, y, 34, '#ffe27a', 116); put(en ? r.dest.en : r.dest.name, 150, y - (en ? 0 : 9), en ? 32 : 31, '#ffffff', 308); if (!en) put(r.dest.en, 150, y + 18, 17, '#a9bccb', 308); put(r.number, 470, y, 30, '#cfe3f2', 160); put(r.letter, 664, y, 34, '#ffd23c', 60); put(String(r.gate), 768, y, 34, '#ffd23c', 80); put(r.note, 860, y, 25, r.tone, 156); });
    order.forEach((l, i) => { const x = (i & 3) * 256, y = 640 + (i >> 2) * 96, list = taking(l); ctx.fillStyle = '#0e4f74'; ctx.fillRect(x, y, 254, 94); ctx.fillStyle = '#0a2c42'; ctx.fillRect(x, y, 54, 94); put(l, x + 13, y + 48, 42, look.letter, 40); if (!list.length) put(en ? 'Check-in' : '체크인  Check-in', x + 66, y + 48, 26, '#ffffff', 180); list.slice(0, 2).forEach((r, j) => { put(r.number, x + 64, y + 27 + j * 42, 22, '#ffffff', 74); put(en ? r.dest.en : r.dest.name, x + 142, y + 27 + j * 42, 22, '#bfe6ff', 106); }); });
    tex.needsUpdate = true;
  }

  const S = { bag: null, open: new Map(), t: 0 };
  /** Bags go round, treads climb, trays roll, leaves swing. */
  // A tread or a tray keeps its direction and runs along a straight line: only the place in its matrix changes.
  const line = (m, i, f, s, y) => { const a = f.to(s, 0), b = f.to(s, 1); put(m, i, f, s, 0, y); return { d: a[0], k: a[1], dd: b[0] - a[0], dk: b[1] - a[1], y }; };
  const lines = treads.map(([f, s, q, e, side], i) => ({ ...line(steps, i, f, s, e.y - .02), q, run: e.run, rise: e.rise / e.run, way: (e.name === 'arrivals' ? side < 0 : side > 0) ? 1 : -1 }));
  const slides = checks.flatMap((c, i) => [0, 1].map(j => line(trays, i * 2 + j, c.f, c.bay, UPPER + .77)));
  function step(dt) {
    S.t += dt;
    const go = u => { const w = (u % 1) * 29.2; if (w < 11) return [1.15, w - 5.5, 0]; if (w < 14.6) { const a = (w - 11) / 3.6 * PI; return [cos(a) * 1.15, 5.5 + sin(a) * .75, a]; } if (w < 25.6) return [-1.15, 5.5 - (w - 14.6), PI]; const a = (w - 25.6) / 3.6 * PI + PI; return [cos(a) * 1.15, -5.5 + sin(a) * .75, a]; };
    // Pieces out of view stand still (hub-scene.js hides them); only the times of doors and trays go on.
    if (cases.visible) bags.forEach((b, i) => { const [s, q, a] = go(b.phase + S.t * .018); put(cases, i, b.f, s, q, GROUND + .37, a + PI / 2); });
    if (S.bag) { const b = S.bag; if (b.on === 'loop') { const [s, q, a] = go(.55 + b.t * .018); b.at = b.f.to(s, q); put(cases, bags.length, b.f, s, q, GROUND + .37, a + PI / 2, 1.05); } else { M.makeRotationY(b.yaw || 0); M.setPosition(b.d, b.y, b.k); cases.setMatrixAt(bags.length, M); } b.t = (b.t || 0) + dt; } else { M.makeScale(0, 0, 0); cases.setMatrixAt(bags.length, M); }
    if (cases.visible) cases.instanceMatrix.needsUpdate = true;
    if (steps.visible) {
      const a = steps.instanceMatrix.array;
      for (let i = 0; i < lines.length; i++) { const l = lines[i], u = ((l.q + l.way * S.t * .5) % l.run + l.run) % l.run, n = i * 16 + 12; a[n] = l.d + l.dd * u; a[n + 1] = l.y + l.rise * u; a[n + 2] = l.k + l.dk * u; }
      steps.instanceMatrix.needsUpdate = true;
    }
    let n = 0, moved = false; checks.forEach((c, i) => {
      for (const [stage, q, w] of [['pass', 1.6, .64], ['scan', 12.7, .58], ...(plan.passports ? [['exit', 28.6, .5]] : [])]) { const key = stage + i, want = S.open.get(key) ? 1 : 0, was = c[stage + 'V'], v = c[stage + 'V'] = (c[stage + 'V'] || 0) + max(-dt * 3, min(dt * 3, want - (c[stage + 'V'] || 0))); if (v !== was) { moved = true; for (const side of [-1, 1]) put(leaves, n + (side > 0), c.f, c.s + side * w, q, UPPER, (side > 0 ? PI : 0) + side * v * 1.45); } n += 2; }
      for (let j = 0; j < 2; j++) { const u = c.go && !j ? min(1, c.go += dt / 3.2) : ((S.t * .05 + i * .37 + j * .5) % 1); if (trays.visible) { const l = slides[i * 2 + j], a = trays.instanceMatrix.array, m = (i * 2 + j) * 16 + 12; a[m] = l.d + l.dd * (9.4 + u * 10.2); a[m + 2] = l.k + l.dk * (9.4 + u * 10.2); } }
    }); if (moved) leaves.instanceMatrix.needsUpdate = true; if (trays.visible) trays.instanceMatrix.needsUpdate = true;
  }
  function trail(points) { arrows.count = min(16, points.length); points.slice(0, 16).forEach(([d, y, k, yaw], i) => { M.makeRotationY(yaw); M.setPosition(d, y, k); arrows.setMatrixAt(i, M); }); arrows.instanceMatrix.needsUpdate = true; }
  step(0);
  root.add(group);
  return { group, walkIn, aim, parts: { cases, steps, leaves, trays, arrows }, sleeve, without, put, pull, K, plan, spots, scales, checks, people, loops, S, step, flights, trail, triangles: count, signs: A,
    dispose() { for (const l of layers) l.mesh.geometry.dispose(); group.removeFromParent(); walkIn.removeFromParent(); for (const g of own) g.dispose(); for (const m of new Set(Object.values(mats))) { m.map?.dispose(); m.dispose(); } for (const t of [ceils, tex]) t.dispose(); group.traverse(o => o.isInstancedMesh && o.dispose()); for (const g of plan.gates) delete g.f; plan.zones.splice(0, plan.zones.length, ...plan.zones.filter(z => !z.door)); } };
}
