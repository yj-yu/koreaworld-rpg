// Over a wall, a fence or a railing with the hands. A jump (Space, the jump button) towards something about as high as the hip or
// the chest, with ground behind it, becomes a vault: hands on the top, legs swung over it to the side, down on the other side. On
// the run it keeps the speed, from standing it takes its time. Higher or thicker things, water and long drops are left alone, and
// everything else stays the ordinary jump. What is solid, and how high, comes from the collider itself, so whatever stops a body
// can be climbed over. Limits and times are estimates.
const { hypot, max, min, sin, cos, abs, PI } = Math;
const clamp = (x, a, b) => min(b, max(a, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const LOW = .5, HIGH = 1.45, THICK = 1.15, DROP = 1.4, RISE = .7;          // metres

// What lies ahead. solid(x, z, y, r): something keeps a body of radius r at height y out. ground(x, z, y): height there.
// Gives { top (over the feet), near, far (metres ahead of its two edges), land: { x, y, z } } or null.
export function probe(P, dx, dz, reach, solid, ground) {
  const at = d => [P.x + dx * d, P.z + dz * d], hit = (d, h, r = .06) => solid(...at(d), P.y + h, r);
  let near = 0; for (let d = .2; d <= reach; d += .06) if (hit(d, LOW - .08)) { near = d; break; } if (!near) return null;
  let top = LOW, far = near; for (let d = near; d <= near + THICK + .1; d += .06) if (hit(d, LOW - .08)) { far = d; if (hit(d, HIGH + .05)) return null; while (top < HIGH && hit(d, top + .02)) top += .05; } if (far - near > THICK) return null;
  for (const more of [.5, .62, .8]) {
    const [x, z] = at(far + more), y = ground(x, z, P.y + .4); if (!Number.isFinite(y) || y < P.y - DROP || y > P.y + RISE) continue;
    if (!solid(x, z, y + .5, .3) && !solid(x, z, y + 1.5, .3)) return { top, near, far, land: { x, y, z } };
  }
  return null;
}
// Where the body is at the part u of the way. Its lift: enough for the hips to pass over the top beside the hand.
export function path(o, u) {
  const { from, land, top, near, far, run } = o, all = hypot(land.x - from.x, land.z - from.z) || 1, k = run ? u : smooth(u) * .8 + u * .2, mid = clamp((near + far) / 2 / all, .3, .7);
  const w = k < mid ? smooth(k / mid) : smooth((1 - k) / (1 - mid)), foot = k < mid ? from.y : land.y, most = max(max(from.y, land.y), from.y + max(.10, top - .66));
  return { x: from.x + (land.x - from.x) * k, z: from.z + (land.z - from.z) * k, y: foot + (most - foot) * w, over: w };
}

// Climbing on: how much of the way forward and up is done at the part u of the time. First the hands, then the push, then up on the feet.
export function mountPath(u, high = 1) {
  return { on: .55 * smooth(u / .34) + .45 * smooth((u - .38) / .36), up: .22 * high * smooth((u - .20) / .2) + (.80 - .22 * high) * smooth((u - .34) / .34) + .20 * smooth((u - .60) / .32) };
}

export function createVault({ st, keys, velVec, coll, G = () => globalThis.__game }) {
  const P = st.pos, q = { x: 0, y: 0, z: 0 }; let job = null, was = true, left = false, foot = P.y;             // foot: the height the feet last stood at
  const water = (x, z) => !!G()?.swim?.waterAt?.(x, z)?.deep;
  const solid = (x, z, y, r) => { q.x = x; q.z = z; q.y = y; coll?.push?.(q, r, y); if (abs(q.x - x) + abs(q.z - z) > 1e-4) return true; const props = G()?.cj?.pushProps; return !!props?.(q, r, y); };
  const ground = (x, z, y) => (water(x, z) ? NaN : G()?.surfaceAt?.(x, z, y, 1.2));
  const thud = v => globalThis.__koopSfx?.impact?.('person', v, P.x, P.z);

  function begin(o, dx, dz, speed) {
    const all = hypot(o.land.x - P.x, o.land.z - P.z), run = speed > 2.6; left = !left; const from = { x: P.x, y: o.y, z: P.z }, edge = min(o.far, o.near + .16), side = left ? 1 : -1;
    const hand = k => ({ x: P.x + dx * edge + dz * k, y: o.y + o.top, z: P.z + dz * edge - dx * k });          // k: metres to the person's left
    const doing = { do: 'vault', side: left ? 'L' : 'R', still: true, off: true, fresh: true, arg: { u: 0, over: 0, run, top: o.top, two: !run }, at: { hand: hand(side * .24), other: hand(side * -.16), rim: hand(0) } };
    job = { ...o, from, run, u: 0, T: run ? max(.55, all / max(speed, 3.2)) : .95 + .55 * max(0, o.top - .8) + .12 * max(0, all - 1.5), speed, dx, dz, doing, yaw: Math.atan2(dx, dz), hit: false }; st.vy = 0; st.onGround = true; st.seat = control; keys.delete('Space');
  }
  // Up onto something and to stay there (the bonnet, boot or roof of a car). o.now() says where the place is, also while the car moves
  // a little. High ones take both hands and a knee, low ones a hand and a long step.
  function beginMount(o, dx, dz, speed) {
    left = !left; const side = left ? 1 : -1, to = o.now({}), from = { x: P.x, y: P.y, z: P.z }, rise = to.y - P.y, high = clamp((rise - .75) / .5, 0, 1), low = clamp((.66 - rise) / .14, 0, 1);      // low: a seat or a planter needs no hands
    const at = { hand: {}, other: {}, step: {}, trail: {}, rim: {}, lead0: ground0(from, dx, dz, side * -.10), trail0: ground0(from, dx, dz, side * .10), near: ground0({ x: P.x + dx * max(0, o.edge - .22), y: P.y, z: P.z + dz * max(0, o.edge - .22) }, dx, dz, side * .10) }, doing = { do: 'climb_on', side: left ? 'L' : 'R', still: true, off: true, fresh: true, arg: { u: 0, high, low, top: rise }, at };
    job = { mount: o, to, from, rise, high, side, dx, dz, u: 0, T: .85 - .1 * low + .75 * high + .2 * max(0, rise - .6) + .3 * max(0, o.edge - .35), speed: 0, doing, yaw: Math.atan2(dx, dz), hit: false }; spots(job); st.vy = 0; st.onGround = true; st.seat = control; keys.delete('Space');
  }
  const ground0 = (p, dx, dz, k) => ({ x: p.x + dz * k, y: p.y, z: p.z - dx * k });
  function spots(j) {
    const { to, dx, dz, side, high } = j, put = (o, d, k, y) => { o.x = to.x + dx * d + dz * k; o.y = to.y + y; o.z = to.z + dz * d - dx * k; };   // d: metres on from the place, k: to the left
    const A = j.doing.at; put(A.hand, .02 - .1 * high, side * .24, 0); put(A.other, .02 - .1 * high, side * -.24, 0); put(A.step, 0, side * -.11, 0); put(A.trail, 0, side * .11, 0); put(A.rim, 0, 0, 0);
  }
  function mounting(j, dt) {
    j.u = min(1, j.u + dt / j.T); j.mount.now(j.to); spots(j); const { from, to } = j, p = mountPath(j.u, j.high);
    P.x = from.x + (to.x - from.x) * p.on; P.z = from.z + (to.z - from.z) * p.on; P.y = from.y + (to.y - from.y) * p.up; velVec.set(0, 0, 0); const d = j.yaw - st.yaw; st.yaw += Math.atan2(sin(d), cos(d)) * min(1, dt * 16); j.doing.arg.u = j.u; st.vy = 0; st.onGround = true;
    if (!j.hit && j.u > .16) { j.hit = true; if (!j.doing.arg.low) thud(1.4); }
    const me = G()?.getPerson?.(); if (me) { me.position.copy(P); me.rotation.set(0, st.yaw, 0); }
    if (j.u >= 1) { P.x = to.x; P.y = to.y; P.z = to.z; j.mount.stand?.(); stop(); } return true;
  }
  function control(dt) {
    const j = job; if (j?.mount && st.mode === 'walk') return mounting(j, dt);
    if (!j || st.mode !== 'walk') { stop(); return false; } j.u = min(1, j.u + dt / j.T); const p = path(j, j.u), d = j.yaw - st.yaw;
    if (dt > 0) velVec.set((p.x - P.x) / dt, 0, (p.z - P.z) / dt); P.x = p.x; P.y = p.y; P.z = p.z; st.yaw += Math.atan2(sin(d), cos(d)) * min(1, dt * 16); j.doing.arg.u = j.u; j.doing.arg.over = p.over; st.vy = 0; st.onGround = true;
    if (!j.hit && j.u > .2) { j.hit = true; thud(1.2 + .3 * j.speed); }
    const me = G()?.getPerson?.(); if (me) { me.position.copy(P); me.rotation.set(0, st.yaw, 0); }
    if (j.u >= 1) { P.y = j.land.y; velVec.set(j.run ? j.dx * j.speed : 0, 0, j.run ? j.dz * j.speed : 0); globalThis.__koopSfx?.cue?.('step_land', .35, P.x, P.z); stop(); } return true;
  }
  Object.defineProperty(control, 'doing', { get: () => job?.doing || null });
  function stop() { job = null; if (st.seat === control) st.seat = null; }
  // Looks whether there is something to climb over. dx, dz: a unit direction.
  function find(dx, dz, speed) { const y = ground(P.x, P.z, P.y + .1); if (!(abs(P.y - y) < .5)) return null; const o = probe({ x: P.x, y, z: P.z }, dx, dz, .75 + .11 * speed, solid, ground); return o && { ...o, y }; }

  return {
    get busy() { return !!job; }, find,
    // Called after the walk of this frame: a jump that has just begun is taken over before the feet have left the ground by much.
    step() {
      const up = st.vy > 5 && !st.onGround, now = was && up; was = st.onGround; if (was) foot = P.y;
      if (!now || job || st.mode !== 'walk' || st.seat || st.bike || st.coast || !keys.has('Space')) return false; if (G()?.loose?.load || G()?.interact?.inside || st.home?.active) return false;
      const v = hypot(velVec.x, velVec.z), dx = v > .3 ? velVec.x / v : sin(st.yaw), dz = v > .3 ? velVec.z / v : cos(st.yaw), o = find(dx, dz, v), m = G()?.cj?.ledgeAt?.(dx, dz, .75 + .08 * v, foot);
      // A bench or a planter can be both: on the run it is cleared, otherwise the person steps up on it. Whatever stands in front of it counts first.
      if (o && !(m && v < 2.6 && m.edge < o.near + .35)) { begin(o, dx, dz, v); return true; }
      if (!m) return false; beginMount(m, dx, dz, v); return true;
    },
  };
}
