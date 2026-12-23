// Feet that stay where they are put. A foot on the ground is held there while the body moves over it; when the body stops, turns on
// the spot or changes its stance, the foot that is furthest from its place takes a step. Works on the joint matrices of pose.js
// after the pose, so it costs two small leg triangles and only while a foot is off the pose.
// All limits are estimates: a hand's width before somebody standing moves a foot, a third of a second for that step.
const LIMIT = .1, TWIST = .45, STRIDE = .45, STEP = .3, LIFT = .045, LAND = .03, SOLE = .012, LETGO = 14, { abs, cos, sin, sqrt, hypot, atan2, max, min, PI, exp } = Math;
const wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), smooth = t => t * t * (3 - 2 * t);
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
    return { u: u * 12, l: l * 12, f: f * 12, t: t * 12, upper: of(u, l), lower: of(l, f), foot: of(f, -1), rest: bones[t]?.bindP[1] ?? 0, px: 0, pz: 0, lift: 0, down: false, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, turn: 0, step: 0, fx: 0, fz: 0, fturn: 0 };
  });
  let lx = NaN, lz = 0;
  const feet = {
    legs, reset() { lx = NaN; for (const g of legs) { g.down = false; g.step = g.ox = g.oz = g.turn = 0; } },
    // W: joints with the person at x, y, z, counted from an origin that moves along with the camera (ox, oz in the world).
    // walking: the clip strides. steady: and has done so for a moment. Then a toe that skims the ground in the middle of a step is
    // told from one that stands by its speed.
    step(W, dt, x, y, z, ox, oz, size, walking, steady) {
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
      for (const g of legs) if (abs(g.ox) + abs(g.oz) > .002 || abs(g.turn) > .01 || g.step > 0 || abs(g.lift) > .004) reach(W, g, size);
    },
  };
  function reach(W, g, size) {
    const { u, l, f, t } = g, H = [W[u + 3], W[u + 7], W[u + 11]], k0 = [W[l + 3], W[l + 7], W[l + 11]], a0 = [W[f + 3], W[f + 7], W[f + 11]], c = cos(g.turn), s = sin(g.turn);
    // the ball of the foot goes to its place, the ankle follows from there
    const fx = a0[0] - W[t + 3], fz = a0[2] - W[t + 11]; T[0] = W[t + 3] + g.ox + c * fx + s * fz; T[1] = a0[1] + g.lift + (g.step > 0 ? LIFT * size * sin(PI * min(1, g.step)) : 0); T[2] = W[t + 11] + g.oz - s * fx + c * fz;
    const a = hypot(k0[0] - H[0], k0[1] - H[1], k0[2] - H[2]), b = hypot(a0[0] - k0[0], a0[1] - k0[1], a0[2] - k0[2]); let dx = T[0] - H[0], dy = T[1] - H[1], dz = T[2] - H[2], d = hypot(dx, dy, dz); const reach = (a + b) * .998;
    if (d > reach) { const k = reach / d; dx *= k; dy *= k; dz *= k; d = reach; T[0] = H[0] + dx; T[1] = H[1] + dy; T[2] = H[2] + dz; } // the heel comes up rather than the leg growing
    dx /= d; dy /= d; dz /= d;
    // the knee keeps pointing where it did, helped by the foot when the leg is straight
    let nx = k0[0] - H[0] - .02 * fx, ny = k0[1] - H[1], nz = k0[2] - H[2] - .02 * fz; const m = nx * dx + ny * dy + nz * dz; nx -= m * dx; ny -= m * dy; nz -= m * dz; const nl = hypot(nx, ny, nz) || 1, p = (a * a - b * b + d * d) / (2 * d), h = sqrt(max(0, a * a - p * p)) / nl;
    K[0] = H[0] + dx * p + nx * h; K[1] = H[1] + dy * p + ny * h; K[2] = H[2] + dz * p + nz * h;
    between(k0[0] - H[0], k0[1] - H[1], k0[2] - H[2], K[0] - H[0], K[1] - H[1], K[2] - H[2]); carry(W, g.upper, H, H);
    between(a0[0] - k0[0], a0[1] - k0[1], a0[2] - k0[2], T[0] - K[0], T[1] - K[1], T[2] - K[2]); carry(W, g.lower, k0, K);
    R[0] = c; R[1] = 0; R[2] = s; R[3] = 0; R[4] = 1; R[5] = 0; R[6] = -s; R[7] = 0; R[8] = c; carry(W, g.foot, a0, T);
  }
  return legs.every(g => g.u >= 0 && g.l >= 0 && g.f >= 0 && g.t >= 0) ? feet : null;
}

// The same for a single body made of scene objects (the player): reads its legs, plants the feet, and turns the leg joints to match.
export function createStance(THREE, bones, list) {
  const legs = ['UpperLeg', 'LowerLeg', 'Foot', 'Toe'].flatMap(n => list.filter(b => b.name === n + '.L' || b.name === n + '.R')), feet = createFeet(legs); if (!feet) return null;
  const W = new Float64Array(legs.length * 12), seen = new Float64Array(legs.length * 12), m = new THREE.Matrix4(), above = new THREE.Quaternion(), turned = new THREE.Quaternion(), at = new THREE.Vector3(), scale = new THREE.Vector3(), order = legs.map((b, i) => i).filter(i => !legs[i].name.startsWith('Toe'));
  const root = bones[list.find(b => b.name === 'UpperLeg.L').parent];
  return {
    feet, reset: feet.reset,
    // after the pose and before cloth and hair. y: height of the ground under the person, size: of the whole person
    step(dt, x, y, z, size, walking, steady) {
      root.updateWorldMatrix(true, false);
      legs.forEach((b, i) => { const o = bones[b.name]; o.updateWorldMatrix(false, false); const e = o.matrixWorld.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) W[i * 12 + r * 4 + c] = e[c * 4 + r]; });
      seen.set(W); feet.step(W, dt, x, y, z, 0, 0, size, walking, steady);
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
