// Mulbit Square, Yeouido Hangang Park: wading and driving a beach ball through the basin, playing the guitar on the deck, the ball swing by the floating stage.
// What stands there, its sources and its estimates: ../nature/mulbit.js. Hours of the water are those of the park office (April to October, half an hour from 12, 17, 18, 19
//   and 20 o'clock, every hour from 12 to 21 in July and August, Mondays closed for cleaning, Fridays from 18:00; hangang.seoul.go.kr mid=622).
// ESTIMATES made for play: where the jets stand and how high they are, behaviour of the ball, how many listeners come and what they give, street music from 10 to 22
//   o'clock, all of the swing. The tunes are the game's own (../journey/busk-core.js). Water, drops, ball and the lights of the tune are one mesh, one draw call.
import { onFoot, takeSeat } from './outdoor.js';
import { visitor } from '../lib/visitor.js';
import { O, YAW, DIR, SKEW, FL, WATER, RIM, UP, LOW, FALL, BLOCKS, BUSK, BOARDS, SWING, STAGE, at, local, level, korea, filled, running, onStage, swingY, swingFits } from '../nature/mulbit.js';
import { songFor, midiHz } from '../journey/busk-core.js';
const { sin, cos, PI, hypot, min, max, atan2, abs, sqrt, exp, round, floor, sign } = Math, clamp = (v, a, b) => min(b, max(a, v));

// ---------------------------------------------------------------- rules, no game needed (tests/sights-mulbit.mjs)
/** one word for the water: 'run' fountain on, 'pool' water stands, 'winter', 'monday', 'friday' (opens at 18), 'night' */
export const waterState = (m, day, h) => (m < 4 || m > 10 ? 'winter' : day === 1 ? 'monday' : running(m, day, h) ? 'run' : filled(m, day, h) ? 'pool' : day === 5 && h < 18 ? 'friday' : 'night');
export const JETS = Array.from({ length: 24 }, (_, i) => [8 + floor(i / 2) * 9.6, i & 1 ? 11.5 : -10.5]); // s, v
export const BALL_R = .32, FROM = [60, 0], GOAL = UP.s1 - BALL_R - .06;
export const ball = () => ({ s: FROM[0], v: FROM[1], y: 0, vs: 0, vv: 0, vy: 0, spin: 0 });
/** a light ball on ankle-deep water. s runs towards the river, v across; both ends of the basin are slanted, which the sums below leave out (a few cm). p: { s, v, vs, vv }
 *  the wading player, jet: height of the jets 0..1. Returns '', 'touch', 'hit' (a block or an edge), 'jet' or 'goal' */
export function float(b, dt, p, jet = 0) {
  let what = ''; const k = exp(-(b.y > .02 ? .25 : .55) * dt - .05 * hypot(b.vs, b.vv) * dt); b.vs *= k; b.vv *= k; b.s += b.vs * dt; b.v += b.vv * dt; b.vy -= 9.8 * dt; b.y += b.vy * dt; if (b.y <= 0) { b.y = 0; b.vy = b.vy < -1.2 ? -b.vy * .45 : 0; }
  if (p) { const ds = b.s + SKEW * b.v - p.s - SKEW * p.v, dv = b.v - p.v, d = hypot(ds, dv), D = BALL_R + .26; if (d < D && b.y < 1.2) { const n = d > .01 ? ds / d : 1, m = d > .01 ? dv / d : 0, q = (D - d); b.s += (n - SKEW * m) * q; b.v += m * q; const us = p.vs + SKEW * p.vv, go = us * n + p.vv * m, now = (b.vs + SKEW * b.vv) * n + b.vv * m; if (go > now) { const j = go * 1.3 - now; b.vv += m * j; b.vs += (n - SKEW * m) * j; what = 'touch'; } } }
  for (const [s, v, L, W, turn] of BLOCKS) { const ds = b.s + SKEW * b.v - s - SKEW * v, dv = b.v - v, c = cos(turn), e = sin(turn), x = ds * c - dv * e, z = ds * e + dv * c, hx = L / 2 + BALL_R, hz = W / 2 + BALL_R; if (abs(x) < hx && abs(z) < hz && b.y < .4) { const vx0 = (b.vs + SKEW * b.vv) * c - b.vv * e, vz0 = (b.vs + SKEW * b.vv) * e + b.vv * c; let nx = x, nz = z, vx = vx0, vz = vz0; if (hx - abs(x) < hz - abs(z)) { nx = sign(x || 1) * hx; if (vx * x < 0) vx *= -.55; } else { nz = sign(z || 1) * hz; if (vz * z < 0) vz *= -.55; } const u = nx * c + nz * e, w = -nx * e + nz * c, uu = vx * c + vz * e, ww = -vx * e + vz * c; b.v = v + w; b.s = s + SKEW * v + u - SKEW * b.v; b.vv = ww; b.vs = uu - SKEW * ww; if (hypot(vx0 - vx, vz0 - vz) > .8) what = 'hit'; } }
  const lo = UP.v0 + BALL_R, hi = UP.v1 - 1.5; if (b.v < lo || b.v > hi) { b.v = clamp(b.v, lo, hi); if (abs(b.vv) > .5) what = 'hit'; b.vv *= -.6; } if (b.s < BALL_R) { b.s = BALL_R; b.vs = abs(b.vs) * .6; }
  if (jet > .5) for (const [s, v] of JETS) if (b.y < .1 && hypot(b.s - s + SKEW * (b.v - v), b.v - v) < .42) { b.vy = 4.2; b.vv += (b.v < v ? -1 : 1) * 1.6; b.vs -= .8; what = 'jet'; }
  b.spin += hypot(b.vs, b.vv) / BALL_R * dt; if (b.s >= GOAL) { b.s = GOAL; if (what !== 'goal') what = 'goal'; b.vs *= -.4; } return what;
}
/** the tune as steps to play: [beat, midi, lane -1 left, 0 forward, 1 right]. On the beat only, and fewer in the first four bars */
export function chart(song) {
  const N = song.notes.filter(n => n[4] === 'm' && n[0] % 1 === 0 && (n[0] >= 16 || n[0] % 2 === 0)), M = N.map(n => n[1]).sort((a, b) => a - b), lo = M[floor(M.length / 3)], hi = M[floor(M.length * 2 / 3)];
  return N.map(n => [n[0], n[1], n[1] < lo ? -1 : n[1] > hi ? 1 : 0]);
}
export const GOOD = .24, FINE_T = .11, LEAD = 4;
export const player = song => ({ song, notes: chart(song), done: [], i: 0, hits: 0, fine: 0, miss: 0, run: 0, best: 0 });
/** a lane is pressed at `sec` seconds of the tune. Returns the index of the note that was met, or -1 */
export function strike(p, sec, lane) { const q = 60 / p.song.bpm; let best = -1, bd = GOOD; for (let i = p.i; i < p.notes.length && p.notes[i][0] * q < sec + GOOD; i++) { const d = abs(p.notes[i][0] * q - sec); if (!p.done[i] && p.notes[i][2] === lane && d < bd) { bd = d; best = i; } } if (best < 0) { p.run = 0; return -1; } p.done[best] = 1; p.hits++; if (bd < FINE_T) p.fine++; p.best = max(p.best, ++p.run); return best; }
/** notes that went by unplayed; returns how many */
export function pass(p, sec) { let n = 0; const q = 60 / p.song.bpm; while (p.i < p.notes.length && p.notes[p.i][0] * q < sec - GOOD) { if (!p.done[p.i]) { p.miss++; p.run = 0; n++; } p.i++; } return n; }
export const share = p => p.hits / max(1, p.hits + p.miss);
/** listeners standing there now: more with a good share of notes, fewer in the cold and on weekday mornings */
export const listeners = (p, m, h) => min(p.hits < 4 ? 0 : 12, round((m < 3 || m === 12 ? 6 : 12) * (h < 12 ? .6 : 1) * clamp((share(p) - .3) / .6, 0, 1) * clamp(p.hits / 30, .15, 1)));
/** what is in the guitar case afterwards. nth: how many tunes were already played today, the same listeners do not give again */
export const tips = (p, crowd, nth) => (share(p) < .4 ? 0 : floor(crowd * share(p) * .5 / (1 + nth)) * 1000 + (nth === 0 && crowd > 7 && share(p) > .9 ? 5000 : 0));
export const buskHours = h => h >= 10 && h < 22;
// the swing: angle a, speed w. ahead and back: pressed keys. Pushing with the movement drives it, against it brakes
export const LS = 2.08, AMAX = .42, BELL = .33;
export function swing(q, dt, ahead, back) { const push = (ahead ? 1 : 0) - (back ? 1 : 0); q.w += (-9.81 / LS * sin(q.a) + push * .2 * (push * q.w >= -.02 ? 1 : .8) - q.w * .09) * dt; q.a += q.w * dt; if (abs(q.a) > AMAX) { q.a = sign(q.a) * AMAX; if (q.w * q.a > 0) q.w *= -.2; } const out = abs(q.a) > BELL, ring = out && !q.out; q.out = out; if (ring) q.bells = (q.bells || 0) + 1; return ring; }

// ---------------------------------------------------------------- one mesh for the water, the drops, the ball and the lights of the tune
const NS = 6, ND = 14, NOTES = 6, NN = NOTES + 5; // lights: notes on their way, two that were just met, three rings
export function waterShape() {
  const p = [], n = [], c = [], a = []; let k = 0, col = [1, 1, 1];
  const vert = (P, N, A = [0, 0, 0]) => { p.push(...P); n.push(...N); c.push(...col); a.push(k, ...A); }, quad = (A, B, C, D, N, as = []) => { for (const i of [0, 1, 2, 0, 2, 3]) vert([A, B, C, D][i], N, as[i]); };
  const at4 = (s, v) => [s + SKEW * v, v], flat = (s0, s1, v0, v1, y, as) => { const [a0, b0] = at4(s0, v1), [a1, b1] = at4(s1, v1), [a2, b2] = at4(s1, v0), [a3, b3] = at4(s0, v0); quad([a0, y, b0], [a1, y, b1], [a2, y, b2], [a3, y, b3], [0, 1, 0], as); };
  flat(UP.s0, UP.s1, UP.v0, UP.v1, WATER); flat(LOW.s0, LOW.s1, LOW.v0, LOW.v1, WATER);
  k = 1; let run = 0; for (let i = 0; i <= FALL.n; i++) { const s = FALL.s + i * FALL.run, y = i ? RIM - i * FALL.drop - .16 + .03 : WATER, z = RIM - (i + 1) * FALL.drop - .16 + .03, A = [0, run, 0], B = [0, run + FALL.run, 0]; if (i) { flat(s - FALL.run, s, FALL.v0, FALL.v1, y, [A, B, B, A]); run += FALL.run; } if (i < FALL.n) { const [u1, v1] = at4(s + .05, FALL.v1), [u0, v0] = at4(s + .05, FALL.v0), T = [1, run, 0], L = [1, run + y - z, 0]; quad([u1, z, v1], [u0, z, v0], [u0, y, v0], [u1, y, v1], [.9, .3, 0], [L, L, T, T]); run += y - z; } }
  k = 2; JETS.forEach(([s, v], i) => { const [u, w] = at4(s, v); for (const [x, z] of [[1, 0], [0, 1], [.7, .7]]) quad([u - .2 * x, WATER, w - .2 * z], [u + .2 * x, WATER, w + .2 * z], [u + .2 * x, WATER + 2, w + .2 * z], [u - .2 * x, WATER + 2, w - .2 * z], [0, 1, 0], [[i, 0, 0], [i, 1, 0], [i, 1, 1], [i, 0, 1]]); });
  k = 3; for (let i = 0; i < NS * ND; i++) quad([-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0], [0, 1, 0], Array(4).fill([floor(i / ND), (i % ND + .5) / ND, ((i * 7) % 11) / 11]));
  k = 4; for (let i = 0; i < NN; i++) quad([-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 0], [[i, -1, 1], [i, 1, 1], [i, 1, -1], [i, -1, -1]]);
  k = 5; const W = 12, V = 7, S = (i, j) => { const t = i / W * 2 * PI, h = -PI / 2 + PI * j / V; return [cos(h) * cos(t), sin(h), cos(h) * sin(t)]; }; for (let i = 0; i < W; i++) { col = [[.95, .95, .92], [.95, .2, .12], [.95, .95, .92], [.1, .4, .85], [.95, .95, .92], [.98, .75, .08]][floor(i / 2) % 6]; for (let j = 0; j < V; j++) for (const [e, f] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) { const q = S(i + e, j + f); vert(q.map(x => x * BALL_R), q); } }
  return { p: new Float32Array(p), n: new Float32Array(n), c: new Float32Array(c), a: new Float32Array(a) };
}
const VERT = /* glsl */ `
attribute vec4 aK; uniform float uT, uWet, uRun; uniform vec4 uS[${NS}], uN[${NN}], uB; uniform vec3 uAx; varying vec4 vK; varying vec3 vQ;
vec3 turnBall(vec3 v) { float c = cos(uB.w), s = sin(uB.w); return v * c + cross(uAx, v) * s + uAx * dot(uAx, v) * (1. - c); }`, BEGIN = /* glsl */ `
vec3 transformed = position; vK = aK; int kI = int(aK.x + .5); int iI = int(aK.y + .5);
if (kI < 2) { if (uWet < .5) transformed = vec3(0., -900., 0.); }
else if (kI == 2) { float w = .5 + .5 * sin(aK.y * 1.7 + uT * .8), h = uRun * (.55 + .45 * w); transformed.y = ${WATER.toFixed(3)} + (transformed.y - ${WATER.toFixed(3)}) * h; if (uRun < .02) transformed.y = -900.; }
else if (kI == 3) { vec4 S = uS[iI]; float t = uT - abs(S.z), a = aK.z * 6.283 + float(iI), e = .4 + aK.w; vec3 v = vec3(cos(a) * e, 1.6 + 1.9 * aK.w, sin(a) * e) * S.w; vec3 o = vec3(S.x, ${WATER.toFixed(3)}, S.y) + v * t; o.y -= 4.9 * t * t; float z = (.012 + .02 * aK.w) * sqrt(max(S.w, .3)); vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * mat3(modelMatrix); transformed = o + r * position.x * z + vec3(0., position.y * z * 2.6, 0.); if (t < 0. || o.y < ${WATER.toFixed(3)} - .05 || S.w <= 0.) transformed = vec3(0., -900., 0.); }
else if (kI == 4) { vec4 n = uN[iI]; float z = .19 + max(0., n.w - 1.) * .3; transformed = n.w <= 0. ? vec3(0., -900., 0.) : vec3(n.x + position.x * z, ${(RIM + .02).toFixed(3)}, n.y + position.z * z); }
else { transformed = uB.y < -90. ? vec3(0., -900., 0.) : turnBall(position) + uB.xyz; }
vQ = transformed;`;
const FRAG = /* glsl */ `
int kI = int(vK.x + .5); float glow = 0.;
if (kI == 0) { diffuseColor = vec4(.16, .25, .26, .5); }
else if (kI == 1) { float s = vK.z * 2.2 - uT * (vK.y > .5 ? 5. : 2.6), f = .5 + .5 * sin(s * 3.1 + sin(vQ.z * 5. + s * .6) * 1.8), g = .5 + .5 * sin(vQ.z * 23. + sin(s * 2.) * 2.); float w = vK.y > .5 ? .45 + .5 * f * g : .1 + .35 * f * g * g; diffuseColor = vec4(mix(vec3(.3, .4, .42), vec3(.86, .92, .94), w), .35 + .5 * w); }
else if (kI == 2) { float x = abs(vK.z - .5) * 2., y = vK.w, f = fract(y * 3. - uT * 2.3 + vK.y * .37 + x * .5), w = mix(.14, .55, y * y); float d = smoothstep(w, w * .35, x) * (.35 + .65 * smoothstep(0., .5, f) * smoothstep(1., .6, f)) * smoothstep(1., .8, y); if (d < .05) discard; diffuseColor = vec4(vec3(.88, .94, .96), d * .8); }
else if (kI == 3) { diffuseColor = vec4(.9, .95, .97, .8); }
else if (kI == 4) { float r = length(vK.zw); vec4 n = uN[int(vK.y + .5)]; float a = n.z > 9. ? smoothstep(1., .92, r) * smoothstep(.7, .78, r) : smoothstep(1., .8, r) * (.5 + .5 * smoothstep(.2, .6, r)); if (a < .04) discard; vec3 q = n.z < -.5 ? vec3(.08, .4, 1.) : n.z < .5 ? vec3(1., .72, .1) : n.z < 1.5 ? vec3(1., .16, .24) : n.z < 9.5 ? vec3(.55, .8, 1.) : n.z < 10.5 ? vec3(1., .95, .7) : vec3(1., .7, .72); diffuseColor = vec4(q, a * min(1., n.w) * (n.w > 1. ? 2. - n.w : 1.)); glow = 1.; }
`, NORM = /* glsl */ `
if (kI < 2) { vec2 q = vQ.xz; vec2 w = q + vec2(sin(q.y * .83 + uT * .3) + .6 * sin(q.x * .37 - q.y * 1.9), sin(q.x * .71 - uT * .26) + .6 * sin(q.y * .43 + q.x * 2.1)) * .7; vec2 g = vec2(cos(w.x * 4.3 + w.y * 2.9 + uT * 1.7) + .7 * cos(w.x * 8.9 - w.y * 6.1 - uT * 2.5), cos(w.y * 5.1 - w.x * 2.3 - uT * 1.5) + .7 * cos(w.y * 9.7 + w.x * 5.3 + uT * 2.3)) * .014 * exp(-length(vViewPosition) * .012);
 for (int i = 0; i < ${NS}; i++) { vec4 S = uS[i]; vec2 d = q - S.xy; float r = length(d), t = uT - abs(S.z); if (t > 0. && t < 2.6 && S.w > 0.) { float w = r - t * 1.1; g += d / max(r, .05) * cos(w * 16.) * exp(-w * w * 9.) * exp(-t * 1.4) * .4 * min(1.2, S.w); } }
 if (uRun > .1 && kI == 0) { vec2 c = vec2(mod(q.x - ${SKEW} * q.y - 3.2, 9.6) - 4.8, q.y > .5 ? q.y - 11.5 : q.y + 10.5); float r = length(c); g += c / max(r, .05) * cos(r * 9. - uT * 9.) * exp(-r * .8) * .22 * uRun; }
 g += vec2(cos(w.x * 15.1 + w.y * 9.3 + uT * 3.6), cos(w.y * 14.3 - w.x * 10.7 - uT * 3.9)) * .012 * exp(-length(vViewPosition) * .05);
 float lit = smoothstep(-.09, .15, g.x * .8 + g.y); diffuseColor.rgb = kI == 0 ? mix(vec3(.07, .15, .17), vec3(.4, .52, .56), lit * lit) : diffuseColor.rgb; if (kI == 0) diffuseColor.a = .5 + .14 * lit;
 normal = normalize((viewMatrix * vec4(g.x * 1.6, 1., g.y * 1.6, 0.)).xyz); } else if (kI < 4) normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);`;

// ---------------------------------------------------------------- in the game
const pressed = (k, a, b) => k.has(a) || k.has(b);
export async function create(ctx) {
  const S = () => ctx.save('mulbit'), P = () => ctx.P, npc = () => { const g = ctx.G(); return typeof g.npc === 'function' ? g.npc() : g.npc; };
  let fx = null, U = null, bench = null, clock = 0, slow = 0, wetNow = 'winter', built = null, foot = 0, lastS = null, lastV = 0, si = 0, waded = false, air = false, dead = false, game = null, home = 0, act = null, seat = null, crew = null, host = null, crewKey = '', sy = 0, live = null;
  const b = ball(), me = { s: 0, v: 0, vs: 0, vv: 0 }, today = () => { const k = korea(); return k.getUTCFullYear() * 1e4 + (k.getUTCMonth() + 1) * 100 + k.getUTCDate(); }, day = () => korea().getUTCDay(), sec = t => t.toFixed(1);
  const state = () => waterState(ctx.month, day(), ctx.hour), wet = () => wetNow === 'run' || wetNow === 'pool', uv = (s, v) => [s + SKEW * v, v];
  const inPool = (s, v) => (s > UP.s0 && s < UP.s1 && v > UP.v0 && v < UP.v1) || (s > LOW.s0 && s < LOW.s1 && v > LOW.v0 && v < LOW.v1);

  // the game hands out no Vector4; a Quaternion holds four numbers just as well and three sends it the same way
  function draw() {
    if (fx || dead) return; const T = ctx.THREE, d = waterShape(), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(d.p, 3)); g.setAttribute('normal', new T.BufferAttribute(d.n, 3)); g.setAttribute('color', new T.BufferAttribute(d.c, 3)); g.setAttribute('aK', new T.BufferAttribute(d.a, 4));
    U = { uT: { value: 0 }, uWet: { value: 0 }, uRun: { value: 0 }, uB: { value: new T.Quaternion(0, -99, 0, 0) }, uAx: { value: new T.Vector3(1, 0, 0) }, uS: { value: Array.from({ length: NS }, () => new T.Quaternion(0, 0, -9, 0)) }, uN: { value: Array.from({ length: NN }, () => new T.Quaternion(0, 0, 0, 0)) } };
    const m = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: .16, metalness: 0, side: T.DoubleSide, envMapIntensity: .45 }); m.customProgramCacheKey = () => 'mulbit-water';
    m.onBeforeCompile = q => { Object.assign(q.uniforms, U); q.vertexShader = VERT + '\n' + q.vertexShader.replace('#include <begin_vertex>', BEGIN).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = aK.x > 4.5 ? turnBall(normal) : normal;'); q.fragmentShader = `uniform float uT, uRun; uniform vec4 uS[${NS}], uN[${NN}]; varying vec4 vK; varying vec3 vQ;\n` + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + NORM).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (glow > .5) totalEmissiveRadiance += diffuseColor.rgb * .85; else if (kI == 2 || kI == 3) totalEmissiveRadiance += vec3(.16, .18, .19);'); };
    fx = new T.Mesh(g, m); fx.name = 'sight-mulbit-water'; fx.position.set(O[0], 0, O[1]); fx.rotation.y = YAW; fx.frustumCulled = false; fx.receiveShadow = true; fx.renderOrder = 2; ctx.scene.add(fx);
    ctx.scene.userData.mulbitWater = fx.id;
  }
  function undraw() {
    if (!fx) return;
    if (ctx.scene.userData.mulbitWater === fx.id) delete ctx.scene.userData.mulbitWater;
    fx.removeFromParent(); fx.geometry.dispose(); fx.material.dispose(); fx = U = null;
  }
  function splash(s, v, power, sound = 'puddle') { if (!U) return; const q = U.uS.value[si = (si + 1) % NS], [x, z] = uv(s, v); q.set(x, z, clock, power); if (sound) { const [wx, wz] = at(s, v); ctx.cue(sound, min(.6, .18 + power * .22), wx, wz, { rate: .95 + .1 * ((si * 3) % 4) / 3 }); } }

  function hours() {
    const w = state(); ctx.cue('kiosk_tap', .3); if (w === 'winter') ctx.say('물빛광장 물은 4월부터 10월까지 채워요. 지금은 마른 바닥에서 쉬거나 거리 공연을 할 수 있어요.'); else if (w === 'monday') ctx.say('월요일은 물을 빼고 청소하는 날이에요.'); else if (w === 'friday') ctx.say('금요일은 저녁 6시부터 물을 채워요.');
    else if (w === 'run') ctx.say('지금 분수가 나오고 있어요. 매번 30분씩 나와요.'); else ctx.say(ctx.month === 7 || ctx.month === 8 ? '분수는 낮 12시부터 밤 9시까지 매시 정각에 30분씩 나와요.' : '분수는 12시, 17시, 18시, 19시, 20시 정각에 30분씩 나와요.');
  }
  // ---- wading and the ball
  function kickOff() { if (game || !wet()) return; Object.assign(b, ball()); game = { current: visitor(ctx), t: 0, on: false, px: 0 }; ctx.cue('race_beep', .4); ctx.say('물공을 강 쪽 끝까지 몰고 가요. 몸으로 밀고, 가까이서 차면 멀리 가요.'); }
  function kick() { const y = ctx.st.yaw, u = sin(y) * DIR[0] + cos(y) * DIR[1], w = -sin(y) * DIR[1] + cos(y) * DIR[0]; b.vv += w * 5; b.vs += (u - SKEW * w) * 5; b.vy = 2; if (game) game.on = true; splash(b.s, b.v, 1.5, 'pond_splash'); }
  function goal() { const t = game.t, o = S(), old = o.ball || 0; game = null; home = 4; splash(b.s - .4, b.v, 2, 'pond_splash'); if (!old || t < old) { o.ball = +t.toFixed(2); ctx.keep(); } if (!old) { ctx.cue('reward', .5); ctx.say('도착! {t}초 만에 물공을 강 쪽 끝까지 몰았어요.', { t: sec(t) }); ctx.xp(20, '물빛광장 물공 몰기'); } else if (t < old) { ctx.cue('race_fanfare', .5); ctx.say('새 기록! {t}초예요. 지난 기록은 {b}초였어요.', { t: sec(t), b: sec(old) }); ctx.xp(5, '물빛광장 물공 몰기'); } else { ctx.cue('laugh_f', .4); ctx.say('도착! {t}초예요. 내 최고 기록은 {b}초예요.', { t: sec(t), b: sec(old) }); } }
  function pool(dt) {
    const p = P(), [s, v] = local(p.x, p.z), on = ctx.st.mode === 'walk' && inPool(s, v), low = on && p.y < WATER + .02; me.vs = lastS == null ? 0 : clamp((s - lastS) / max(dt, .001), -9, 9); me.vv = lastS == null ? 0 : clamp((v - lastV) / max(dt, .001), -9, 9); lastS = s; lastV = v; me.s = s; me.v = v; const go = hypot(me.vs, me.vv);
    if (on && !low && p.y > WATER + .15) air = true; if (low && air) { air = false; splash(s, v, 1.7, 'pond_splash'); } if (!on) air = false;
    if (low && go > .5 && go < 9) { foot -= dt * (1.2 + go * .45); if (foot <= 0) { foot = 1; splash(s, v, min(1.3, .45 + go * .14)); } if (!waded) { waded = true; const o = S(); if (!o.wade) { o.wade = 1; ctx.keep(); ctx.xp(10, '물빛광장 물놀이'); } ctx.say(ctx.month < 6 || ctx.month > 9 ? '물이 발목까지 차요. 아직 차가워서 정신이 번쩍 들어요.' : '물이 발목까지 와요. 시원해요. 뛰면 물이 크게 튀어요.'); } }
    const e = hypot(s - b.s, v - b.v) < 40 ? float(b, min(dt, .05), low ? me : null, U.uRun.value) : ''; if (e === 'hit' || e === 'jet') splash(b.s, b.v, .8); else if (e === 'touch' && game) game.on = true;
    if (game) { if (game.on) game.t += dt; if (b.s >= GOAL) goal(); else if (game.t > 150 || !wet() || hypot(s - b.s, v - b.v) > 45 || ctx.st.mode !== 'walk') { game = null; home = 1; ctx.say('물공 몰기를 그만뒀어요.'); } } else if (home > 0 && (home -= dt) <= 0) Object.assign(b, ball());
    const [bu, bw] = uv(b.s, b.v), n = hypot(b.vs + SKEW * b.vv, b.vv); U.uB.value.set(bu, WATER + BALL_R * .86 + b.y + .012 * sin(clock * 2.2), bw, b.spin); if (n > .05) U.uAx.value.set(b.vv / n, 0, -(b.vs + SKEW * b.vv) / n);
  }

  // ---- people: a few who cool their feet, the listeners, the band on the stage. How many is an estimate
  const guest = (id, x, z, y, yaw, o) => ({ id: 'mulbit/' + id, x, z, y, yaw, mode: 'stand', ...o }), GOES = [[0, 1.8], [1, -2.2], [2, 2.6], [3, -1.7], [4, 3.3], [5, -3.4], [6, 2], [7, -2.8], [8, 4], [9, -4.1], [10, 1.5], [11, -1.5]];
  function people(kind) {
    const N = npc(); if (!kind || !N || N !== host || N.guestOnly || ctx.G().home?.room) {
      if (host && host.guests === crew) host.guests = []; crew = host = null; crewKey = '';
      if (!kind || !N || N.guestOnly || ctx.G().home?.room) return;
    } if (N.guests?.length && N.guests !== crew) return; if (crewKey === kind) return; const old = crew; crewKey = kind;
    if (kind === 'stage') { const n = STAGE.n, t = [n[1], -n[0]], yaw = atan2(n[0], n[1]), on = (id, a, f, y, o) => guest(id, STAGE.x + t[0] * a + n[0] * f, STAGE.z + t[1] * a + n[1] * f, y, o?.mode === 'sit' || o?.look ? yaw + PI : yaw, o); crew = [on('b0', 0, 6.4, STAGE.y + .8, { duty: true }), on('b1', -2.4, 5.6, STAGE.y + .8, { duty: true }), on('b2', 2.4, 5.6, STAGE.y + .8, { duty: true })]; for (let i = 0; i < 9; i++) { const a = -9 + i * 2.2, f = 30 + (i * 5) % 7, q = on('v' + i, a, f, 0, { look: true }); if (hypot(q.x - SWING.x, q.z - SWING.z) < 5.6) continue; q.y = ctx.G().surfaceAt?.(q.x, q.z, 9, 3) ?? ctx.G().heightAt(q.x, q.z); crew.push(q); } }
    else { crew = []; if (wet() && ctx.month > 4 && ctx.month < 10 && ctx.hour > 11 && ctx.hour < 21) for (const [i, [bi, e, sit]] of [[0, .8, 1], [2, .85, 1], [4, .75, 1], [3, 0, 0], [5, 0, 0], [7, 0, 0], [8, 0, 0]].entries()) { const [s, v, L, , turn, lo, hi] = BLOCKS[bi], [x, z] = at(s, v), k = (e - .5) * L, a = YAW + turn, px = x + cos(a) * k * (sit ? 1 : 0), pz = z - sin(a) * k * (sit ? 1 : 0), [ox, oz] = sit ? [sin(a) * .3, cos(a) * .3] : [sin(i * 2.4) * 2.4, cos(i * 2.4) * 2.4]; crew.push(guest('w' + i, px + ox, pz + oz, FL, sit ? a : i * 2.4 + PI, sit ? { mode: 'sit', seatHeight: lo + (hi - lo) * e } : i === 5 ? { kid: true, age: 9 } : {})); } if (kind === 'busk') for (const [i, d] of GOES) { const [x, z] = at(BUSK.s + sign(d) * 15, -25 + (i % 4)); crew.push(guest('l' + i, x, z, -1e4, 0, { goal: [BUSK.s + d, -24.4 + (i % 3) * 1.25], from: [BUSK.s + sign(d) * 15, -24.4 + (i % 3) * 1.25], k: 0, came: 0 })); } }
    if (!crew.length && !old) { crew = null; return; } host = N; N.guests = crew;
  }
  function listen(dt, want) { if (!crew) return 0; let i = 0, n = 0; for (const q of crew) { if (!q.goal) continue; const come = i++ < want; if (come) n++; const L = abs(q.goal[0] - q.from[0]), was = q.k; q.k = clamp(q.k + (come ? 1 : -1) * dt * 1.35 / L, 0, 1); q.y = q.k > 0 ? RIM : -1e4; const s = q.from[0] + (q.goal[0] - q.from[0]) * q.k, [x, z] = at(s, q.goal[1]); q.x = x; q.z = z; const moving = q.k !== was; q.mode = moving ? 'walk' : 'stand'; const [bx, bz] = at(BUSK.s, BUSK.v), fl = sign(q.goal[0] - q.from[0]) * (come ? 1 : -1); q.yaw = moving ? atan2(DIR[0] * fl, DIR[1] * fl) : atan2(bx - x, bz - z); q.smile = .7; } return n; }

  // ---- playing the guitar on the deck
  const [BX, BZ] = at(BUSK.s, BUSK.v);
  function busk() {
    const s = ctx.st; if (dead || act || s.seat) return; if (!buskHours(ctx.hour)) return ctx.say('거리 공연은 아침 10시부터 밤 10시까지만 할 수 있어요.'); draw(); const o = S(), song = songFor('mulbit|' + today() + '|' + (o.day === today() ? o.songs || 0 : 0)), p = player(song);
    act = { p, t: -LEAD * 60 / song.bpm, n: 0, lane: 9, view: takeSeat(ctx, play, 4.6, .42), end: 0, crowd: 0, count: 0, auto: true }; P().set(BX, RIM, BZ); s.camYaw = YAW + PI; ctx.G().velVec?.set(0, 0, 0); people('busk'); ctx.say('불빛이 발 앞 고리에 닿을 때 왼쪽, 앞, 오른쪽을 눌러요. 곡 이름은 {name}.', { name: ctx.tr(song.title) });
  }
  const note = (midi, gain, x, z) => ctx.cue('note', gain, x, z, { own: true, rate: midiHz(midi) / 262.4 });
  function play(dt) {
    const s = ctx.st, a = act, p = P(); if (!a || !a.view.active() || hypot(p.x - BX, p.z - BZ) > 4) { hush(false); return false; } dt = min(.1, dt || 0); const k = ctx.G().keys, q = 60 / a.p.song.bpm, N = a.p.notes, all = a.p.song.notes, bu = BUSK.s + SKEW * BUSK.v; a.t += dt;
    const c = floor(a.t / q) + LEAD; if (c >= a.count && a.count < LEAD) { a.count = c + 1; ctx.cue('switch', .4); }
    const lane = pressed(k, 'KeyA', 'ArrowLeft') ? -1 : pressed(k, 'KeyD', 'ArrowRight') ? 1 : pressed(k, 'KeyW', 'ArrowUp') ? 0 : 9; if (lane !== a.lane) { a.lane = lane; if (lane !== 9 && a.t > -GOOD && !a.end) { const i = strike(a.p, a.t, lane); if (i >= 0) { note(N[i][1], .5); a.auto = true; U.uN.value[NOTES + (i % 2)].set(bu - lane * .62, BUSK.v + .95, lane, 1.95); } else { ctx.cue('step_land', .16); a.auto = false; } } }
    while (a.n < all.length && all[a.n][0] * q <= a.t) { const n = all[a.n++]; if (n[4] === 'b') note(n[1] + 12, .2); else if (n[0] % 1 && a.auto) note(n[1], .26); } if (pass(a.p, a.t)) a.auto = false;
    for (let j = 0, i = a.p.i; j < NOTES; j++) { const n = N[i + j], u = U.uN.value[j]; if (!n || a.p.done[i + j]) { u.w = 0; continue; } const far = (n[0] * q - a.t) / (5 * q); u.set(bu - n[2] * .62, BUSK.v + .95 + far * 6, n[2], far > 1 || far < -.1 ? 0 : min(1, (1 - far) * 4)); }
    for (let j = 0; j < 2; j++) { const u = U.uN.value[NOTES + j]; if (u.w > 1) u.w = u.w - dt * 3 > 1 ? u.w - dt * 3 : 0; } // the notes just met spread out and fade
    for (let j = -1; j < 2; j++) U.uN.value[NN - 2 + j].set(bu - j * .62, BUSK.v + .95, 10 + j, a.end ? 0 : 1);
    a.want = a.end ? a.crowd : max(a.crowd, listeners(a.p, ctx.month, ctx.hour)); if (a.want > a.crowd) a.crowd = a.want;
    if (!a.end && a.t > (a.p.song.beats + 1) * q) { a.end = a.t; finish(); } if (a.end && a.t > a.end + 2.5) { hush(true); return true; }
    p.set(BX, RIM, BZ); s.yaw = YAW; s.vy = 0; s.onGround = true; ctx.G().velVec?.set(0, 0, 0); const who = ctx.G().getPerson?.(); if (who) { who.position.copy(p); who.rotation.set(0, YAW, 0); } return true;
  }
  play.focusY = 1.2; play.doing = { do: 'guitar', side: 'R', still: true };
  async function finish() {
    const a = act, o = S(), d = today(), current = visitor(ctx); if (o.day !== d) { o.day = d; o.songs = 0; } const won = tips(a.p, a.crowd, o.songs), pc = round(share(a.p) * 100), old = o.busk || 0; o.songs++; if (pc > old) o.busk = pc; ctx.keep(); if (a.crowd) { ctx.cue('laugh_f', .4); ctx.cue('reward', .4); }
    if (won) { const q = await ctx.G().ensureQuests().catch(() => null); if (!current()) return; q?.addWon?.(won); ctx.say('연주 끝! {p}% 맞췄어요. {n}명이 듣고 기타 가방에 {w}원을 놓고 갔어요.', { p: pc, n: a.crowd, w: won.toLocaleString('en-US') }); } else ctx.say(a.crowd ? '연주 끝! {p}% 맞췄어요. {n}명이 끝까지 들어 줬어요.' : '연주 끝! {p}% 맞췄어요. 다음에는 들어 줄 사람이 올 거예요.', { p: pc, n: a.crowd }); if (!old && pc >= 50) ctx.xp(30, '물빛광장 거리 공연');
  }
  function hush() { const a = act; if (!a) return; act = null; a.view.release(); if (U) for (const u of U.uN.value) u.w = 0; }

  // ---- the ball swing
  const fwd = [sin(SWING.yaw), cos(SWING.yaw)];
  function hang() { if (bench || dead) return; sy = swingY(ctx.G().heightAt); const a = ctx.sculpt().at(0, 0, 0), wood = [.62, .3, .14], y = -LS - .02; a.box(0, y - .06, 0, 1.5, .06, .44, wood, { bottom: true }); for (let i = 0; i < 4; i++) a.box(0, y + .1 + i * .13, -.24 - i * .012, 1.5, .1, .03, wood, { bottom: true }); for (const e of [-.78, .78]) { a.box(e, y - .08, -.02, .05, .62, .5, [.12, .12, .13], { bottom: true }); a.bar([e, y + .5, -.2], [e, 0, 0], .012, .012, 4, [.5, .5, .5]).bar([e, y + .5, .2], [e, 0, 0], .012, .012, 4, [.5, .5, .5]); } for (let i = 0; i < 5; i++) a.box(-.5 + i * .25, -.42 - .05 * (i & 1), .02, .05, .08, .05, [.7, .55, .2], { bottom: true }); bench = ctx.mesh(a, 'mulbit-swing'); bench.position.set(SWING.x, sy + .5 + LS, SWING.z); bench.rotation.order = 'YXZ'; bench.rotation.y = SWING.yaw; ctx.scene.add(bench); }
  function unhang() { if (bench) { bench.removeFromParent(); bench.geometry.dispose(); bench = null; } }
  const idle = { a: 0, w: 0 };
  function sit() { const s = ctx.st; if (seat || s.seat || !bench) return; seat = { q: idle, view: takeSeat(ctx, ride, 5.4, .12), px: SWING.x, pz: SWING.z }; idle.bells = 0; idle.w += .25; P().set(SWING.x, sy, SWING.z); s.camYaw = SWING.yaw + PI + .5; ctx.G().velVec?.set(0, 0, 0); ctx.say('앞으로 갈 때 앞, 뒤로 갈 때 뒤를 눌러 굴러요. 높이 올라가면 종이 울려요.'); }
  function ride(dt) {
    const s = ctx.st, p = P(), r = seat; if (!r || !r.view.active() || hypot(p.x - r.px, p.z - r.pz) > 4) { off(false); return false; } const k = ctx.G().keys, q = r.q; dt = min(.05, dt || 0); if (pressed(k, 'KeyA', 'ArrowLeft')) s.camYaw += dt; if (pressed(k, 'KeyD', 'ArrowRight')) s.camYaw -= dt;
    if (swing(q, dt, pressed(k, 'KeyW', 'ArrowUp'), pressed(k, 'KeyS', 'ArrowDown'))) { const t = [84, 88, 91, 96, 91, 88]; note(t[q.bells % 6], .3); if (q.bells === 10) { const o = S(); ctx.cue('laugh_f', .3); ctx.say('종이 열 번 울렸어요. 강바람이 시원해요.'); if (!o.swing) { o.swing = 1; ctx.keep(); ctx.xp(15, '강바람 그네'); } } }
    const d = LS * sin(q.a); r.px = SWING.x + fwd[0] * (d + .02); r.pz = SWING.z + fwd[1] * (d + .02); p.set(r.px, sy + LS * (1 - cos(q.a)) + .02, r.pz); s.yaw = SWING.yaw; s.vy = 0; s.onGround = true; ctx.G().velVec?.set(0, 0, 0); const g = ctx.G(), who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; if (who) { who.position.copy(p); who.rotation.set(0, SWING.yaw, 0); } av?.sit?.(.46); return true;
  }
  ride.focusY = 1; ride.doing = { sit: .46, off: true };
  function off() { const r = seat, s = ctx.st, p = P(); if (!r) return; seat = null; if (r.view.release() && hypot(p.x - r.px, p.z - r.pz) < 4) { p.set(SWING.x + fwd[0] * 2.5, sy + .02, SWING.z + fwd[1] * 2.5); s.vy = 0; s.onGround = true; } }

  return {
    near(x, z, out) {
      const add = (px, pz, r, icon, label, run, low) => { const d = hypot(px - x, pz - z); if (d <= r) out.push({ kind: 'sight', x: px, z: pz, d, r, icon, label, run: low ? run : onFoot(ctx, px, pz, r, run), ...(low ? { low } : null) }); };
      if (act) return add(x, z, 2, '🎸', ctx.tr('연주 그만하기'), () => hush(), -1); if (seat) return add(x, z, 2, '🔔', ctx.tr('그네에서 내리기'), () => off(), -1); if (!ctx.foot) return;
      if (bench) add(SWING.x, SWING.z, 2.6, '🔔', ctx.tr('강바람 그네 타기'), sit); if (!built) return;
      add(BX, BZ, 2.4, '🎸', ctx.tr('기타 치며 거리 공연 하기'), busk); for (const [s, v] of BOARDS) { const [px, pz] = at(s, v); add(px, pz, 2.2, '⛲', ctx.tr('분수 시간 보기'), hours); }
      if (wet() && fx) { const [px, pz] = at(b.s, b.v); if (hypot(px - x, pz - z) < 1.5) add(px, pz, 1.5, '🏐', game ? ctx.tr('물공 힘껏 차기') : ctx.tr('물공 몰기 시작'), game ? kick : kickOff); }
    },
    tick(dt, p) {
      if (act && !act.view.active()) hush(); if (seat && !seat.view.active()) off();
      if (game && (!game.current() || !ctx.foot || !fx || !wet())) { game = null; Object.assign(b, ball()); }
      clock += dt; slow -= dt; const [s, v] = local(p.x, p.z), dPool = hypot(max(0, -s, s - 190), max(0, abs(v) - 28)), dBall = hypot(p.x - SWING.x, p.z - SWING.z);
      if (slow <= 0) {
        slow = .5; const g = ctx.G(); if (g.heightAt && !built) built = level(g.heightAt); wetNow = state(); const want = built && dPool < 110 && (wet() || !!act); if (want) draw(); else if (fx && !act) undraw(); if (!wet()) waded = false;
        if (dBall < 45 && g.heightAt && swingFits(g.heightAt)) hang(); else if (bench && !seat) unhang();
        const show = onStage(ctx.month, day(), ctx.hour) && hypot(p.x - STAGE.x, p.z - STAGE.z) < 75; if (!act && !crew?.some(q => q.goal && q.k > 0)) people(show ? 'stage' : built && dPool < 60 && wet() ? 'pool' : ''); if (show && !live) { const song = songFor('stage|' + today() + '|' + floor(ctx.hour * 12)); live = { song, t: -1, n: 0 }; } else if (!show) live = null;
      }
      if (act || crew?.length) listen(dt, act ? act.want || 0 : 0);
      if (live) { const L = live, q = 60 / L.song.bpm; L.t += dt; while (L.n < L.song.notes.length && L.song.notes[L.n][0] * q <= L.t) { const n = L.song.notes[L.n++]; note(n[1] + (n[4] === 'b' ? 12 : 0), n[4] === 'b' ? .3 : .45, STAGE.x, STAGE.z); } if (L.t > L.song.beats * q + 5) live = null; }
      if (bench) { if (!seat && abs(idle.a) + abs(idle.w) > .002) swing(idle, min(dt, .05), 0, 0); bench.rotation.x = -idle.a; }
      if (!fx) { lastS = null; return; } U.uT.value = clock; const on = wet(); U.uWet.value = on ? 1 : 0; const run = wetNow === 'run' ? 1 : 0; U.uRun.value += clamp(run - U.uRun.value, -dt * .4, dt * .4); if (on) pool(dt); else { U.uB.value.y = -99; lastS = null; }
    },
    leave() { hush(); off(); if (crew) people(''); game = null; live = null; Object.assign(b, ball()); undraw(); unhang(); waded = false; built = null; },
    dispose() { this.leave(); dead = true; },
    get act() { return act; }, get seat() { return seat; }, get game() { return game; }, get crew() { return crew; }, get fx() { return fx; }, b, busk, sit, kick, kickOff,
  };
}
