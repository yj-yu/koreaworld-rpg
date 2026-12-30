// A pair of ski bindings or a single deck, measured from the snow in the direction of travel.
// place() before posing, draw() afterwards. The feet follow the plates, the poles follow this
// frame's grips. Neither needs bones from last frame or a second update of the scene graph.
import { stance } from './build.js';

const { sin, cos, abs, min, max, PI } = Math;

export function createBindings(THREE, board) {
  const vec = () => new THREE.Vector3(), quat = () => new THREE.Quaternion(), e = new THREE.Euler(), v = vec(), plate = vec(), q = quat(), swing = quat();
  const foot = quat().setFromEuler(e.set(PI / 2, 0, 0)), sides = stance.map(({ z, ry }, i) => ({
    side: i ? 'R' : 'L', k: i ? -1 : 1, centre: vec().set(0, board ? .05 : .07, board ? z : 0),
    toe: quat().setFromEuler(e.set(0, board ? PI / 2 + ry : 0, 0)),
    at: vec(), grip: vec(), angles: new THREE.Euler(), rotation: quat(), ankle: [], turned: [], knee: [],
  }));
  let size = 1, height = 1, slope = 0, turn = 0, roll = 0, lean = 0, tuck = 0, brake = 0, up = 0, down = 0, held = false, placed = false;

  function place(arg, pitch, scale) {
    height = Number.isFinite(scale) && scale > 0 ? scale : 1;
    lean = arg.lean || 0; tuck = arg.tuck || 0; brake = arg.plough || 0; up = arg.air || 0; down = arg.down || 0;
    slope = up ? -.14 : -(pitch || 0);
    roll = -.54 * lean;
    // Turn the board across the slope to brake. On skis open the tails, keeping the tips apart.
    turn = board ? -1.25 * brake : .31 * down - .23 * brake;
    for (const b of sides) {
      const yaw = board ? turn : turn * b.k, edge = board ? roll : roll - .12 * brake * b.k;
      b.at.set(board ? 0 : b.k * (.145 + .135 * brake + .145 * down), .009 + (board ? .128 : .045) * abs(sin(edge)), 0);
      b.rotation.setFromEuler(e.set(slope, yaw, edge, 'XYZ'));
      b.angles.setFromQuaternion(b.rotation, 'YXZ');
    }
    placed = true; held = false; arg.poseRide = poseRide; return arg;
  }

  function poseRide(o) {
    // Gear is already under the rider when a new body or outfit arrives. Lock to it
    // immediately, but let the usual gesture blend take over when the ride ends.
    const weight = o.w; if (placed) o.w = 1; placed = false;
    size = min(1.17, max(.63, height * o.scale));
    const unit = size / height, sole = o.floor + .067 * o.scale, spread = abs(lean);
    // Bend at the ankles and knees in the slope's frame. Hips follow the edge into a turn
    // and sit back towards the heels in a tuck. Shoulders can still face downhill.
    const depth = down ? .12 : .8 - .15 * tuck - .075 * spread - .09 * up;
    const back = down ? .63 : .18 + .105 * tuck + .03 * spread;
    if (board) {
      const face = PI / 2 + turn;
      o.tilt(down ? -.13 : .14 + .13 * lean, face, .12 * slope);
      o.spine(.15 + .23 * tuck, -.41 * face, -.21 * lean);
      v.set(-back * o.leg, sole + .05 * unit + depth * o.leg, .02 * o.leg).applyQuaternion(sides[0].rotation);
    } else {
      o.tilt(down ? -.12 : .15 + .27 * tuck + .25 * slope, 0, -.32 * lean);
      o.spine(.24 + .34 * tuck, -.15 * lean, .1 * lean);
      v.set(0, sole + .07 * unit + depth * o.leg, -back * o.leg).applyQuaternion(q.setFromEuler(e.set(slope, 0, roll, 'XYZ')));
    }
    const hips = o.joint('Hips');
    o.hips(v.x - hips[0], v.y + sides[0].at.y * unit - hips[1], v.z - hips[2], false);
    o.level(.84); o.head(.045 + .23 * slope, .27 * lean);
    for (const b of sides) {
      const { side, k } = b;
      // The boot sole is ahead of the ankle. Transform the offset in the boot's own axes.
      q.copy(b.rotation).multiply(b.toe);
      v.set(0, sole, -.055 * o.scale).applyQuaternion(q).addScaledVector(b.at, unit);
      v.addScaledVector(plate.copy(b.centre).applyQuaternion(b.rotation), unit).toArray(b.ankle);
      v.set(k * .07, .05, 1).applyQuaternion(q).toArray(b.knee);
      q.multiply(foot);
      if (o.w < 1) q.slerp(swing.fromArray(o.turned('Foot.' + side)), 1 - o.w);
      q.toArray(b.turned);
      o.foot(side, b.ankle, b.turned, o.w, b.knee);
      if (board) {
        const reach = .63 + .17 * up + .1 * spread, forward = .16 - .05 * k;
        const x = -sin(turn) * reach + k * cos(turn) * forward, z = -k * cos(turn) * reach - sin(turn) * forward;
        o.hand(side, { off: [x, -.54 + .21 * up + .24 * k * lean, z], palm: [0, -1, 0], fingers: [x, -.46, z], pole: [.6, -.4, -1], hand: 'loose', level: true });
      } else {
        o.hand(side, { off: [.19 + .2 * up - .065 * tuck + .1 * spread, -.59 + .17 * tuck, .5 + .13 * tuck], palm: [-1, 0, 0], fingers: [0, -.15, 1], pole: [.55, -1, -.4], hand: 'shaft', via: 'grip', level: true });
        // Approximate palm depth and length from the wrist, including the rider's own scale.
        const wrist = 'Wrist.' + side;
        b.grip.set(0, .097 * o.scale, -.03 * o.scale).applyQuaternion(q.fromArray(o.turned(wrist))).add(v.fromArray(o.joint(wrist))).multiplyScalar(height);
      }
    }
    held = !board; o.w = weight;
  }

  function draw(R, ski, pole, deck, x, y, z, yaw) {
    const c = cos(yaw), s = sin(yaw);
    if (board) {
      if (ski >= 0) R.hide(ski, 2);
      if (pole >= 0) R.hide(pole, 2);
      const b = sides[0], a = b.angles;
      R.put(deck, x, y + b.at.y * size, z, yaw + a.y, a.x, a.z, size);
      return;
    }
    if (deck >= 0) R.hide(deck);
    for (let i = 0; i < 2; i++) {
      const b = sides[i], a = b.angles, dx = b.at.x * size;
      R.put(ski + i, x + c * dx, y + b.at.y * size, z - s * dx, yaw + a.y, a.x, a.z, size);
      if (!held) { R.hide(pole + i); continue; }
      const h = b.grip, clearance = h.y * cos(slope) + h.z * sin(slope);
      const trail = max(.63 + .28 * tuck, slope + Math.acos(max(0, min(1, clearance / (1.17 * size)))));
      R.put(pole + i, x + c * h.x + s * h.z, y + h.y, z + c * h.z - s * h.x, yaw, trail, b.k * (.14 + .16 * brake + .23 * down), size);
    }
  }
  return { place, draw };
}
