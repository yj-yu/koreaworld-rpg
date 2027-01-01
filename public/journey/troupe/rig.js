// The lantern is on z = 0. The paper screen is on z = 100.
// Actuator positions are integers so a rehearsal can be reproduced
// exactly using buttons, touch or the keyboard.
export const limits = {
  x: [-6, 6], y: [-3, 3], depth: [0, 4], light: [-4, 4],
  lean: [-3, 3], neck: [-4, 4], wing: [-4, 4], tip: [-4, 4],
  tail: [-3, 3], step: [-3, 3],
};
export const controls = Object.keys(limits);
export const neutral = Object.fromEntries(controls.map(key => [key, 0]));
export const labels = {
  x: ['좌우 이동', 'Travel'],
  y: ['높이', 'Lift'],
  depth: ['등불 쪽으로', 'Nearer the lamp'],
  light: ['등불 좌우', 'Lamp position'],
  lean: ['몸 기울기', 'Body tilt'],
  neck: ['고개', 'Head'],
  wing: ['앞 관절', 'Upper joint'],
  tip: ['끝 관절', 'Lower joint'],
  tail: ['꼬리', 'Tail'],
  step: ['발걸음', 'Stride'],
};

export function validPose(pose) {
  return pose && typeof pose === 'object' && !Array.isArray(pose) &&
    Object.keys(pose).length === controls.length &&
    controls.every(key => {
      const [lo, hi] = limits[key];
      return Number.isInteger(pose[key]) && pose[key] >= lo && pose[key] <= hi;
    });
}

export function adjust(pose, key, value) {
  if (!controls.includes(key) || !Number.isFinite(value)) return null;
  const [lo, hi] = limits[key];
  return { ...pose, [key]: Math.max(lo, Math.min(hi, Math.round(value))) };
}

export function inBetween(start, end, phase) {
  const f = Math.min(1, Math.max(0, phase));
  const ease = f * f * (3 - 2 * f);
  return Object.fromEntries(controls.map(key => [key, start[key] + (end[key] - start[key]) * ease]));
}

const rad = angle => angle * Math.PI / 180;
function anchor(x, y, angle) {
  return { x, y, angle };
}
export function offset(point, x, y, tilt = 0) {
  const a = rad(point.angle);
  return anchor(point.x + x * Math.cos(a) - y * Math.sin(a),
    point.y + x * Math.sin(a) + y * Math.cos(a), point.angle + tilt);
}

// Rest lengths never change. A wrist follows its elbow, even if the
// operator is simultaneously tilting the torso and opening a wing.
export function skeleton(pose, model) {
  const body = anchor(400 + pose.x * 26, 221 - pose.y * 21, pose.lean * 8);
  const throat = offset(body, 32, -8, model.throat);
  const head = offset(throat, model.reach, 0, -model.throat + pose.neck * 12);
  const nose = offset(head, model.nose, 0);
  const shoulder = offset(body, -9, -7, -132 + pose.wing * 15);
  const elbow = offset(shoulder, model.arm, 0, -38 + pose.tip * 14);
  const wrist = offset(elbow, model.hand, 0);
  const hip = offset(body, -40, 2, 180 + pose.tail * 14);
  const tail = offset(hip, model.train, 0);
  const legs = [-1, 1].map(side => {
    const joint = offset(body, side * 18, 13, 90 + side * (8 + pose.step * 10));
    const heel = offset(joint, model.leg, 0, -joint.angle);
    const toe = offset(heel, 13, 0);
    return { joint, heel, toe };
  });
  return { body, throat, head, nose, shoulder, elbow, wrist, hip, tail, legs };
}

export function projection(pose) {
  const lamp = { x: 400 + pose.light * 52, y: 232 };
  const scale = 100 / (95 - pose.depth * 8);
  function screen(point) {
    return anchor(lamp.x + (point.x - lamp.x) * scale,
      lamp.y + (point.y - lamp.y) * scale, point.angle);
  }
  function plane(point) {
    return anchor(lamp.x + (point.x - lamp.x) / scale,
      lamp.y + (point.y - lamp.y) / scale, point.angle);
  }
  return { lamp, scale, screen, plane };
}

export function landmarks(pose, model) {
  const bones = skeleton(pose, model);
  const { screen } = projection(pose);
  return {
    body: screen(bones.body), head: screen(bones.head), nose: screen(bones.nose),
    elbow: screen(bones.elbow), wrist: screen(bones.wrist), tail: screen(bones.tail),
    near: screen(bones.legs[0].toe), far: screen(bones.legs[1].toe),
  };
}

export function distance(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function compare(pose, desired, model) {
  const current = landmarks(pose, model);
  const target = landmarks(desired, model);
  const offsets = Object.keys(current).map(key => {
    const point = current[key];
    const outside = point.x < 35 || point.x > 765 || point.y < 30 || point.y > 397;
    return { key, from: point, to: target[key], error: distance(point, target[key]), outside };
  });
  const clipped = offsets.some(offset => offset.outside);
  const rms = Math.sqrt(offsets.reduce((total, offset) => total + offset.error ** 2, 0) / offsets.length);
  const worst = Math.max(...offsets.map(offset => offset.error));
  const score = clipped ? 0 : Math.max(0, Math.round(100 - .8 * rms - .25 * worst));
  return { offsets, rms, worst, clipped, score, aligned: !clipped && worst <= 6 };
}

export function hitTest(pose, model, point, radius = 28) {
  const marks = landmarks(pose, model);
  const handles = { body: 'x', nose: 'neck', head: 'lean', elbow: 'wing', wrist: 'tip', tail: 'tail', near: 'step', far: 'step' };
  let best = null;
  for (const [key, handle] of Object.entries(handles)) {
    const d = distance(marks[key], point);
    if (d <= radius && (!best || d < best.distance)) best = { key, handle, distance: d };
  }
  return best;
}

// Quantized inverse kinematics. For a dragged wrist, try all allowed
// elbow/wrist pairs. Equal errors favour the smallest operator movement.
export function drag(pose, model, enabled, key, point) {
  const groups = {
    body: ['x', 'y'], nose: ['neck'], head: ['lean'], elbow: ['wing'],
    wrist: ['wing', 'tip'], tail: ['tail'], near: ['step'], far: ['step'],
  };
  if (!Object.hasOwn(groups, key)) return pose;
  const axes = groups[key].filter(name => enabled.includes(name));
  let best = pose, min = Infinity, motion = Infinity;
  function visit(candidate, i, cost) {
    if (i === axes.length) {
      const error = distance(landmarks(candidate, model)[key], point);
      if (error < min - 1e-6 || (Math.abs(error - min) < 1e-6 && cost < motion)) {
        min = error;
        motion = cost;
        best = candidate;
      }
      return;
    }
    const axis = axes[i];
    const [low, high] = limits[axis];
    for (let v = low; v <= high; v++) {
      visit({ ...candidate, [axis]: v }, i + 1, cost + Math.abs(pose[axis] - v));
    }
  }
  visit(pose, 0, 0);
  return best;
}
