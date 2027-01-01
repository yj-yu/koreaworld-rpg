// Hongdae: the playground (홍익문화공원, 홍대놀이터) with its painted wall, climbing tower, craft stalls and busking spot, the lot of a club and
//   arcade machines on 와우산로21길, and the painted wall of the mural street 와우산로22길. The university gate, the Red Road and all houses are other modules.
// Facts: park outline and streets from OpenStreetMap (ways 299780629, 168229932, 172115415). Cream wooden kiosks along the street side, painted walls behind a
//   climbing tower with white pointed roofs on a grey blue rubber ground: photographs of Hongdae Playground on Wikimedia Commons (2008 to 2010). A Saturday
//   market of hand-made things has been held in the park since the early 2000s, 13:00 to 18:00, March to November (Seoul city news).
// Estimates (추정): where each thing stands, all sizes and colours, the winter market, two stalls open on other days, prices, every name, picture and tune, club and
//   queue. The club, the pictures and the makers are invented. The climbing tower is shown although later works in the park may have changed it.
// Drawing: one still mesh and one that glows after dark. Dolls, claw, coins and phone lamps are small meshes of their own while they are used.
import { shapes, sheet, underside } from './shapes.js';
import { SW, SH, C, uv, swatch, paint, wallCanvas } from './hongdae-play-art.js';
import { nextTurn } from '../lib/build-turn.js';
import { inTurns } from '../lib/paint-turns.js';
import { createBand } from './hongdae-play-music.js';
import { createBusk } from './hongdae-play-busk.js';
import { createCrowd } from './hongdae-play-kit.js';
import { createClaw, createBooth, createSpray, createDance, createDoll, dollShape, DOLL, BOX } from './hongdae-play-games.js';
import { loadPerson, releaseCitizen } from '../npc/citizen-double.js';
import { speak, bubble } from '../street/encounters.js';
const { sin, cos, PI, min, max, hypot, atan2, random, abs } = Math, W2 = PI / 2;
const wait = () => new Promise(r => nextTurn(r)); // one part in a frame: timers put four of them, 40 ms, into the same one

const SPOT = { x: -4839, z: 1575.5, yaw: -W2 }, WALL = { x: -4833.58, z0: 1570.9, z1: 1580.5 }, RING = { x: -4811.5, z: 1595.4, yaw: -W2 }, TOWER = { x: -4851.2, z: 1577.9 };
const MACHINES = [-4890.3, -4889.25, -4888.2].map(x => ({ x, z: 1587.95 })), BOOTH = { x: -4884.6, z: 1588.15 }, CLUB = { x: -4885.4, z: 1592.95 };
// painted wall of the mural street: [x, z] to [x, z], its face looks west to the road
const MURALS = [[-4742.5, 1661.5, -4742, 1673.8], [-4740.9, 1681.6, -4740.7, 1688.4], [-4738.9, 1702.6, -4738.6, 1731]];

// outline of the park, [x, z] in metres
const PARK = [[-4863, 1574], [-4863, 1589], [-4842, 1598], [-4830, 1603], [-4819, 1604], [-4807, 1585], [-4785, 1553], [-4811, 1556]];
const inPark = (x, z) => { let c = false; for (let i = 0, j = PARK.length - 1; i < PARK.length; j = i++) { const [a, b] = PARK[i], [d, e] = PARK[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };

export function playgroundSlide(K, ty, busy) {
  let slide = null;
  const prompt = {
    x: TOWER.x - .75, z: TOWER.z - 2.1, r: 1.5, icon: '🛝', label: '미끄럼틀 타기',
    ok: () => !busy() && K.onFoot(),
    run() {
      const at = { x: TOWER.x - .9, y: ty + 1.25, z: TOWER.z, yaw: -W2 };
      const hold = K.hold(at, { seat: .16, onStop: () => { slide = null; } });
      if (!hold.on) return;
      slide = { t: -.9, at, hold };
      K.cue('note', .2);
    },
  };
  return {
    prompt, get playing() { return !!slide; },
    stop() { slide?.hold.stop(); },
    tick(dt) {
      const s = slide;
      if (!s) return;
      if (!s.hold.on) { s.hold.stop(); return; }
      s.t += dt;
      const u = max(0, min(1, s.t / 1.15)), e = u * u * .75 + u * .25;
      s.at.x = TOWER.x - 1.3 - e * 2.15;
      s.at.y = ty + 1.25 - 1.12 * min(1, e / .82) + .06 * sin(e * PI) - .02;
      if (s.t > 0 && !s.y) { s.y = 1; K.cue('descend', .12); }
      if (s.t <= 1.5) return;
      s.hold.stop();
      const x = TOWER.x - 3.95;
      K.g.st.pos.set(x, K.ground(x, TOWER.z), TOWER.z);
      K.reward('slide', 20, { fx: 'fun' });
    },
  };
}

export async function create(K0) {
  // night as the lamps of the city see it: the chosen sky or the late hours of the clock
  const K = Object.create(K0, { dark: { value: () => max({ night: 1, sunset: .45 }[K0.g.env?.tod] || 0, K0.dark()) } });
  const { THREE, g } = K, st = g.st, k = K.low ? .5 : 1, gy = (x, z) => K.ground(x, z);
  // ---- pictures
  const map = sheet(THREE, SW * k, SH * k, () => {}), pen = map.image.getContext('2d'); pen.setTransform(k, 0, 0, k, 0, 0); await inTurns(paint(pen), { stop: () => K.closed }); if (K.closed) { map.dispose(); return null; }
  pen.setTransform(1, 0, 0, 1, 0, 0); pen.fillStyle = '#fff'; pen.fillRect(0, SH * k - 6, 6, 6); map.needsUpdate = true;
  // what the lamps catch after dark: the pictures alone, not the plain solids, whose corner of the sheet stays black
  const lit = document.createElement('canvas'), LK = K.low ? .25 : .5; lit.width = SW * LK; lit.height = SH * LK; const lp = lit.getContext('2d'), litMap = new THREE.CanvasTexture(lit); litMap.colorSpace = THREE.SRGBColorSpace; const relight = () => { lp.drawImage(map.image, 0, 0, lit.width, lit.height); lp.fillStyle = '#000'; lp.fillRect(0, lit.height - 5, 5, 5); litMap.needsUpdate = true; }; relight();
  const bake = () => { pen.drawImage(wallCanvas(), C.tag[0] * k, C.tag[1] * k, C.tag[2] * k, C.tag[3] * k); map.needsUpdate = true; relight(); };

  const S = Object.assign(shapes(THREE), { unseen: underside }), L = shapes(THREE), solids = [], pend = [], ranges = [];
  const both = (x, y, z, yaw) => { S.move(x, y, z, yaw); L.move(x, y, z, yaw); };
  const boxAt = (x, z, w, d, yaw, y0, y1) => { const c = cos(yaw), s = sin(yaw), p = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [x + c * a + s * b, z - s * a + c * b]), X = p.map(q => q[0]), Z = p.map(q => q[1]); solids.push({ pts: new Float32Array(p.flat()), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top: y1, bottom: y0 }); };
  const low = (x, z, w, d, yaw) => { const c = cos(yaw), s = sin(yaw); let m = 1e9; for (const [a, b] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0]]) m = min(m, gy(x + c * a + s * b, z - s * a + c * b)); return m; };
  /** box whose four sides carry a picture */
  const wrap = (x, y, z, w, h, d, cell, col = '#ffffff', top = '#b9b2a4') => { const u = Array.isArray(cell[0]) ? cell : [cell, cell]; S.face(x, y, z + d / 2, w, h, 0, u[0], col).face(x, y, z - d / 2, w, h, PI, u[0], col); S.face(x + w / 2, y, z, d, h, W2, u[1], col).face(x - w / 2, y, z, d, h, -W2, u[1], col); S.quad([x - w / 2, y + h, z + d / 2], [x + w / 2, y + h, z + d / 2], [x + w / 2, y + h, z - d / 2], [x - w / 2, y + h, z - d / 2], top); };
  const free = (x, z, r) => !K.coll()?.hits?.({ x, z }, r) && K.coll()?.kindAt?.(x, z, true) !== 1;

  // the dancers take the flattest free round of the upper park
  { let best = 1e9, t0 = performance.now(); for (let x = -4822; x <= -4794; x += 1.5) { if (performance.now() - t0 > 3) { await wait(); t0 = performance.now(); } for (let z = 1562; z <= 1600; z += 1.5) { let lo = 1e9, hi = -1e9, ok = 1; for (const R of [0, 1.2, 2.5, 3.6]) for (let i = 0; i < (R ? 10 : 1) && ok; i++) { const X = x + sin(i * .6283) * R, Z = z + cos(i * .6283) * R; if (!inPark(X, Z) || !free(X, Z, .35)) ok = 0; else { const y = gy(X, Z); lo = min(lo, y); hi = max(hi, y); } } if (!ok) continue; const v = (hi - lo) * 10 + hypot(x + 4808, z - 1578) * .15; if (v < best) { best = v; RING.x = x; RING.z = z; RING.rise = hi - lo; } } } }

  await wait();
  // ---- the painted wall behind the busking spot. It holds back the mound, so its foot goes deep
  const spotY = gy(SPOT.x, SPOT.z), wl = WALL.z1 - WALL.z0, wz = (WALL.z0 + WALL.z1) / 2, wallY = gy(WALL.x - .5, 1573.2), top = wallY + 2.75;
  S.move(WALL.x, 0, wz, -W2); S.box(0, wallY - .6, -.17, wl, 3.35, .32, '#a9a49a'); S.box(0, top, -.17, wl + .12, .09, .44, '#8d897f'); for (const x of [-wl / 2 + .02, wl / 2 - .02]) S.box(x, wallY - .6, -.17, .3, 3.45, .42, '#9a958b');
  const TAG = { x: WALL.x - .004, y: wallY + .42, z: WALL.z0 + 2.42, yaw: -W2, w: 4, h: 2 }; S.at(); S.face(TAG.x, TAG.y, TAG.z, TAG.w, TAG.h, -W2, uv(C.tag)); S.face(WALL.x - .006, wallY + 2.45, TAG.z, 1.15, .28, -W2, uv(C.free)); S.box(WALL.x + .17, top - .3, 1577.95, .32, .95, 5.1, '#a9a49a').box(WALL.x + .17, top + .65, 1577.95, .44, .09, 5.16, '#8d897f'); S.face(WALL.x - .004, top + .6 - 2.15, 1577.95, 4.3, 2.15, -W2, uv(C.m[0]));
  boxAt(WALL.x + .17, wz, wl, .4, W2, wallY - 1, top + .1); await wait();

  // ---- low seats with tile pictures, two arcs behind the listeners
  const tile = f => { const u = uv(C.tile), v = u[1] + (u[3] - u[1]) * .2; return f ? [u[2], v, u[0], u[3]] : [u[0], v, u[2], u[3]]; }, SEATS = []; for (const [a0, a1] of [[-1.02, -.34], [.3, .98]]) { const n = 5, R = 7.1; for (let i = 0; i < n; i++) { const a = SPOT.yaw + a0 + (a1 - a0) * (i + .5) / n, x = SPOT.x + sin(a) * R, z = SPOT.z + cos(a) * R, w = R * (a1 - a0) / n + .03; if (!free(x, z, .3)) continue; const y = gy(x, z); S.move(x, y, z, a + PI); wrap(0, -.25, 0, w, .66, .42, [tile(i & 1), uv(C.tile, 0, .2)]); S.box(0, .41, 0, w + .02, .05, .46, i & 1 ? '#8d6a49' : '#96714e'); boxAt(x, z, w, .42, a + PI, y - .3, y + .45); SEATS.push({ x, z, y, yaw: a + PI }); } }

  await wait();
  // ---- busking gear: a small amplifier, a stand, an open case, the notice, a mark on the paving
  S.move(SPOT.x, spotY, SPOT.z, SPOT.yaw); L.move(SPOT.x, spotY, SPOT.z, SPOT.yaw);
  { const dk = '#1f2024'; S.box(-1.15, .02, -.1, .5, .46, .28, '#2a2b30', .3).box(-1.12, .06, .045, .42, .33, .012, '#5c5e62', .3).box(-1.12, .41, .045, .42, .045, .014, '#c4ab74', .3); for (const a of [0, 2.09, 4.19]) S.bar([sin(a) * .04, .1, .72 + cos(a) * .04], [sin(a) * .26, .015, .72 + cos(a) * .26], .009, dk, 5); S.bar([0, .08, .72], [0, 1.32, .72], .011, dk).bar([0, 1.32, .72], [0, 1.45, .42], .009, dk).bar([0, 1.448, .44], [0, 1.475, .34], .021, '#3e4147', 8).ball(0, 1.478, .325, .027, '#8b8f94', 8);
    for (let i = 0; i < 9; i++) S.bar([-1 + i * .08, .025, .1 + sin(i) * .05], [-1 + i * .08 + .08, .025, .1 + sin(i + 1) * .05], .006, dk, 4); const cy = .8, cx = .95; S.box(cx, .012, cy, .42, .03, 1.05, '#7a2236'); for (const s of [-1, 1]) S.box(cx + s * .215, .01, cy, .025, .12, 1.09, dk).box(cx, .01, cy + s * .535, .42, .12, .025, dk); S.quad([cx + .235, .12, cy + .54], [cx + .235, .12, cy - .54], [cx + .42, .5, cy - .5], [cx + .42, .5, cy + .5], '#7a2236').quad([cx + .245, .12, cy - .54], [cx + .245, .12, cy + .54], [cx + .43, .5, cy + .5], [cx + .43, .5, cy - .5], dk);
    for (const [x, z, a] of [[.86, .6, .4], [1.03, .95, 1.2], [.92, 1.12, 2], [1.0, .52, 0]]) S.tube(x, .043, z, .02, .02, .005, a > 1 ? '#c9ced4' : '#d0ab54', 8);
    S.bar([-2.35, 0, -.4], [-2.35, 1.72, -.4], .022, '#4a4d50').box(-2.35, .62, -.375, .84, 1.1, .02, '#33443e').face(-2.35, .64, -.362, .8, 1.06, 0, uv(C.notice));
    for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI, b = (i + .72) / 28 * 2 * PI, p = (t, r) => { const x = SPOT.x + sin(t) * r, z = SPOT.z + cos(t) * r; return [x, gy(x, z) + .012, z]; }; S.at(); S.quad(p(a, 1.5), p(b, 1.5), p(b, 1.42), p(a, 1.42), i % 7 < 1 ? '#c9b24d' : '#cfcabd'); } }
  const caseAt = (() => { const c = cos(SPOT.yaw), s = sin(SPOT.yaw); return [SPOT.x + c * .95 + s * .8, spotY + .043, SPOT.z - s * .95 + c * .8]; })(); boxAt(caseAt[0], caseAt[2], .46, 1.1, SPOT.yaw, spotY, spotY + .13); { const c = cos(SPOT.yaw), s = sin(SPOT.yaw); boxAt(SPOT.x - c * 1.15 - s * .1, SPOT.z + s * 1.15 - c * .1, .5, .3, SPOT.yaw, spotY, spotY + .5); boxAt(SPOT.x - c * 2.35 - s * .4, SPOT.z + s * 2.35 - c * .4, .5, .1, SPOT.yaw, spotY, spotY + 1.7); }
  await wait();

  // ---- poles full of stickers with strings of bulbs from pole to wall
  const POLES = [[-4845.5, 1569.6], [-4843.2, 1581.6], [-4834.5, 1568.2]].filter(([x, z]) => free(x, z, .15)), tops = [];
  for (const [x, z] of POLES) { const y = gy(x, z); S.move(x, y, z, 0); const p = new THREE.CylinderGeometry(.055, .06, 2.2, 10, 1, true); S.geo(p, '#ffffff', new THREE.Matrix4().makeTranslation(0, 1.1, 0), uv(C.stick, .1, .4)); p.dispose(); S.tube(0, 2.2, 0, .045, .04, 1.9, '#6d7072', 8).tube(0, 0, 0, .1, .1, .06, '#5a5c5e', 10).ball(0, 4.12, 0, .055, '#6d7072', 6); boxAt(x, z, .14, .14, 0, y, y + 4); tops.push([x, y + 4.05, z]); }
  const ends = [[WALL.x + .1, top + .1, WALL.z0 + .3], [WALL.x + .1, top + .76, WALL.z1 - .4]], wires = []; if (tops[0]) wires.push([tops[0], ends[0]], [tops[0], ends[1]]); if (tops[1]) wires.push([tops[1], ends[1]], [tops[1], ends[0]]); if (tops[0] && tops[1]) wires.push([tops[0], tops[1]]);
  S.at(); L.at(); for (const [a, b] of wires) { const n = 11, at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .75 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < n; i++) { S.bar(at(i / n), at((i + 1) / n), .007, '#222326', 3); if (i) { const p = at(i / n); S.tube(p[0], p[1] - .05, p[2], .014, .014, .05, '#26272a', 4); const b = new THREE.SphereGeometry(.036, 6, 5); L.geo(b, '#ffffff', new THREE.Matrix4().makeTranslation(p[0], p[1] - .085, p[2]), swatch(2)); b.dispose(); } } }

  await wait();
  // ---- climbing tower with pointed roofs and a slide, on a rubber patch
  const ty = gy(TOWER.x, TOWER.z); { const n = 26, R = i => { const a = i / n * 2 * PI, r = 1 + .1 * sin(a * 3 + .6), x = TOWER.x - .35 + sin(a) * 3.55 * r, z = TOWER.z + cos(a) * 2.7 * r; return [x, gy(x, z) + .02, z]; }, m = [TOWER.x - .35, gy(TOWER.x - .35, TOWER.z) + .03, TOWER.z], u = uv(C.rubber); for (let i = 0; i < n; i++) { const a = R(i), b = R((i + 1) % n), h = (p, q) => p.map((v, j) => v + (q[j] - v) * .5), A = h(m, a), B2 = h(m, b); A[1] = gy(A[0], A[2]) + .025; B2[1] = gy(B2[0], B2[2]) + .025; const cu = (u[0] + u[2]) / 2, cv = (u[1] + u[3]) / 2, q = (p, s) => { const t = p / n * 2 * PI; return [cu + sin(t) * (u[2] - u[0]) * .49 * s, cv - cos(t) * (u[3] - u[1]) * .49 * s]; }; tri([m, A, B2], [[cu, cv], q(i, .5), q(i + 1, .5)]); tri([A, a, B2], [q(i, .5), q(i, 1), q(i + 1, .5)]); tri([a, b, B2], [q(i, 1), q(i + 1, 1), q(i + 1, .5)]); const o = p => [TOWER.x + (p[0] - TOWER.x) * 1.045, p[1] + .025, TOWER.z + (p[2] - TOWER.z) * 1.045]; S.quad([a[0], a[1] + .025, a[2]], o(a), o(b), [b[0], b[1] + .025, b[2]], '#a7a59e'); } }
  function tri(p, t) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(t.flat(), 2)); q.computeVertexNormals(); S.at(); S.geo(q, '#ffffff', null, [0, 0, 1, 1]); q.dispose(); }
  { S.move(TOWER.x, ty, TOWER.z, 0); const p = '#8a4426', w = '#a39272', st2 = '#c3bda9', roof = '#e4e1d6'; for (const [cx, h, dk] of [[-.75, 3.1, 1.25], [.85, 2.75, .95]]) { for (const a of [-1, 1]) for (const b of [-1, 1]) S.tube(cx + a * .56, 0, b * .56, .05, .05, h - .55, p, 8); S.box(cx, dk - .07, 0, 1.2, .07, 1.2, w); const c = new THREE.CylinderGeometry(.03, 1.0, .62, 4, 1); S.geo(c, roof, new THREE.Matrix4().makeRotationY(PI / 4).setPosition(cx, h - .24, 0)); c.dispose(); S.box(cx, h - .6, 0, 1.3, .05, 1.3, '#cfcabb'); }
    for (const [cx, z, dk] of [[-.75, .56, 1.25], [.85, .56, .95], [.85, -.56, .95]]) { S.bar([cx - .54, dk + .62, z], [cx + .54, dk + .62, z], .022, p).bar([cx - .54, dk + .14, z], [cx + .54, dk + .14, z], .018, p); for (let i = 1; i < 6; i++) S.bar([cx - .54 + i * .18, dk + .14, z], [cx - .54 + i * .18, dk + .62, z], .012, p, 4); }
    S.box(.05, .98, 0, .44, .06, .9, w); for (let i = 0; i < 5; i++) S.box(-.75, .02 + i * .245, -1.55 + i * .22, .92, .05, .25, i & 1 ? '#6e4a34' : '#7a5239'); for (const s of [-1, 1]) S.bar([-.75 + s * .47, .02, -1.66], [-.75 + s * .47, 1.2, -.58], .035, p).bar([-.75 + s * .47, .75, -1.66], [-.75 + s * .47, 1.9, -.58], .02, p); S.bar([.85, .95, .6], [1.05, .1, 1.35], .03, p).bar([.45, .95, .6], [.25, .1, 1.35], .03, p); for (let i = 0; i < 4; i++) S.bar([.5 - i * .06, .78 - i * .2, .75 + i * .17], [.84 + i * .05, .78 - i * .2, .75 + i * .17], .016, '#b8b3a6', 5);
    const P = i => { const t = i / 9, x = -1.36 - t * 2.05, y = 1.25 - 1.12 * (t < .82 ? t / .82 : 1) + .06 * sin(t * PI); return [x, y]; }; for (let i = 0; i < 9; i++) { const [x, y] = P(i), [X, Y] = P(i + 1); S.quad([x, y, .24], [X, Y, .24], [X, Y, -.24], [x, y, -.24], st2).quad([x, y - .05, -.24], [X, Y - .05, -.24], [X, Y - .05, .24], [x, y - .05, .24], '#9b9584'); for (const s of [-1, 1]) S.quad([x, y - .05, s * .26], [X, Y - .05, s * .26], [X, Y + .15, s * .26], [x, y + .15, s * .26], '#b4ad97').quad([X, Y - .05, s * .24], [x, y - .05, s * .24], [x, y + .15, s * .24], [X, Y + .15, s * .24], '#b4ad97'); } S.bar([-2.6, 0, .2], [-2.6, .6, .1], .03, p).bar([-2.6, 0, -.2], [-2.6, .6, -.1], .03, p);
    S.face(.85, .2, .5, 1.05, .7, 0, uv(C.stick, .4, 1)).face(.85, .2, .49, 1.05, .7, PI, uv(C.stick, 0, .6)); boxAt(TOWER.x + .05, TOWER.z, 2.9, 1.3, 0, ty - .2, ty + 2); boxAt(TOWER.x - 2.35, TOWER.z, 1.9, .55, 0, ty - .2, ty + .7); boxAt(TOWER.x - .75, TOWER.z - 1.12, 1, 1, 0, ty - .2, ty + 1); }
  await wait();

  // ---- cream kiosks of the makers along the street side of the park, only where nothing stands already
  const E0 = [-4849.6, 1572.2], dir = [.929, -.369], inn = [.369, .929], yawF = atan2(inn[0], inn[1]), stalls = []; let lastS = -9;
  for (let s = 0; s < 39 && stalls.length < 7; s += .4) { if (s - lastS < 2.75) continue; const x = E0[0] + dir[0] * s + inn[0] * 2, z = E0[1] + dir[1] * s + inn[1] * 2; if (hypot(x - SPOT.x, z - SPOT.z) < 8.7 || hypot(x - TOWER.x, z - TOWER.z) < 5.4 || POLES.some(p => hypot(p[0] - x, p[1] - z) < 1.7) || abs(x - WALL.x) < 1.8 || x < -4842) continue; let ok = 1; for (const a of [-1.2, 0, 1.2]) for (const b of [-.7, .7]) if (!free(x + dir[0] * a + inn[0] * b, z + dir[1] * a + inn[1] * b, .3)) ok = 0; if (!ok) continue; lastS = s; stalls.push({ x, z, y: low(x, z, 2.2, 1.2, yawF), i: stalls.length }); }
  const span = f => { const a = S.triangles * 3; f(); return [a, S.triangles * 3]; };
  for (const q of stalls) { await wait(); both(q.x, q.y, q.z, yawF); const cr = '#d6c598', tr = '#8a7449', wd = uv(C.wood, 0, 1), w2 = uv(C.wood, 0, .5); wrap(0, .06, 0, 2.2, .78, 1.1, [wd, w2], '#ffffff', '#b59a68'); S.box(0, -.25, 0, 2.1, .33, 1.0, '#5d574c'); for (const a of [-1.06, 1.06]) for (const b of [-.51, .51]) S.box(a, .84, b, .07, 1.28, .07, tr); S.box(0, .84, .56, 2.3, .045, .24, tr).box(0, 2.1, 0, 2.22, .06, 1.12, tr); S.quad([-1.28, 2.2, .82], [1.28, 2.2, .82], [1.28, 2.38, 0], [-1.28, 2.38, 0], cr).quad([1.28, 2.2, -.82], [-1.28, 2.2, -.82], [-1.28, 2.38, 0], [1.28, 2.38, 0], cr).quad([-1.28, 2.16, -.82], [1.28, 2.16, -.82], [1.28, 2.16, .82], [-1.28, 2.16, .82], '#9c8a60').box(0, 2.13, .82, 2.58, .09, .03, tr).box(0, 2.13, -.82, 2.58, .09, .03, tr); S.face(0, 1.84, .56, 1.9, .3, 0, uv(C.market)); S.face(1.101, .1, 0, 1.0, .7, W2, uv(C.stick, .1 * (q.i % 5), .1 * (q.i % 5) + .5));
    q.goods = span(() => { S.quad([-.98, .9, .5], [.98, .9, .5], [.98, 1.08, -.1], [-.98, 1.08, -.1], '#ffffff', uv(C.fair)); S.face(-1.02, .95, -.05, .9, .95, W2, uv(C.cloth, 0, .4)).face(-1.03, .95, -.05, .9, .95, -W2, uv(C.cloth, 0, .4)); for (let i = 0; i < 5; i++) { const c = ['#a83f38', '#e0a53c', '#3f7a86', '#e7dfc8', '#6b3f5c'][(i + q.i) % 5]; if ((i + q.i) % 3) S.ball(-.7 + i * .34, 1.16, .02, .055, c, 7, 1.2).tube(-.7 + i * .34, 1.07, .02, .03, .045, .05, '#8a6a48', 7); else S.box(-.7 + i * .34, 1.06, .02, .13, .17, .03, c, .3); S.bar([-.75 + i * .37, 1.95, .5], [-.75 + i * .37, 1.7, .5], .003, '#4b4038', 3).ball(-.75 + i * .37, 1.68, .5, .035, c, 6, 1.5); } });
    q.shut = span(() => { S.box(0, .86, .5, 2.08, 1.24, .03, '#cbb988').face(0, .87, .518, 2.04, 1.2, 0, uv(C.wood)).box(0, .86, -.5, 2.08, 1.24, .03, '#cbb988').box(0, 1.42, .53, .3, .05, .02, '#55504a'); });
    { const b = new THREE.SphereGeometry(.045, 7, 5); L.geo(b, '#ffffff', new THREE.Matrix4().makeTranslation(.5, 1.98, .2), swatch(3)); b.dispose(); } boxAt(q.x, q.z, 2.2, 1.12, yawF, q.y - .3, q.y + 2.2); ranges.push(q.goods, q.shut); q.front = { x: q.x + inn[0] * 1.35, z: q.z + inn[1] * 1.35 }; }
  await wait();

  // ---- the lot: claw machines, booth, shutter, club
  const bear = dollShape(THREE), small = (() => { const q = shapes(THREE); q.ball(0, -.03, 0, .058, '#fff', 6).ball(0, .05, .004, .05, '#fff', 6).ball(.036, .09, 0, .02, '#fff', 4).ball(-.036, .09, 0, .02, '#fff', 4).ball(0, .04, .044, .02, '#e9dfd2', 4); return q.geometry(); })();
  MACHINES.forEach((m, i) => { m.y = low(m.x, m.z, .9, .9, 0); m.yaw = 0; both(m.x, m.y, m.z, 0); const c = ['#d8487a', '#e6b13c', '#3f8fb5'][i], dk = '#2a2b31', w = BOX.w + .05, d = BOX.d + .05; for (const [a, b] of [[-w, -d], [w, -d], [-w, d], [w, d]]) S.box(a, .8, b, .045, .95, .045, '#c7cacd'); S.box(0, -.15, 0, 2 * w, .25, 2 * d, dk); S.face(-w - .001, .1, 0, 2 * d, .72, -W2, uv(C.cab)).face(w + .001, .1, 0, 2 * d, .72, W2, uv(C.cab)); S.box(0, .1, 0, 2 * w, .68, 2 * d - .004, c).box(0, .8, -d, 2 * w, .95, .02, '#e8e2ea');
    // inside: the floor leaves the hole at the front left open
    const hx = BOX.hole[0], hz = BOX.hole[1], X = BOX.w + .03, Z = BOX.d + .03, f = BOX.floor; S.quad([-X, f, hz], [X, f, hz], [X, f, -Z], [-X, f, -Z], '#dfc7d6').quad([hx, f, Z], [X, f, Z], [X, f, hz], [hx, f, hz], '#dfc7d6').quad([-X, f - .04, Z], [hx, f - .04, Z], [hx, f - .04, hz], [-X, f - .04, hz], '#141318').box(hx, f, (hz + Z) / 2, .012, .06, Z - hz, '#b9bcc0').box((hx - X) / 2, f, hz, hx + X, .06, .012, '#b9bcc0');
    S.box(0, 1.74, 0, 2 * w + .04, .3, 2 * d + .04, c); L.face(0, 1.77, d + .024, 2 * w, .24, 0, uv(C.prize)); L.quad([-X, 1.735, -Z], [X, 1.735, -Z], [X, 1.735, Z], [-X, 1.735, Z], '#ffffff', swatch(3)); for (const s of [-1, 1]) L.box(s * w, .82, d + .024, .018, .92, .01, '#ffffff'); L.quad([-X, .9, -d + .014], [X, .9, -d + .014], [X, 1.72, -d + .014], [-X, 1.72, -d + .014], '#8f8794', swatch([5, 2, 1][i]));
    S.box(0, .82, d + .1, 2 * w - .04, .05, .22, dk).box(0, .7, d + .1, 2 * w - .04, .13, .18, c).bar([-.08, .86, d + .12], [-.08, .955, d + .12], .009, '#c7cacd').ball(-.08, .97, d + .12, .025, '#c33a3a', 8).tube(.12, .87, d + .12, .03, .027, .018, '#e8b53e', 10); S.quad([-.3, .22, d + .004], [-.02, .22, d + .004], [-.02, .5, d + .004], [-.3, .5, d + .004], '#17171b').box(-.16, .5, d + .015, .32, .02, .04, '#c7cacd').box(.2, .45, d + .012, .12, .2, .02, '#3a3c42');
    if (i !== 1) for (let j = 0; j < 7; j++) { const a = j * 2.4 + i, r = j ? .2 : 0, x = max(-.24, min(.27, sin(a) * r + .04)), z = max(-.24, min(.05, cos(a) * r - .06)); S.geo(small, DOLL[(j * 2 + i) % DOLL.length], new THREE.Matrix4().makeRotationY(a * 1.7).setPosition(x, f + .07 + (j > 4 ? .09 : 0), z)); } boxAt(m.x, m.z, .92, 1.0, 0, m.y - .2, m.y + 2.05); });
  await wait();
  const by = low(BOOTH.x, BOOTH.z, 2.4, 1.5, 0); { both(BOOTH.x, by, BOOTH.z, 0); const wh = '#ded6cf', fr = '#a24a50'; S.box(0, -.2, 0, 2.4, .215, 1.45, '#6e6a66').box(0, .015, -.7, 2.4, 2.35, .08, wh).box(-1.18, .015, 0, .07, 2.35, 1.45, wh).box(1.18, .015, 0, .07, 2.35, 1.45, wh).box(0, 2.33, 0, 2.5, .1, 1.55, fr); S.quad([-1.1, .03, -.655], [1.1, .03, -.655], [1.1, 2.3, -.655], [-1.1, 2.3, -.655], '#a9c4cf'); for (let i = 0; i < 12; i++) S.box(-1.05 + i * .19, .05, -.64, .1, 2.22, .03, i & 1 ? '#8fb0be' : '#b3ccd5'); S.face(-1.216, .5, 0, 1.3, 1.3, -W2, uv(C.booth)).face(1.216, .5, 0, 1.3, 1.3, W2, uv(C.booth)); S.box(-1.12, .015, .74, .16, 2.35, .08, fr).box(1.12, .015, .74, .16, 2.35, .08, fr); L.face(0, 2.42, .74, 2.3, .35, 0, uv(C.photo)); S.box(0, 2.42, .7, 2.36, .37, .07, fr); for (const s of [-1, 1]) L.box(s * 1.02, .5, .74, .035, 1.6, .05, '#ffffff'); L.box(0, 2.27, .55, 2.0, .035, .09, '#ffffff');
    boxAt(BOOTH.x, BOOTH.z - .7, 2.4, .1, 0, by, by + 2.4); boxAt(BOOTH.x - 1.18, BOOTH.z, .1, 1.45, 0, by, by + 2.4); boxAt(BOOTH.x + 1.18, BOOTH.z, .1, 1.45, 0, by, by + 2.4); }
  { const x = -4881.4, z = 1587.1, y = low(x, z, 2.8, .3, 0); S.move(x, y, z, 0); S.box(0, -.2, -.05, 3, 2.95, .2, '#77736c').face(0, .05, .06, 2.7, 2.1, 0, uv(C.shut)).box(0, 2.2, .1, 2.9, .28, .24, '#5f6163'); boxAt(x, z, 3, .3, 0, y, y + 2.7); for (const [cx, cz, h] of [[-4892.1, 1588.1, 1.25], [-4879.1, 1587.6, 1.05]]) if (free(cx, cz, .4)) { const y = gy(cx, cz); S.move(cx, y, cz, .06); S.box(0, -.1, 0, .82, .16, .5, '#77756f'); wrap(0, .06, 0, .78, h, .46, [uv(C.stick), uv(C.stick, .2, .8)], '#ffffff', '#7d807d'); S.box(0, h + .06, 0, .84, .04, .52, '#7d807d'); boxAt(cx, cz, .8, .5, 0, y, y + h + .1); } }
  await wait();
  const cy = low(CLUB.x, CLUB.z, 5.4, .5, 0); { both(CLUB.x, cy, CLUB.z, PI); const b = '#2f2d35'; S.box(-1.85, -.25, 0, 1.7, 3.95, .3, b).box(1.85, -.25, 0, 1.7, 3.95, .3, b).box(0, 2.35, 0, 2, 1.35, .3, b).box(0, -.25, -.12, 2, 2.6, .06, '#0a0a0d'); for (let i = 0; i < 4; i++) S.box(0, -.02 - i * .012, .12 - i * .05, 1.9, .03, .06, '#3b3a40'); S.box(-.96, 0, .02, .06, 2.3, .34, '#34333a').box(.96, 0, .02, .06, 2.3, .34, '#34333a').box(.55, .05, .04, .82, 2.2, .05, '#2b2a31').bar([.24, .9, .1], [.24, 1.3, .1], .014, '#b9bcc0'); L.face(0, 2.52, .19, 4.1, 1.02, 0, uv(C.neon)); S.box(0, 2.48, .1, 4.2, 1.1, .14, '#101015'); C.poster.forEach((p, i) => { S.face(-2.35 + i * .56, 1.0, .156, .5, .68, 0, uv(p)); S.face(1.3 + i * .56, .92 + (i & 1) * .1, .156, .5, .68, 0, uv(C.poster[(i + 1) % 3])); });
    const tube = (a, b2, s) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b2).sub(A), l = d.length(), q = new THREE.CylinderGeometry(.018, .018, l, 6, 1); L.geo(q, '#ffffff', new THREE.Matrix4().compose(A.addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), swatch(s)); q.dispose(); }; tube([-1.06, .05, .2], [-1.06, 2.36, .2], 0); tube([1.06, .05, .2], [1.06, 2.36, .2], 0); tube([-1.06, 2.36, .2], [1.06, 2.36, .2], 1); tube([-2.6, 3.62, .2], [2.6, 3.62, .2], 5); L.quad([-.9, .02, -.085], [.1, .02, -.085], [.1, 1.2, -.085], [-.9, 1.2, -.085], '#7a4460', swatch(0));
    S.box(-1.5, 0, .75, .5, 1.05, .36, '#26262c').box(-1.5, 1.05, .75, .56, .03, .42, '#3a3940'); for (let i = 0; i < 5; i++) { const q = new THREE.CylinderGeometry(.03, .03, .035, 10); L.geo(q, '#ffffff', new THREE.Matrix4().makeTranslation(-1.68 + i * .09, 1.1, .8), swatch([0, 1, 4, 2, 5][i])); q.dispose(); } boxAt(CLUB.x, CLUB.z, 5.4, .34, 0, cy, cy + 3.7); boxAt(CLUB.x + 1.5, CLUB.z - .75, .56, .42, 0, cy, cy + 1.1);
    for (let i = 0; i < 5; i++) { const x = CLUB.x + 3.1 + i * 1.5, z = CLUB.z - 1.35, y = gy(x, z); if (x > -4875.5) break; S.move(x, y, z, 0); S.tube(0, 0, 0, .15, .13, .03, '#8f8a7c', 12).tube(0, .03, 0, .02, .02, .88, '#b3a883', 7).ball(0, .94, 0, .034, '#b3a883', 7); if (i < 4 && x + 1.5 < -4875.5) for (let j = 0; j < 5; j++) { const h = t => .86 - .24 * 4 * t * (1 - t); S.bar([j * .3, h(j / 5), 0], [j * .3 + .3, h((j + 1) / 5), 0], .018, '#7a2236', 5); } } }
  await wait();

  // ---- painted wall of the mural street
  const order = [1, 4, 2, 5, 3, 6, 7, 0, 2]; let o = 0; for (const [x0, z0, x1, z1] of MURALS) { const len = hypot(x1 - x0, z1 - z0), n = Math.round(len / 5.3) || 1, w = len / n, yaw = atan2(-(z1 - z0), x1 - x0); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = low(x, z, w, .5, yaw), m = o++; S.move(x, y, z, yaw); S.box(0, -.4, -.14, w, 3.05, .24, ['#a7a297', '#9d988d', '#ada79b'][m % 3]).box(0, 2.65, -.14, w + .02, .08, .36, '#85817a'); S.face(0, .16, -.016, w - .12, 2.42, 0, uv(C.m[order[m % order.length]])); S.box(-w / 2, -.4, -.1, .2, 3.1, .3, '#938e84'); boxAt(x, z, w, .4, yaw, y - .5, y + 2.7); } }
  // chalked ring for the dancers
  await wait(); S.at(); for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, b = (i + .8) / 40 * 2 * PI, p = (t, r) => { const x = RING.x + sin(t) * r, z = RING.z + cos(t) * r; return [x, gy(x, z) + .013, z]; }; S.quad(p(a, 2.5), p(b, 2.5), p(b, 2.42), p(a, 2.42), i % 5 ? '#c9b6cf' : '#8fd0c4'); }
  small.dispose();

  await wait();
  // ---- meshes. Goods and shutters of a stall are folded into one point while they are not wanted
  const mat = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .86, emissive: '#ffdcae', emissiveMap: litMap, emissiveIntensity: 0 }), glow = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0 });
  const mesh = K.add(S.mesh(mat, 'place-hongdae-play-levels')), light = K.add(L.mesh(glow, 'place-hongdae-play-glow')); light.castShadow = false; for (const m of [mesh, light]) { m.userData.place = K.site.id; m.matrixAutoUpdate = false; } K.solid(solids);
  const pos = mesh.geometry.attributes.position, idx = mesh.geometry.index.array, kept = new Map(), show = (r, on) => { let a = 1e9, b = -1; for (let i = r[0]; i < r[1]; i++) { a = min(a, idx[i]); b = max(b, idx[i]); } let q = kept.get(r); if (!q) kept.set(r, q = { on: true, p: pos.array.slice(a * 3, b * 3 + 3) }); if (q.on === on) return; q.on = on; for (let i = a; i <= b; i++) { const j = on ? i - a : 0; pos.array[i * 3] = q.p[j * 3]; pos.array[i * 3 + 1] = q.p[j * 3 + 1]; pos.array[i * 3 + 2] = q.p[j * 3 + 2]; } pos.needsUpdate = true; };

  // ---- people and things to do
  const band = createBand(), crowd = createCrowd(K), talk = []; const say = (q, t, s = 4) => { if (!q) return; q.height ||= 1.68; speak(q, K.tr(t), s); if (!talk.includes(q)) talk.push(q); };
  const busk = createBusk(K, { band, crowd, spot: { ...SPOT, y: spotY }, caseAt, from: [[-4860.5, 1574], [-4860.5, 1583], [-4826, 1562.5], [-4846, 1566.5 + 5], [-4847, 1583]], say });
  const doll = createDoll(K, bear), claw = createClaw(K, { band, m: MACHINES[1], geometry: bear, onWin: c => { doll.take(c); K.toast('인형을 뽑았어요! 🧸'); } }), booth = createBooth(K, { band, at: { x: BOOTH.x, y: by + .015, z: BOOTH.z - .1, yaw: 0 } }), spray = createSpray(K, { band, wall: TAG, bake });
  let rival = null, dark = -1, slow = 0, bass = 0, queueN = -1, open = '', sitting = null; const dance = createDance(K, { band, crowd, ring: RING, rival: () => rival?.d ? rival : null, say }), busy = () => busk.playing || claw.playing || booth.playing || spray.playing || dance.playing || slide.playing || sitting;
  const callRival = async () => { const y = gy(RING.x, RING.z), A = rival = { o: new THREE.Group(), pose: { gesture: 'none', yaw: 0 }, x: RING.x + sin(RING.yaw) * 1.05, z: RING.z + cos(RING.yaw) * 1.05, y, yaw: RING.yaw + PI, base: RING.yaw + PI, npc: { uuid: 'hongdae-dancer-3', age: 24 }, t: 0 }; A.o.name = 'hongdae-play-dancer'; await loadPerson(A, look => ({ profile: look.archAvatar(A.npc, 'kr-youth-f', {}), opts: { id: A.npc.uuid, age: 24, job: 'youth' } }), g); if (!A.d || rival !== A || K.closed) { releaseCitizen(A); if (rival === A) rival = null; return; } A.o.position.set(A.x, A.y, A.z); K.scene.add(A.o); };
  const letGo = () => { const A = rival; rival = null; if (A) { A.el?.remove(); releaseCitizen(A); } };
  function stepRival(dt) { const A = rival; if (!A?.d) return; A.t -= dt; const d = A.do; let y = 0, w = 0; if (d) { d.t += dt / .46; const u = min(1, d.t); y = d.d === 2 ? sin(u * PI) * .42 : 0; w = d.d === 1 ? u * u * (3 - 2 * u) * 2 * PI : d.d === 0 ? sin(u * PI) * -.5 : 0; if (u === 1) A.do = null; } else if (A.t < 0) { A.t = 4.6; A.d.acts?.start('dance', { side: 'R' }); } A.o.position.y = A.y + y; A.o.rotation.y = A.base + w; A.d.step(dt, 0, undefined, A.pose); }

  const days = () => { const d = new Date(Date.now() + 324e5), sat = d.getUTCDay() === 6, h = K.hour(); if (K.dark() > .9) return stalls.map(() => false); return stalls.map(q => sat ? h >= 13 && h < 18 : q.i % 4 === 1 && h >= 12 && h < 20); };
  function hourly() {
    const h = K.hour(), now = days(), key = now.join(); if (key !== open) { open = key; stalls.forEach((q, i) => { q.open = now[i]; show(q.goods, now[i]); show(q.shut, !now[i]); }); crowd.clear(q => q.shop); stalls.forEach(q => { if (q.open) q.man = crowd.add({ x: q.x - inn[0] * .05, z: q.z - inn[1] * .05, yaw: yawF, age: 26 + q.i * 5, more: { shop: q, duty: true, task: 'till' } }); }); for (const q of stalls) if (q.man && q.open) { q.man.y = q.man.gy = q.y + .06; } }
    const near = K.away(CLUB) < 75, n = near && K.dark() > .5 && !busk.playing ? 1 : 0; if (n !== queueN) { queueN = n; crowd.clear(q => q.club); if (n) { crowd.add({ x: CLUB.x + 1.5, z: CLUB.z - .95 + .5, yaw: PI, age: 33, sex: '남자', more: { club: 1, boss: 1, duty: true, col: 0x17171b } }); for (let i = 0; i < 7; i++) { const x = CLUB.x + 2.7 + i * .85, z = CLUB.z - .72 + (i & 1) * .12; if (x < -4876 && free(x, z, .2)) crowd.add({ x, z, yaw: -W2 + (i % 3 - 1) * .5, more: { club: 1, an: i % 3 === 1 ? -1 : 0, height: 1.68 } }); } } }
    const dn = K.away(RING) < 60 && K.dark() > .5, has = crowd.list.some(q => q.dance); if (dn && !has && !busk.playing) for (let i = 0; i < 8; i++) { const a = RING.yaw + (i - 3.5) * .52, x = RING.x + sin(a) * 3.3, z = RING.z + cos(a) * 3.3; if (free(x, z, .25)) crowd.add({ x, z, yaw: a + PI, more: { dance: 1 } }); } else if (!dn && has || busk.playing && has) crowd.clear(q => q.dance);
    if (K.dark() > .5 && K.away(RING) < 38 && !rival) callRival(); else if (rival && (K.away(RING) > 45 || K.dark() < .4) && !dance.playing) letGo();
    if (!busy()) for (const q of crowd.list) { if (q.dance && random() < .3) crowd.act(q, ['clap', 'cheer', 'dance', 'nod'][random() * 4 | 0]); if (q.club && !q.boss && random() < .06) crowd.act(q, ['laugh', 'warm', 'talk_both'][random() * 3 | 0]); if (q.boss && random() < .04 && K.away(q) < 9) say(q, '팔찌 차신 분 먼저요. 신분증 보여 주세요.', 4); if (q.shop && random() < .03 && K.away(q) < 7) say(q, '다 손으로 만든 거예요. 구경하세요.', 4); }
  }
  // ---- warm light on the paving while somebody performs after dark, stronger the more people listen
  const pools = {}, pool = (id, x, z, R, v) => { let m = pools[id]; if (v < .01) { if (m) m.visible = false; return; }
    if (!m) { const P = [], C2 = [], I = [], N = 28, K2 = 7; for (let j = 0; j <= K2; j++) for (let i = 0; i <= N; i++) { const a = i / N * 2 * PI, q = R * j / K2, X = x + sin(a) * q, Z = z + cos(a) * q, f = (1 - (j / K2) ** 1.5) ** 1.6; P.push(X, gy(X, Z) + .035, Z); C2.push(.62 * f, .4 * f, .2 * f); if (j && i) { const c = j * (N + 1) + i, b = c - N - 1; I.push(b - 1, c - 1, c, b - 1, c, b); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C2, 3)); q.setIndex(I); m = pools[id] = K.add(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))); m.name = 'hongdae-play-pool'; m.userData.place = K.site.id; m.castShadow = m.receiveShadow = false; m.renderOrder = 2; }
    m.visible = true; m.material.opacity += (v - m.material.opacity) * .06; };
  // ---- small prompts
  const GOODS = [['실로 엮은 팔찌 (5,000원)', 5000], ['손그림 엽서 (2,000원)', 2000], ['은실 반지 (15,000원)', 15000]], shop = { x: 0, z: 0, r: 1.5, icon: '🧶', label: '손으로 만든 것 구경하기', async run() { const q = shop.q, i = await K.ask('손으로 만든 것들', '하나씩 다 달라요. 마음에 드는 거 있어요?', GOODS.map(q => q[0]), '구경만 할게요'); if (i < 0 || K.closed) return; if (!await K.pay(GOODS[i][1])) return; if (q?.man) { crowd.act(q.man, 'give'); say(q.man, '고마워요. 오래 써 주세요!', 4); } g.hands?.react?.('take', { seconds: 1 }); K.reward('market', 20, { fx: 'flash', icon: '🧶' }); } };
  const slide = playgroundSlide(K, ty, busy);
  const sit = { x: 0, z: 0, r: 1.25, icon: '🪑', label: '앉아서 듣기', ok: () => !busy() && K.onFoot(), run() { const s = sit.s, h = K.hold({ x: s.x, y: s.y, z: s.z, yaw: s.yaw }, { seat: .46, focusY: 1.15, onStop: () => { sitting = null; } }); sitting = h; } };
  const nearest = (l, f = q => q) => { let b = null, d = 1e9; for (const q of l) { const e = K.away(f(q)); if (e < d) { d = e; b = q; } } return b; };
  return {
    ring: RING, busk, claw, booth, spray, dance, doll, crowd, stalls, mesh, light, hourly, ride: slide.prompt, shop, sit, get rival() { return rival; }, // for tests
    near(x, z, out) {
      if (sitting) { out.push({ kind: 'place', d: 0, r: 1, icon: '⏹️', label: K.tr('일어나기'), run: () => sitting?.stop() }); return; } if (busy()) return;
      for (const q of [busk.prompt, claw.prompt, booth.prompt, spray.prompt, dance.prompt, slide.prompt]) K.prompt(out, q);
      const s = nearest(stalls.filter(q => q.open), q => q.front); if (s) { shop.x = s.front.x; shop.z = s.front.z; shop.q = s; K.prompt(out, shop); } const c = nearest(SEATS); if (c) { sit.x = c.x; sit.z = c.z; sit.s = c; K.prompt(out, sit); }
      if (doll.on) { doll.prompt.x = x; doll.prompt.z = z; doll.prompt.low = -3; const n = out.length; K.prompt(out, doll.prompt); if (out.length > n) out.at(-1).d = 3; }
    },
    tick(dt) {
      const far = K.away(K.site) > 420; mesh.visible = light.visible = !far; const d = K.dark(); if (abs(d - dark) > .01) { dark = d; glow.emissiveIntensity = .06 + d * 1.5; mat.emissiveIntensity = d * .34; if (claw.dolls) { claw.dolls.material.emissive.set('#6b5a52'); claw.dolls.material.emissiveIntensity = d * .5; } }
      if ((slow -= dt) < 0) { slow = 1; hourly(); } crowd.tick(dt); busk.tick(dt); claw.tick(dt); booth.tick(dt); spray.tick(dt); dance.tick(dt); doll.tick(); stepRival(dt); pool('busk', SPOT.x, SPOT.z, 6.6, busk.playing ? d * (.45 + .5 * (busk.state?.heat || 0)) : 0); pool('dance', RING.x, RING.z, 5, dance.playing ? d * .75 : 0);
      for (let i = talk.length; i--;) { const q = talk[i]; if (q.dead || !q.el) { q.el?.remove(); q.el = null; talk.splice(i, 1); } else bubble(q, dt); }
      slide.tick(dt);
      if (dark > .5 && queueN === 1 && !busk.playing && !dance.playing && window.__koopSfx?.on && globalThis.__koopAC?.state === 'running') { const c = K.away(CLUB); if (c < 34 && (bass -= dt) < 0) { bass = .484; band.door(globalThis.__koopAC.currentTime + .02, .22 * (1 - c / 34) ** 1.6); } }
    },
    dispose() { busk.dispose(); claw.dispose(); booth.dispose(); spray.dispose(); dance.dispose(); doll.drop(); slide.stop(); sitting?.stop(); for (const q of talk) q.el?.remove(); letGo(); crowd.dispose(); bear.dispose(); map.dispose(); litMap.dispose(); },
  };
}
