// Fingers of realistic people. Every pose is a few bend angles, turned into bones from this body's own joints,
// so small, broad and old hands all close the same way. No THREE here: bones only need a `quaternion.set`.
import { mulQ, conj, turn } from './shape.js';

const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'], RAD = Math.PI / 180;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, sum = (...p) => [0, 1, 2].map(i => p.reduce((s, [v, k]) => s + v[i] * k, 0));
const arc = (a, b) => unit([...cross(a, b), 1 + dot(a, b)]);
const spin = (axis, a) => [...axis.map(x => x * Math.sin(a / 2)), Math.cos(a / 2)];
const fract = x => x - Math.floor(x);

// bend: degrees at knuckle, middle and end joint, from index to little finger. fan: degrees sideways, plus towards the thumb.
// thumb: direction of its three bones as (along the hand, towards the index side, into the palm).
const POSES = {
  rest: { bend: [[16, 27, 13], [24, 34, 17], [30, 38, 19], [34, 37, 18]], fan: [-1, 0, 1.5, 2], thumb: [[.74, .52, .42], [.88, .24, .40], [.93, .06, .36]] },
  loose: { bend: [[27, 42, 22], [35, 50, 26], [41, 54, 28], [44, 52, 26]], fan: [-1, 0, 1, 1.5], thumb: [[.72, .46, .52], [.84, .10, .53], [.86, -.14, .49]] },
  flat: { bend: [[6, 9, 4], [8, 10, 5], [9, 12, 6], [10, 13, 7]], fan: [4, 1, -2, -6], thumb: [[.70, .66, .28], [.88, .42, .20], [.95, .26, .16]] },
  palm: { bend: [[1, 5, 2], [2, 6, 2], [4, 8, 3], [6, 11, 4]], fan: [5, 1, -3, -9], thumb: [[.62, .74, .24], [.80, .58, .15], [.88, .46, .10]] },
  point: { bend: [[4, 5, 3], [62, 86, 48], [68, 90, 50], [70, 86, 48]], fan: [1, 0, 0, 0], thumb: [[.68, .40, .62], [.72, -.10, .69], [.58, -.52, .63]] },
  fist: { bend: [[66, 92, 52], [72, 94, 54], [76, 94, 54], [78, 90, 52]], fan: [0, 0, 0, 0], thumb: [[.66, .38, .65], [.66, -.16, .73], [.46, -.66, .60]] },
  shaft: { bend: [[46, 72, 34], [54, 76, 38], [60, 78, 40], [64, 74, 38]], fan: [1, 0, 0, -1], thumb: [[.64, .40, .66], [.70, .02, .71], [.66, -.36, .66]] },
  thumb: { bend: [[64, 92, 52], [70, 94, 54], [74, 94, 54], [76, 90, 52]], fan: [0, 0, 0, 0], thumb: [[.42, .84, .34], [.20, .97, .14], [.08, .99, .02]] },
  bag: { bend: [[40, 84, 44], [44, 88, 46], [47, 88, 46], [50, 82, 42]], fan: [1, 0, 0, -1], thumb: [[.76, .42, .50], [.82, .02, .57], [.80, -.24, .55]] },
};
export const HAND_POSES = Object.keys(POSES);

// list: bones of shape.js fitBones(). seed: 0..1, how this person holds the hands.
export function createHands(list, bones, { seed = .5, age = 0 } = {}) {
  const at = Object.fromEntries(list.map(b => [b.name, b])), side = {}, own = n => fract(Math.sin((seed + 1) * 127.1 + n * 311.7) * 43758.5453) - .5;
  for (const s of 'LR') {
    const P = n => at[`${n}.${s}`].bindP, w = P('Wrist'), along = unit(sub(P('Middle2'), w)), raw = sub(P('Index2'), P('Pinky2')), over = unit(sum([raw, 1], [along, -dot(raw, along)])); let palm = cross(over, along);
    if (dot(palm, sub(P('Thumb2'), w)) < 0) palm = palm.map(x => -x);          // the thumb lies on the palm side
    side[s] = { along, over, palm };
  }
  // where a bone points in the pose the body was modelled in
  const points = (n, s) => { const b = at[`${n}.${s}`], i = +n.at(-1), next = at[`${n.slice(0, -1)}${i + 1}.${s}`]; return unit(next ? sub(next.bindP, b.bindP) : turn(b.bindQ, [0, 1, 0])); };
  function solve(s, pose, close) {
    const { along, over, palm } = side[s], out = {}, now = {}, put = (n, parent, q) => { const full = `${n}.${s}`; now[n] = q; out[full] = mulQ(conj(now[parent]), q); };
    now.Wrist = at[`Wrist.${s}`].bindQ; const mirror = s === 'L' ? 0 : 20;
    FINGERS.forEach((f, i) => {
      put(f + 1, 'Wrist', at[`${f}1.${s}`].bindQ); let a = 0; const mine = 1 + own(i + mirror) * .30 + own(9 + mirror) * .24, fan = (pose.fan[i] + own(i + 5 + mirror) * 2.4) * RAD, straight = unit(sum([along, Math.cos(fan)], [over, Math.sin(fan)])), across = unit(cross(palm, straight));
      for (let j = 0; j < 3; j++) {
        a += pose.bend[i][j] * (pose.bend[i][j] < 45 ? mine : 1) * close * RAD; const n = f + (j + 2), was = points(n, s), d = sum([straight, Math.cos(a)], [palm, Math.sin(a)]);
        // first straighten the finger inside the hand, then bend it about one hinge, so it never twists
        const flat = unit(sum([was, 1], [across, -dot(was, across)])), level = mulQ(arc(flat, d), arc(was, flat)); put(n, f + (j + 1), mulQ(level, at[`${n}.${s}`].bindQ));
      }
    });
    let before = 'Wrist', carried = [0, 0, 0, 1];
    pose.thumb.forEach(([x, y, z], j) => { const n = `Thumb${j + 1}`, was = turn(carried, points(n, s)), d = unit(sum([along, x + own(30 + mirror) * .08], [over, y + own(31 + mirror) * .14], [palm, z])); carried = mulQ(arc(was, d), carried); put(n, before, mulQ(carried, at[`${n}.${s}`].bindQ)); before = n; });
    return out;
  }
  const kept = {}, still = {}, get = (name, s) => (kept[name + s] ||= solve(s, POSES[name] || POSES.rest, name === 'rest' || name === 'loose' ? 1 + age * .22 : 1));
  // Puts a pose on one hand ('L', 'R') or both. k blends towards it from whatever the bones hold.
  const set = (name, which = 'LR', k = 1) => { for (const s of which) { const p = get(name, s); for (const n in p) { const q = p[n], o = bones[n]?.quaternion; if (!o) continue; if (k >= 1) o.set(q[0], q[1], q[2], q[3]); else { const d = o.x * q[0] + o.y * q[1] + o.z * q[2] + o.w * q[3] < 0 ? -k : k, r = unit([o.x * (1 - k) + q[0] * d, o.y * (1 - k) + q[1] * d, o.z * (1 - k) + q[2] * d, o.w * (1 - k) + q[3] * d]); o.set(...r); } } still[s] = name; } };
  return {
    set,
    // The hands that belong to a recorded clip: at rest, half closed while walking briskly, on the thighs while sitting,
    // and around the phone on the side that holds one.
    clip(bank, clip) {
      const kind = clip.kind === 'run' || /brisk|power|proud|angry|tired|folded/i.test(clip.name) || own(40) > .22 ? 'loose' : 'rest'; set(clip.kind === 'sit' ? 'flat' : kind);
      if (clip.grip) for (const [n, q] of Object.entries(bank.hands.phone || {})) if (n.endsWith(clip.grip)) bones[n]?.quaternion.set(q[0], q[1], q[2], q[3]);
    },
    // Fingers are never quite still. t: seconds. Cheap enough for the few people close by.
    live(t, which = 'LR') { for (const s of which) { const name = still[s]; if (name !== 'rest' && name !== 'loose' && name !== 'flat') continue; const p = get(name, s); FINGERS.forEach((f, i) => { const a = Math.sin(t * (.31 + i * .05) + seed * 40 + i * 1.7 + (s === 'L' ? 0 : 2)) * 2.2 * RAD, n = `${f}2.${s}`, q = p[n], b = bones[n]; if (b) b.quaternion.set(...mulQ(q, spin(hinge(s, n), a))); }); } },
  };
  function hinge(s, n) { return (kept['h' + n] ||= unit(turn(conj(at[n].bindQ), side[s].over))); }
}
