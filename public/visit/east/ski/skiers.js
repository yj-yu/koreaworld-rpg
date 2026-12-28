// How the people of crowd.js look: 40 figures near the player as parts of the mesh of the resort (five bones each: gear, shins, thighs, upper body,
// poles), and everybody farther off as a small shape of one instanced mesh. Every figure near by wears other colours.
//   Knees and hips are solved from where the feet and the hips are, so one figure crouches, stands, sits on a chair or in the snow.
//   Clothes and postures are drawn from general knowledge: ESTIMATES. No brand, nobody in particular.
import { LOOK } from './crowd.js';
const { sin, cos, PI, hypot, min, max, atan, atan2, acos, abs, exp } = Math;
export const BONES = 5, POOLS = [['ski', 14], ['plow', 7], ['board', 14], ['kid', 3], ['teach', 2]], SLOTS = POOLS.reduce((n, p) => n + p[1], 0), FAR = 240, NEAR = 75, SIGHT = 900;
const GEAR = 0, SHIN = 1, THIGH = 2, TOP = 3, STICK = 4, A = .42, B = .46;
const SKIN = 0xc99474, DARK = 0x191b1f, GREY = 0x8d969c, LENS = 0x3a2c1c;
// Jackets, trousers, helmets and knitted caps as one sees them on Korean slopes: dark and earthy boarders in wide hoodies, brighter skiers
const JACKETS = [0x1f2f4a, 0xa52a30, 0xd9dad6, 0x22252a, 0xc2602a, 0x2c6a8c, 0x4a5a3c, 0x7b2f52, 0xd0a83a, 0x34507a, 0x5c5f66, 0x2f7a68], HOODS = [0xb3a386, 0x24262b, 0x9bb8ae, 0x6b6a4a, 0xb094b4, 0x7d8288, 0xd7d0c2, 0x3c4a5c, 0x8a5a3c, 0xc48a94, 0x30333a, 0x5a6f58];
const TROUSERS = [0x17191d, 0x22252b, 0x3b3f46, 0x1d2a40, 0x15171a, 0x5a5644], WIDE = [0x1b1c20, 0x5e5b42, 0xc9bea6, 0x33363c, 0x7b6a50, 0x17181b], HELMETS = [0x1b1d21, 0xd9dcdc, 0x26282d, 0x8f2328, 0x2b4a78, 0x3a3d42], SKIS = [0xc22f2a, 0x2a5fae, 0xd9d9d4, 0x1f2126, 0xd48a26, 0x2f8a62];
const LIST = POOLS.flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => ({ kind, i, board: kind === 'board', size: kind === 'kid' ? .72 : .95 + (i * 7 % 5) * .025, coat: kind === 'teach' ? 0xc21f28 : kind === 'board' ? HOODS[i % 12] : JACKETS[(i * 5 + (kind === 'plow' ? 3 : 0)) % 12] })));
/** colour of the jacket of a look far away */
export const farCoat = a => (LIST.filter(l => l.kind === a.k.kind)[Math.floor(a.h * 97) % LIST.filter(l => l.kind === a.k.kind).length].coat);

/** all figures into the shapes of the mesh, from bone `base` on. A generator: a few at a time */
export function* figures(T, base) { for (let s = 0; s < LIST.length; s++) { figure(T, base + s * BONES, LIST[s]); if (s % 6 === 5) yield; } }
function figure(T, b, f) {
  const { i, board, kind } = f, coat = f.coat, legs = kind === 'teach' ? 0x17191d : board ? WIDE[(i * 5 + 1) % 6] : TROUSERS[(i * 3) % 6], cap = board && i % 3 === 0, hat = kind === 'teach' ? 0xd9dcdc : cap ? HOODS[(i + 5) % 12] : HELMETS[(i * 5 + 2) % 6], gear = SKIS[(i * 7 + 1) % 6], w = board ? 1.1 : 1, wide = board ? .23 : .1;
  const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => (v / 255) ** 2.2), sheet = (bone, hex, q) => { const c = lin(hex), p = [q[0], q[1], q[2], q[0], q[2], q[3]]; T.raw(bone, p.flat(), p.flatMap(() => [0, 1, 0]), p.flatMap(() => c)); };          // four corners, seen from both sides
  if (board) {          // the board lies under the feet along z; both bindings across it
    sheet(b, gear, [[-.12, .025, -.6], [.12, .025, -.6], [.12, .025, .6], [-.12, .025, .6]]); for (const e of [-1, 1]) sheet(b, gear, [[-.12, .025, e * .6], [.12, .025, e * .6], [.07, .085, e * .78], [-.07, .085, e * .78]]);
  } else for (const s of [-1, 1]) {
    const v = kind === 'plow' || kind === 'kid' ? s * -.17 : 0, x = s * .1, h = kind === 'kid' ? .5 : .74, at = (l, y, z) => [x + l * cos(v) + z * sin(v), y, z * cos(v) - l * sin(v)]; sheet(b, gear, [at(-.036, .02, -h + .1), at(.036, .02, -h + .1), at(.045, .02, h), at(-.045, .02, h)]); sheet(b, gear, [at(-.045, .02, h), at(.045, .02, h), at(.02, .11, h + .19), at(-.02, .11, h + .19)]);
  }
  const boot = board ? 0x5a4a38 : i % 2 ? 0xc9cccc : 0x2a2d33, glove = i % 4 ? DARK : 0x5a2a2a;
  for (const s of [-1, 1]) {
    const x = s * wide;
    // the boot sits at the lower end of the shin, the trousers fall over it
    T.skin(b + SHIN, [[s * .1 + (x - s * .1) * .35, .02, 0, .07 * w, .08 * w, legs], [x * .9 + s * .01, -.22, -.01, .07 * w, .08 * w, legs], [x, -.35, .0, .066 * w, .074 * w, legs]], 5).box(b + SHIN, boot, x, -.38, .03, .1, .16, .26);
    T.skin(b + THIGH, [[s * .07, .02, 0, .08 * w, .09 * w, legs], [s * .09, -.2, 0, .087 * w, .098 * w, legs], [s * .1 + (x - s * .1) * .35, -A, 0, .072 * w, .082 * w, legs]], 5);
    // arms: forward with the poles, or held out for balance on a board
    const E = board ? [s * .33, .27, .04] : [s * .285, .2, .1], H = board ? [s * .43, .1, .2] : [s * .25, .14, .36], G = [H[0] + (H[0] - E[0]) * .28, H[1] + (H[1] - E[1]) * .28, H[2] + (H[2] - E[2]) * .28];
    T.skin(b + TOP, [[s * .165, .43, -.01, .072 * w, .078 * w, coat], [E[0], E[1], E[2], .058 * w, .06 * w, coat], [H[0], H[1], H[2], .05 * w, .05 * w, coat], [G[0], G[1], G[2], .042, .05, glove]], 5, false);
    if (!board) { T.skin(b + STICK, [[s * .25, .06, 0, .017, .017, DARK], [s * .25, -.05, 0, .014, .014, DARK], [s * .25, -1.02, 0, .007, .007, GREY]], 3); sheet(b + STICK, DARK, [[s * .25 - .04, -.97, -.04], [s * .25 + .04, -.97, -.04], [s * .25 + .04, -.97, .04], [s * .25 - .04, -.97, .04]]); }
  }
  // hips, jacket with a hem that hangs loose, collar or hood
  T.skin(b + TOP, [[0, board ? -.16 : -.08, 0, .185 * w, .15 * w, coat], [0, .1, .005, .175 * w, .135 * w, coat], [0, .32, .005, .19 * w, .13 * w, coat], [0, .46, -.01, .16 * w, .105, coat], [0, .54, -.005, .065, .075, coat]], 8);
  if (board) T.skin(b + TOP, [[0, .42, -.09, .1, .06, coat], [0, .52, -.11, .11, .075, coat], [0, .57, -.07, .07, .05, coat]], 6);
  T.skin(b + TOP, [[0, .52, .0, .055, .06, i % 3 ? SKIN : 0x25282e], [0, .6, .022, .072, .09, i % 3 ? SKIN : 0x25282e], [0, .69, .018, .078, .096, SKIN]], 7);
  T.box(b + TOP, LENS, 0, .672, .105, .15, .064, .04);          // goggles
  if (cap) T.skin(b + TOP, [[0, .7, -.005, .093, .108, hat], [0, .76, -.012, .088, .1, hat], [0, .81, -.02, .045, .05, hat], [0, .825, -.02, .012, .012, hat]], 7);
  else T.skin(b + TOP, [[0, .6, -.035, .098, .09, hat], [0, .7, -.012, .112, .128, hat], [0, .775, -.015, .098, .115, hat], [0, .825, -.02, .02, .025, hat]], 8);
  if (kind === 'teach') for (const s of [-1, 1]) T.box(b + TOP, 0xe8eaea, s * .245, .31, .035, .12, .05, .14);
}

/** what the figures throw as a shadow: a plain body on the same bones, so that the shadow keeps the posture at a fifth of the triangles */
export function figureShades(T, base) {
  LIST.forEach(({ board, kind }, s) => {
    const b = base + s * BONES, w = board ? 1.1 : 1, wide = board ? .23 : .1, y = .02;
    if (board) T.raw(b, [-.12, y, -.76, .12, y, -.76, .12, y, .76, -.12, y, -.76, .12, y, .76, -.12, y, .76], UP, SOOT);
    for (const s of [-1, 1]) {
      const v = kind === 'plow' || kind === 'kid' ? s * -.17 : 0, h = kind === 'kid' ? .6 : .88, x = s * .1, a = h * sin(v), c = h * cos(v), knee = s * .1 + (s * wide - s * .1) * .35;
      if (!board) T.raw(b, [x - a - .04, y, -c, x - a + .04, y, -c, x + a + .04, y, c, x - a - .04, y, -c, x + a + .04, y, c, x + a - .04, y, c], UP, SOOT).skin(b + STICK, [[s * .25, .06, 0, .014, .014, 0], [s * .25, -1.02, 0, .01, .01, 0]], 3);
      T.skin(b + SHIN, [[knee, .02, 0, .08 * w, .09 * w, 0], [s * wide, -.45, .02, .07 * w, .1 * w, 0]], 3).skin(b + THIGH, [[s * .07, .02, 0, .09 * w, .1 * w, 0], [knee, -A, 0, .08 * w, .09 * w, 0]], 3);
      T.skin(b + TOP, [[s * .165, .43, -.01, .075 * w, .08 * w, 0], board ? [s * .45, .06, .24, .05, .05, 0] : [s * .24, .12, .42, .05, .05, 0]], 3, false);
    }
    T.skin(b + TOP, [[0, -.1, 0, .19 * w, .15 * w, 0], [0, .52, -.005, .15 * w, .1, 0]], 5).box(b + TOP, 0, 0, .67, 0, .2, .28, .23);
  });
}
const UP = Array.from({ length: 18 }, (_, i) => i % 3 === 1 ? 1 : 0), SOOT = new Array(18).fill(0);

const J = [0, 0, 0, 0];
/** angles of thigh and shin and the place of the knee for a hip at (z, y) and a foot at (fz, fy) */
function knee(z, y, fz, fy) { const dz = fz - z, dy = y - fy, d = min(A + B - .002, max(.12, hypot(dz, dy))), t = atan2(dz, dy) + acos(min(1, max(-1, (A * A + d * d - B * B) / (2 * A * d)))); J[0] = t; J[1] = z + A * sin(t); J[2] = y - A * cos(t); J[3] = atan2(fz - J[1], J[2] - fy); return J; }
// posture: hip back z, hip up y, bend of the back, foot forward z, foot y, tilt of the gear, swing of the poles
const POSE = {
  ride: [-.13, .73, .62, 0, 0, 0, 1.05], fast: [-.2, .64, .85, 0, 0, 0, 1.25], plow: [-.1, .78, .32, 0, 0, 0, .8], rest: [-.02, .86, .3, 0, 0, 0, .12], stand: [0, .87, .06, 0, 0, 0, .1],
  board: [-.1, .72, .34, 0, 0, 0, 0], boardrest: [-.62, .15, .42, 0, 0, 0, 0], down: [-.55, .16, .1, .05, 0, 0, 1.4], chair: [-.1, .1, -.08, .46, -.38, .22, 1.3], boardwait: [0, .85, .1, 0, 0, 0, 0],
};

export function createSkiers({ THREE, S, base, crowd, at: [ax, az], y0, high, seat }) {
  const slots = new Array(SLOTS).fill(null), first = {}, V = {}, E = { x: 0, z: 0 }; let n0 = 0; for (const [k, n] of POOLS) { first[k] = [n0, n0 + n]; n0 += n; }
  // the far ones: legs, jacket, head and the line of the skis
  const far = [], geo = farShape(THREE), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, envMapIntensity: .6, side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(geo, mat, FAR), colour = new THREE.Color(), M = mesh.instanceMatrix.array;
  // One morph weight per instance, allocated at full capacity before the visible count changes.
  const standing = { morphTargetInfluences: [0] }, sitting = { morphTargetInfluences: [1] }, applied = [];
  mesh.setMorphAt(0, standing);
  mesh.name = 'visit-skiers'; mesh.frustumCulled = false; mesh.count = 0; mesh.raycast = () => {}; mesh.position.set(ax, y0, az); mesh.setColorAt(0, colour); const H = mesh.instanceColor.array; S.show(mesh);
  let scan = 0, frame = 0, now = 0; const cand = [], seen = { x: 1e9, z: 0 }, tints = new Map(), tint = hex => { let c = tints.get(hex); if (!c) { colour.setHex(hex); tints.set(hex, c = [colour.r, colour.g, colour.b]); } return c; };          // each colour is worked out once
  const pose = a => (a.st === 'ride' ? POSE.chair : a.st === 'wait' ? (a.k.kind === 'board' ? POSE.boardwait : POSE.stand) : a.st === 'learn' ? (V.sp > .5 ? POSE.plow : POSE.stand)
    : V.sp < .6 && a.rest && !a.last ? (a.down ? (a.k.kind === 'board' ? POSE.boardrest : POSE.down) : a.k.kind === 'board' ? (a.h < .75 ? POSE.boardrest : POSE.boardwait) : POSE.rest) : a.k.kind === 'board' ? POSE.board : a.s.v > 9 ? POSE.fast : a.s.v < 5 ? POSE.plow : POSE.ride);
  /** somebody a little way off between two looks: straight on, in the same posture */
  function glide(q, i, dt) { const B = S.R.mesh.skeleton.boneMatrices, b = (base + i * BONES) * 16 + 12; for (let k = 0; k < BONES * 16; k += 16) { B[b + k] += q.vx * dt; B[b + k + 1] += q.vy * dt; B[b + k + 2] += q.vz * dt; } q.dt += dt; }
  function draw(a, i, dt, me) {
    const c = S.G().camera?.matrixWorld?.elements, behind = c && (a.p.X - c[12]) * c[8] + (a.p.Z - c[14]) * c[10] > 12;
    const seated = a.st === 'ride';
    if (seated !== a.p.seated) { a.p.seated = seated; a.p.fresh = true; a.p.lean = 0; }
    if (!seated && !a.p.fresh && (behind ? frame + i & 7 : a.d > 25 && a.st !== 'wait' && frame + i & 1)) return void glide(a.p, i, dt); dt += a.p.dt; a.p.dt = 0;
    const R = S.R, b = base + i * BONES, f = LIST[i], q = a.p, still = a.st === 'wait' ? crowd.shuffle(a, dt) : 0;
    if (!seated) crowd.at(a, V);
    else if (!seat(a, V)) { q.fresh = true; return R.hide(b, BONES); }
    let x = V.x, z = V.z, down = atan2(V.u, V.v), want = down, lean = 0, y;
    if (a.st === 'down' || a.st === 'learn') {
      // nobody rides into the player
      const dx = x - me.x, dz = z - me.z, d = hypot(dx, dz); if (d < 3) { const k = (3 - d) / (d || 1) * .8; x += dx * k; z += dz * k; }
      if (a.st === 'down') { if (crowd.heading(a, V) && V.sp > .6) { want = atan2(V.hx, V.hz); lean = max(-.6, min(.6, atan(V.bend * V.sp * V.sp / 9.81) * 1.15)); } else want = f.board ? down + PI / 2 : down + (a.g < .5 ? 1.35 : -1.35); }
      else want = a.teach ? down + PI : V.sp > .3 ? down : down + 1.45;
    } else if (a.st === 'ride' && f.board) want = down + .35;
    const turn = atan2(sin(want - q.yaw), cos(want - q.yaw)); q.yaw += turn * (q.fresh ? 1 : min(1, dt * 7)); q.lean += (lean - q.lean) * min(1, dt * 8);
    // the ground under them as a plane, read afresh every third frame
    if (seated) y = V.y; else { if (q.fresh || q.h === undefined || (frame + i) % 3 === 0) { const h = high(x, z); q.gx = (high(x + .7, z) - h) / .7; q.gz = (high(x, z + .7) - h) / .7; q.h = h; q.x = x; q.z = z; } y = q.h + q.gx * (x - q.x) + q.gz * (z - q.z) + .015; }
    if (q.fresh || dt <= 0) q.vx = q.vy = q.vz = 0; else { q.vx = (x - q.X) / dt; q.vy = (y - q.Y) / dt; q.vz = (z - q.Z) / dt; if (hypot(q.vx, q.vy, q.vz) > 30) q.vx = q.vy = q.vz = 0; }          // off the chair onto the snow is a step, not a speed
    q.X = x; q.Y = y; q.Z = z;
    const P = pose(a), ease = q.fresh ? 1 : min(1, dt * 5); for (let k = 0; k < 7; k++) q.P[k] += (P[k] - q.P[k]) * ease; q.fresh = false;
    const sat = P === POSE.boardrest, gy = q.yaw, hx = sin(gy), hz = cos(gy), along = seated ? 0 : q.gx * hx + q.gz * hz;
    // a boarder stands across the board and faces the right hand side of the way
    const side = f.board && !seated ? PI / 2 * (sat ? 1 : .92) : 0, by = gy - side, fx = sin(by), fz = cos(by), front = seated ? 0 : q.gx * fx + q.gz * fz, breathe = sin(now * (1.1 + a.h) + a.g * 9) * .012;
    const rx = f.board && !seated ? -atan(front) * (sat ? .6 : .35) + q.lean : -atan(along), rz = f.board && !seated ? atan(along) : q.lean; R.body(b + TOP, x - ax, y - y0, z - az, by, rx, rz, f.size);
    const p = q.P, k = knee(p[0], p[1], p[3], p[4]), back = p[2] + breathe, flex = V.sp > 2 && !seated ? sin(now * 5 + a.h * 9) * .012 : 0;
    R.limb(b + GEAR, 0, p[4], p[3], p[5], 0, seated && f.board ? .5 : side); R.limb(b + THIGH, 0, p[1], p[0], -k[0]); R.limb(b + SHIN, 0, k[2], k[1], -k[3]);
    // in a turn the upper body stays with the way down
    const twist = V.sp > 2 && !seated ? max(-.5, min(.5, atan2(sin(down - gy), cos(down - gy)) * .6)) : a.st === 'wait' ? sin(now * .3 + a.h * 30) * .35 : 0; R.limb(b + TOP, 0, p[1] + flex, p[0], back, 0, f.board ? twist * .5 : twist);
    if (!f.board) { const c = cos(back), s = sin(back); R.limb(b + STICK, 0, p[1] + flex + .13 * c - .37 * s, p[0] + .13 * s + .37 * c, p[6] + (V.sp > 2 && a.s.v > 5 ? sin(now * 2 * PI * V.sp / a.s.long * 2) * .18 : 0), 0, 0); }
    if (V.sp > 5) { const d = hypot(x - me.x, z - me.z); if (d < 5 && now - passed > 1.5) { passed = now; return true; } }
  }
  let passed = -9;
  const drop = i => { const a = slots[i]; if (a) a.slot = -1; slots[i] = null; S.R.hide(base + i * BONES, BONES); };
  /** the places of a part of the crowd are looked at each frame, of everybody after a jump; when all have been, the nearest get a figure and the next ones a small shape */
  function choose(me) {
    const list = crowd.people, jump = hypot(me.x - seen.x, me.z - seen.z) > 40, n = jump ? list.length : Math.ceil(list.length / 72) || 1; if (jump) scan = cand.length = 0; seen.x = me.x; seen.z = me.z; for (let k = 0; k < n && scan < list.length; k++, scan++) { const a = list[scan]; crowd.at(a, V); const d = hypot(V.x - me.x, V.z - me.z); if (d < SIGHT && !(V.lift && V.lift.kind === 'gondola')) { a.d = d; cand.push(a); } }
    if (scan < list.length) return; scan = 0; cand.sort((a, b) => a.d - b.d);
    for (let i = 0; i < SLOTS; i++) { const a = slots[i]; if (a && (!a.st || a.d > NEAR * 1.15)) drop(i); }
    let m = 0; far.length = 0;
    for (const a of cand) {
      if (!a.st) continue; if (a.slot < 0 && a.d < NEAR) {
        const [i0, i1] = first[a.k.kind]; let to = -1, worst = a.d + 12; for (let i = i0; i < i1; i++) { if (!slots[i]) { to = i; break; } if (slots[i].d > worst) { worst = slots[i].d; to = i; } }
        if (to >= 0) { if (slots[to]) drop(to); slots[to] = a; a.slot = to; a.coat = LIST[to].coat; a.p ||= { P: [0, 0, 0, 0, 0, 0, 0], lean: 0, yaw: 0, dt: 0, vx: 0, vy: 0, vz: 0, X: 0, Y: 0, Z: 0 }; a.p.fresh = true; if (a.st === 'wait') { crowd.shuffle(a, 0); } }
      }
      if (a.slot < 0 && (a.d < 300 || a.h * SIGHT > a.d * .6) && m < FAR) { far.push(a); a.fx ??= 0; a.ft = a.ft && now - a.ft < 2 ? a.ft : 0; m++; }
    }
    cand.length = 0;
  }
  /** On snow, sample one group per frame and glide in between. On the lift, follow the chair's
      own clock every frame, including accelerated rides. Never extrapolate across boarding. */
  function farAway() {
    const c = S.G().camera?.matrixWorld?.elements; let n = 0, changed = false;
    for (let i = 0; i < far.length; i++) {
      const a = far[i];
      if (!a.st || a.slot >= 0) continue;
      const riding = a.st === 'ride';
      let x, y, z, u, v;
      if (riding) {
        a.ft = 0;
        if (!seat(a, V)) continue;
        x = V.x; y = V.y; z = V.z; u = V.u; v = V.v;
      } else {
        if (!a.ft || (i + frame) % 24 === 0) {
          crowd.at(a, V); const h = high(V.x, V.z), go = a.st === 'down' && crowd.heading(a, V), k = V.sp, ux = go ? V.hx : V.u, uz = go ? V.hz : V.v;
          a.fx = V.x; a.fz = V.z; a.fy = h; a.vx = ux * k; a.vz = uz * k; a.vy = k > .1 ? (high(V.x + ux * 3, V.z + uz * 3) - h) / 3 * k : 0; a.ft = now; a.fc = uz; a.fs = ux;
        }
        const t = now - a.ft;
        x = a.fx + a.vx * t; y = a.fy + a.vy * t; z = a.fz + a.vz * t; u = a.fs; v = a.fc;
      }
      if (c && (x - c[12]) * c[8] + (z - c[14]) * c[10] > 4) continue;
      const form = riding ? sitting : standing;
      if (applied[n] !== form) { mesh.setMorphAt(n, form); applied[n] = form; changed = true; }
      const o = n * 16, s = a.k.kind === 'kid' ? .72 : 1, k = v * s, e = u * s, h = tint(a.coat ??= farCoat(a)); H[n * 3] = h[0]; H[n * 3 + 1] = h[1]; H[n * 3 + 2] = h[2]; n++;
      M[o] = k; M[o + 1] = 0; M[o + 2] = -e; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = s; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = e; M[o + 9] = 0; M[o + 10] = k; M[o + 11] = 0; M[o + 12] = x - ax; M[o + 13] = y - y0; M[o + 14] = z - az; M[o + 15] = 1;
    }
    if (changed) mesh.morphTexture.needsUpdate = true;
    mesh.count = n; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = n > 0;
  }
  return {
    slots, far, mesh,
    /** each frame. true: somebody just swept past the player */
    step(t, dt, me) { now = t; frame++; let near = false; choose(me); for (let i = 0; i < SLOTS; i++) { const a = slots[i]; if (!a) continue; if (!a.st) { drop(i); continue; } if (draw(a, i, dt, me)) near = true; } farAway(); return near; },
  };
}
// The same 64 triangles for both poses. Three-sided rings turn at the knees on the chair.
// The skis hang down from the footrest. Only positions and normals change, so colours follow
// the jacket even when the figure switches back to standing.
function farShape(THREE) {
  const P = [], C = [], N = [], put = (p, c, n) => { P.push(...p); C.push(c, c, c); N.push(...n); };
  const quad = (q, k, n) => { for (const i of [0, 1, 2, 0, 2, 3]) put(q[i], k, n); };
  const point = ([y, w, d, z, x = 0, a = 0], i) => {
    const u = sin(i * 2 * PI / 3), v = cos(i * 2 * PI / 3);
    return [[x + u * w, y - v * d * sin(a), z + v * d * cos(a)], [u, .15 * cos(a) - v * sin(a), .15 * sin(a) + v * cos(a)]];
  };
  const tube = (rows, k) => {
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < 3; i++) {
      const q = [point(rows[r], i), point(rows[r], i + 1), point(rows[r + 1], i + 1), point(rows[r + 1], i)];
      for (const j of [0, 1, 2, 0, 2, 3]) put(q[j][0], k, q[j][1]);
    }
  };
  function pose(sit) {
    P.length = C.length = N.length = 0;
    const angle = sit ? POSE.chair[5] : 0, u = sin(angle), v = cos(angle);
    for (const s of [-1, 1]) {
      const ski = (x, z) => [s * .1 + x, .02 + (sit ? POSE.chair[4] : 0) - z * u, (sit ? POSE.chair[3] : 0) + z * v];
      quad([ski(-.05, -.7), ski(.05, -.7), ski(.05, .75), ski(-.05, .75)], .14, [0, v, u]);
    }
    for (const s of [-1, 1]) tube(sit
      ? [[-.38, .07, .09, .46, s * .1, -.3], [.09, .1, .12, .32, s * .1, -.85], [.1, .1, .12, -.1, s * .08, -PI / 2]]
      : [[.02, .07, .09, .02, s * .1], [.41, .085, .105, -.025, s * .09], [.8, .1, .12, -.07, s * .08]], .1);
    tube(sit ? [[.005, .19, .15, -.09], [.34, .196, .14, -.11], [.62, .1, .1, -.12]] : [[.7, .19, .15, -.08], [1.02, .18, .14, 0], [1.3, .1, .1, .13]], 1);
    for (const s of [-1, 1]) tube(sit ? [[.51, .073, .074, -.1, s * .123], [.29, .05, .06, .28, s * .23]] : [[1.2, .05, .06, .1, s * .2], [.94, .05, .05, .36, s * .27]], .85);
    tube(sit ? [[.59, .074, .081, -.121], [.76, .123, .135, -.104], [.86, .062, .071, -.12]] : [[1.3, .06, .07, .15], [1.42, .1, .115, .18], [1.56, .06, .07, .18]], .2);
  }
  const g = new THREE.BufferGeometry(), attr = a => new THREE.BufferAttribute(new Float32Array(a), 3);
  pose(false); g.setAttribute('position', attr(P)); g.setAttribute('normal', attr(N)); g.setAttribute('color', attr(C));
  pose(true); g.morphAttributes.position = [attr(P)]; g.morphAttributes.normal = [attr(N)];
  return g;
}
