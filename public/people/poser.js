// Puts one person into a pose: a recorded clip, gestures on top of it (gestures.js), a seat and a gaze.
// Works on numbers and writes plain bones ({ position, quaternion }), so near people, batches and tests share it.
// Hands go to spots measured on this body and its clothes, so a child, a heavy man and a puffer need no cases of their own.
import { makePose, samplePose, mixPose } from '../avatar/motion-clips.js';
import { mulQ, conj, turn } from './shape.js';
import { createHands, HAND_POSES } from './hands.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], size = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = size(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const axisQ = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const slerp = (a, b, k) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } let p = 1 - k, q = k; if (d < .9995) { const t = Math.acos(d), n = Math.sin(t); p = Math.sin(p * t) / n; q = Math.sin(q * t) / n; } const x = a[0] * p + b[0] * q * s, y = a[1] * p + b[1] * q * s, z = a[2] * p + b[2] * q * s, w = a[3] * p + b[3] * q * s, l = Math.hypot(x, y, z, w); return [x / l, y / l, z / l, w / l]; };
// rotation whose x axis is `a` and whose z axis lies as near to `c` as it can
function frame(a, c) {
  const x = unit(a), z = unit(plus(c, x, -dot(c, x))), y = cross(z, x), t = x[0] + y[1] + z[2]; let s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  if (x[0] > y[1] && x[0] > z[2]) { s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  if (y[1] > z[2]) { s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
}

// ---- this person's joints in the pose the body was modelled in
export function jointsOf({ bones, skeleton, bind, list }) {
  if (bind) return bind; const out = {}; if (list) { for (const b of list) out[b.name] = { p: [...b.bindP], q: [...b.bindQ], parent: b.parent || null }; return out; }
  skeleton.bones.forEach((b, i) => { // inverse of a rotation and a move
    const m = skeleton.boneInverses[i].elements, x = [m[0], m[4], m[8]], z = [m[2], m[6], m[10]], q = frame(x, z); out[b.name] = { q, p: turn(q, [-m[12], -m[13], -m[14]]), parent: b.parent?.name in bones ? b.parent.name : null };
  });
  return out;
}

// ---- spots on the body that hands go to. `clouds`: [{ position, bone }] with the name or index of the leading bone of
// every point, skin first and then each garment; without them the spots are guessed from the joints.
const ARM = /Arm|Wrist|Index|Middle|Ring|Pinky|Thumb/;
function farthest(p, arm, ox, oy, oz, dx, dy, dz, rr, arms, best) {
  for (let i = 0, k = 0; i < p.length; i += 3, k++) {
    const x = p[i] - ox, y = p[i + 1] - oy, z = p[i + 2] - oz, t = x * dx + y * dy + z * dz; if (t <= best || arm[k] !== arms) continue;
    const a = x - dx * t, b = y - dy * t, e = z - dz * t; if (a * a + b * b + e * e <= rr) best = t;
  }
  return best;
}
export function measure(J, clouds = []) {
  const M = {}, H = J.Head.p, size_ = (J.Head.p[1] - J['Foot.L'].p[1]) / 1.42;          // about 1 for a grown woman
  let top = H[1] + .137 * size_; for (const c of clouds.slice(0, 1)) for (let i = 1; i < c.position.length; i += 3) if (c.position[i] > top) top = c.position[i];
  const h = top - H[1];
  // farthest point along `dir` near the line through `o`; `r` how near
  const surface = (o, dir, r, fallback, arms = false, skinOnly = false) => {
    let best = -1; const d = unit(dir); for (const c of skinOnly ? clouds.slice(0, 1) : clouds) best = farthest(c.position, c.arm ||= Uint8Array.from({ length: c.position.length / 3 }, (_, i) => ARM.test(c.bone(i))), o[0], o[1], o[2], d[0], d[1], d[2], r * r, arms ? 1 : 0, best);
    return plus(o, d, best > 0 ? best : fallback);
  };
  const put = (name, bone, p, n) => { M[name] = { bone, p: turn(conj(J[bone].q), sub(p, J[bone].p)), n }; }, at = (y, x = 0, z = 0) => [x, H[1] + y * h, H[2] + z * h];
  put('mouth', 'Head', surface(at(-.31), [0, 0, 1], .012, .098 * size_, false, true)); put('chin', 'Head', surface(at(-.56), [0, 0, 1], .014, .085 * size_, false, true)); put('nose', 'Head', surface(at(0), [0, 0, 1], .012, .11 * size_, false, true)); put('crown', 'Head', [0, top, H[2] - .02]); put('nape', 'Neck', surface(at(-.75), [0, 0, -1], .02, .075 * size_, false, true));
  const belt = J.Hips.p[1], span = J.Chest.p[1] - belt, mid = (a, b, k) => plus(J[a].p, sub(J[b].p, J[a].p), k);
  put('chest', 'Chest', surface([0, J.Chest.p[1] + span * .45, J.Chest.p[2]], [0, 0, 1], .05, .11 * size_)); put('belly', 'Hips', surface([0, belt + span * .42, J.Hips.p[2]], [0, 0, 1], .05, .12 * size_)); put('lap', 'Hips', surface([0, belt + span * .1, J.Hips.p[2]], [0, 0, 1], .05, .12 * size_));
  put('back', 'Hips', surface([0, belt + span * .35, J.Hips.p[2]], [0, 0, -1], .05, .12 * size_)); put('seat', 'Hips', surface([J['UpperLeg.L'].p[0], J['UpperLeg.L'].p[1] - .03, J['UpperLeg.L'].p[2]], [0, 0, -1], .06, .11 * size_));
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    const add = (name, bone, p) => put(`${name}.${s}`, bone, p), hipX = J[`UpperLeg.${s}`].p[0];
    add('ear', 'Head', surface(at(.12), [k, 0, 0], .014, .085 * size_, false, true)); add('temple', 'Head', surface(at(.42, 0, .25), [k, 0, .35], .014, .08 * size_, false, true)); add('brow', 'Head', surface(at(.45, k * .030 * size_), [0, 0, 1], .012, .097 * size_, false, true)); add('cheek', 'Head', surface(at(-.30, k * .03 * size_), [k * .3, 0, 1], .012, .085 * size_, false, true)); add('scalp', 'Head', surface(at(.55, k * .02), [k * .6, .8, -.5], .02, .09 * size_, false, true));
    add('side', 'Hips', surface([0, belt + span * .62, J.Hips.p[2]], [k, 0, 0], .03, .15 * size_)); add('pocket', 'Hips', surface([k * .03, belt + span * .02, J.Hips.p[2]], [k, 0, .45], .035, .16 * size_)); add('breast', 'Chest', surface([k * .075 * size_, J.Chest.p[1] + span * .62, J.Chest.p[2]], [0, 0, 1], .025, .11 * size_)); add('strap', 'Chest', surface([k * .09 * size_, J.Chest.p[1] + span * .8, J.Chest.p[2]], [0, 0, 1], .025, .1 * size_));
    add('thigh', `UpperLeg.${s}`, surface(mid(`UpperLeg.${s}`, `LowerLeg.${s}`, .62), [0, 0, 1], .04, .07 * size_)); add('knee', `UpperLeg.${s}`, surface(mid(`UpperLeg.${s}`, `LowerLeg.${s}`, .98), [0, 0, 1], .03, .06 * size_)); add('shin', `LowerLeg.${s}`, surface(mid(`LowerLeg.${s}`, `Foot.${s}`, .5), [0, 0, 1], .03, .05 * size_));
    const out = [k * .75, .66, 0]; add('upperarm', `UpperArm.${s}`, surface(mid(`UpperArm.${s}`, `LowerArm.${s}`, .62), out, .03, .045 * size_, true)); add('elbow', `LowerArm.${s}`, surface(mid(`LowerArm.${s}`, `Wrist.${s}`, .1), [k * .3, -.4, -1], .03, .035 * size_, true)); add('forearm', `LowerArm.${s}`, surface(mid(`LowerArm.${s}`, `Wrist.${s}`, .72), out, .03, .035 * size_, true));
    add('shoulder', `Shoulder.${s}`, surface(plus(J[`UpperArm.${s}`].p, [-k * .008 * size_, -.02, 0]), [0, 1, 0], .026 * size_, .06 * size_, false)); M[`hipX.${s}`] = hipX;
  }
  M.size = size_; return M;
}
// Reads the spots off a person made by people.js.
export function measurePerson(person) {
  const clouds = [], names = person.skeleton.bones.map(b => b.name);
  person.group.traverse(o => { if (!o.isSkinnedMesh || !/^(skin$|cloth-)/.test(o.name)) return; const g = o.geometry.attributes, j = g.skinIndex.array, w = g.skinWeight.array; const lead = i => { let b = 0; for (let k = 1; k < 4; k++) if (w[i * 4 + k] > w[i * 4 + b]) b = k; return names[j[i * 4 + b]]; }; clouds[o.name === 'skin' ? 'unshift' : 'push']({ position: g.position.array, bone: lead }); });
  return measure(jointsOf(person), clouds);
}

// ---- fingers. The common poses are those of hands.js; these four are only needed to hold small things. Bends in radians for [knuckle, middle, tip] from the straight hand. Thumb: where its three bones point, as
// [along the fingers, towards the index side, out of the palm]. apart: how much of the modelled gap between the fingers is left.
const same = (a, b = a, c = b, d = c) => ({ Index: a, Middle: b, Ring: c, Pinky: d }), CLOSED = [[.55, .40, .74], [.45, -.40, .80], [.30, -.85, .42]];
export const HANDS = {
  pinch: { ...same([.72, .82, .42], [.80, .92, .5], [1.05, 1.1, .6], [1.15, 1.2, .6]), Thumb: [[.58, .42, .70], [.66, .16, .74], [.84, .02, .54]], apart: .3 }, cup: { ...same([.55, .75, .5], [.58, .78, .5], [.62, .8, .5], [.66, .82, .5]), Thumb: [[.48, .52, .71], [.52, .28, .81], [.60, -.05, .80]], apart: .4 },
  v: { ...same([0, .03, .02], [0, .03, .02], [1.35, 1.6, 1.0], [1.4, 1.6, 1.0]), Thumb: CLOSED, apart: 1.1 }, cigarette: { ...same([.25, .3, .15], [.28, .3, .15], [.6, .7, .4], [.75, .8, .4]), Thumb: [[.60, .50, .62], [.72, .22, .66], [.80, .05, .60]], apart: .25 },
};
const between = (a, b) => { const c = cross(a, b), w = 1 + dot(a, b), l = Math.hypot(c[0], c[1], c[2], w) || 1; return [c[0] / l, c[1] / l, c[2] / l, w / l]; };

export function createPoser(bank, person) {
  const { bones } = person, J = jointsOf(person), names = Object.keys(J).filter(n => bones[n]), at = Object.fromEntries(names.map((n, i) => [n, i])), N = names.length, up = names.map(n => (J[n].parent == null ? -1 : at[J[n].parent])), marks = person.marks || measure(J);
  const off = names.map(n => (J[n].parent == null ? J[n].p.slice() : turn(conj(J[J[n].parent].q), sub(J[n].p, J[J[n].parent].p)))), bank2 = bank.bones.map(n => at[n]);
  const far = (a, b) => size(sub(J[a].p, J[b].p)), leg = person.leg || far('UpperLeg.L', 'LowerLeg.L') + far('LowerLeg.L', 'Foot.L'), bodyY = person.bodyY ?? J.Body.p[1], arm = far('UpperArm.L', 'LowerArm.L') + far('LowerArm.L', 'Wrist.L'), scale = marks.size || 1;
  const pose = makePose(bank), other = makePose(bank), lq = Array.from({ length: N }, () => [0, 0, 0, 1]), wq = Array.from({ length: N }, () => [0, 0, 0, 1]), wp = Array.from({ length: N }, () => [0, 0, 0]), root = [0, 0, 0];
  // The end of the chain (fingers, skirt) is worked out only when somebody asks where it is: nothing else hangs on it. Every step
  // writes new arrays, because gestures keep hold of the old ones.
  const fk1 = i => {
    const p = up[i], q = lq[i], v = off[i]; if (p < 0) { wq[i] = q; wp[i] = i === at.Body ? root.slice() : v; return; }
    const P = wq[p], a = P[0], b = P[1], c = P[2], w = P[3]; wq[i] = [w * q[0] + a * q[3] + b * q[2] - c * q[1], w * q[1] - a * q[2] + b * q[3] + c * q[0], w * q[2] + a * q[1] - b * q[0] + c * q[3], w * q[3] - a * q[0] - b * q[1] - c * q[2]];
    if (i === at.Body) { wp[i] = root.slice(); return; }
    const A = wp[p], x = v[0], y = v[1], z = v[2], tx = (b * z - c * y) * 2, ty = (c * x - a * z) * 2, tz = (a * y - b * x) * 2; wp[i] = [A[0] + (x + w * tx + (b * tz - c * ty)), A[1] + (y + w * ty + (c * tx - a * tz)), A[2] + (z + w * tz + (a * ty - b * tx))];
  };
  const loose = names.map(n => /^(Index|Middle|Ring|Pinky|Thumb|Skirt)/.test(n)), firm = names.map((_, i) => i).filter(i => !loose[i]), fk = () => { for (const i of firm) fk1(i); };
  const known = n => { const i = at[n], open = k => { if (loose[k]) { open(up[k]); fk1(k); } }; if (loose[i]) open(i); return i; };
  const moved = names.map((_, i) => i).filter(i => !/^(Skirt|Root)/.test(names[i])); names.forEach((n, i) => { const q = bones[n].quaternion; lq[i] = [q.x, q.y, q.z, q.w]; });
  const mine = names.map(() => null), theirs = names.map(() => null), turns = names.map(n => bones[n].quaternion), inBank = names.map((_, i) => bank2.includes(i)); // what was written last, and the pose underneath
  const below = {}; for (const n of names) below[n] = firm.filter(i => { for (let k = i; k >= 0; k = up[k]) if (k === at[n]) return true; return false; });
  const again = n => { for (const i of below[n]) fk1(i); };
  // turn a bone about axes of the whole person, about its own joint
  const spin = (n, q) => { const i = at[n], P = up[i] < 0 ? [0, 0, 0, 1] : wq[up[i]]; lq[i] = mulQ(conj(P), mulQ(q, wq[i])); }, setW = (i, q) => { lq[i] = mulQ(conj(wq[up[i]]), q); wq[i] = q; };

  // limbs: direction and hinge of both bones, measured in the modelled pose
  const limb = (a, b, c, hinge) => { const A = J[a], B = J[b], u = sub(B.p, A.p), v = sub(J[c].p, B.p), h = hinge || cross(u, v); return { a: at[a], b: at[b], c: at[c], l: size(u), r: size(v), ka: conj(mulQ(conj(A.q), frame(u, h))), kb: conj(mulQ(conj(B.q), frame(v, h))) }; };
  const arms = {}, legs = {}, palms = {}, curls = {}, tips = {};
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    arms[s] = limb(`UpperArm.${s}`, `LowerArm.${s}`, `Wrist.${s}`); legs[s] = limb(`UpperLeg.${s}`, `LowerLeg.${s}`, `Foot.${s}`, [1, 0, 0]);
    const w = J[`Wrist.${s}`], f = sub(J[`Middle2.${s}`].p, w.p), n = cross(f, sub(J[`Index2.${s}`].p, J[`Pinky2.${s}`].p)).map(x => x * k); palms[s] = { k: conj(mulQ(conj(w.q), frame(f, n))), n: unit(n), f: unit(f), r: unit(cross(unit(n), unit(f)).map(x => x * k)), long: size(f), local: turn(conj(w.q), f) };
    const straight = {}, hinge = {};          // every finger straight and side by side, and the axis it bends about
    for (const g of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) for (let i = 1; i <= 4; i++) { const n0 = `${g}${i}.${s}`; if (!J[n0]) continue; const local = mulQ(conj(J[J[n0].parent].q), J[n0].q), next = J[`${g}${i + 1}.${s}`], d = next ? unit(sub(next.p, J[n0].p)) : unit(sub(J[n0].p, J[J[n0].parent].p)); straight[n0] = local; hinge[n0] = { q: J[n0].q, d, axis: unit(cross(d, palms[s].n)) }; }
    curls[s] = { straight, hinge };
  }
  // local turns of the fingers for a named hand. The modelled hand is relaxed: its bends come off first.
  const cache = new Map(), scratch = Object.fromEntries(names.map(n => [n, { quaternion: { x: 0, y: 0, z: 0, w: 1, set(x, y, z, w) { Object.assign(this, { x, y, z, w }); } } }])), common = createHands(names.map(n => ({ name: n, bindP: J[n].p, bindQ: J[n].q, parent: J[n].parent })), scratch, { seed: person.look?.seed ?? .5, age: person.look?.skinAge || 0 });
  function handOf(name, s) {
    const key = name + s; if (cache.has(key)) return cache.get(key); const out = {}, set = HANDS[name], { hinge } = curls[s];
    if (HAND_POSES.includes(name)) { common.set(name, s); for (const n of names) if (n.endsWith(s) && /^(Index|Middle|Ring|Pinky|Thumb)/.test(n)) { const q = scratch[n].quaternion; out[n] = [q.x, q.y, q.z, q.w]; } cache.set(key, out); return out; }
    if (!set) { for (const [n, q] of Object.entries(bank.hands[name] || bank.hands.relaxed || {})) if (n.endsWith(s)) out[n] = q; }
    else for (const g of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) {
      const f = palms[s].f, along = d => Math.asin(clamp(dot(d, palms[s].n), -1, 1)); let was = g === 'Thumb' ? null : 0;          // how far the modelled finger already bends towards the palm
      for (let i = 1; i <= 4; i++) {
        const n0 = `${g}${i}.${s}`, H = hinge[n0]; if (!H) continue; let q = H.q;
        if (g !== 'Thumb' && i > 1) { const now = along(H.d), want = set[g][i - 2] || 0; q = mulQ(axisQ(...H.axis, want - (now - was)), q); was = now; if (i === 2) { const P = palms[s], away = Math.atan2(dot(H.d, P.r), dot(H.d, P.f)); q = mulQ(axisQ(...P.n, -away * (1 - set.apart) * Math.sign(dot(cross(P.n, P.f), P.r))), q); } }
        if (g === 'Thumb') { const P = palms[s], t = set.Thumb[Math.min(2, i - 1)], turnOf = (n, v) => between(hinge[n].d, unit(plus(plus(P.f.map(x => x * v[0]), P.r, v[1]), P.n, v[2]))); const mine = turnOf(n0, t), before = i > 1 ? turnOf(`Thumb${i - 1}.${s}`, set.Thumb[i - 2]) : [0, 0, 0, 1]; q = mulQ(conj(before), mulQ(mine, q)); }
        out[n0] = mulQ(conj(J[J[n0].parent].q), q);
      }
    }
    cache.set(key, out); return out;
  }
  // the same as numbers: [joint, turn, joint, turn, ...]
  const lists = new Map(), turnsOf = (name, s) => { const key = name + s; let l = lists.get(key); if (!l) { l = []; for (const [n, q] of Object.entries(handOf(name, s))) if (at[n] != null) l.push(at[n], q); lists.set(key, l); } return l; };
  // where a finger tip or the hollow of the hand is, seen from the wrist
  function contact(via, hand, s) {
    const P = palms[s], w = J[`Wrist.${s}`], loc = v => turn(conj(w.q), v);
    if (via === 'wrist') return [0, 0, 0]; if (via === 'palm') return loc(plus(P.f.map(x => x * P.long * .72), P.n, .020 * scale)); if (via === 'grip') return loc(plus(P.f.map(x => x * P.long * .98), P.n, .030 * scale)); if (via === 'back') return loc(plus(P.f.map(x => x * P.long * .7), P.n, -.018 * scale));
    const key = via + hand + s; if (tips[key]) return tips[key];
    const h = handOf(hand, s);
    function tip(g, extend) {
      let q = [0, 0, 0, 1], p = [0, 0, 0];
      for (let i = 1; i <= 4; i++) {
        const n = `${g}${i}.${s}`; if (!J[n]) break;
        const o = off[at[n]]; p = plus(p, turn(q, o)); q = mulQ(q, h[n] || curls[s].straight[n]);
        if (extend && !J[`${g}${i + 1}.${s}`]) p = plus(p, turn(q, unit(o)), .020 * scale);
      }
      return p;
    }
    // props.js places a skewer between Index4 and Thumb3. Neither
    // fingertip alone is the pivot of the stick.
    if (via === 'pinch') {
      const index = tip('Index', false);
      return tips[key] = plus(index, sub(tip('Thumb', false), index), .35);
    }
    return tips[key] = tip(via === 'thumb' ? 'Thumb' : via === 'middle' ? 'Middle' : 'Index', true);
  }
  const spot = name => { const m = marks[name]; if (!m) throw new Error('no spot ' + name); const i = known(m.bone); return { i, p: plus(wp[i], turn(wq[i], m.p)) }; };
  const since = i => mulQ(wq[i], conj(J[names[i]].q));          // how a bone has turned since the modelled pose

  function bend(limb, goal, pole, k) { // both bones of a limb so that its end lies at goal
    const S = wp[limb.a], d0 = sub(goal, S), d = clamp(size(d0), Math.abs(limb.l - limb.r) + .02, (limb.l + limb.r) * .9985), x = unit(d0), t = (d * d + limb.l * limb.l - limb.r * limb.r) / (2 * d), side = unit(plus(pole, x, -dot(pole, x))), mid = plus(plus(S, x, t), side, Math.sqrt(Math.max(0, limb.l * limb.l - t * t))), end = plus(S, x, d), h = cross(side, x);
    const a = slerp(wq[limb.a], mulQ(frame(sub(mid, S), h), limb.ka), k); const b = mulQ(frame(sub(end, mid), h), limb.kb); return { a, b, end, x: unit(sub(end, mid)) };
  }

  const hold = { L: null, R: null }, mood = {}; let base = null;
  // What gestures.js talks to. Directions: x away from the middle on the side of that hand, y up, z ahead.
  const o = {
    scale, arm, leg, w: 1, side: 'R', arg: null,
    spine(pitch, yaw = 0, roll = 0) { const w = o.w; for (const [n, k] of [['Abdomen', .34], ['Torso', .33], ['Chest', .33]]) { spin(n, mulQ(axisQ(0, 1, 0, yaw * w * k), mulQ(axisQ(1, 0, 0, pitch * w * k), axisQ(0, 0, 1, roll * w * k)))); again(n); } },
    head(pitch, yaw = 0, roll = 0) { const w = o.w; for (const [n, k] of [['Neck', .4], ['Head', .6]]) { spin(n, mulQ(axisQ(0, 1, 0, yaw * w * k), mulQ(axisQ(1, 0, 0, pitch * w * k), axisQ(0, 0, 1, roll * w * k)))); again(n); } },
    // lets the head point where it did, whatever the back does
    level(k = 1) { const n = at.Head, want = base.head; spin('Neck', slerp([0, 0, 0, 1], mulQ(want, conj(wq[n])), .4 * k * o.w)); again('Neck'); spin('Head', slerp([0, 0, 0, 1], mulQ(want, conj(wq[n])), k * o.w)); again('Head'); },
    // moves the hips while the feet stay (planted) or go along
    hips(x, y, z, planted = true) { const w = o.w, feet = ['L', 'R'].map(s => [wp[at[`Foot.${s}`]].slice(), wq[at[`Foot.${s}`]].slice()]); root[0] += x * w; root[1] += y * w; root[2] += z * w; fk(); if (planted) ['L', 'R'].forEach((s, i) => o.foot(s, feet[i][0], feet[i][1], 1)); },
    tilt(pitch, yaw = 0, roll = 0, lift = 0) { const w = o.w; lq[at.Body] = mulQ(slerp([0, 0, 0, 1], mulQ(axisQ(0, 1, 0, yaw), mulQ(axisQ(1, 0, 0, pitch), axisQ(0, 0, 1, roll))), w), lq[at.Body]); root[1] += lift * w; fk(); },
    height(y) { root[1] += (y - wp[at.Hips][1]) * o.w; fk(); },
    // ankle to a point of the whole person; pole: where the knee points. A flat sole releases a toe curled by the clip.
    foot(s, p, q, k = o.w, pole, flat = false) { const L = legs[s], i = at[`Foot.${s}`], keep = q || wq[i].slice(), ahead = turn(keep, turn(conj(J[`Foot.${s}`].q), [0, 0, 1])), r = bend(L, p, pole || plus([0, .05, 1], ahead, .8), k); setW(L.a, r.a); wp[L.b] = plus(wp[L.a], turn(wq[L.a], off[L.b])); setW(L.b, slerp(wq[L.b], r.b, k)); wp[i] = plus(wp[L.b], turn(wq[L.b], off[i])); setW(i, keep);
      if (flat) {
        const toe = `Toe.${s}`, j = at[toe];
        if (j != null) lq[j] = slerp(lq[j], mulQ(conj(J[`Foot.${s}`].q), J[toe].q), k);
      }
      again(`UpperLeg.${s}`);
    },
    knee(s, thigh, shin, out = 0) { const k = s === 'L' ? 1 : -1, w = o.w; spin(`UpperLeg.${s}`, slerp([0, 0, 0, 1], mulQ(axisQ(0, 0, 1, out * k), axisQ(1, 0, 0, -thigh)), w)); again(`UpperLeg.${s}`); spin(`LowerLeg.${s}`, axisQ(1, 0, 0, shin * w)); again(`UpperLeg.${s}`); },
    shoulders(lift, ahead = 0) { for (const [s, k] of [['L', 1], ['R', -1]]) { spin(`Shoulder.${s}`, mulQ(axisQ(0, 1, 0, -k * ahead * o.w), axisQ(0, 0, 1, k * lift * o.w))); again(`Shoulder.${s}`); } },
    // goal: { at: spot or 'air', off, palm, fingers, pole, hand, via, k }. 'air' starts at the shoulder and counts in arm lengths; '~' takes the spot on the other side.
    hand(s, g) {
      const w = clamp(o.w * (g.k ?? 1), 0, 1); if (w < .002) return; const k = s === 'L' ? 1 : -1, A = arms[s], P = palms[s], W = at[`Wrist.${s}`], hand = g.hand || 'rest', flip = v => [v[0] * k, v[1], v[2]];
      let base_, i, move; if (g.point) { base_ = g.point; i = at.Body; } else if (!g.at || g.at === 'air') { i = at.Chest; base_ = wp[A.a]; } else { const n = marks[g.at] ? g.at : g.at[0] === '~' ? `${g.at.slice(1)}.${s === 'L' ? 'R' : 'L'}` : `${g.at}.${s}`; const m = spot(n); i = m.i; base_ = m.p; }
      const R = g.level || g.point ? [0, 0, 0, 1] : slerp([0, 0, 0, 1], since(g.at && g.at !== 'air' ? i : at.Chest), g.follow ?? 1), far_ = !g.at || g.at === 'air' ? arm : scale; move = turn(R, flip(g.off || [0, 0, 0]).map(x => x * far_));
      const target = plus(base_, move), palm = turn(R, flip(g.palm || [-1, 0, 0])), fingers = turn(R, flip(g.fingers || [0, -1, 0])); let q = mulQ(frame(fingers, palm), P.k);
      const c = contact(g.via || 'palm', hand, s), pole = turn(slerp([0, 0, 0, 1], since(at.Chest), 1), flip(g.pole || [.55, -1, -.35]));
      // the shoulder blade follows an arm that is lifted or stretched ahead
      const wrist0 = sub(target, turn(q, c)), reach = sub(wrist0, wp[A.a]), rise = clamp(reach[1] / arm, 0, 1) * .32 + clamp(size(reach) / arm - .9, 0, .4) * .3, fore = clamp(reach[2] / arm - .75, 0, .4) * .5; if (rise > .01 || fore > .01) { spin(`Shoulder.${s}`, mulQ(axisQ(0, 1, 0, -k * fore * w), axisQ(0, 0, 1, k * rise * w))); again(`Shoulder.${s}`); }
      let r = bend(A, wrist0, pole, 1);
      { // a wrist bends about 65 degrees, no more: past that the fingers give way
        const f = unit(turn(q, P.local)), a = Math.acos(clamp(dot(f, r.x), -1, 1)); if (a > 1.1) { const f2 = slerp([0, 0, 0, 1], between(f, r.x), 1 - 1.1 / a); q = mulQ(f2, q); r = bend(A, sub(target, turn(q, c)), pole, 1); }
      }
      const was = [lq[A.a], lq[A.b], lq[W]]; setW(A.a, r.a);
      // half of the turn of the hand happens in the forearm
      const plain = mulQ(r.b, mulQ(conj(J[names[A.b]].q), J[names[W]].q)), twist = mulQ(q, conj(plain)), about = 2 * Math.atan2(dot(twist, r.x), twist[3]), roll = Math.atan2(Math.sin(about), Math.cos(about)); setW(A.b, mulQ(axisQ(...r.x, clamp(roll * .55, -1.3, 1.3)), r.b)); setW(W, q);
      [A.a, A.b, W].forEach((j, n) => { lq[j] = slerp(was[n], lq[j], w); }); again(`UpperArm.${s}`);
      if (!g.keep) { const h = turnsOf(hand, s); for (let i = 0; i < h.length; i += 2) lq[h[i]] = slerp(lq[h[i]], h[i + 1], w); } hold[s] = g.holds || hold[s];
    },
    // lifts a whole arm out to its side by an angle, hand and elbow as they are
    aside(s, angle) { spin(`UpperArm.${s}`, axisQ(0, 0, 1, (s === 'L' ? 1 : -1) * angle * o.w)); again(`UpperArm.${s}`); },
    fingers(s, hand, k = 1) { const h = turnsOf(hand, s), w = clamp(o.w * k, 0, 1); for (let i = 0; i < h.length; i += 2) lq[h[i]] = slerp(lq[h[i]], h[i + 1], w); },
    mood(m) { for (const k in m) mood[k] = (mood[k] || 0) + m[k] * o.w; },
    // a direction of the modelled pose, gone along with a bone by the part k
    along: (n, v, k = 1) => turn(slerp([0, 0, 0, 1], since(at[n]), k), v),
    spot: n => spot(n).p, joint: n => wp[known(n)], turned: n => wq[known(n)].slice(), floor: 0,
  };

  // state: { clip, phase, from: { clip, phase, k } } to play a clip, or without `clip` whatever pose the bones hold. Also
  // gestures: [{ name, t, weight, side, arg }], seat: { height, table }, look: [yaw, pitch] }
  function apply(state, gestures) {
    if (state.clip) {
      const clip = typeof state.clip === 'string' ? bank.clips.get(state.clip) : state.clip; samplePose(clip, state.phase || 0, pose);
      if (state.from) { const c = typeof state.from.clip === 'string' ? bank.clips.get(state.from.clip) : state.from.clip; samplePose(c, state.from.phase || 0, other); mixPose(pose, other, 1 - smooth(state.from.k)); }
      for (let i = 0; i < bank2.length; i++) { const j = bank2[i]; if (j != null) { const a = i * 4; lq[j] = [pose.q[a], pose.q[a + 1], pose.q[a + 2], pose.q[a + 3]]; } }
      root[0] = pose.root[0] * leg; root[1] = bodyY + pose.root[1] * leg; root[2] = pose.root[2] * leg;
      for (const s of 'LR') { const h = turnsOf(clip.grip === s ? 'phone' : clip.kind === 'sit' ? 'flat' : 'rest', s); for (let i = 0; i < h.length; i += 2) lq[h[i]] = h[i + 1]; }
      for (const i of moved) theirs[i] = lq[i];
    } else { // somebody else has played the clip: take the pose from the bones. Fingers are only set when a clip begins, so ours are told from theirs
      const b = bones.Body.position; root[0] = b.x; root[1] = b.y; root[2] = b.z;
      for (const i of moved) { const q = turns[i], m = mine[i]; if (!m || q.x !== m[0] || q.y !== m[1] || q.z !== m[2] || q.w !== m[3] || inBank[i]) theirs[i] = [q.x, q.y, q.z, q.w]; lq[i] = theirs[i]; }
    }
    for (const k in mood) delete mood[k]; hold.L = hold.R = null;
    const list = gestures || [];
    if (list.length || state.seat || state.look) {
      fk(); base = { head: wq[at.Head].slice() }; o.floor = bodyY - J.Body.p[1]; o.seat = null;
      if (state.seat) { // the seat is where the seat is: hips go there and the feet stay on the floor if they reach it
        const s = spot('seat').p, dy = state.seat.height - (wp[at['UpperLeg.L']][1] - Math.abs(marks.seat.p[2]) * .8), feet = ['L', 'R'].map(k => [wp[at[`Foot.${k}`]].slice(), wq[at[`Foot.${k}`]].slice()]); o.w = 1; root[1] += dy * (state.seat.k ?? 1); fk(); o.seat = { ...state.seat, y: s[1] + dy };
        ['L', 'R'].forEach((k, i) => { const p = feet[i][0], hip = wp[at[`UpperLeg.${k}`]], reachY = hip[1] - (legs[k].l * .16 + legs[k].r) * .985; if (p[1] < reachY) { p[1] = reachY; p[2] = Math.min(p[2], hip[2] + legs[k].l * .97); } else p[2] = Math.max(p[2], hip[2] + Math.min(legs[k].l * .9, Math.sqrt(Math.max(0, (legs[k].l + legs[k].r * .5) ** 2 - (hip[1] - p[1]) ** 2)) * .72)); o.foot(k, p, feet[i][1], 1, [k === 'L' ? .1 : -.1, .5, 1]); });
      }
      for (const g of list) { o.w = g.w; o.side = g.side || 'R'; o.other = o.side === 'R' ? 'L' : 'R'; o.arg = g.arg; o.off = g.off || 0; if (o.w > .002) g.run(o, g.t, g.u); }
      if (state.look) { o.w = state.look[2] ?? 1; const y = clamp(state.look[0], -1.25, 1.25), p = clamp(state.look[1] || 0, -.6, .7); for (const [n, k] of [['Chest', Math.abs(y) > .5 ? .18 : .05], ['Neck', .37], ['Head', .5]]) { spin(n, mulQ(axisQ(0, 1, 0, y * k * o.w), axisQ(1, 0, 0, p * k * o.w))); again(n); } }
    }
    const B = bones.Body; B.position.set(root[0], root[1], root[2]); for (const i of moved) { const q = lq[i], b = turns[i], m = mine[i] ||= [0, 0, 0, 0]; b.set(q[0], q[1], q[2], q[3]); m[0] = b.x; m[1] = b.y; m[2] = b.z; m[3] = b.w; }
    return { mood, hold };
  }
  // sets a named hand without any other change
  const fingers = (s, name, k = 1) => { const h = handOf(name, s); for (const n in h) { const b = bones[n]; if (b) { const q = slerp(b.quaternion.toArray ? b.quaternion.toArray() : [b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], h[n], k); b.quaternion.set(...q); } } };
  return { apply, fingers, marks, leg, bodyY, arm, joint: n => wp[known(n)], turnOf: n => wq[known(n)], world: () => { for (let i = 0; i < N; i++) fk1(i); return { p: wp, q: wq, names }; } };
}
export { clamp, smooth };
