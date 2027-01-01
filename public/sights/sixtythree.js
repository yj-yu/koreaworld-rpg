// A visit to the 63 Building: the observatory on floor 60 and the open roof on floor 63 ("63 Sky Picnic"), over the running game's own city and river.
// Sourced (read in December 2026): the old aquarium and the 63 Art gallery closed in 2024; the observatory reopened on 4 June 2026 on floor 60 with a hall of
//   mirrors whose blinds come down for a show of light and go up again to show the city, a hall of glowing balls, and the open roof of floor 63 with its
//   helipad, reached by 63 stairs (mediawatch.kr, trvlogue.com, kr.trip.com). Daily 10:00 to 22:00, last tickets 21:30; adults 27,000 won at the desk; entrance through the
//   white annex; the roof shuts in rain or strong wind and the ticket is then stamped for another visit within three months (mom-mom.net, kr.trip.com). A hammock on the roof (trvlogue.com).
// ESTIMATES: plan and furniture of the floor, floor height, lift speed 9 m/s, length and pictures of the show, number of visitors.
// How it works: the player really stands at that height, so the world keeps loading and drawing round them. One mesh with a small shader of its own (one draw) is the whole floor
//   and the lift; its mirrors work out what they show from the plan of the room. The tower's outer shell is not drawn (its depth test never passes, shadows stay) while the player is behind its glass.
export const YAW = .669, H60 = 237.6, H63 = 249.62, TOP = 3.7, FARE = 27000, OPEN = 10, LAST = 21.5, SHUT = 22, STAMP_DAYS = 90, SHOW = 17;
const { abs, atan2, asin, sin, cos, hypot, max, min, PI, floor, round } = Math, DEG = 180 / PI;
const wrap = a => atan2(sin(a), cos(a));

// ---- plain rules, tested by tests/sights-sixtythree.mjs
/** open, or why not: 'early', 'late' (no more tickets), 'shut' */
export const openAt = h => (h < OPEN ? 'early' : h >= SHUT ? 'shut' : h >= LAST ? 'late' : 'open');
export const roofShut = w => /rain|storm|snow|typhoon|shower|thunder/.test(w || '');
export const stampGood = (at, now) => at > 0 && now >= at && now - at < STAMP_DAYS * 864e5;
/** The lift t seconds after it leaves: share of the way k, speed v (m/s), floor number, done. */
export function liftAt(t, H = H60, V = 9, A = 1.2) {
  const ta = V / A, sa = V * V / A / 2, T = (H - 2 * sa) / V + 2 * ta; t = max(0, min(T, t));
  const s = t < ta ? A * t * t / 2 : t < T - ta ? sa + V * (t - ta) : H - A * (T - t) ** 2 / 2, v = t < ta ? A * t : t < T - ta ? V : A * (T - t);
  return { k: s / H, v, floor: max(1, min(60, floor(1 + s / H * 59 + .02))), done: t >= T, T };
}
/** Pressure in the ears: grows while the height changes, a swallow lets it go. Popping counts once per 80 m or so. */
export function ears() { let p = 0; return { get p() { return p; }, move(dm) { p = min(1, p + abs(dm) / 78); return p; }, get tight() { return p >= .8; }, swallow() { const was = p >= .8; p = 0; return was; } }; }
// Plan of floor 60, metres: u along the tower (+u north east), v across (+v south east). Core with the lift in its north west side.
export const HALF = [25.2, 12.25], CORE = [-13, -4.5, 7, 4.5], CAB = [-5, -4.5, -2.6, -2.2], ROOF = [-19.3, -3.7, 10.5, 5.9];
const BOXES = [[-13, -4.5, -5, 4.5], [-2.6, -4.5, 7, 4.5], [-5, -2.2, -2.6, 4.5], [12.5, -1.1, 15.1, -.45], [12.5, .45, 15.1, 1.1], [-23.2, -1.5, -22, 1.5], [7, -1.5, 8.1, 1.5]];
export const SCOPES = [[-9, -11.1], [23.9, 0], [2, 11.1], [-23.9, -7.5]];
export const blocked = (u, v, door = true, pad = .28) => {
  if (abs(u) > HALF[0] - .55 || abs(v) > HALF[1] - .55) return true;
  if (u > CAB[0] - pad && u < CAB[2] + pad && v > CAB[1] - pad && v < CAB[3] + pad && (v > CAB[1] || u > CAB[0] + .3 && u < CAB[2] - .3)) return u < CAB[0] + .3 || u > CAB[2] - .3 || v > CAB[3] - .3 || !door && v < CAB[1] + .45;
  for (const [a, b, c, d] of BOXES) if (u > a - pad && u < c + pad && v > b - pad && v < d + pad) return true;
  for (const [a, b] of SCOPES) if (hypot(u - a, v - b) < .42) return true;
  return false;
};
/** Is the way out through the glass free of the core, looking from (u, v) along (du, dv)? */
export function seesOut(u, v, du, dv) {
  let t0 = 0, t1 = 1e9; for (const [p, d, a, b] of [[u, du, CORE[0], CORE[2]], [v, dv, CORE[1], CORE[3]]]) { if (abs(d) < 1e-9) { if (p < a || p > b) return true; continue; } const x = (a - p) / d, y = (b - p) / d; t0 = max(t0, min(x, y)); t1 = min(t1, max(x, y)); }
  return t0 >= t1;
}
// name, latitude, longitude, metres above the sea of the point to look at. Near ones first in a round, see pick().
export const MARKS = [['남산서울타워', 37.55117, 126.98823, 380], ['국회의사당', 37.53186, 126.91401, 45], ['파크원 타워', 37.5267, 126.9276, 230], ['롯데월드타워', 37.51257, 127.10252, 330], ['한강대교와 노들섬', 37.5177, 126.9588, 15], ['밤섬', 37.5385, 126.9292, 6], ['북한산', 37.6587, 126.978, 700], ['관악산', 37.4449, 126.9641, 560], ['용산역 앞 고층 건물', 37.5285, 126.9690, 110], ['원효대교', 37.5253, 126.9447, 20], ['서울월드컵경기장', 37.56826, 126.8972, 45]];
/** Six for a round: which ones changes with the seed, the order goes round the horizon so that the player walks once about the floor. */
export function pick(seed, n = 6) { const a = MARKS.map((m, i) => [((sin((i + 1) * 91.7 + seed * 13.3) * 43758.5) % 1 + 1) % 1, i]).sort((x, y) => x[0] - y[0]).slice(0, n).map(x => x[1]); const az = i => (atan2(MARKS[i][2] - 126.94028, (MARKS[i][1] - 37.51981) * 1.257) + 2 * PI) % (2 * PI); return a.sort((x, y) => az(x) - az(y)); }
/** Off the middle of the picture, radians: right (+) and up (+) of a point seen from eye with the camera's yaw and pitch. */
export function aim(eye, p, yaw, pitch) { const dx = p.x - eye.x, dy = p.y - eye.y, dz = p.z - eye.z, d = hypot(dx, dz); return { x: -wrap(atan2(-dx, -dz) - yaw), y: atan2(dy, d) + pitch, d }; }
export const NEAR = 2.6 / DEG, HOLD = .9;

// ---- the floor as one mesh
const KIND = { plain: 0, mirror: 1, glow: 2, orb: 3, blind: 4, left: 5, right: 6, seam: 7, screen: 8 };
export const ORBS = Array.from({ length: 22 }, (_, i) => { const h = k => ((sin(i * 57.3 + k * 17.1) * 9631.7) % 1 + 1) % 1; return { u: -21.5 + (i % 11) * 2.45 + h(1) * 1.1, v: 6.5 + (i > 10 ? 2.55 : 0) + h(2) * 1.6, y: .75 + h(3) * 1.75, r: .26 + .34 * h(4), p: i / 22 }; });
export function plan(sculpt) {
  const S = sculpt(), runs = [], C = []; let from = 0;
  const as = (kind, k = 0, c = null) => { if (S.tris > from) runs.push([S.tris - from, ...as.now]); from = S.tris; as.now = [kind, k, c]; }; as.now = [0, 0, null];
  const [U, V] = HALF, T = TOP, gold = [.74, .58, .33], dark = [.17, .17, .19], stone = [.42, .41, .4], pale = [.78, .77, .74], wood = [.5, .36, .23], steel = [.62, .63, .65];
  const flat = (a, b, c, d, y, up, col) => up ? S.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b], col) : S.quad([a, y, b], [c, y, b], [c, y, d], [a, y, d], col);
  // floor and ceiling round the core: strong mirrors in the north west hall, polished stone elsewhere
  for (const [y, up] of [[0, true], [T, false]]) {
    as(KIND.mirror, .86); flat(-U, -V, U, CORE[1], y, up, [.2, .22, .25]);
    as(KIND.mirror, up ? .34 : .16); const c = up ? stone : [.3, .3, .32]; flat(-U, CORE[3], U, V, y, up, c); flat(-U, CORE[1], CORE[0], CORE[3], y, up, c); flat(CORE[2], CORE[1], U, CORE[3], y, up, c);
  }
  // core walls, facing out; the north west one is a mirror with the lift door in it
  const wall = (a, b, c, d, col, y0 = 0, y1 = T) => S.quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], col);
  as(KIND.mirror, .9); wall(CAB[0], CORE[1], CORE[0], CORE[1], [.2, .22, .25]); wall(CORE[2], CORE[1], CAB[2], CORE[1], [.2, .22, .25]); wall(CAB[2], CORE[1], CAB[0], CORE[1], [.2, .22, .25], 2.5);
  as(0); wall(CORE[0], CORE[1], CORE[0], CORE[3], [.4, .39, .4]); wall(CORE[0], CORE[3], CORE[2], CORE[3], [.4, .39, .4]); wall(CORE[2], CORE[3], CORE[2], CORE[1], [.3, .24, .17]);
  for (const u of [CAB[0] - .09, CAB[2] + .09]) S.box(u, 0, CORE[1] - .03, .18, 2.6, .1, gold); S.box((CAB[0] + CAB[2]) / 2, 2.5, CORE[1] - .03, 2.76, .14, .1, gold);
  // the lift: walls with a handrail, a lit ceiling, running lines of light, two door leaves
  const [a, b, c, d] = CAB, h = 2.5; as(0);
  S.quad([a, 0, d], [a, 0, b], [a, h, b], [a, h, d], [.5, .46, .4]).quad([c, 0, b], [c, 0, d], [c, h, d], [c, h, b], [.5, .46, .4]).quad([c, 0, d], [a, 0, d], [a, h, d], [c, h, d], [.56, .52, .45]); flat(a, b, c, d, .004, true, [.2, .19, .18]); flat(a, b, c, d, h, false, [.7, .69, .66]);
  S.bar([a + .07, .95, b + .5], [a + .07, .95, d - .1], .025, .025, 6, steel).bar([c - .07, .95, b + .5], [c - .07, .95, d - .1], .025, .025, 6, steel).bar([a + .1, .95, d - .07], [c - .1, .95, d - .07], .025, .025, 6, steel);
  as(KIND.glow, 0); for (const u of [a + .5, c - .5]) S.box(u, h - .03, (b + d) / 2, .09, .025, d - b - .5, [1, .93, .8], { bottom: true });
  as(KIND.seam, 0); for (const v of [b + .75, d - .45]) { S.quad([a + .01, .1, v + .04], [a + .01, .1, v - .04], [a + .01, h - .1, v - .04], [a + .01, h - .1, v + .04], [1, .82, .5]); S.quad([c - .01, .1, v - .04], [c - .01, .1, v + .04], [c - .01, h - .1, v + .04], [c - .01, h - .1, v - .04], [1, .82, .5]); }
  as(KIND.screen, 0); S.quad([c - .55, 1.45, d - .015], [a + .55, 1.45, d - .015], [a + .55, 2.2, d - .015], [c - .55, 2.2, d - .015], [.3, .5, .8]);
  const m = (a + c) / 2, leaf = (u0, u1) => { S.quad([u1, 0, b + .02], [u0, 0, b + .02], [u0, h, b + .02], [u1, h, b + .02], gold); S.quad([u0, 0, b + .06], [u1, 0, b + .06], [u1, h, b + .06], [u0, h, b + .06], [.62, .5, .32]); };
  as(KIND.left); leaf(a, m); as(KIND.right); leaf(m, c);
  // window frames, sill, rail, corner posts
  as(0); const bay = 2.52, post = (u, v, w, e) => S.box(u, 0, v, w, T, e, [.36, .3, .22]);
  for (let i = 0; i <= 20; i++) for (const e of [-1, 1]) post(-U + i * bay, e * V, .07, .16); for (let i = 1; i < 10; i++) for (const e of [-1, 1]) post(e * U, -V + i * V / 5, .16, .07);
  for (const e of [-1, 1]) { S.box(0, 0, e * V, U * 2, .1, .24, dark); S.box(0, T - .16, e * V, U * 2, .16, .24, dark); S.box(e * U, 0, 0, .24, .1, V * 2, dark); S.box(e * U, T - .16, 0, .24, .16, V * 2, dark); S.bar([-U + .3, 1.02, e * (V - .32)], [U - .3, 1.02, e * (V - .32)], .028, .028, 6, steel).bar([e * (U - .32), 1.02, -V + .3], [e * (U - .32), 1.02, V - .3], .028, .028, 6, steel); }
  // blinds in every bay, drawn up into the head of the window
  as(KIND.blind); for (let i = 0; i < 20; i++) { const x = -U + i * bay, w = bay; S.quad([x, .1, -V + .13], [x + w, .1, -V + .13], [x + w, T - .16, -V + .13], [x, T - .16, -V + .13], pale); S.quad([x + w, .1, V - .13], [x, .1, V - .13], [x, T - .16, V - .13], [x + w, T - .16, V - .13], pale); }
  for (let i = 0; i < 10; i++) { const z = -V + i * V / 5, w = V / 5; S.quad([-U + .13, .1, z + w], [-U + .13, .1, z], [-U + .13, T - .16, z], [-U + .13, T - .16, z + w], pale); S.quad([U - .13, .1, z], [U - .13, .1, z + w], [U - .13, T - .16, z + w], [U - .13, T - .16, z], pale); }
  // lines of light in the ceiling
  as(KIND.glow, 0); for (const u of [-20, -12, -4, 4, 12, 20]) for (const e of [-1, 1]) S.box(u, T - .035, e * 8.3, .05, .025, 5.6, [1, .86, .62], { bottom: true }); for (const u of [10.5, 17]) S.box(u, T - .035, 0, .05, .025, 7, [1, .86, .62], { bottom: true });
  // furniture: two benches back to back, gift counter with small boxes, a coffee counter, viewing scopes, the stair door
  as(0); for (const e of [-.78, .78]) { S.box(13.8, 0, e, 2.3, .4, .4, dark); S.box(13.8, .4, e, 2.6, .07, .6, wood); }
  S.box(-22.6, 0, 0, 1.1, .95, 3, [.68, .66, .62], { top: wood }); for (let i = 0; i < 14; i++) S.box(-22.9 + (i % 3) * .3, .95, -1.25 + i * .19, .16, .1 + .06 * (i * 7 % 4), .13, [[.72, .5, .2], [.2, .42, .5], [.75, .34, .16], [.36, .48, .28]][i % 4]);
  S.box(7.55, 0, 0, 1, 1.02, 3, [.3, .22, .15], { top: [.6, .58, .55] }); S.box(7.35, 1.02, -.7, .45, .42, .7, steel); for (let i = 0; i < 6; i++) S.bar([7.7, 1.02, .2 + i * .14], [7.7, 1.13, .2 + i * .14], .035, .045, 6, pale, 1);
  S.box(CORE[0] - .03, 0, 2.6, .08, 2.25, 1.15, gold); S.box(CORE[0] - .08, 1, 3, .05, .05, .16, steel); as(KIND.glow, 0); S.box(CORE[0] - .05, 2.4, 2.6, .06, .22, .8, [.35, 1, .55]);
  // stairs drawn on the lit plate over the door
  as(0); for (let i = 0; i < 4; i++) S.box(CORE[0] - .09, 2.43 + i * .04, 2.4 + i * .11, .02, .05, .11, [.05, .2, .1]);
  for (const [u, v] of SCOPES) { const q = atan2(u * (abs(u) > 20 ? 1 : 0), v * (abs(u) > 20 ? 0 : 1)); S.bar([u, 0, v], [u, .06, v], .22, .2, 10, dark, 1).bar([u, .06, v], [u, 1.2, v], .05, .045, 8, steel); const f = [sin(q), cos(q)], r = [f[1], -f[0]]; for (const e of [-.075, .075]) S.bar([u - f[0] * .2 + r[0] * e, 1.33, v - f[1] * .2 + r[1] * e], [u + f[0] * .26 + r[0] * e, 1.3, v + f[1] * .26 + r[1] * e], .055, .075, 8, gold, 2); S.box(u, 1.18, v, .2, .14, .2, dark); }
  // "63" in gold on the south east side of the core
  { const g = (x, y, w, t) => S.box(x, y, CORE[3] + .06, w, t, .1, gold), t = .16, w = .95, y = 1.05, x6 = -3.75, x3 = -2.2; for (const o of [0, .72, 1.44]) { g(x6, y + o, w, t); g(x3, y + o, w, t); } g(x6 - w / 2 + t / 2, y, t, 1.6); g(x6 + w / 2 - t / 2, y, t, .85); g(x3 + w / 2 - t / 2, y, t, 1.6); }
  // the hall of glowing balls
  for (const o of ORBS) { as(KIND.orb, o.p, [o.u, o.y, o.v]); const n = 14, rows = 8, q = (i, j) => { const t = i / rows * PI, f = j / n * 2 * PI, k = [sin(t) * cos(f), cos(t), sin(t) * sin(f)]; return [[o.u + k[0] * o.r, o.y + k[1] * o.r, o.v + k[2] * o.r], k]; }; for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) { const A = q(i, j), B = q(i, j + 1), D = q(i + 1, j + 1), E = q(i + 1, j); if (i) S.tri(A[0], B[0], E[0], pale, [A[1], B[1], E[1]]); if (i < rows - 1) S.tri(B[0], D[0], E[0], pale, [B[1], D[1], E[1]]); } }
  as(0); const D = S.done(), fx = new Float32Array(D.n * 2), ctr = new Float32Array(D.n * 3); let i = 0; for (const [n, kind, k, c0] of runs) for (let j = 0; j < n * 3; j++, i++) { fx[i * 2] = kind; fx[i * 2 + 1] = k; if (c0) ctr.set(c0, i * 3); }
  return { ...D, fx, ctr, filled: i };
}
const VERT = `attribute vec2 aFx;attribute vec3 aCtr;uniform float uT,uBlind,uDoor;uniform vec2 uHit;varying vec3 vP,vN,vC;varying vec2 vFx;
void main(){vec3 p=position;vN=normal;vC=color.rgb;vFx=aFx;float k=aFx.x;
if(k>2.5&&k<3.5){float h=abs(uHit.x-aFx.y)<.01?exp(-uHit.y*2.2)*sin(uHit.y*13.):0.;p=aCtr+(p-aCtr)*(1.+.22*h);p.y+=.13*sin(uT*.55+aFx.y*40.)+.1*h;}
else if(k>3.5&&k<4.5)p.y=${(TOP - .16).toFixed(2)}-(${(TOP - .16).toFixed(2)}-p.y)*max(uBlind,.012);
else if(k>4.5&&k<5.5)p.x-=uDoor*1.16;else if(k>5.5&&k<6.5)p.x+=uDoor*1.16;
vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const FRAG = `varying vec3 vP,vN,vC;varying vec2 vFx;uniform vec3 uEye,uHor,uZen,uGnd;uniform float uT,uBlind,uShow,uNight,uLit,uRun,uDoor;uniform vec2 uHit;
const vec3 B=vec3(${HALF[0]},${TOP},${HALF[1]});
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 media(vec2 q){float t=uT*.35;float w=sin(q.x*.32+t*2.+sin(q.y*1.3+t)*1.2)+sin(q.x*.13-t*1.3+q.y*.9);float r=smoothstep(.72,1.,sin(q.x*.55+q.y*1.6-t*4.)*.5+.5);
vec3 a=mix(vec3(.05,.12,.42),vec3(.95,.36,.12),smoothstep(-1.4,1.2,w)),b=mix(a,vec3(.98,.78,.36),smoothstep(.9,1.9,w));return b*.85+vec3(1.,.85,.6)*r*.55;}
vec3 blind(vec2 q){return mix(vec3(.5,.49,.47)*uLit*.8,media(q),uShow);}
vec3 outside(vec3 R,float lamps){float e=R.y;if(e>0.)return mix(uHor,uZen,pow(clamp(e*1.6,0.,1.),.6));vec3 c=mix(uHor*.92,uGnd,smoothstep(0.,.22,-e));vec2 g=vec2(atan(R.z,R.x)*330.,e*430.),o=fract(g)-.5;float w=h2(floor(g));c+=mix(vec3(1.,.62,.28),vec3(1.,.9,.75),fract(w*7.))*uNight*lamps*step(.9,w)*smoothstep(.5,.1,length(o))*smoothstep(.0,.03,-e)*.55;return c;}
vec3 mirror(vec3 P,vec3 R){vec3 r=R+vec3(1e-5);vec3 a=(B*vec3(1.,0.,1.)*sign(r)+vec3(0.,r.y>0.?B.y:0.,0.)-P)/r;float t=min(a.x,min(a.y,a.z));
vec2 c0=(vec2(${CORE[0]}.,${CORE[1]})-P.xz)/r.xz,c1=(vec2(${CORE[2]}.,${CORE[3]})-P.xz)/r.xz;vec2 lo=min(c0,c1),hi=max(c0,c1);float n=max(lo.x,lo.y),f=min(hi.x,hi.y);
if(n>.02&&n<f&&n<t){vec3 q=P+r*n;return mix(uHor*.3*uLit+.02,media(vec2(q.x,q.y))*.55,uShow);}
vec3 q=P+r*t;if(t==a.y){float s=smoothstep(.12,.0,abs(mod(q.x+4.,8.)-4.))*step(5.5,abs(q.z))*step(abs(q.z),11.);return mix(vec3(.05,.055,.065)+uHor*.16*uLit,media(q.xz*vec2(1.,.4))*.35,uShow)+vec3(1.,.84,.58)*s*(.35+.65*uLit)*(r.y>0.?1.:.3);}
float along=t==a.x?q.z:q.x,top=B.y-.16;float m=smoothstep(.05,.03,abs(mod(along+(t==a.x?0.:B.x)+1.26,2.52)-1.26));vec3 c=q.y>top-(top-.1)*uBlind?blind(vec2(along,q.y)):outside(normalize(r),1.);return mix(c,vec3(.09,.075,.055)*(.2+.8*uLit*uLit),max(m,step(q.y,.1)+step(top,q.y)));}
void main(){vec3 N=normalize(vN),D=normalize(vP-uEye);float k=vFx.x;float win=min(B.x-abs(vP.x),B.z-abs(vP.z));
float day=(.34+.5*exp(-max(win,0.)*.2)*(1.-uBlind)*(1.-uNight*.85)+.16*N.y)*uLit;vec3 c=vC*day*(.86+.14*abs(N.x))+vC*media(vP.xy+vP.z)*uShow*.35;
bool cab=vP.x>${CAB[0]}.-.02&&vP.x<${CAB[2]}+.02&&vP.z>${CAB[1]}-.01&&vP.z<${CAB[3]}+.02;if(cab)c=vC*(.5+.16*vP.y)*(.75+.25*uLit);
if(k>.5&&k<1.5){vec3 R=reflect(D,N);vec3 m=mirror(vP,R);vec2 s=abs(N.y)>.5?vP.xz:vP.xy;vec2 g=abs(fract(s/1.26)-.5);float w=max(fwidth(s.x),fwidth(s.y))/1.26;float seam=smoothstep(.494-w,.5,max(g.x,g.y))*clamp(.02/w,0.,1.);float fr=mix(vFx.y,1.,pow(1.-abs(dot(D,N)),4.));c=mix(c,m,fr)*(1.-.45*seam);}
else if(k>1.5&&k<2.5)c=vC*(.55+.75*max(uNight,uShow*.2))*(cab?1.3:1.);
else if(k>2.5&&k<3.5){float f=1.-abs(dot(D,N)),h=abs(uHit.x-vFx.y)<.01?exp(-uHit.y*1.1):0.;vec3 q=.55+.45*cos(6.2832*(vec3(0.,.33,.67)+f*.75+vFx.y*3.+uT*.05));vec3 R=reflect(D,N);c=q*(.16+.75*f*f)*(.65+.5*uNight)+outside(R,0.)*(.3-.2*uNight)+vec3(1.,.9,.7)*pow(f,5.)*.6+q*h*.9;}
else if(k>3.5&&k<4.5)c=blind(vec2(abs(N.x)>.5?vP.z:vP.x,vP.y));
else if(k>6.5&&k<7.5){float b=abs(uRun)>.01?smoothstep(.5,.0,abs(fract(vP.y*.35-uT*uRun*.33)-.5)):.25;c=vC*(.12+1.1*b);}
else if(k>7.5){vec2 q=vP.xy;float y=(q.y-1.45)/.75;c=mix(vec3(.05,.12,.25),vec3(.9,.45,.2),y*.8);float h=floor((q.x+5.)*22.);float b=.12+.4*h2(vec2(h+floor(uT*uRun*1.2),3.));c=mix(c,vec3(.03,.04,.07),step(y,b));}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

// the roof: a rail round the pad, the head of the stairs, a hammock, a frame to look through
export function roofPlan(S) {
  const [a, b, c, d] = [ROOF[0] - .45, ROOF[1] - .45, ROOF[2] + .45, ROOF[3] + .45], steel = [.75, .76, .77], gold = [.74, .56, .26], n = (l, k) => Math.ceil(l / k);
  for (const [x0, z0, x1, z1] of [[a, b, c, b], [c, b, c, d], [c, d, a, d], [a, d, a, b]]) { const L = hypot(x1 - x0, z1 - z0), m = n(L, 1.9); for (let i = 0; i < m; i++) { const t = i / m, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; S.bar([x, 0, z], [x, 1.2, z], .028, .028, 5, steel); } for (const y of [.32, .62, .92, 1.2]) S.bar([x0, y, z0], [x1, y, z1], y > 1 ? .03 : .012, y > 1 ? .03 : .012, 5, steel); }
  S.box(-18.4, 0, 4.7, 1.9, 2.3, 1.9, [.8, .79, .76]); S.box(-17.43, 0, 4.7, .05, 2, 1, gold); S.mark(0, .8).box(-17.42, 2.06, 4.7, .05, .14, .7, [.35, 1, .55]).mark();
  { const u = 7.6, z = 3.9, w = [.86, .84, .78]; for (const e of [-1.5, 1.5]) { S.bar([u + e, 0, z], [u + e * .93, 1.15, z], .05, .04, 7, gold, 1); S.bar([u + e * .93, 1.1, z], [u + e * .72, .72, z], .012, .012, 4, w); } let p = -1.08; for (let i = 0; i < 9; i++) { const q = p + .24, y = t => .4 + .3 * (t / 1.08) ** 2; for (const s of [1, -1]) { const f = [[p, y(p), z + .42], [q, y(q), z + .42], [q, y(q) - .07, z], [p, y(p) - .07, z]], g = [[p, y(p) - .07, z], [q, y(q) - .07, z], [q, y(q), z - .42], [p, y(p), z - .42]]; for (const P of [f, g]) { const Q = P.map(([x, h, v]) => [u + x, h, v]); s > 0 ? S.quad(...Q, w) : S.quad(Q[3], Q[2], Q[1], Q[0], w); } } p = q; } }
  { const u = 3.2, z = ROOF[1] + .15, k = [.86, .5, .16]; for (const e of [-1.05, 1.05]) S.box(u + e, 0, z, .12, 2.3, .12, k); S.box(u, 2.3, z, 2.22, .12, .12, k); S.box(u, .02, z, 2.22, .1, .5, k); }
  return S;
}

// Visitors by the windows: how many at an hour is an estimate, most of them before and after sunset.
const PLACES = [[-16, -11.2, PI], [-14.8, -11.2, PI], [4.2, -11.2, PI], [11, -11.2, PI - .3], [24, 5, PI / 2], [24, -4.6, PI / 2 + .2], [14, 11.1, 0], [-6, 11, .2], [-4.9, 11, -.2], [-24, 3.2, -PI / 2], [18.2, -11.2, PI], [-21.4, .6, -PI / 2]];
const UP = [[-6, -3.4, PI], [-4.9, -3.4, PI], [9.9, 1, PI / 2], [-12, 5.6, 0], [1.5, 5.6, .3]];
export const crowdAt = h => (h < OPEN || h >= SHUT ? 0 : h < 12 ? 4 : h < 16 ? 7 : h < 20.5 ? 12 : 8);

const CSS = `#sky63{position:fixed;inset:0;pointer-events:none;z-index:38;font:600 15px system-ui;color:#fff;text-align:center}#sky63 .fade{position:absolute;inset:0;background:#07080b;opacity:0;transition:opacity .4s}#sky63.dark .fade{opacity:1}
#sky63 .cap{position:absolute;left:50%;top:15%;transform:translateX(-50%);padding:9px 16px;border-radius:14px;background:#0d1320c7;max-width:min(78vw,440px);opacity:0;transition:opacity .25s;line-height:1.45}#sky63 .cap.on{opacity:1}#sky63 .cap b{font-size:21px;font-variant-numeric:tabular-nums}#sky63 .cap i{display:block;height:4px;border-radius:3px;margin-top:7px;background:linear-gradient(90deg,#ffc75a var(--k,0%),#ffffff2c var(--k,0%))}
#sky63 .ring{position:absolute;left:50%;top:50%;width:74px;height:74px;margin:-37px;border-radius:50%;display:none;background:conic-gradient(#ffc75a var(--h,0%),#ffffff70 var(--h,0%));-webkit-mask:radial-gradient(circle,#0000 32px,#000 33px);mask:radial-gradient(circle,#0000 32px,#000 33px)}#sky63.game .ring{display:block}
body.sky63 #ci-ui{display:none!important}body.sky63 #sky63-ui{display:flex}`;

export function create(ctx) {
  const { tr } = ctx, G = ctx.G, st = ctx.st, T3 = ctx.THREE, D = globalThis.document, cY = cos(YAW), sY = sin(YAW);
  const [X, Z] = ctx.xz(37.519811, 126.940283), out3 = (u, v) => [X + u * cY + v * sY, Z - u * sY + v * cY], gate = out3(-28.2, -26);
  let phase = '', busy = false, room = null, roof = null, U = null, ui = null, bar = null, homeWas = null, cover = null, shell = [], crew = null, guests = null, t = 0, pu = 0, pv = 0, py = 0, ear = null, game = null, rest = null, showT = -1, lastHit = -1, keep = null, slow = 0, stepT = 0, capT = '', stop = 0, gy = 13.14, hum = null, told = 0;
  let visit = 0, dead = false, cancel = null, host = null, floors = null;
  const fly = { model: null, inside: false, roof: true, act: () => false, step() {}, next() {}, dispose() {}, apply(cam, tgt) {
    const e = eyeAt(), cp = cos(st.camPitch); cam.position.set(e.x, e.y, e.z); tgt.set(e.x - sin(st.camYaw) * cp, e.y - sin(st.camPitch), e.z - cos(st.camYaw) * cp); const f = game ? 40 : 65; if (abs(cam.fov - f) > .3) { cam.fov = f; cam.updateProjectionMatrix(); }
  } };
  const eye = { x: 0, y: 0, z: 0 }, eyeAt = () => { eye.x = st.pos.x; eye.z = st.pos.z; eye.y = py + (rest?.eye ?? 1.6); return eye; };
  const inside = () => phase && phase !== 'roof', here = () => { const [x, z] = out3(pu, pv); st.pos.set(x, py, z); };
  // Only one fade, stair step or lift start is pending. Resolve the cancelled wait as well.
  function wait(ms) {
    return new Promise(resolve => {
      const id = setTimeout(() => { cancel = null; resolve(true); }, ms);
      cancel = () => { clearTimeout(id); resolve(false); };
    });
  }
  const say = (s, k) => { if (!ui) return; const q = s + '|' + (k ?? ''); if (q === capT) return; capT = q; ui.cap.classList.toggle('on', !!s); if (s) { ui.text.innerHTML = s; ui.meter.style.display = k == null ? 'none' : ''; if (k != null) ui.cap.style.setProperty('--k', k + '%'); } };
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

  function build() {
    gy = G().landmarks?.entries?.find(e => e.id === '63-building')?.y ?? G().heightAt(X, Z);
    if (!room) {
      const P = plan(ctx.sculpt), g = new T3.BufferGeometry(), BA = T3.BufferAttribute; g.setAttribute('position', new BA(P.p, 3)); g.setAttribute('normal', new BA(P.v, 4, true)); g.setAttribute('color', new BA(P.c, 4, true)); g.setAttribute('aFx', new BA(P.fx, 2)); g.setAttribute('aCtr', new BA(P.ctr, 3));
      const V = () => ({ value: new T3.Color(0) }), n = v => ({ value: v }); U = { uT: n(0), uBlind: n(1), uDoor: n(0), uShow: n(0), uNight: n(0), uLit: n(1), uRun: n(0), uHit: { value: new T3.Vector2(-1, 9) }, uEye: { value: new T3.Vector3() }, uHor: V(), uZen: V(), uGnd: V() };
      room = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, vertexColors: true })); room.name = 'sight-sixtythree'; room.frustumCulled = false; room.rotation.y = YAW; room.position.set(X, gy, Z);
    }
    if (!roof) { roof = ctx.mesh(roofPlan(ctx.sculpt()), 'sixtythree-roof'); roof.rotation.y = YAW; roof.position.set(X, gy + H63, Z); }
  }
  function panel() {
    if (!ui) {
      if (!D.getElementById('sky63-css')) { const s = D.createElement('style'); s.id = 'sky63-css'; s.textContent = CSS; D.head.append(s); }
      const el = D.createElement('div'); el.id = 'sky63'; el.innerHTML = '<div class="ring"></div><div class="cap"><span></span><i></i></div><div class="fade"></div>'; D.body.append(el); ui = { el, cap: el.querySelector('.cap'), text: el.querySelector('.cap span'), meter: el.querySelector('.cap i'), ring: el.querySelector('.ring') };
    }
  }
  /** The tower without its skin, for whoever is behind it: no part of it passes the depth test (0 is three's NeverDepth), its shadow stays. */
  function skin(off) {
    for (const [m, f] of shell) m.depthFunc = f; shell = []; if (!off) return;
    const e = G().landmarks?.entries?.find(q => q.id === '63-building'); e?.nearGroup?.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && m.depthFunc !== 0) { shell.push([m, m.depthFunc]); m.depthFunc = 0; } });
  }
  function light() {
    const g = G(), f = g.scene.fog?.color, e = g.env || {}, n = max(+e.dark || 0, e.tod === 'night' ? 1 : e.tod === 'sunset' || e.tod === 'dusk' ? .35 : 0); U.uNight.value = n; U.uLit.value = 1 - .62 * n;
    if (f) { U.uHor.value.copy(f); U.uZen.value.setRGB(.09, .22, .5).multiplyScalar(1 - .93 * n).lerp(f, .25); U.uGnd.value.copy(f).multiplyScalar(.34); }
  }
  const home = { active: true, room: null, near: list => spots(list) };
  function people(list, y) {
    if (guests && host?.guests === guests) host.guests = [];
    host = guests = null; if (!list) return;
    const g = G(), N = typeof g.npc === 'function' ? g.npc() : g.npc;
    if (!N || N.guestOnly || N.guests?.length) return;
    host = N;
    const n = crowdAt(ctx.hour); guests = list.slice(0, list === UP ? min(list.length, n) : n).map(([u, v, w], i) => { const [x, z] = out3(u, v); return { id: 'sky63/' + (list === UP ? 'r' : 'h') + i, mode: 'stand', x, z, y, yaw: w + YAW }; }); N.guests = guests;
  }
  async function dock(id) {
    const m = await import('../interact/indoor-ui.js');
    if (id !== visit || !phase || dead) return;
    const active = () => id === visit && !!phase;
    bar = m.indoorUi({ D, cls: 'ci-inside', id: 'sky63-ui', active, toast: s => ctx.say(s), noOut: '전망대 안에서는 쓸 수 없어요. 먼저 내려가 주세요.' });
    bar.draw(['', tr('63스카이피크닉')], [['x', tr('1층으로 내려가기'), () => { if (active()) leaveBy(); }]]);
  }
  // ---- in and out
  async function enter() {
    if (dead || busy || phase || !ctx.foot) return;
    const id = visit, g = G(), from = st.tpFrom;
    const who = () => (typeof g.npc === 'function' ? g.npc() : g.npc)?.life?.n?.uuid, person = who();
    const atGate = () => id === visit && !ctx.signal?.aborted && G() === g && ctx.st === st && st.tpFrom === from && person === who() && ctx.foot &&
      hypot(st.pos.x - gate[0], st.pos.z - gate[1]) <= 5 && abs(st.pos.y - gy) <= 8;
    if (!atGate()) return;
    const o = openAt(ctx.hour), S = ctx.save('sixtythree');
    if (o !== 'open') return ctx.say(o === 'late' ? '오늘 표는 다 팔았어요. 마지막 입장은 21시 30분이에요.' : '지금은 닫혀 있어요. 63스카이피크닉은 10시부터 22시까지 열어요.');
    busy = true;
    try {
      // A cancelled fade must not use a rain stamp or charge a visitor who left the door.
      panel(); ui.el.classList.add('dark');
      if (!await wait(430) || !atGate() || openAt(ctx.hour) !== 'open') return;
      if (stampGood(S.stamp, Date.now())) { delete S.stamp; ctx.keep(); ctx.say('비 도장이 찍힌 표로 다시 들어가요.'); }
      else if (!await ctx.pay(FARE, '전망대 표를 샀어요. {n}원', { n: FARE.toLocaleString('en-US') }, atGate) || !atGate()) return;
      build();
      keep = { camDist: st.camDist, camPitch: st.camPitch }; homeWas = st.home ?? null; phase = 'up'; t = 0; pu = -3.8; pv = -3.1; py = gy + .5; ear = ears(); rest = game = null; showT = -1; lastHit = -1; stop = 0;
      U.uDoor.value = 0; U.uBlind.value = 1; U.uShow.value = 0; U.uRun.value = 0; light(); room.position.y = py; st.seat = control; st.home = home; st.airView = fly; st.camYaw = YAW; st.camPitch = .02; st.vy = 0; here(); skin(true);
      ctx.scene.add(room); room.updateMatrixWorld(true); D.body.classList.add('ci-inside', 'sky63'); const [x, z] = out3(0, 0), r = 30, y = gy + 252; cover = { pts: new Float32Array([x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r]), x0: x - r, z0: z - r, x1: x + r, z1: z + r, top: y, low: y - .1, walkableRoof: true };
      try { G().renderer.compile?.(room, G().camera, G().scene); } catch {} dock(id).catch(() => {}); ctx.cue('door_close', .5);
      if (!await wait(250) || !insideNow(id)) return;
      ctx.cue('lift_ding', .4); hum = ctx.cue('road', .13, undefined, undefined, { rate: .55, lp: 260, dur: 34 });
    } finally { if (id === visit) { ui?.el.classList.remove('dark'); busy = false; } }
  }
  function insideNow(id) {
    if (id !== visit || !phase) return false;
    const [x, z] = out3(pu, pv);
    if (st.seat === control && st.mode === 'walk' && hypot(st.pos.x - x, st.pos.z - z) <= 3) return true;
    end(false); return false;
  }
  function under(on) {
    if (on) floors ||= G().streamer?.collider?.extra;
    if (!floors || !cover) return;
    const i = floors.indexOf(cover);
    if (on && i < 0) floors.push(cover);
    if (!on) { if (i >= 0) floors.splice(i, 1); floors = null; }
  }
  /** Everything back as it was. at: put the player at the entrance (not when they were taken somewhere else) */
  function end(at = true) {
    visit++; cancel?.(); cancel = null; busy = false; ui?.el.classList.remove('dark');
    if (bar) { if (bar.dispose) bar.dispose(); else bar.el.remove(); bar = null; }
    if (!phase) return; phase = ''; hum?.stop?.(); hum = null; under(false); cover = null; people(null); skin(false); room.removeFromParent(); roof.removeFromParent(); say(''); ui.el.classList.remove('game', 'dark'); D.body.classList.remove('ci-inside', 'sky63');
    if (st.airView === fly) st.airView = null; if (st.home === home) st.home = homeWas; if (st.seat === control) st.seat = null; game = rest = null;
    const who = G().getPerson?.();
    if (!st.seat && !st.airView) {
      if (keep) { st.camDist = keep.camDist; st.camPitch = max(-.3, min(.5, keep.camPitch)); }
      if (who) who.visible = st.mode !== 'drive';
    }
    if (at) { const g = G(), [x, z] = out3(-25, -26); st.pos.set(x, 0, z); const y = g.surfaceAt?.(x, z, gy + 4, 1.2); st.pos.y = Number.isFinite(y) ? y : g.heightAt(x, z); st.vy = 0; st.onGround = true; st.yaw = YAW + PI; st.camYaw = YAW; who?.position.copy(st.pos); }
  }
  function leave() {
    end(false); room?.geometry.dispose(); room?.material.dispose(); roof?.geometry.dispose(); ui?.el.remove();
    room = roof = U = ui = homeWas = keep = ear = null;
  }
  async function dark(f) {
    if (busy || !phase) return;
    const id = visit; busy = true;
    try {
      ui.el.classList.add('dark');
      if (!await wait(430) || !insideNow(id)) return;
      await f(id); if (id === visit) await wait(120);
    } finally { if (id === visit) { ui?.el.classList.remove('dark'); busy = false; } }
  }
  const leaveBy = () => { if (phase === 'hall' || phase === 'roof') dark(async () => { if (phase === 'roof') toHall(); down(); }); else if (phase === 'up') dark(async () => { end(); }); };
  function arrive() { phase = 'hall'; t = 0; py = gy + H60; room.position.y = py; U.uRun.value = 0; hum?.stop?.(); hum = null; ctx.cue('lift_ding', .5); ctx.cue('door_open', .4); showT = 0; people(PLACES, py); under(true); const S = ctx.save('sixtythree'); if (!S.been) { S.been = Date.now(); ctx.keep(); ctx.xp(60, '63빌딩 60층에 올랐어요'); } }
  function down() { game = rest = null; ui.el.classList.remove('game'); phase = 'down'; t = 0; pu = -3.8; pv = -3.1; st.camYaw = YAW; ear = ears(); showT = -1; U.uShow.value = 0; U.uDoor.value = 0; people(null); ctx.cue('door_close', .5); hum = ctx.cue('road', .13, undefined, undefined, { rate: .5, lp: 260, dur: 34 }); }
  function toRoof() {
    const w = G().weather, mode = (typeof w === 'function' ? w() : w)?.mode; if (roofShut(mode)) { const S = ctx.save('sixtythree'); S.stamp = Date.now(); ctx.keep(); ctx.cue('kiosk_tap', .5); return ctx.say('비나 눈이 와서 옥상은 닫았어요. 표에 도장을 받았어요. 석 달 안에 한 번 더 올 수 있어요.'); }
    dark(async id => { game = rest = null; ui.el.classList.remove('game'); for (let i = 1; i <= 7; i++) { say(esc(tr('63계단을 오르는 중 {n}', { n: i * 9 }))); ctx.cue('step_indoor_' + (1 + i % 4), .5); if (!await wait(230) || !insideNow(id)) return; } say(''); phase = 'roof'; [pu, pv] = [-15.8, 3.4]; py = gy + H63; under(false); skin(false); room.removeFromParent(); ctx.scene.add(roof); roof.updateMatrixWorld(true); st.airView = null; st.camDist = max(4, min(6, keep.camDist)); st.camYaw = YAW; st.camPitch = .1; st.yaw = YAW + PI; const who = G().getPerson?.(); if (who) who.visible = true; here(); people(UP, py); ctx.cue('door_open', .4); const S = ctx.save('sixtythree'); if (!S.roof) { S.roof = 1; ctx.keep(); ctx.xp(40, '63층 옥상 헬기장에 섰어요'); } ctx.say('63층 옥상이에요. 유리 없이 바람과 서울이 그대로예요.'); });
  }
  function toHall() { phase = 'hall'; [pu, pv] = [-14.2, 2.6]; py = gy + H60; roof.removeFromParent(); ctx.scene.add(room); room.position.y = py; room.updateMatrixWorld(true); st.airView = fly; st.camPitch = .02; st.camYaw = YAW + PI / 2; skin(true); under(true); U.uDoor.value = 1; U.uBlind.value = 0; U.uShow.value = 0; showT = -1; here(); people(PLACES, py); }

  // ---- what the E key offers up there
  function put(list, d, r, icon, label, action, low = 0) {
    const id = visit, floor = phase;
    list.push({ kind: 'sight', x: st.pos.x, z: st.pos.z, d, r, icon, label: tr(label), low,
      run() { if (!busy && phase === floor && insideNow(id)) return action(); } });
  }
  function spots(list) {
    if (busy) return; const L = (u, v) => hypot(pu - u, pv - v);
    if (phase === 'up' || phase === 'down') { if (ear?.tight) put(list, 0, 1, '👂', '침을 꿀꺽 삼키기', () => { if (ear.swallow()) { ctx.cue('switch', .5, undefined, undefined, { rate: .55 }); ctx.say('뽁! 귀가 뚫렸어요.'); } }); else if (t > 3.5) put(list, .5, 1, '⏩', phase === 'up' ? '눈 감고 도착까지' : '눈 감고 1층까지', () => { stop = 1; }); return; }
    if (game) return put(list, 0, 1, '✖️', '찾기 그만하기', () => finish(false));
    if (rest) return put(list, 0, 1, '🧍', '일어나기', () => up());
    if (phase === 'roof') {
      put(list, L(-17, 4.2), 2, '🚪', '60층으로 내려가기', () => dark(async id => { for (let i = 0; i < 4; i++) { ctx.cue('step_indoor_' + (1 + i % 4), .5); if (!await wait(200) || !insideNow(id)) return; } toHall(); }));
      put(list, L(7.6, 3.9), 2, '🌇', '해먹에 눕기', () => lie(7.6, 3.9, .95, -.12)); put(list, L(3.2, ROOF[1] + .15) + .2, 2.2, '🔭', '랜드마크 찾기', start); return;
    }
    if (showT >= 0 && showT < SHOW - 4) { if (showT > 2) put(list, .1, 1, '🌅', '블라인드 바로 올리기', () => { showT = SHOW - 4; }); return; }
    for (const [u, v] of SCOPES) put(list, L(u, v), 1.7, '🔭', '랜드마크 찾기', start);
    put(list, L(-13.4, 2.6), 1.9, '🪜', '옥상으로, 63계단', toRoof); put(list, L(-3.8, -5), 1.7, '🛗', '승강기 타고 내려가기', () => dark(async () => down()));
    put(list, L(9.5, -6) + .3, 2.2, '🎆', '빛의 쇼 다시 보기', () => { showT = 0; ctx.cue('kiosk_tap', .5); }); for (const e of [-1, 1]) put(list, L(13.8, e * .8), 1.6, '🪑', '앉아서 바라보기', () => lie(13.8, e * .78, 1.18, 0, e));
  }
  function lie(u, v, h, pitch, e = 0) { rest = { eye: h, u: pu, v: pv }; pu = u; pv = v; if (phase === 'roof') st.airView = fly; const who = G().getPerson?.(); if (who) who.visible = false; if (e) st.camYaw = YAW + (e > 0 ? PI : 0); st.camPitch = pitch; ctx.cue('switch', .12, undefined, undefined, { rate: .5 }); if (!e) ctx.say('흔들흔들. 누우니 하늘이 가까워요.'); }
  function up() { if (!rest) return; pu = rest.u; pv = rest.v; rest = null; bare(); }
  const bare = () => { if (phase === 'roof') { st.airView = null; const who = G().getPerson?.(); if (who) who.visible = true; } };
  function start() { const S = ctx.save('sixtythree'); game = { list: pick(S.n = (S.n || 0) + 1), i: 0, hold: 0, time: 0 }; ui.el.classList.add('game'); if (phase === 'roof') { st.airView = fly; const who = G().getPerson?.(); if (who) who.visible = false; } ctx.cue('kiosk_tap', .5); }
  function finish(ok) {
    const s = game; if (!s) return; game = null; ui.el.classList.remove('game'); say(''); bare(); if (!ok) return; const S = ctx.save('sixtythree'), sec = round(s.time), best = !S.best || sec < S.best; if (best) S.best = sec; const first = !S.found; S.found = 1; ctx.keep(); ctx.cue('reward', .6); if (first || best) ctx.xp(first ? 50 : 15, '전망대에서 랜드마크를 모두 찾았어요');
    ctx.say(best ? '여섯 곳을 모두 찾았어요. {n}초, 새 기록이에요!' : '여섯 곳을 모두 찾았어요. {n}초', { n: sec });
  }
  const mark = { x: 0, y: 0, z: 0 };
  function seek(dt) {
    const s = game, m = MARKS[s.list[s.i]]; [mark.x, mark.z] = ctx.xz(m[1], m[2]); mark.y = m[3]; const a = aim(eyeAt(), mark, st.camYaw, st.camPitch); s.time += dt;
    const dx = mark.x - st.pos.x, dz = mark.z - st.pos.z, wallIn = phase === 'hall' && !seesOut(pu, pv, dx * cY - dz * sY, dx * sY + dz * cY), on = !wallIn && hypot(a.x, a.y) < NEAR + 6 / a.d; s.hold = on ? s.hold + dt : max(0, s.hold - dt * 2);
    ui.ring.style.setProperty('--h', min(100, round(s.hold / HOLD * 100)) + '%'); const side = abs(a.x) < .06 ? (abs(a.y) < .05 ? '◎' : a.y > 0 ? '▲' : '▼') : a.x > 0 ? '▶' : '◀';
    say((wallIn ? esc(tr('벽에 가려요. 반대편 창가로 가 보세요')) + '<br>' : '') + '<b>' + side + ' ' + esc(tr(m[0])) + '</b> ' + (s.i + 1) + '/' + s.list.length);
    if (s.hold >= HOLD) { s.hold = 0; ctx.cue('ripple_chime', .5, undefined, undefined, { rate: 1 + s.i * .08 }); ctx.say('{a}, 여기서 {n} km', { a: tr(m[0]), n: (a.d / 1000).toFixed(1) }); if (++s.i >= s.list.length) finish(true); }
  }

  // walking.js asks this instead of the keys while the visit lasts
  function control(dt) {
    if (st.seat !== control || !phase) return false; const g = G(), k = g.keys, [ex, ez] = out3(pu, pv); if (st.mode !== 'walk' || hypot(st.pos.x - ex, st.pos.z - ez) > 3) { end(false); return false; }
    t += dt; const d = (...c) => c.some(q => k.has(q)) ? 1 : 0, f = d('KeyW', 'ArrowUp') - d('KeyS', 'ArrowDown'), s = d('KeyD', 'ArrowRight') - d('KeyA', 'ArrowLeft'); let vx = 0, vz = 0;
    if (rest && (f || s || k.has('Space'))) up();
    if ((f || s) && !busy && !rest) {
      const sp = d('ShiftLeft', 'ShiftRight') ? 3.6 : 1.7, a = st.camYaw + PI - atan2(s, f); vx = sin(a) * sp; vz = cos(a) * sp; const du = (vx * cY - vz * sY) * dt, dv = (vx * sY + vz * cY) * dt, open = phase === 'hall' && U.uDoor.value > .7;
      const no = phase === 'roof' ? (u, v) => u < ROOF[0] || u > ROOF[2] || v < ROOF[1] || v > ROOF[3] || u < -17 && v > 3.4 || hypot(u - 7.6, v - 3.9) < .9 : (u, v) => blocked(u, v, open); if (!no(pu + du, pv)) pu += du; if (!no(pu, pv + dv)) pv += dv;
      if (phase === 'roof') { const q = wrap(a - st.yaw); st.yaw += q * min(1, dt * 12); } st.walkPhase += dt * sp * 1.7; if (inside() && (stepT += dt * sp) > .78) { stepT = 0; ctx.cue('step_indoor_' + (1 + (Math.random() * 4 | 0)), .16); }
    }
    if (phase === 'up' || phase === 'down') {
      const L = liftAt(t), h = L.k * (H60 - .5) + .5, was = py; if (stop) { stop = 0; const T = L.T; dark(async () => { t = T; }); }
      py = gy + (phase === 'up' ? h : H60 + .5 - h); room.position.y = py; room.matrixWorldNeedsUpdate = true; ear.move(py - was); U.uRun.value = L.v / 9 * (phase === 'up' ? 1 : -1); const m = phase === 'up' ? L.floor : 61 - L.floor;
      say(`<b>${phase === 'up' ? '▲' : '▼'} ${m}F</b>&nbsp; ${round(py - gy)} m` + (ear.tight ? '<br>' + esc(tr('귀가 먹먹해요. 침을 삼켜 보세요')) : ''), round((py - gy) / H60 * 100)); if (L.done) { say(''); if (phase === 'up') arrive(); else if (!busy) { ctx.cue('lift_ding', .5); dark(async () => { end(); ctx.say('1층이에요. 조심히 가세요.'); }); } }
    }
    here(); if (!phase) return false; g.velVec?.set(phase === 'roof' ? vx : 0, 0, phase === 'roof' ? vz : 0); st.vy = 0; st.onGround = true; const who = g.getPerson?.(); if (who) { who.position.copy(st.pos); if (inside() || game || rest) { who.visible = false; st.yaw = st.camYaw + PI; } who.rotation.set(0, st.yaw, 0); if (phase === 'roof') st.onWalk?.(who, !!(vx || vz)); } return true;
  }
  control.focusY = 1.55; control.walks = () => /hall|roof/.test(phase) && !busy && !rest && !game; // on their own feet: npc/room-reacts.js
  function tick(dt) {
    if (!phase) return; if (st.seat !== control || st.mode !== 'walk') return end(false); if (st.home !== home) st.home = home;
    if ((slow -= dt) < 0) { slow = .5; light(); if (inside() && !shell.length) skin(true); const h = ctx.hour; if (h >= SHUT && told !== 1 && (phase === 'hall' || phase === 'roof')) { told = 1; ctx.say('문 닫을 시간이에요. 천천히 내려가 주세요.'); } else if (h < SHUT) told = 0; }
    if (inside()) {
      const e = eyeAt(), dx = e.x - X, dz = e.z - Z; U.uT.value = (U.uT.value + dt) % 6283; U.uEye.value.set(dx * cY - dz * sY, e.y - room.position.y, dx * sY + dz * cY); U.uHit.value.y += dt;
      if (phase === 'hall') {
        U.uDoor.value = min(1, U.uDoor.value + dt * .8);
        if (showT >= 0) { const was = showT; showT += dt; const up = max(0, min(1, (showT - (SHOW - 4)) / 4)), k = up * up * (3 - 2 * up); U.uBlind.value = 1 - k; U.uShow.value = min(1, showT / 1.5) * (1 - k); for (let i = 0; i < 7; i++) { const at = 1 + i * 1.7; if (was < at && showT >= at && showT < SHOW - 4) ctx.cue('note', .3, undefined, undefined, { rate: [1, 1.26, 1.5, 1.89, 1.5, 1.26, 2][i] }); } if (was < SHOW - 4 && showT >= SHOW - 4) { ctx.cue('ripple_chime', .6); ctx.say('블라인드가 올라가요. 창밖이 서울이에요.'); } if (showT > SHOW) { showT = -1; U.uBlind.value = 0; U.uShow.value = 0; } }
        for (let i = 0; i < ORBS.length; i++) { const o = ORBS[i]; if (i !== lastHit && hypot(pu - o.u, pv - o.v) < o.r + .42) { lastHit = i; U.uHit.value.set(o.p, 0); ctx.cue('note', .35, undefined, undefined, { rate: [.75, .84, 1, 1.12, 1.26, 1.5, 1.68, 2][i % 8] }); break; } }
      }
    }
    if (game) seek(dt); 
  }
  return {
    near(x, z, list) {
      if (dead || phase || busy || !ctx.foot) return; const id = visit, d = hypot(x - gate[0], z - gate[1]); if (d > 7 || abs(st.pos.y - gy) > 8) return;
      list.push({ kind: 'sight', x: gate[0], z: gate[1], d, r: 5, icon: '🏙️', label: openAt(ctx.hour) === 'open' ? tr(stampGood(ctx.save('sixtythree').stamp, Date.now()) ? '63빌딩 60층 전망대, 도장 찍힌 표로 다시 입장' : '63빌딩 60층 전망대 {n}원', { n: FARE.toLocaleString('en-US') }) : tr('63빌딩 60층 전망대 (10시~22시)'), run: () => id === visit && enter() });
    },
    get tick() { return phase ? tick : undefined; }, set tick(v) { if (!v) end(); },
    leave, dispose() { if (dead) return; dead = true; leave(); },
    get state() { return { phase, u: pu, v: pv, y: py - gy, show: showT, game, rest, busy, t }; }, get room() { return room; }, get roof() { return roof; }, enter, put(u, v) { pu = u; pv = v; here(); },
  };
}
