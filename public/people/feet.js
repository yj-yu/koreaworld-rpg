// Feet that stay where they are put. A foot on the ground is held there while the body moves over it; when the body stops, turns on
// the spot or changes its stance, the foot that is furthest from its place takes a step. Works on the joint matrices of pose.js
// after the pose, so it costs two small leg triangles and only while a foot is off the pose.
// All limits are estimates: a hand's width before somebody standing moves a foot, a third of a second for that step.
const LIMIT = .1, TWIST = .45, STRIDE = .45, STEP = .3, LIFT = .045, LAND = .03, SOLE = .012, LETGO = 14, TOES = .02, TREAD = 22, { abs, cos, sin, sqrt, hypot, atan2, max, min, PI, exp } = Math;
const wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), smooth = t => t * t * (3 - 2 * t);
// The ground along the path of a walker: heights every PART metres, HALF parts behind and ahead. One new height is asked for each PART
// walked, all of them only after a turn or a jump. Asking is the dear part (several microseconds), so the feet read from here.
const PART = .2, HALF = 3, FULL = HALF * 2 + 1, STEEP = .35, NEARBY = .35, KERB = .2, MOVED = .12, AGAIN = 90;
// the height d metres ahead, or y when what is there belongs to another level
const near = (f, ask, who, d, y) => { const h = ask(who, f.x + f.sin * d, f.z + f.cos * d, y); return abs(h - y) < STEEP ? h : y; };
export function createFooting() {
  const H = new Float64Array(FULL); let u = 0, lx = NaN, lz = 0, face = 0, aside = 0, rest = 0, wait = AGAIN, found = false;
  const f = {
    tread: null, y: 0, drop: 0, sink: 0 /* how far the ground went down in this frame because it was found elsewhere */, on: false, x: 0, z: 0, sin: 0, cos: 1,
    reset() { lx = NaN; f.on = false; f.drop = rest = 0; },
    // height d metres ahead of the person; the grade there: none at a kerb, where the foot stands on one side of the edge
    at(d) { const k = max(0, min(FULL - 1, HALF + (u + d) / PART)), i = min(FULL - 2, k | 0); return H[i] + (H[i + 1] - H[i]) * (k - i) + rest; },
    grade(d) { const c = f.at(d), a = f.at(d + PART) - c, b = c - f.at(d - PART); return a * b > 0 ? max(-STEEP, min(STEEP, (abs(a) < abs(b) ? a : b) / PART)) : 0; },
    // own: height the citizen has. ask(who, x, z, y): the ground there, near height y. Gives the height of the ground under the person.
    step(dt, x, z, yaw, own, ask, who) {
      f.sin = sin(yaw); f.cos = cos(yaw); f.x = x; f.z = z; const was = f.y, dx = x - lx, dz = z - lz, on = dx * f.sin + dz * f.cos; lx = x; lz = z; u += on; aside += dx * f.cos - dz * f.sin;
      // The ground can be found at another height than a moment ago, when a new stretch of it arrives. With old and new heights side by side one leg
      // would fold as if sitting in the air. So the middle is asked again now and then, and at once when the newest height is off by more than a kerb or a stair.
      const doubt = --wait <= 0 || abs(H[FULL - 1] - H[FULL - 2]) > KERB && wait < AGAIN - 6; if (doubt) wait = AGAIN;
      if (doubt && f.on && abs(near(f, ask, who, -u, own) - H[HALF]) > MOVED || !(abs(on) < PART) || u < -PART || abs(aside) > PART || abs(wrap(yaw - face)) > .5 || abs(H[HALF] - own) > NEARBY) {
        const jump = !(abs(on) < PART); u = aside = 0; face = yaw; H[HALF] = near(f, ask, who, 0, own); for (let i = 1; i <= HALF; i++) { H[HALF + i] = near(f, ask, who, i * PART, H[HALF + i - 1]); H[HALF - i] = near(f, ask, who, -i * PART, H[HALF - i + 1]); }
        rest = f.on && !jump ? max(-NEARBY, min(NEARBY, was - H[HALF])) : 0; found = abs(rest) > MOVED; if (jump) f.drop = 0;
      } else if (u >= PART) { u -= PART; H.copyWithin(0, 1); H[FULL - 1] = near(f, ask, who, HALF * PART - u, H[FULL - 2]); }
      const left = rest * exp(-10 * dt); f.sink = found ? left - rest : 0; rest = left; f.on = true; return f.y = f.at(0);
    },
  };
  return f;
}

const R = new Float64Array(9), T = [0, 0, 0], K = [0, 0, 0];

// the shortest turn that brings direction a to direction b
function between(ax, ay, az, bx, by, bz) {
  const l = 1 / (sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz)) || 1), c = (ax * bx + ay * by + az * bz) * l, x = (ay * bz - az * by) * l, y = (az * bx - ax * bz) * l, z = (ax * by - ay * bx) * l, k = 1 / (1 + max(c, -.99));
  R[0] = c + x * x * k; R[1] = x * y * k - z; R[2] = x * z * k + y; R[3] = x * y * k + z; R[4] = c + y * y * k; R[5] = y * z * k - x; R[6] = x * z * k - y; R[7] = y * z * k + x; R[8] = c + z * z * k;
}
// turns the joints of a segment by R about `from` and puts that point at `to`
function carry(W, joints, from, to) {
  for (const o of joints) for (let c = 0; c < 4; c++) {
    const p = c === 3, x = W[o + c] - (p ? from[0] : 0), y = W[o + 4 + c] - (p ? from[1] : 0), z = W[o + 8 + c] - (p ? from[2] : 0);
    W[o + c] = R[0] * x + R[1] * y + R[2] * z + (p ? to[0] : 0); W[o + 4 + c] = R[3] * x + R[4] * y + R[5] * z + (p ? to[1] : 0); W[o + 8 + c] = R[6] * x + R[7] * y + R[8] * z + (p ? to[2] : 0);
  }
}

// bones: the list a body is made from (name, parent, bindP)
export function createFeet(bones) {
  const at = n => bones.findIndex(b => b.name === n), above = (i, top, stop) => { for (; i >= 0 && i !== stop; i = at(bones[i].parent)) if (i === top) return true; return false; };
  const legs = ['L', 'R'].map(s => {
    const [u, l, f, t] = ['UpperLeg.', 'LowerLeg.', 'Foot.', 'Toe.'].map(n => at(n + s)), of = (top, stop) => bones.flatMap((b, i) => (above(i, top, stop) ? [i * 12] : []));
    return { u: u * 12, l: l * 12, f: f * 12, t: t * 12, upper: of(u, l), lower: of(l, f), foot: of(f, -1), rest: bones[t]?.bindP[1] ?? 0, px: 0, pz: 0, lift: 0, down: false, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, turn: 0, step: 0, fx: 0, fz: 0, fturn: 0, up: 0, tilt: 0, tip: 0, base: 0, off: 0, tread: 0, held: false };
  });
  let lx = NaN, lz = 0;
  const feet = {
    legs, reset() { lx = NaN; for (const g of legs) { g.down = false; g.step = g.ox = g.oz = g.turn = g.up = g.tilt = g.tip = g.off = g.tread = 0; g.held = false; } },
    // W: joints with the person at x, y, z, counted from an origin that moves along with the camera (ox, oz in the world).
    // walking: the clip strides. steady: and has done so for a moment. Then a toe that skims the ground in the middle of a step is
    // told from one that stands by its speed.
    // ground: from createFooting, its heights counted from oy; without it the ground is flat at y.
    step(W, dt, x, y, z, ox, oz, size, walking, steady, ground = null, oy = 0) {
      const wx = x + ox, wz = z + oz, far = hypot(wx - lx, wz - lz); if (!(far < max(.5, dt * 9)) || !walking && far > dt * .9 + .02) feet.reset(); lx = wx; lz = wz; // carried by something, or put elsewhere
      const limit = walking ? STRIDE : LIMIT; let worst = null, most = 1;
      for (const g of legs) {
        const { f, t } = g, tx = W[t + 3] + ox, tz = W[t + 11] + oz, yaw = atan2(W[t + 3] - W[f + 3], W[t + 11] - W[f + 11]), high = W[t + 7] - y - (g.rest + SOLE) * size, alone = g.down && !steady && !legs.some(o => o !== g && o.down), low = alone || high < (LAND - SOLE) * size && !(steady && hypot(tx - g.px, tz - g.pz) > (g.down ? 1.5 : .8) * dt); g.px = tx; g.pz = tz;
        // while one pose turns into another the last foot on the ground stays there, and none goes under it
        g.lift += ((alone && high > 0 || high < -SOLE * size ? -high : 0) - g.lift) * min(1, dt * 24);
        if (g.step > 0) {
          g.step += dt / STEP; const k = 1 - smooth(min(1, g.step)); g.ox = g.fx * k; g.oz = g.fz * k; g.turn = g.fturn * k;
          if (g.step >= 1) { g.step = 0; g.down = false; }
        } else if (low && g.down) { g.ox = g.x - tx; g.oz = g.z - tz; g.turn = wrap(g.yaw - yaw); }
        else { const k = exp(-LETGO * dt); g.ox *= k; g.oz *= k; g.turn *= k; }
        if (!g.step && low && !g.down) { g.x = tx + g.ox; g.z = tz + g.oz; g.yaw = yaw + g.turn; }
        if (!g.step) g.down = low;
        const off = max(hypot(g.ox, g.oz) / (limit * size), abs(g.turn) / TWIST); if (g.down && off > most) { most = off; worst = g; }
      }
      // one foot at a time, and only with the other one on the ground; in a stride that one is in the air already
      if (worst && !legs.some(g => g.step > 0 || !walking && !g.down)) { worst.step = 1e-6; worst.down = false; worst.fx = worst.ox; worst.fz = worst.oz; worst.fturn = worst.turn; }
      if (ground?.on) {
        let low = 0; const k = min(1, dt * 14);
        for (const g of legs) {
          const d = (W[g.t + 3] + ox + g.ox - ground.x) * ground.sin + (W[g.t + 11] + oz + g.oz - ground.z) * ground.cos; let h = ground.at(d), steps = false;
          if (ground.tread) { // stairs: the slope they are walked as lies up to half a step off the tread under the foot. Across an edge the upper one counts
            const tx = W[g.t + 3] + ox + g.ox, tz = W[g.t + 11] + oz + g.oz, a = ground.tread(tx + ground.sin * TOES * size, tz + ground.cos * TOES * size, h), b = ground.tread(W[g.f + 3] + ox + g.ox, W[g.f + 11] + oz + g.oz, h);
            if (a === a || b === b) { steps = true; h = a === a && b === b ? max(a, b) : a === a ? a : b; }
          }
          if (steps || abs(g.tread) > .002) { const slope = ground.at(d); g.tread += ((steps ? h - slope : 0) - g.tread) * (1 - exp(-TREAD * dt)); h = slope + g.tread; if (g.held && steps) g.off *= 1 - k; }
          if (g.down && !steps) { if (!g.held) { g.held = true; g.base = h + g.off; } else g.base += ground.sink; g.off = g.base - h; } else { g.held = false; g.off *= 1 - k; g.tilt += ((steps ? 0 : ground.grade(d)) - g.tilt) * k; } // a foot that stands keeps its height, unless the ground was found elsewhere
          g.up = h + g.off - oy - y; low = min(low, h + g.off - ground.y);
        }
        ground.drop += (max(-.12, low * .8) - ground.drop) * min(1, dt * 8);  // the hips come down so that the lower foot gets there
      }
      for (const g of legs) if (abs(g.ox) + abs(g.oz) > .002 || abs(g.turn) > .01 || g.step > 0 || abs(g.lift) > .004 || abs(g.up) > .004 || abs(g.tilt) > .02 || abs(g.tip) > .02) reach(W, g, size);
    },
  };
  function reach(W, g, size) {
    const { u, l, f, t } = g, H = [W[u + 3], W[u + 7], W[u + 11]], k0 = [W[l + 3], W[l + 7], W[l + 11]], a0 = [W[f + 3], W[f + 7], W[f + 11]], c = cos(g.turn), s = sin(g.turn);
    // the ball of the foot goes to its place, the ankle follows from there
    const fx = a0[0] - W[t + 3], fy = a0[1] - W[t + 7], fz = a0[2] - W[t + 11], rx = c * fx + s * fz, rz = c * fz - s * fx, long = hypot(rx, rz) || 1, ax = -rx / long, az = -rz / long, tilted = abs(g.tilt) > .02;
    // on a slope the sole lies along it: ax, az is where the toes point
    T[0] = W[t + 3] + g.ox + rx; T[1] = a0[1] + g.lift + g.up + (g.step > 0 ? LIFT * size * sin(PI * min(1, g.step)) : 0); T[2] = W[t + 11] + g.oz + rz;
    if (tilted) { const n = 1 / sqrt(1 + g.tilt * g.tilt), m = g.tilt * n, b = -long * n - fy * m + long; T[0] += ax * b; T[1] += -long * m + fy * n - fy; T[2] += az * b; }
    const a = hypot(k0[0] - H[0], k0[1] - H[1], k0[2] - H[2]), b = hypot(a0[0] - k0[0], a0[1] - k0[1], a0[2] - k0[2]); let dx = T[0] - H[0], dy = T[1] - H[1], dz = T[2] - H[2], d = hypot(dx, dy, dz); const reach = (a + b) * .998;
    if (d > reach) { const k = reach / d; dx *= k; dy *= k; dz *= k; d = reach; T[0] = H[0] + dx; T[1] = H[1] + dy; T[2] = H[2] + dz; } // the heel comes up rather than the leg growing
    dx /= d; dy /= d; dz /= d;
    // the knee keeps pointing where it did, helped by the foot when the leg is straight
    let nx = k0[0] - H[0] - .02 * fx, ny = k0[1] - H[1], nz = k0[2] - H[2] - .02 * fz; const m = nx * dx + ny * dy + nz * dz; nx -= m * dx; ny -= m * dy; nz -= m * dz; const nl = hypot(nx, ny, nz) || 1, p = (a * a - b * b + d * d) / (2 * d), h = sqrt(max(0, a * a - p * p)) / nl;
    K[0] = H[0] + dx * p + nx * h; K[1] = H[1] + dy * p + ny * h; K[2] = H[2] + dz * p + nz * h;
    between(k0[0] - H[0], k0[1] - H[1], k0[2] - H[2], K[0] - H[0], K[1] - H[1], K[2] - H[2]); carry(W, g.upper, H, H);
    between(a0[0] - k0[0], a0[1] - k0[1], a0[2] - k0[2], T[0] - K[0], T[1] - K[1], T[2] - K[2]); carry(W, g.lower, k0, K);
    R[0] = c; R[1] = 0; R[2] = s; R[3] = 0; R[4] = 1; R[5] = 0; R[6] = -s; R[7] = 0; R[8] = c; carry(W, g.foot, a0, T);
    if (tilted) { between(ax, 0, az, ax, g.tilt, az); carry(W, g.foot, T, T); }
    if (abs(g.tip) > .02) { // the sole along the slope, about the ankle
      const lx = W[t + 3] - T[0], lz = W[t + 11] - T[2], q = hypot(lx, lz) || 1, vx = lx / q, vz = lz / q, C = cos(g.tip), S = sin(g.tip), k = 1 - C, ax = -vz, az = vx;          // axis: level, across the foot
      R[0] = C + ax * ax * k; R[1] = -az * S; R[2] = ax * az * k; R[3] = az * S; R[4] = C; R[5] = -ax * S; R[6] = ax * az * k; R[7] = ax * S; R[8] = C + az * az * k; carry(W, g.foot, T, T);
    }
  }
  return legs.every(g => g.u >= 0 && g.l >= 0 && g.f >= 0 && g.t >= 0) ? feet : null;
}

// Ground that is not level: how far each foot has to come up from the lowest of them, how the sole lies on a slope, and how far the
// whole body has to go down so that the lower foot gets there. ground(x, z): height. Returns that way down (0 or less), metres.
const STAIR = .11, DEEP = .32, TIP = .5;
export function footing(legs, W, dt, x, y, z, ground, was, size) {
  const k = 1 - exp(-16 * dt), lim = v => (abs(v) > DEEP * 1.4 * size ? 0 : max(-DEEP * size, min(DEEP * size, v))); let low = 0; const h = [0, 0], tip = [0, 0];
  legs.forEach((g, i) => {
    const fx = W[g.f + 3], fz = W[g.f + 11], dx = W[g.t + 3] - fx, dz = W[g.t + 11] - fz, a = ground(fx - dx * .3, fz - dz * .3), b = ground(fx + dx * 1.4, fz + dz * 1.4); if (!Number.isFinite(a) || !Number.isFinite(b)) return;
    const run = hypot(dx, dz) * 1.7 || 1;
    if (abs(b - a) > STAIR * size) h[i] = lim(max(a, b) - y);          // across the edge of a step: on the upper one
    else { h[i] = lim(a + (b - a) * .18 - y); tip[i] = max(-TIP, min(TIP, atan2(b - a, run))); }
    low = min(low, h[i]);
  });
  const down = was + (low - was) * k; legs.forEach((g, i) => { g.up += (max(0, h[i] - down) - g.up) * k; g.tip += (tip[i] - g.tip) * k; }); return down;
}

// The same for a single body made of scene objects (the player): reads its legs, plants the feet, and turns the leg joints to match.
export function createStance(THREE, bones, list) {
  const legs = ['UpperLeg', 'LowerLeg', 'Foot', 'Toe'].flatMap(n => list.filter(b => b.name === n + '.L' || b.name === n + '.R')), feet = createFeet(legs); if (!feet) return null;
  const W = new Float64Array(legs.length * 12), seen = new Float64Array(legs.length * 12), m = new THREE.Matrix4(), above = new THREE.Quaternion(), turned = new THREE.Quaternion(), at = new THREE.Vector3(), scale = new THREE.Vector3(), order = legs.map((b, i) => i).filter(i => !legs[i].name.startsWith('Toe'));
  const root = bones[list.find(b => b.name === 'UpperLeg.L').parent];
  return {
    feet, reset: feet.reset,
    // after the pose and before cloth and hair. y: height of the ground under the person, size: of the whole person
    // ground: heights around, when it is not level. down: how far the body stands lower for it (footing)
    down: 0,
    step(dt, x, y, z, size, walking, steady, ground) {
      root.updateWorldMatrix(true, false);
      legs.forEach((b, i) => { const o = bones[b.name]; o.updateWorldMatrix(false, false); const e = o.matrixWorld.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) W[i * 12 + r * 4 + c] = e[c * 4 + r]; });
      seen.set(W); if (ground) this.down = footing(feet.legs, W, dt, x, y - this.down, z, ground, this.down, size); feet.step(W, dt, x, y, z, 0, 0, size, walking, steady);
      if (W.every((v, k) => v === seen[k])) return;
      for (const i of order) {                                 // from the hip down, each in the frame of the joint above
        const o = i * 12, b = bones[legs[i].name], p = b.parent;
        m.set(W[o], W[o + 1], W[o + 2], 0, W[o + 4], W[o + 5], W[o + 6], 0, W[o + 8], W[o + 9], W[o + 10], 0, 0, 0, 0, 1).decompose(at, turned, scale);
        p.updateWorldMatrix(false, false); p.matrixWorld.decompose(at, above, scale); b.quaternion.copy(above.invert().multiply(turned)); b.updateWorldMatrix(false, false);
      }
    },
  };
}

// A body has weight: it needs a moment to get going, to stop and to come round. Follows a point that starts and stops at once, never
// further behind than about a third of a second, and never past it.
// quick: how fast it follows; 8 for somebody seen from outside, more for the player, whose keys are answered at once.
export function createWeight(quick = 8) {
  const w = { x: NaN, z: 0, yaw: 0, vx: 0, vz: 0, vyaw: 0, speed: 0,
    set(x, z, yaw) { w.x = x; w.z = z; w.yaw = yaw; w.vx = w.vz = w.vyaw = w.speed = 0; },
    step(dt, x, z, yaw) {
      const gx = x - w.x, gz = z - w.z, gap = hypot(gx, gz); if (!(gap < 1.2) || !(dt > 0)) { if (!(gap < 1.2)) w.set(x, z, yaw); return w; }
      const q = quick * max(1, w.speed / 1.6), e = exp(-q * dt), ease = (d, v) => { const j = v + q * d; return [(d + j * dt) * e, (v - q * j * dt) * e]; }; // critically damped, exact for any dt
      let d, v; [d, v] = ease(-gx, w.vx); w.x = x + d; w.vx = v; [d, v] = ease(-gz, w.vz); w.z = z + d; w.vz = v; [d, v] = ease(-wrap(yaw - w.yaw), w.vyaw); w.yaw = yaw + d; w.vyaw = v; w.speed = hypot(w.vx, w.vz); return w;
    },
  };
  return w;
}
