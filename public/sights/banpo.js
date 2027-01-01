// What a visitor does at Banpo Hangang Park (what stands still there: ../nature/banpo.js).
//   Yacht: from the docks at the west side of Sebitseom, E pays and casts off. Left and right steer, forward and back work the throttle; five lit gates
//     lead round the three islands, past the bridge lights and home. E brings the boat straight back.
//   Fountain: the board tells the next show, people sit on the round platform, the timber decks or the stone rows, and in a show the loudspeakers play.
//   Jamsu bridge: a run to the middle of the bridge and back, 840 m, against the own record. The bridge has been closed to cars since 26 October 2026.
// Sourced: tour in reindeer dress 19 to 27 December 2026, 14:00 to 22:00, 20,000 won on weekdays and 31,000 won at weekends (seoul.go.kr/festa/hangang, programme
//   of the winter Hangang festival); show times as in src/hanriver.js fountainOn; Jamsu bridge closed to cars, open to walkers and cyclists (mediahub.seoul.go.kr/archives/2019683).
// ESTIMATES: hours and prices of the tour outside those days are taken over from the festival, the boat and its dress, handling and speed (a real tour has a
//   captain at the wheel), the gates and the course, length of the run, and the tune, which is not one of the 164 songs of the real shows.
import { onFoot, takeSeat } from './outdoor.js';
import { visitor } from '../lib/visitor.js';
import { boat } from '../nature/marina-boats.js';
import { TRIS, DISC, STANDS, STAGE, BOARD, DOCKS } from '../nature/banpo.js';
const { hypot, sin, cos, atan2, PI, min, max, abs, round, floor } = Math;
export const WY = 3.55, LEN = 12, BEAM = 3.8, BERTH = { x: 1416.6, z: 6069.5, yaw: PI + .2 };
const wrap = a => atan2(sin(a), cos(a)), clock = t => `${floor(t / 60)}:${String(floor(t % 60)).padStart(2, '0')}`;

// ---- rules, without the game
const kst = now => new Date(now + 324e5);
export const SHOWS = [720, 1170, 1200, 1230, 1260, 1290];
/** state of the fountain: { on } in a show, { at: 'HH:MM' } next one today, { morrow: true } tomorrow at noon, { off: true } until 15 March, { wet: true } in rain or snow */
export function show(now, hour, wet) {
  const k = kst(now), m = k.getUTCMonth() + 1, d = k.getUTCDate(), mn = hour * 60; if (m < 3 || m > 10 || m === 3 && d < 15) return { off: true }; if (wet) return { wet: true };
  for (const t of SHOWS) { if (t === 1290 && (m < 6 || m > 9)) continue; if (mn >= t && mn < t + 20) return { on: true, left: t + 20 - mn }; if (mn < t) return { at: `${floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }; }
  return m === 10 && d === 31 ? { off: true } : { morrow: true };
}
/** yacht tour of a day: price, open now, reindeer dress */
export function tour(now, hour) {
  const k = kst(now), m = k.getUTCMonth() + 1, d = k.getUTCDate(), w = k.getUTCDay(), rest = w === 0 || w === 6 || m === 12 && d === 25;
  return { fest: m === 12 && d >= 19 && d <= 27, price: rest ? 31000 : 20000, open: hour >= 14 && hour < 22 };
}
// gates: middle x, z and the way through (yaw, 0 = +z). West of Gavit, north of the islands, along the bridge, and home
export const GATES = [[1385, 5985, PI + .2], [1440, 5890, 2.2], [1535, 5862, 2.3], [1535, 5765, -2.2], [1385, 5850, -.5]], GATE = 8;
export const ISLANDS = [[1490.3, 6080, 53], [1583.3, 5994.2, 45], [1482.5, 5986.2, 28], [1458.4, 6189, 22]];
const BR = { x: 1831.8, z: 6288.6, ux: -.35637, uz: -.93434 }; // axis of the bridge
export const along = (x, z) => [(x - BR.x) * BR.ux + (z - BR.z) * BR.uz, -(x - BR.x) * BR.uz + (z - BR.z) * BR.ux];
export const onLine = s => [BR.x + BR.ux * s, BR.z + BR.uz * s];
/** where the yacht may not go: too near an island, the bridge or beyond the course */
export const barred = (x, z) => ISLANDS.some(([a, b, r]) => hypot(x - a, z - b) < r + 5) || along(x, z)[1] > -27 || hypot(x - 1480, z - 5950) > 330;
/** one step of the boat { x, z, yaw, v, gas, rud, roll }, go and turn -1..1 (turn 1 = left) */
export function sail(b, dt, go, turn) {
  b.gas = max(-.25, min(1, b.gas + go * dt * .55)); b.v += (b.gas * 7.2 - b.v) * min(1, dt * .55); b.rud += (turn - b.rud) * min(1, dt * 3); const w = b.rud * .5 * max(-.4, min(1, b.v / 3.2));
  b.yaw = wrap(b.yaw + w * dt); b.x += sin(b.yaw) * b.v * dt; b.z += cos(b.yaw) * b.v * dt; b.roll += (w * b.v * .035 - b.roll) * min(1, dt * 2); return b;
}
/** did the boat cross gate g between two points: 1 through it, -1 past its side, 0 no */
export function through(g, x0, z0, x1, z1) {
  const [x, z, yaw] = g, s = sin(yaw), c = cos(yaw), a = (x0 - x) * s + (z0 - z) * c, b = (x1 - x) * s + (z1 - z) * c; if (!(a < 0 && b >= 0)) return 0; const t = a / (a - b), side = (x0 + (x1 - x0) * t - x) * c - (z0 + (z1 - z0) * t - z) * s; return abs(side) < GATE ? 1 : abs(side) < 45 ? -1 : 0;
}
export const RUN = { from: 205, turn: 625, wide: 14 };
/** the run on the bridge: q { leg, t, far }, fed with the place; answers 'turn', 'done', 'out' or null */
export function pace(q, dt, s, l, low) {
  q.t += dt; if (!low || abs(l) > RUN.wide || s < RUN.from - 25 || q.t > 900) return 'out'; q.left = q.leg ? max(0, s - RUN.from) : max(0, RUN.turn - s) + RUN.turn - RUN.from;
  if (!q.leg && s >= RUN.turn) { q.leg = 1; return 'turn'; } return q.leg && s <= RUN.from + 1 ? 'done' : null;
}
/** place to sit near (x, z): { x, z, up: metres over what is stood on, h: seat height, yaw, kind } or null */
export function seatNear(x, z) {
  const look = (a, b, k) => atan2((k ? STAGE.x : 1662) - a, (k ? STAGE.z : 5870) - b);
  for (const T of TRIS) { const c = [(T[0] + T[2] + T[4]) / 3, (T[1] + T[3] + T[5]) / 3], P = [0, 2, 4].map(i => [T[i], T[i + 1]]), out = P.some((p, i) => { const q = P[(i + 1) % 3], f = (a, b) => (q[0] - p[0]) * (b - p[1]) - (q[1] - p[1]) * (a - p[0]); return f(x, z) * f(...c) < 0; }); if (out && hypot(x - c[0], z - c[1]) > 3.4) continue; const f = out ? .8 : .35, a = x + (c[0] - x) * f, b = z + (c[1] - z) * f; return { x: a, z: b, h: .1, yaw: look(a, b), kind: 'deck' }; }
  const d = hypot(x - DISC.x, z - DISC.z); if (d < DISC.r + 1.6) { const k = min(1, (DISC.r - 1.6) / d), a = DISC.x + (x - DISC.x) * k, b = DISC.z + (z - DISC.z) * k; return { x: a, z: b, h: .1, yaw: look(a, b), kind: 'disc' }; }
  const r = hypot(x - STANDS.x, z - STANDS.z), an = atan2(z - STANDS.z, x - STANDS.x) * 180 / PI, w = (STANDS.to - STANDS.from) / 3, in3 = an - STANDS.from - floor((an - STANDS.from) / w) * w; if (an < STANDS.from || an > STANDS.to || in3 < 4 || in3 > w - 4) return null;
  for (const q of STANDS.rows) if (r > q - 1.5 && r < q + 1.2) { const a = STANDS.x + (q + .2) * cos(an * PI / 180), b = STANDS.z + (q + .2) * sin(an * PI / 180); return { x: a, z: b, h: STANDS.h, yaw: look(a, b, 1), kind: 'row' }; }
  return null;
}
// own slow tune for the shows, semitones over the lowest note, null = rest; JINGLE: the refrain of 1857, public domain
export const TUNE = [0, 7, 12, 16, 12, 7, -3, 4, 9, 12, 9, 4, -7, 0, 5, 9, 12, 9, -5, 2, 7, 11, 14, 11, 0, 7, 16, 19, 16, 12, 4, 7, 11, 16, 19, 16, 5, 9, 12, 17, 12, 9, 7, 11, 14, 19, null, null], JINGLE = [[4, 0], [4, .3], [4, .6], [4, 1.2], [4, 1.5], [4, 1.8], [4, 2.4], [7, 2.7], [0, 3], [2, 3.45], [4, 3.6]];

/** the tour boat, bow along +z, water at 0; the gate buoys come last, at the origin. Returns the spoke, gate and end offsets in vertices */
export function shape(S, fest) {
  const h = i => [0, .5, .99, .9, .9][i] ?? .5, W = [.88, .88, .86], CH = [.72, .75, .77], TEAK = [.5, .4, .3], PAD = [.78, .74, .66], DARK = [.1, .13, .16], fb = LEN * .09, y = fb * .95;
  S.at(0, 0, -LEN / 2, -PI / 2); S.mark(0, .09); boat(S, S, LEN, BEAM, 'o', h, true); S.mark(0, .09); // lit by its own lamps
  for (const e of [1, -1]) { // hard top on a frame, rail, sofa on the bow
    S.bar([LEN * .31, y, e * 1.35], [LEN * .28, y + 2.15, e * 1.2], .045, .045, 5, CH).bar([LEN * .54, y, e * 1.3], [LEN * .47, y + 2.15, e * 1.15], .045, .045, 5, CH);
    const P = [[.62, 1.55], [.74, 1.5], [.86, 1.02], [.96, .35]].map(([t, w]) => [LEN * t, y + .1 + t * .3, e * w]); for (let i = 0; i < 3; i++) { S.bar(P[i].map((v, k) => v + (k === 1 ? .6 : 0)), P[i + 1].map((v, k) => v + (k === 1 ? .6 : 0)), .022, .022, 4, CH); S.bar(P[i], [P[i][0], P[i][1] + .6, P[i][2]], .02, .02, 4, CH); }
    S.box(LEN * .69, y + .02, e * .95, 1.7, .4, .6, PAD);
  }
  S.box(LEN * .385, y + 2.15, 0, 3.4, .09, 2.8, W, { bottom: true }); S.box(LEN * .57, y, 0, .5, .42, 1.7, PAD); S.box(LEN * .1, y - .1, 0, .7, .5, 2.6, PAD); S.box(LEN * .7, y + .012, 0, 2.4, .02, 1.1, TEAK);
  S.mark(0, .9); S.box(LEN * .385, y + 2.1, 0, 3, .05, .1, [1, .9, .72], { bottom: true }); S.box(LEN * .99, fb * 1.38, .1, .1, .1, .12, [.1, .75, .25]); S.box(LEN * .99, fb * 1.38, -.1, .1, .1, .12, [.85, .1, .1]);
  for (const e of [1, -1]) S.bar([LEN * .06, fb * .8, e * 1.72], [LEN * .6, fb * .85, e * 1.72], .035, .035, 4, [1, .86, .58]); const n = fest ? 14 : 8; for (const e of [1, -1]) for (let i = 0; i < n; i++) { const f = i / (n - 1), x = LEN * (.12 + .8 * f), w = f > .7 ? 1.55 - (f - .7) * 3.6 : 1.6; S.box(x, y + (f < .25 || f > .55 ? .62 + f * .35 : 2.25) - .1 * abs(sin(i * 1.6)), e * (f >= .25 && f <= .55 ? 1.36 : w), .08, .09, .08, fest ? [[1, .2, .15], [1, .8, .25], [.25, .9, .35], [1, .95, .85]][i % 4] : [1, .88, .62]); }
  if (fest) { // antlers over the hard top and a red nose on the stem
    S.rock(LEN * 1.0, fb * 1.18, 0, .34, .34, .34, [.95, .08, .06], { rough: 0, sunk: .5, sides: 8, rows: 4, smooth: true }); S.mark(0, .42); const A = [.52, .33, .18], X = LEN * .47, Y = y + 2.2;
    for (const e of [1, -1]) { S.bar([X, Y, e * .5], [X, Y + 1, e * 1.05], .085, .07, 6, A).bar([X, Y + 1, e * 1.05], [X, Y + 2, e * .95], .07, .03, 6, A, 1); S.bar([X, Y + .75, e * .9], [X, Y + 1.35, e * 1.65], .055, .025, 5, A, 1).bar([X, Y + 1.35, e * 1.02], [X, Y + 1.9, e * 1.5], .05, .02, 5, A, 1); }
  }
  const wheel = helm(S, DARK, CH);
  S.mark(); const hull = S.tris * 3;
  for (const e of [1, -1]) { const c = e > 0 ? [.1, .55, .22] : [.75, .1, .08]; S.at(e * GATE, 0, 0); S.bar([0, -.5, 0], [0, .55, 0], 1, .85, 9, tint8(c), 1); S.bar([0, .5, 0], [0, 3, 0], .38, .16, 6, tint8(c)); S.mark(0, 1).bar([0, 3, 0], [0, 3.6, 0], .3, .3, 7, e > 0 ? [.3, 1, .45] : [1, .25, .18], 1); S.mark(); }
  return { wheel, hull, end: S.tris * 3 };
}
const tint8 = c => c.map(v => v * .9);


// Hull coordinates, bow along +Z. The original helm axis lies between
// the .445 and .43 stations measured from the stern.
const DECK = LEN * .09 * .95, SEAT = -LEN / 2 + LEN * .36, HELM = -.28;
const HUB_Y = DECK + .86, HUB_Z = LEN * (.43 - .5), tilt = atan2(.04, LEN * .015);
const up = cos(tilt), ahead = sin(tilt), wheelAngle = rud => -.48 * rud;
const rim = (angle, radius = .184, depth = 0) => {
  const rise = radius * sin(angle);
  return [HELM + radius * cos(angle), HUB_Y + rise * up - depth * ahead, HUB_Z + rise * ahead + depth * up];
};
function helm(S, dark, metal) {
  S.at(0, 0, 0).mark(0, .09);
  S.box(HELM, DECK + .73, -.75, .11, .11, .08, metal);
  S.bar([HELM, DECK + .82, LEN * (.445 - .5)], [HELM, HUB_Y, HUB_Z], .035, .044, 6, metal, 2);
  // A continuous rim, leaving space for fingers inside the wheel.
  const section = a => [rim(a, .2), rim(a, .184, .016), rim(a, .168), rim(a, .184, -.016)];
  let p = section(0);
  for (let i = 1; i <= 16; i++) {
    const q = section(i * PI / 8);
    for (let j = 0; j < 4; j++) S.quad(p[j], q[j], q[(j + 1) % 4], p[(j + 1) % 4], dark);
    p = q;
  }
  // The flat spokes are the moving end of the hull buffer. They turn in
  // their own plane, so their normals do not change.
  const first = S.tris * 3;
  for (let i = 0; i < 3; i++) {
    const a = i * 2 * PI / 3 - PI / 2;
    const l = rim(a - .32, .035), r = rim(a + .32, .035), L = rim(a - .05), R = rim(a + .05);
    S.quad(l, L, R, r, metal).quad(r, R, L, l, metal);
  }
  return first;
}

// The boat moves with the water. Keep hands on the helm and shoes on the
// rising deck while the hull pitches and rolls under the upright player.
function skipper(o, mesh, rud) {
  // The actor already shares yaw. Apply the remaining YXZ rotations, then
  // convert from hull metres to the rider's local units using the seat.
  const m = (o.seat?.height || .4) / .4, p = mesh.rotation.x, r = mesh.rotation.z;
  const c = cos(p), s = sin(p), a = cos(r), b = sin(r);
  const at = (x, y, z) => {
    const h = b * x + a * y;
    return [m * (a * x - b * y), m * (c * h - s * z - DECK), m * (s * h + c * z - SEAT)];
  };
  const weight = o.w; o.w = 1;
  const size = o.scale / m, reach = o.arm / m;
  // Estimated fit. Stand in the footwell when the bench is out of reach.
  const standing = reach < .45;
  const forward = min(.19, max(.03, .69 - reach));
  // Seated clips range from upright to leaning over one knee. Match the
  // back angle to the reach, independent of which clip was playing.
  const hip = o.joint('Hips'), chest = o.joint('Chest');
  const slope = atan2(chest[2] - hip[2], chest[1] - hip[1]);
  const lean = standing ? .07 : min(.37, max(.055, 1.23 - reach * 2));
  o.tilt(p + lean - slope, 0, r);
  const seat = standing ? at(HELM, DECK + o.leg * .92 / m + .05 * size, min(-1.15, -.785 - reach * 1.10)) :
    at(HELM, DECK + .4 + .09 * size, SEAT + forward), hips = o.joint('Hips');
  o.hips(seat[0] - hips[0], seat[1] - hips[1], seat[2] - hips[2], false);
  o.spine(.1, .05 * rud); o.level(); o.head(-.07, .16 * rud);
  // The ankle's rest angle includes the sole. Follow pitch and roll
  // and interpolate the deck between the .30 and .55 hull stations.
  const half = PI / 4 + (p - .11) / 2, x = sin(half), w = cos(half), u = cos(r / 2), v = sin(r / 2);
  const shoe = [x * u, w * v, x * v, w * u];
  for (const side of ['L', 'R']) {
    const k = side === 'L' ? 1 : -1;
    const z = standing ? -1.22 + k * .036 : min(-1.10, SEAT + forward + (.56 + .025 * k) * o.leg / m);
    const deck = LEN * .09 * (.92 + .06 * (z / LEN + .20) / .25);
    o.foot(side, at(HELM + k * .145 * size, deck + o.floor / m + .071 * size, z), shoe, 1, [k * .12, .82, 1], true);
    const point = at(...rim(PI / 2 - k * 1.15 + wheelAngle(rud)));
    o.hand(side, { point, palm: [-.55, -.45, .5], fingers: [-.25, .72, .65], pole: [.7, -1, -.1], hand: 'shaft', via: 'grip' });
  }
  o.w = weight;
}

export async function create(ctx) {
  const { G, say, cue, tr } = ctx, H = (x, z) => G().heightAt(x, z), keys = () => G().keys, has = (...k) => k.some(c => keys().has(c));
  import('../people/gestures.js').then(({ GESTURES: A }) => { // sitting flat on the floor with the legs crossed, hands on the knees (as mat_sit in picnic.js)
    const both = f => { f('L', 1); f('R', -1); }; A.banpo_sit = { name: 'banpo_sit', seconds: 0, ease: .5, need: null, run(o, t) { const z = o.scale, J = o.joint('Hips'); o.hips(0, o.floor + .115 * z - J[1], 0, false); both((s, q) => o.foot(s, [J[0] - q * .1 * z, o.floor + (q > 0 ? .085 : .06) * z, J[2] + (q > 0 ? .3 : .37) * z], null, o.w, [q, .22, .35])); both(s => o.hand(s, { at: 'knee', off: [0, .045, 0], palm: [0, -1, -.1], fingers: [-.25, -.35, .9], pole: [1, -.3, -.5], hand: 'rest' })); o.spine(.1 + .012 * sin(t * 1.5)); o.head(-.06, .1 * sin(t * .31)); } };
  }).catch(() => { /* the plain avatar just stands low */ });
  let forced = null, mesh = null, mat = null, meta = null, base = null, fest = null, ride = null, seat = null, run = null, chip = null, words = '', slowT = 0, noteT = 0, noteI = 0, on = false, glow = null, dead = false;
  const now = () => forced?.now ?? Date.now(), hour = () => forced?.hour ?? ctx.hour, wet = () => /rain|snow/.test(G().weather?.mode), save = () => ctx.save('banpo'), U = { uNight: { value: 0 } };
  const tell = t => { if (t === words) return; words = t; if (!chip) { if (!t) return; chip = document.createElement('div'); chip.id = 'banpo-chip'; chip.setAttribute('role', 'status'); chip.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 92px);transform:translateX(-50%);z-index:12;padding:5px 12px;border-radius:14px;background:rgba(18,28,36,.72);color:#fff;font:600 13px/1.35 system-ui,sans-serif;white-space:nowrap;pointer-events:none;text-align:center'; document.body.append(chip); } chip.textContent = t; if (!t) { chip.remove(); chip = null; } };

  // ---- the boat: one mesh with its lights and the next gate in it, drawn within 320 m of the berth and on the way
  function draw() {
    const f = tour(now(), hour()).fest; if (mesh && fest === f) return; undraw(); fest = f; const T = G().THREE, S = ctx.sculpt(); meta = shape(S, f); const d = S.done(), g = new T.BufferGeometry(), a = new T.BufferAttribute(d.p, 3); a.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', a); g.setAttribute('normal', new T.BufferAttribute(d.v, 4, true)); g.setAttribute('color', new T.BufferAttribute(d.c, 4, true)); g.setAttribute('aGlow', new T.BufferAttribute(d.k, 4, true)); base = d.p.slice(meta.wheel * 3); g.setDrawRange(0, meta.hull); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 9);
    if (!mat) { mat = new T.MeshLambertMaterial({ vertexColors: true }); mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec4 aGlow;\nvarying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow.y;'); s.fragmentShader = 'uniform float uNight;\nvarying float vGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * (.25 + uNight * 2.4);'); }; mat.customProgramCacheKey = () => 'sight-banpo'; }
    mesh = new T.Mesh(g, mat); mesh.name = 'sight-banpo-yacht'; mesh.castShadow = mesh.receiveShadow = true; mesh.rotation.order = 'YXZ'; ctx.scene.add(mesh); moor(0);
  }
  function undraw() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } }
  const place = (b, t) => { mesh.position.set(b.x, WY + .03 * sin(t * 1.3), b.z); mesh.rotation.set(-.012 * max(0, b.v) + .008 * sin(t * 1.1), b.yaw, b.roll + .012 * sin(t * .9)); };
  const moor = t => place({ ...BERTH, v: 0, roll: 0 }, t);
  function moving(b, g) {
    const a = mesh.geometry.attributes.position, A = a.array, o = meta.wheel * 3;
    const n = (meta.hull - meta.wheel) * 3, turn = wheelAngle(b.rud), c = cos(turn), s = sin(turn);
    for (let i = 0; i < n; i += 3) {
      const x = base[i] - HELM, y = (base[i + 1] - HUB_Y) * up + (base[i + 2] - HUB_Z) * ahead;
      const rise = x * s + y * c;
      A[o + i] = HELM + x * c - y * s; A[o + i + 1] = HUB_Y + rise * up; A[o + i + 2] = HUB_Z + rise * ahead;
    }
    if (g) { // The gate stays in the river as the boat moves.
      const [gx, gz, yaw] = g, c = cos(yaw), s = sin(yaw), C = cos(b.yaw), S = sin(b.yaw);
      for (let i = n; i < base.length; i += 3) { const X = gx + base[i] * c + base[i + 2] * s - b.x, Z = gz - base[i] * s + base[i + 2] * c - b.z; A[o + i] = X * C - Z * S; A[o + i + 1] = base[i + 1]; A[o + i + 2] = X * S + Z * C; }
    }
    a.clearUpdateRanges(); a.addUpdateRange(o, g ? base.length : n); a.needsUpdate = true;
  }

  // ---- sailing
  async function board(allowed = visitor(ctx)) {
    if (dead || !on || ride || !ctx.foot || board.busy) return; const t = tour(now(), hour()); if (!t.open) return say('요트 투어는 14시부터 22시까지 해요. 지금은 배가 쉬고 있어요.'); if (/storm|typhoon/.test(G().weather?.mode)) return say('바람이 세서 오늘은 배가 나가지 않아요.');
    const valid = () => {
      const offer = tour(now(), hour());
      return !dead && on && !ride && allowed() && ctx.foot && berth(ctx.P.x, ctx.P.z) < 5 && ctx.P.y < 9 && offer.open && offer.price === t.price && !/storm|typhoon/.test(G().weather?.mode);
    };
    board.busy = true; try { if (!valid() || !await ctx.pay(t.price, null, null, valid) || !valid()) return; } finally { board.busy = false; }
    stopRun(); draw();
    const st = ctx.st, b = { ...BERTH, v: 0, gas: .5, rud: 0, roll: 0 }; ride = { b, t: 0, i: 0, clean: 0, back: [st.pos.x, st.pos.y, st.pos.z], px: st.pos.x, pz: st.pos.z, floor: st.camFloor, thud: 0, home: false, self: {} };
    const ctl = dt => steer(ctl, dt);
    const poseRide = o => { if (ride?.ctl === ctl && st.seat === ctl) skipper(o, mesh, b.rud); };
    ctl.focusY = 1.5; ctl.doing = { sit: .4, do: 'steer', still: true, off: true, arg: { poseRide } };
    ride.ctl = ctl; ride.view = takeSeat(ctx, ctl, 13, .2); st.camYaw = b.yaw + PI; st.lastMouse = -1e9; mesh.frustumCulled = false; mesh.geometry.setDrawRange(0, meta.end); cue('boat_horn', .3);
    if (t.fest) ride.notes = JINGLE.map(([n, d]) => cue('note', .3, undefined, undefined, { own: true, delay: 1.2 + d * 1.15, rate: 2 ** ((n + 5) / 12) })); say(t.fest ? '🦌 루돌프 요트가 떠납니다! 왼쪽, 오른쪽으로 키를 돌리고 초록과 빨강 부표 사이를 지나세요.' : '⛵ 요트가 떠납니다! 왼쪽, 오른쪽으로 키를 돌리고 초록과 빨강 부표 사이를 지나세요.');
  }
  function ashore(arrived) {
    const r = ride; if (!r) return; ride = null; const st = ctx.st; if (st.seat === r.ctl && st.camFloor === WY + .8) st.camFloor = r.floor;
    for (const src of r.notes || []) src?.stop?.();
    tell(''); if (r.view.release() && hypot(st.pos.x - r.px, st.pos.z - r.pz) < 8) { st.pos.set(...r.back); st.vy = 0; st.onGround = true; }
    if (mesh) { mesh.frustumCulled = true; mesh.geometry.setDrawRange(0, meta.hull); moving({ rud: 0 }); moor(0); } if (!arrived) return; const s = save(), first = !s.sailed, t = round(r.t), better = r.clean === GATES.length && (!s.yacht || t < s.yacht); s.sailed = (s.sailed || 0) + 1; if (better) s.yacht = t; ctx.keep(); cue(better ? 'race_fanfare' : 'ripple_chime', .4); if (first) ctx.xp(60, '세빛섬 요트 한 바퀴'); else if (better) ctx.xp(20, '세빛섬 요트 새 기록');
    say(better ? '⛵ 부표 {n}곳을 모두 지나 {t}에 돌아왔어요. 가장 빠른 기록이에요!' : '⛵ 돌아왔어요. 부표 {n}곳 통과, {t} 걸렸어요.', { n: r.clean, t: clock(t) });
  }
  function steer(ctl, dt) {
    const r = ride, st = ctx.st, g = G(); if (!r || r.ctl !== ctl) { if (st.seat === ctl) st.seat = null; return false; } const b = r.b; if (dead || !r.view.active() || hypot(st.pos.x - r.px, st.pos.z - r.pz) > 8) { ashore(false); return false; }
    dt = min(.1, max(0, dt || 0)); r.t += dt; const go = +has('KeyW', 'ArrowUp') - +has('KeyS', 'ArrowDown'), turn = +has('KeyA', 'ArrowLeft') - +has('KeyD', 'ArrowRight'), x = b.x, z = b.z, lee = r.t < 6 || r.home && hypot(x - BERTH.x, z - BERTH.z) < 45; sail(b, dt, go, turn); r.thud -= dt;
    if (!lee && barred(b.x, b.z) && !barred(x, z) || g.coverAt(b.x, b.z) !== 3) { b.x = x; b.z = z; b.v *= -.25; b.gas = min(b.gas, .25); if (r.thud < 0) { r.thud = 3; cue('hit_prop', .25, x, z, { rate: .7 }); say('⚠️ 더 가면 위험해요. 배를 돌리세요.'); } }
    if (!r.home) { const q = through(GATES[r.i], x, z, b.x, b.z); if (q) { if (q > 0) { r.clean++; cue('race_cp', .4); } else say('부표를 비껴갔어요. 다음 부표로 가세요.'); if (++r.i === GATES.length) { r.home = true; r.i = 0; mesh.geometry.setDrawRange(0, meta.hull); say('모두 돌았어요. 가빛섬 서쪽 선착장으로 돌아가세요.'); } else if (q > 0 && r.i === 3) say('🌉 왼쪽은 반포대교예요. 다리 불빛이 물에 비쳐요.'); } }
    const to = r.home ? [BERTH.x, BERTH.z] : GATES[r.i], d = hypot(to[0] - b.x, to[1] - b.z); if (r.home && d < 22) { ashore(true); return false; }
    place(b, r.t); moving(b, r.home ? null : to); const P = st.pos; P.set(b.x + SEAT * sin(b.yaw), mesh.position.y + DECK, b.z + SEAT * cos(b.yaw)); r.px = P.x; r.pz = P.z; st.yaw = b.yaw; st.vy = 0; st.onGround = true; st.walkPhase = 0; g.velVec?.set(0, 0, 0); st.camFloor = WY + .8;
    const who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; if (who) { who.position.copy(P); who.rotation.set(0, st.yaw, 0); } av?.sit?.(.4); if (performance.now() - st.lastMouse > 1800) { st.camYaw += wrap(b.yaw + PI - st.camYaw) * min(1, dt * 1.2); st.camPitch += (.17 - st.camPitch) * min(1, dt * .8); }
    if ((r.chip = (r.chip || 0) - dt) <= 0) { r.chip = .25; tell(r.home ? tr('선착장까지 {d} m, {t}', { d: round(d), t: clock(r.t) }) : tr('{i}/{n}번 부표까지 {d} m, {t}', { i: r.i + 1, n: GATES.length, d: round(d), t: clock(r.t) })); } if ((r.wash = (r.wash || 0) - dt) <= 0 && b.v > 1) { r.wash = 1.4; cue('puddle', .05 + b.v * .012, b.x, b.z, { rate: .6 }); } return true;
  }

  // ---- sitting down
  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
  function rise() { const c = seat; if (!c) return; seat = null; const st = ctx.st; if (c.view.release() && hypot(st.pos.x - c.x, st.pos.z - c.z) < 3) { st.pos.set(...c.back); st.vy = 0; } }
  function sit(q) {
    const g = G(), st = ctx.st; if (dead || !ctx.foot || run) return; const row = q.kind === 'row', y = row ? H(q.x, q.z) + STANDS.h - q.h : g.surfaceAt?.(q.x, q.z, st.pos.y + .8, 1.2) ?? st.pos.y; let age = 0;
    const ctl = dt => { age += dt || .016; if (seat !== ctl || !ctl.view.active() || age > .3 && MOVE.some(k => g.keys.has(k)) || hypot(st.pos.x - q.x, st.pos.z - q.z) > 4) { if (seat === ctl) rise(); else if (st.seat === ctl) st.seat = null; return false; } g.velVec?.set(0, 0, 0); st.pos.set(q.x, y, q.z); st.yaw = q.yaw; st.vy = 0; st.onGround = true; const who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; if (who) { who.position.copy(st.pos); who.rotation.set(0, q.yaw, 0); } if (row) av?.sit?.(q.h); return true; };
    Object.assign(ctl, { x: q.x, z: q.z, focusY: row ? 1 : .78, doing: row ? { sit: q.h } : { do: 'banpo_sit', side: 'R', arg: {}, still: true, upright: true, fresh: true }, back: [st.pos.x, st.pos.y, st.pos.z], seen: 0 }); seat = ctl; ctl.view = takeSeat(ctx, ctl, min(st.camDist, 4.2), .1); st.camYaw = q.yaw + PI; news(q.kind === 'row');
  }
  function news(row) {
    const s = show(now(), hour(), wet()); if (row && !s.on) return say('예빛섬 무대와 큰 화면이 앞에 보여요. 움직이면 일어나요.');
    if (s.on) say('🌈 달빛무지개분수가 춤추고 있어요. 끝날 때까지 {m}분 남았어요.', { m: Math.ceil(s.left) }); else if (s.off) say('⛲ 분수는 11월부터 겨울잠을 자요. 3월 15일 12시에 다시 시작해요. 다리 조명은 해가 지면 켜져요.'); else if (s.wet) say('⛲ 비나 눈이 와서 분수가 쉬어요.'); else if (s.at) say('⛲ 다음 분수 공연은 {t}에 시작해서 20분 동안 해요.', { t: s.at }); else say('⛲ 오늘 공연은 끝났어요. 내일 12시에 다시 시작해요.');
  }

  // ---- the run on Jamsu bridge
  function startRun() { if (dead || run || !ctx.foot || ctx.st.bike) return; run = { current: visitor(ctx), leg: 0, t: 0, left: 0, self: {} }; cue('race_go', .4); say('🏃 출발! 잠수교 가운데까지 달려갔다가 이 자리로 돌아오세요. 모두 840 m예요.'); }
  function stopRun(word) { if (!run) return; run = null; tell(''); if (word) say(word); }
  function runStep(dt, P) {
    const [s, l] = along(P.x, P.z), ev = !run.current() || !ctx.foot || ctx.st.bike ? 'out' : pace(run, dt, s, l, P.y < 13); if (ev === 'out') return stopRun('달리기를 멈췄어요.'); if (ev === 'turn') { cue('race_cp', .45); say('🔁 반환점! 이제 남쪽으로 돌아가세요.'); }
    if (ev === 'done') { const t = round(run.t), v = save(), first = !v.run, best = first || t < v.run; if (best) v.run = t; ctx.keep(); cue(best ? 'race_fanfare' : 'race_cp', .45); if (best) ctx.xp(first ? 50 : 20, '잠수교 달리기'); say(best ? '🏁 잠수교 840 m를 {t}에 달렸어요. 새 기록이에요!' : '🏁 잠수교 840 m를 {t}에 달렸어요. 가장 빠른 기록은 {b}예요.', { t: clock(t), b: clock(v.run) }); return stopRun(); }
    if ((run.chip = (run.chip || 0) - dt) <= 0) { run.chip = .25; tell(tr(run.leg ? '출발점까지 {d} m, {t}' : '반환점까지 {d} m, {t}', { d: round(run.leg ? run.left : max(0, run.left - RUN.turn + RUN.from)), t: clock(run.t) })); }
  }

  const E = {}, cand = (out, key, x, z, d, r, icon, label, go, more) => { const c = E[key] ||= { kind: 'sight' }; Object.assign(c, { x, z, d, r, icon, label, run: go }, more); out.push(c); }, start = onLine(RUN.from), [dx0, dz0] = DOCKS[0], end = DOCKS[0].slice(2);
  const berth = (x, z) => min(hypot(x - dx0, z - dz0), hypot(x - end[0], z - end[1]));
  function near(x, z, out) {
    if (ride) { cand(out, 'home', x, z, 0, 2, '⚓', tr('선착장으로 바로 돌아가기'), () => ashore(false), { s: ride.self, low: -2 }); return; } if (run) { cand(out, 'stop', x, z, 1, 2, '🏃', tr('달리기 그만하기'), () => stopRun('달리기를 멈췄어요.'), { s: run.self, low: 1 }); return; } if (!ctx.foot) return; const y = ctx.P.y;
    const d = berth(x, z); if (d < 5 && y < 9) { const t = tour(now(), hour()), current = visitor(ctx); cand(out, 'board', x, z, d, 5, t.fest ? '🦌' : '⛵', !t.open ? tr('요트 투어 시간 보기') : tr(t.fest ? '루돌프 요트 타기 ({n}원)' : '한강 요트 타기 ({n}원)', { n: t.price.toLocaleString('en-US') }), () => board(current)); }
    const b = hypot(x - BOARD.x, z - BOARD.z); if (b < 2.6) cand(out, 'news', BOARD.x, BOARD.z, b, 2.6, '⛲', tr('분수 공연 시간 보기'), () => news()); const s = hypot(x - start[0], z - start[1]); if (s < 7 && y < 12 && !ctx.st.bike) cand(out, 'run', x, z, s / 3, 7, '🏃', tr('잠수교 달리기 (840 m)'), onFoot(ctx, ...start, 7, startRun));
    if (b >= 2.6 && x > 1450 && x < 1740 && z > 6050 && z < 6260) { const q = seatNear(x, z); if (q && abs(y - H(q.x, q.z)) < 1.6) { const e = hypot(q.x - x, q.z - z); if (e < 4) cand(out, 'sit', q.x, q.z, 1 + e * .2, 4, '🪑', tr(q.kind === 'row' ? '돌계단에 앉기' : '앉아서 강 보기'), onFoot(ctx, q.x, q.z, 4, () => sit(q)), { low: 1 }); } }
  }
  function tick(dt, P) {
    on = true; if (ride && !ride.view.active()) ashore(false); if (seat && !seat.view.active()) rise(); if (run) runStep(dt, P); slowT -= dt; if (slowT <= 0) {
      slowT = .5; glow ||= ctx.scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null; U.uNight.value = glow ? min(1, glow.value) : 0; const d = hypot(P.x - BERTH.x, P.z - BERTH.z); if (!ride) { if (d < 320) draw(); else if (d > 350) undraw(); }
      tick.show = hypot(P.x - 1665, P.z - 6060) < 190 && !!show(now(), hour(), wet()).on; if (tick.show && seat) { seat.seen += .5; if (seat.seen === 40) { const s = save(); if (!s.show) { s.show = 1; ctx.keep(); ctx.xp(60, '달빛무지개분수 공연 보기'); say('🌈 물줄기가 음악에 맞춰 오르내려요. 첫 분수 공연을 보았어요.'); } } }
    }
    if (tick.show) { noteT -= dt; if (noteT <= 0) { noteT = .42; const n = TUNE[noteI++ % TUNE.length]; if (n !== null) cue('note', .34, 1640, 6085, { own: true, rate: 2 ** ((n - 5) / 12) }); } }
  }
  const leave = () => { on = false; ashore(false); rise(); stopRun(); tell(''); undraw(); tick.show = false; };
  return { near, tick, leave, dispose() { dead = true; leave(); mat?.dispose(); }, act: { board, sit, startRun, ashore, news, force: f => { forced = f; } }, get ride() { return ride; }, get run() { return run; }, get seated() { return !!seat; }, get mesh() { return mesh; } };
}
