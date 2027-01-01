// Every gesture and prop of today's characters must work on the realistic people, on four very different bodies.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { openMotion } from '../public/avatar/motion-clips.js';
import { createPoser } from '../public/people/poser.js';
import { GESTURES, FROM, gesture, at, createActor } from '../public/people/gestures.js';
import { REACH } from '../public/life/blow.js';
import { CONTACT_MOVES } from '../public/people/contact-moves.js';
import { createProps, prop, NAMES, HELD } from '../public/people/props.js';
import { lookFrom, TOPS, HEADS, OPTIONS } from '../public/people/wardrobe.js';

const text = f => readFileSync(new URL(f, import.meta.url), 'utf8'), file = readFileSync(new URL('../public/avatar-assets/motion.bin', import.meta.url));
const bank = openMotion(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)), rigs = JSON.parse(text('./fixtures/people-rigs.json'));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function person(name) {
  const rig = rigs[name], bones = {}, bind = {}, group = new THREE.Group(), list = [];
  for (const [n, b] of Object.entries(rig.bones)) { const o = new THREE.Bone(); o.name = n; o.position.fromArray(b.at); bones[n] = o; bind[n] = { p: b.p, q: b.q, parent: b.parent }; list.push(o); (b.parent ? bones[b.parent] : group).add(o); }
  const inverse = list.map(b => new THREE.Matrix4().compose(new THREE.Vector3(...bind[b.name].p), new THREE.Quaternion(...bind[b.name].q), new THREE.Vector3(1, 1, 1)).invert());
  return { name, bones, bind, group, marks: rig.marks, leg: rig.leg, bodyY: rig.bodyY, skeleton: new THREE.Skeleton(list, inverse) };
}
const people = Object.keys(rigs).map(person), sound = (p, what) => { for (const n in p.bones) { const q = p.bones[n].quaternion, l = Math.hypot(q.x, q.y, q.z, q.w); assert.ok(Math.abs(l - 1) < .01, `${what}: ${n} is not a rotation on the ${p.name}`); } p.bones.Body.position.toArray().forEach(x => assert.ok(Number.isFinite(x), what)); };
const where = (p, n) => { p.group.updateMatrixWorld(true); return new THREE.Vector3().setFromMatrixPosition(p.bones[n].matrixWorld).toArray(); };

// 1. everything the game asks of a person has a movement
const motion = text('../public/avatar/avatar-motion.js'), from = motion.indexOf('const FIDS = {'), old = new Set([...motion.slice(from, motion.indexOf('\n  };', from)).matchAll(/^ {4}(\w+): [\d.]+,/gm)].map(m => m[1])); old.delete('stand');
assert.ok(old.size >= 14, `only ${old.size} idle gestures found in avatar-motion.js`);
for (const n of old) assert.ok(gesture(FROM.idle[n]), `idle gesture ${n} has no counterpart`);
for (const [kind, map] of Object.entries(FROM)) for (const [a, b] of Object.entries(map)) for (const n of b.split(', ')) assert.ok(gesture(n) || bank.clips.has(n) || n.endsWith('()'), `${kind} ${a} points at ${n}, which does not exist`);

// 2. every gesture runs from start to end on every body and keeps joints whole
const props = createProps({ THREE }), actors = people.map(p => createPoser(bank, p)); let poses = 0;
for (const [i, p] of people.entries()) for (const n in GESTURES) for (const side of ['L', 'R']) for (const u of [0, .5, 1]) { const g = GESTURES[n]; actors[i].apply({ clip: 'stand', phase: .3 }, [at(n, u * (g.seconds || 3), { side })]); sound(p, `${n} ${side}`); poses++; }
for (const [i, p] of people.entries()) for (const n of CONTACT_MOVES) for (const arg of [undefined, { point: [-.1, .5, .4], other: [.1, .5, .4] }, { point: [-.1, .2, .4], two: true, got: true }]) for (const t of [0, .4, 2]) { actors[i].apply({ clip: 'stand', phase: .3 }, [at(n, t, { side: 'R', arg })]); sound(p, n); poses++; }

// 3. hands arrive where they should
for (const [i, p] of people.entries()) {
  const run = (n, side = 'R', t = 1.3) => { actors[i].apply({ clip: 'stand', phase: .3 }, [at(n, t, { side })]); return where(p, `Middle2.${side}`); }, size = p.marks.size, head = () => where(p, 'Head');
  assert.ok(dist(run('call'), head()) < .20 * size + .05, `the ${p.name} holds the phone away from the head`);
  assert.ok(dist(run('sip'), head()) < .30 * size + .06, `the ${p.name} does not drink`); assert.ok(run('wave')[1] > head()[1] - .12 * size, `the ${p.name} waves too low`);
  const r = run('wave', 'R'), l = run('wave', 'L'); assert.ok(r[0] < 0 && l[0] > 0 && Math.abs(r[1] - l[1]) < .08, `waving is not mirrored on the ${p.name}`);
  // clapping: three to four claps a second, and the hands really meet; a yawn is covered from the breath in until the head sinks
  const gap = []; for (let t = .8; t < 2.4; t += 1 / 60) gap.push(dist(run('clap', 'R', t), where(p, 'Middle2.L')));
  const claps = gap.filter((g, i) => i && i < gap.length - 1 && g <= gap[i - 1] && g < gap[i + 1]).length; assert.ok(claps >= 5 && claps <= 6, `the ${p.name} claps ${claps} times in 1.6 s`); assert.ok(Math.min(...gap) < .10 * size + .02 && Math.max(...gap) > .13 * size, `the hands of the ${p.name} do not clap (${Math.min(...gap).toFixed(3)} to ${Math.max(...gap).toFixed(3)} m)`);
  for (const t of [1.4, 2.4, 3.2]) assert.ok(dist(run('yawn', 'R', t), head()) < .22 * size + .05, `the ${p.name} yawns uncovered at ${t} s`);
  const low = run('pick_up', 'R', 1.2); assert.ok(low[1] < .32 * size + .05, `the ${p.name} does not reach the floor (${low[1].toFixed(2)})`);
  // with a place given, the hand goes to that place (somebody who stands a scooter up, or picks a board off the pavement)
  const spot = [-.15, .3, .5]; actors[i].apply({ clip: 'stand', phase: .3 }, [at('pick_up', 1, { side: 'R', arg: { point: spot, k: 1 } })]); sound(p, 'pick_up at a point');
  assert.ok(dist(where(p, 'Middle2.R'), spot) < .24, `the hand of the ${p.name} is ${dist(where(p, 'Middle2.R'), spot).toFixed(2)} m from the thing`);
  const foot = () => where(p, 'Foot.L'); run('phone'); const f0 = foot(); run('talk_both'); assert.ok(dist(f0, foot()) < .02, 'feet slide while the hands talk');
}

// chest compressions: both hands on the breastbone, arms nearly straight, shoulders over the hands, and the press goes as deep as it is said to
for (const [i, p] of people.entries()) {
  if (p.name === 'child') continue; const z = p.marks.size, at0 = [0, .22, .40 * z], press = k => { actors[i].apply({ clip: 'stand', phase: .3 }, [at('compress', 1, { arg: { p: at0, k } })]); sound(p, 'compress'); return ['L', 'R'].map(s => ({ hand: where(p, `Middle1.${s}`), wrist: where(p, `Wrist.${s}`), elbow: where(p, `LowerArm.${s}`), shoulder: where(p, `UpperArm.${s}`), knee: where(p, `LowerLeg.${s}`) })); };
  const up = press(0), low = press(1); for (const [j, a] of up.entries()) {
    assert.ok(Math.hypot(a.hand[0], a.hand[2] - at0[2]) < .11, `the ${p.name} presses beside the breastbone`); assert.ok(Math.abs(a.wrist[1] - low[j].wrist[1] - .055) < .02, `the ${p.name} presses ${(a.wrist[1] - low[j].wrist[1]).toFixed(3)} m`);
    assert.ok(dist(a.shoulder, a.wrist) > .88 * (dist(a.shoulder, a.elbow) + dist(a.elbow, a.wrist)), `the ${p.name} bends the arms`); assert.ok(Math.abs(a.shoulder[2] - a.wrist[2]) < .22, `the shoulders of the ${p.name} are not over the hands`); assert.ok(a.knee[1] < .16, 'kneels'); }
}

// somebody on a seat covers their head without sinking through it, from a sitting clip as well as from a standing one (seats whose scene poses the body)
for (const [i, p] of people.entries()) {
  const hips = (clip, arg) => { actors[i].apply({ clip, phase: .3 }, arg ? [at('cover_head', 1, { side: 'R', arg })] : []); return where(p, 'Hips')[1]; }, seat = hips('sit'), high = hips('stand');
  assert.ok(seat < high * .75, `the ${p.name} does not sit`); assert.ok(Math.abs(hips('sit', { sit: true }) - seat) < .02, `the ${p.name} sinks through the seat`);
  assert.ok(hips('stand', { sit: true }) < high * .75, `the ${p.name} stands up on the seat`);
}

// Tumble and offer share one arm. Reconstruct the palm from the
// posed hand, not from the reach target sent to the solver.
for (const [i, p] of people.entries()) {
  const actor = actors[i], scale = p.marks.size, standing = { clip: 'stand', phase: .3 };
  const palm = side => {
    const bone = name => new THREE.Vector3(...actor.joint(name + '.' + side));
    const wrist = bone('Wrist'), f = bone('Middle2').sub(wrist);
    const normal = f.clone().cross(bone('Index2').sub(bone('Pinky2'))).normalize();
    return wrist.addScaledVector(f, .98).addScaledVector(normal, (side === 'L' ? .03 : -.03) * scale);
  };
  for (const front of [true, false]) {
    let previous;
    for (let tick = 0; tick <= 114; tick++) {
      const rise = tick > 24, k = rise ? (114 - tick) / 90 : tick / 24;
      actor.apply(standing, [at('tumble', tick / 60, { arg: { front, rise, k } })]);
      const hands = ['L', 'R'].map(side => actor.joint('Wrist.' + side).slice());
      for (const [j, hand] of hands.entries()) {
        if (previous) assert.ok(dist(hand, previous[j]) < .16 * scale, p.name + ' skips the brace at ' + tick);
        if (tick === 24) assert.ok(hand[1] < .105 * scale && hand[1] > .02 * scale, p.name + ' needs both hands on the ground');
      }
      previous = hands;
    }
    for (const side of ['L', 'R']) for (const angle of [.15, 1.57, 2.9]) {
      let wrist, elbow;
      for (let tick = 0; tick <= 100; tick++) {
        const k = tick < 45 ? 1 : 1 - (tick - 45) / 90;
        const offer = { side, k: Math.min(1, tick / 45), width: 1, height: 1,
          x: (side === 'L' ? .46 : -.46) * Math.sin(angle), y: .62 + .42 * (1 - k), z: .46 * Math.cos(angle) };
        actor.apply(standing, [at('tumble', 1 + tick / 60, { arg: { front, k, rise: k < 1, offer } })]);
        const a = actor.joint('Wrist.' + side), b = actor.joint('LowerArm.' + side);
        if (wrist) {
          assert.ok(dist(a, wrist) < .09, p.name + ' wrist jumps');
          assert.ok(dist(b, elbow) < .1, p.name + ' elbow flips');
        }
        wrist = a.slice(); elbow = b.slice();
        const knee = Math.min(actor.joint('LowerLeg.L')[1], actor.joint('LowerLeg.R')[1]);
        assert.ok(knee > .018 * scale, p.name + ' knee below ground when taking a hand at ' + tick);
        if (offer.k === 1) {
          const target = new THREE.Vector3(offer.x, offer.y, offer.z);
          assert.ok(palm(side).distanceTo(target) < .014, p.name + ' lost the offered hand');
        }
      }
    }
  }
}

// 4. hands never jump between frames while an actor starts, changes and stops gestures
{ // a blow counts no further than the drawn arm goes: hand to body centre, plus knuckles and the other one's chest (.17) and one small step (life/blow.js)
  const p = people.find(p => p.name === 'man'), poser = createPoser(bank, p), far = (n, side, arg) => { let b = 0; for (let t = 0; t < .7; t += 1 / 60) { poser.apply({ clip: 'stand', phase: .3 }, [at(n, t, { side, arg })]); for (const k in p.bones) if (/^(Middle|Index|Wrist)/.test(k) && k.endsWith('.' + side)) { const v = where(p, k); if (v[2] > 0) b = Math.max(b, Math.hypot(v[0], v[2])); } } return b; };
  for (const [n, s, arg, reach] of [['jab', 'L', null, REACH.fist], ['cross', 'R', null, REACH.fist], ['jab', 'L', { lean: 1 }, REACH.counter], ['cross', 'R', { lean: 1 }, REACH.counter]]) { const gap = reach - far(n, s, arg) - .17; assert.ok(gap > -.05 && gap < .36, `${n}${arg ? ' over a counter' : ''}: lands ${gap.toFixed(2)} m short of the body`); } }
{ const p = people[0], poser = actors[0], actor = createActor(); let last = null, worst = 0; for (let f = 0; f < 60 * 9; f++) { const t = f / 60; if (f === 30) actor.start('wave'); if (f === 200) actor.start('phone'); if (f === 420) actor.stop(); const shown = actor.step(1 / 60); poser.apply({ clip: 'stand', phase: t / 6 }, shown); const w = where(p, 'Wrist.R'); if (last) worst = Math.max(worst, dist(w, last)); last = w; } assert.ok(worst < .09, `the hand jumps ${worst.toFixed(3)} m in one frame`); }

// 5. in the shared crowd somebody else plays the clip and hands over the bones; the result is the same, and fingers come back
// somebody who was knocked down sits up before they stand, and never jumps from one to the other
{ const p = person('woman'), poser = createPoser(bank, p), acts = createActor(); acts.start('knocked_down'); let was = null, sat = false, most = 0;
  const frame = () => { poser.apply({ clip: 'stand', phase: .3 }, acts.step(1 / 60)); return [where(p, 'Head')[1], where(p, 'Hips')[1]]; };
  const tall = (poser.apply({ clip: 'stand', phase: .3 }, []), where(p, 'Head')[1]); for (let i = 0; i < 90; i++) was = frame(); assert.ok(was[0] < .5, `lies: ${was[0]}`); acts.stop('knocked_down');
  for (let i = 0; i < 60; i++) { const now = frame(); most = Math.max(most, Math.abs(now[0] - was[0])); sat ||= now[1] < .45 && now[0] > now[1] + .4; was = now; }
  assert.ok(sat && Math.abs(was[0] - tall) < .02 && most < .12, `getting up: sat ${sat}, head ${was[0]} of ${tall}, ${most} m in a frame`); }
{ const p = person('woman'), poser = createPoser(bank, p), look = () => Object.fromEntries(Object.entries(p.bones).map(([n, b]) => [n, b.quaternion.toArray()])), g = [at('umbrella', 1.3)]; poser.apply({ clip: 'stand', phase: .3 }, []); const plain = look(); poser.apply({ clip: 'stand', phase: .3 }, g); const want = look();
  for (const n in plain) p.bones[n].quaternion.fromArray(plain[n]); const names = new Set(bank.bones), clip = () => { for (const n of names) p.bones[n]?.quaternion.fromArray(plain[n]); }; for (let f = 0; f < 3; f++) { clip(); poser.apply({}, g); } const got = look(); for (const n in want) assert.ok(dist(want[n], got[n]) < 1e-6, `${n} differs in the crowd`);
  clip(); poser.apply({}, []); const end = look(); for (const n in plain) assert.ok(dist(plain[n], end[n]) < 1e-6, `${n} does not come back after a gesture`); }

// 6. props: everything the wardrobe or a gesture asks for exists, and what is held stays in the hand
const asked = new Set(); for (const head of Object.keys(HEADS)) for (const top of Object.keys(TOPS)) for (const x of lookFrom({ head, top }).props) asked.add(x.name);
for (const job of ['police', 'worker', 'chef', 'office', null]) for (let id = 0; id < 400; id++) for (const x of lookFrom({}, { id, season: id % 4 ? 'winter' : 'summer', job, age: 8 + id % 70 }).props) asked.add(x.name);
for (const n in GESTURES) if (GESTURES[n].need) asked.add(GESTURES[n].need); for (const n of asked) assert.ok(prop(n), `prop ${n} does not exist`); assert.equal(NAMES.length, new Set(NAMES).size);
const uses = Object.entries(GESTURES).filter(([, g]) => g.need), holder = n => uses.find(([, g]) => g.need === n)?.[0] || { 'umbrella-clear': 'umbrella', 'umbrella-closed': 'umbrella_fold', 'cup-iced': 'sip', suitcase: 'trolley' }[n] || 'bag'; let most = 0;
for (const [i, p] of people.entries()) for (const name in HELD) {
  actors[i].apply({ clip: 'stand', phase: .3 }, [at(holder(name), 1.3)]); const h = props.hold(p, name); for (let f = 0; f < 5; f++) h.update(1 / 60); const o = h.object, g = o.geometry, tris = g.index.count / 3; most = Math.max(most, tris);
  for (const a of ['position', 'normal', 'color']) assert.ok(g.attributes[a].array.every(Number.isFinite), `${name}: broken ${a}`); assert.ok(o.position.toArray().every(Number.isFinite) && Math.abs(o.quaternion.length() - 1) < .01, name); assert.ok(tris < 9000, `${name} has ${tris} triangles`);
  if (/^(grip|cup|phone|tip|hang|ground|pole|line)$/.test(prop(name).grip)) assert.ok(dist(o.position.toArray(), where(p, 'Wrist.R')) < .24 * p.marks.size + .03, `${name} leaves the hand of the ${p.name}`);
  if (/^ground$/.test(prop(name).grip)) { p.group.updateMatrixWorld(true); const y = new THREE.Box3().setFromObject(o, true).min.y; assert.ok(Math.abs(y) < .09, `${name} ends ${y.toFixed(2)} m from the floor for the ${p.name}`); }
  h.dispose();
}

// Follow the end of the same skewer as it goes up and comes down.
// A wrist near the head alone does not ensure that the food reaches it.
for (const [i, p] of people.entries()) for (const side of ['L', 'R']) {
  const held = props.hold(p, 'skewer', { side }), m = p.marks.mouth;
  let last;
  for (let f = 0; f <= 90; f++) {
    const t = f / 30;
    actors[i].apply({ clip: 'stand', phase: .3 }, [at('snack', t, { side })]);
    held.update(1 / 30);
    p.group.updateMatrixWorld(true);
    const end = new THREE.Vector3(0, .165, 0).applyMatrix4(held.object.matrixWorld);
    const mouth = new THREE.Vector3(...m.p).applyMatrix4(p.bones[m.bone].matrixWorld);
    const length = held.object.position.distanceTo(mouth);
    const size = held.object.scale.y;
    assert.ok(length > .152 * size, 'skewer crosses the lips on '+p.name);
    if (t >= 1.45 && t <= 1.95) assert.ok(end.distanceTo(mouth) < .01, 'missed bite on '+p.name);
    if (last) assert.ok(last.distanceTo(end) < .052, 'jumped while eating on '+p.name);
    last = end;
  }
  held.dispose();
}

// 7. worn things: fitted to a plain stand-in body, tied to its joints, and gone without a trace
for (const p of people) {
  const pos = [], idx = [], joint = [], names = p.skeleton.bones.map(b => b.name), S = p.marks.size, wide = { Hips: .15, Chest: .15, Neck: .06, Head: .085, Body: .15 };
  for (const [j, n] of names.entries()) { if (/Skirt|Root|Index|Middle|Ring|Pinky|Thumb/.test(n)) continue; const b = p.bind[n], kid = names.find(k => p.bind[k].parent === n && !/Skirt|Shoulder|UpperLeg|Thumb/.test(k)), a = b.p, e = n === 'Head' ? [a[0], a[1] + .19 * S, a[2]] : kid ? p.bind[kid].p : [a[0], a[1] - .05, a[2]], r = (wide[n] || .05) * S, up = Math.abs(e[1] - a[1]) > Math.abs(e[0] - a[0]), at0 = pos.length / 3;
    for (let u = 0; u <= 10; u++) for (let q = 0; q < 24; q++) { const t = u / 10, c = Math.cos(q / 24 * 6.2832) * r, s = Math.sin(q / 24 * 6.2832) * r, m = a.map((x, k) => x + (e[k] - x) * t); pos.push(m[0] + (up ? c : 0), m[1] + (up ? 0 : c), m[2] + s); joint.push(j, 0, 0, 0); }
    for (let u = 0; u < 10; u++) for (let q = 0; q < 24; q++) { const x = at0 + u * 24 + q, y = at0 + u * 24 + (q + 1) % 24; idx.push(x, x + 24, y, y, x + 24, y + 24); } }
  const n = pos.length / 3, body = (name, grow) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joint, 4)); const w = new Uint8Array(n * 4); for (let i = 0; i < n; i++) w[i * 4] = 255; g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); g.setIndex(idx); g.computeVertexNormals(); if (grow) for (let i = 0; i < pos.length; i++) g.attributes.position.array[i] += g.attributes.normal.array[i] * grow; const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial()); m.name = name; m.bind(p.skeleton, new THREE.Matrix4()); p.group.add(m); return m; };
  body('skin', 0); body('cloth-shirt', .01); const hair = body('hair', .03), before = hair.geometry.attributes.position.array.slice(), kit = props.attach(p), children = p.group.children.length;
  for (const name of NAMES.filter(x => prop(x).worn)) { kit.wear([{ name, colour: '#445566' }]); assert.ok(kit.worn.meshes.length <= 2, `${name} costs more than two draws`); assert.ok(kit.worn.meshes.length || /beard/.test(name), `${name} made nothing on the ${p.name}`);
    for (const m of kit.worn.meshes) { const a = m.geometry.attributes; for (const k of ['position', 'normal']) assert.ok(a[k].array.every(Number.isFinite), `${name}: broken ${k}`); assert.ok(m.geometry.index.count / 3 < 16000 || name === 'beard-full', `${name}: ${m.geometry.index.count / 3} triangles`); const w = a.skinWeight.array; for (let i = 0; i < w.length; i += 4) assert.ok(Math.abs(w[i] + w[i + 1] + w[i + 2] + w[i + 3] - 255) <= 2, `${name}: loose point`); } }
  kit.wear([{ name: 'beanie' }, { name: 'glasses-round' }, { name: 'mask' }, { name: 'scarf' }, { name: 'backpack' }]); assert.equal(kit.worn.meshes.length, 2, 'five things must share one draw, plus one for the lenses'); kit.dispose(); assert.equal(p.group.children.length, children); assert.deepEqual(hair.geometry.attributes.position.array, before, 'taking a hat off must give the hair back');
}
// The lower heel clears the ground throughout the fall. Check the
// elbows when lying flat and the wrists as the palms take the weight.
for (const [i, p] of people.entries()) {
  const poser = actors[i], size = p.marks.size || 1;
  for (let n = 4; n <= 92; n++) {
    poser.apply({ clip: 'stand', phase: .3 }, [at('knocked_down', n / 60, { off: Math.max(0, n / 60 - 1) })]);
    const low = joint => Math.min(where(p, joint + '.L')[1], where(p, joint + '.R')[1]);
    if (n <= 60) assert.ok(low('Foot') > .04 * size, `${p.name} heel through floor at ${n}`);
    if (n === 60) assert.ok(low('LowerArm') > .03 * size, `${p.name} leaning through the ground`);
    // Just before pushing off, both palms must be within reach of the
    // ground. A single fingertip close to the floor is not enough.
    if (n === 83) for (const side of ['L', 'R']) {
      assert.ok(where(p, 'Wrist.' + side)[1] < .067 * size, p.name + ' does not plant the ' + side + ' palm');
      const tip = where(p, 'Middle3.' + side)[1];
      assert.ok(tip > 0 && tip < .075 * size, p.name + ' does not open the ' + side + ' hand');
    }
    if (n > 60) assert.ok(low('Wrist') > .02 * size, `${p.name} palm through floor at ${n}`);
  }
}
// Getting lifted onto a stretcher must not play the rise beneath a
// second full-body tilt. Distant walkers use no key, close actors share it.
for (const [i, p] of people.entries()) for (const key of [undefined, 'down']) {
  const acts = createActor(), poser = actors[i];
  const frame = dt => {
    const list = acts.step(dt);
    assert.equal(list.length, 1, 'only one pose controls the back');
    poser.apply({ clip: 'stand', phase: .3 }, list);
    const head = where(p, 'Head')[1], feet = where(p, 'Foot.L')[1];
    assert.ok(head > .08 && head < .45 && feet > 0 && feet < .25, `${p.name} changed support at ${head}, ${feet}`);
    return where(p, 'Wrist.R');
  };
  acts.start('knocked_down', { key });
  let last = frame(1.4);
  acts.stop('knocked_down'); acts.start('on_stretcher', { key });
  for (let n = 0; n < 65; n++) {
    const wrist = frame(1 / 60);
    assert.ok(dist(wrist, last) < .065, `${p.name} arm jumps on the stretcher`);
    last = wrist;
  }
  // A cancelled transfer can be resumed in either direction.
  for (const [name, frames] of [['knocked_down', 12], ['on_stretcher', 8], ['knocked_down', 50]]) {
    acts.stop(name === 'knocked_down' ? 'on_stretcher' : 'knocked_down');
    acts.start(name, { key });
    for (let n = 0; n < frames; n++) {
      const wrist = frame(1 / 60);
      assert.ok(dist(wrist, last) < .065, `${p.name} arm jumps on release by ${dist(wrist, last)}`);
      last = wrist;
    }
  }
}
// the rise from the ground: the feet stay on it, and the back comes up before the knees do, or a coat turns over like a bucket
for (const [i, p] of people.entries()) {
  const poser = actors[i], pose = off => { poser.apply({ clip: 'stand', phase: .3 }, [at('knocked_down', 3, off == null ? { w: 0 } : { off })]); const y = n => where(p, n)[1]; return { foot: Math.max(y('Foot.L'), y('Foot.R')), low: Math.min(y('Foot.L'), y('Foot.R')), knee: y('LowerLeg.L') - y('UpperLeg.L'), chest: y('Chest') }; }, up = pose(null);
  for (let off = .05; off <= 1; off += .05) { const r = pose(off), size = p.marks.size || 1; assert.ok(r.foot < up.foot + .10 * size && r.low > 0, `${p.name} rises at ${off.toFixed(2)} with feet at ${r.low.toFixed(2)} and ${r.foot.toFixed(2)}, standing ${up.foot.toFixed(2)}`); if (off < .15) assert.ok(r.knee < .16 * size, `${p.name} pulls the knees up while lying: ${r.knee.toFixed(2)}`); }
}
// 8. a bag on the shoulder swings: forwards and back with each step, less than the arm beside it, never far, at rest when its owner is,
// and as it was (hanging straight) in the tables the far crowd is drawn from, which are built without time passing
{ const down = new THREE.Vector3(), lean = h => { down.set(0, -1, 0).applyQuaternion(h.object.quaternion); return Math.atan2(down.z, -down.y); };
  const run = (p, poser, clip, frames, each = 63) => { const h = props.hold(p, 'tote', { parent: null }), seen = []; for (let f = 0; f < frames; f++) { poser.apply({ clip, phase: f / each % 1 }, []); h.update(1 / 60); if (f > 120) seen.push(lean(h)); } h.dispose();
    const lo = Math.min(...seen), hi = Math.max(...seen), mid = (lo + hi) / 2; let turns = 0, side = 0; for (const a of seen) { const d = a > mid + (hi - lo) * .2 ? 1 : a < mid - (hi - lo) * .2 ? -1 : 0; if (d && side && d !== side) turns++; if (d) side = d; } return { lo, hi, turns }; };
  for (const [i, p] of people.entries()) { if (p.name === 'child') continue;
    const walk = run(p, actors[i], 'plain', 372), deg = x => (x * 180 / Math.PI).toFixed(1);
    assert.ok(walk.hi - walk.lo > .08, `the bag of the ${p.name} hardly moves on a walk: ${deg(walk.hi - walk.lo)} degrees`);
    assert.ok(walk.hi < .26 && walk.lo > -.26, `the bag of the ${p.name} flies: ${deg(walk.lo)} to ${deg(walk.hi)} degrees`);
    assert.ok(walk.turns >= 6 && walk.turns <= 9, `the bag of the ${p.name} should go forwards and back once a stride, it changed sides ${walk.turns} times in four strides`);
    const rest = run(p, actors[i], 'stand', 372, 1e9); assert.ok(rest.hi - rest.lo < .01, `the bag of the ${p.name} swings while standing: ${deg(rest.hi - rest.lo)} degrees`);
    actors[i].apply({ clip: 'plain', phase: .2 }, []); const h = props.hold(p, 'tote', { parent: null }), q0 = h.object.quaternion.toArray(); for (const ph of [.5, .8, .2]) { actors[i].apply({ clip: 'plain', phase: ph }, []); h.update(0); } assert.ok(h.object.quaternion.toArray().every((x, j) => Math.abs(x - q0[j]) < 1e-9), 'a bag placed without time passing hangs straight'); assert.ok(Math.abs(lean(h)) < 1e-6); h.dispose(); } }

console.log(`people gestures ok: ${Object.keys(GESTURES).length} gestures, ${poses} poses on ${people.length} bodies, ${NAMES.length} props (largest held ${most} triangles)`);
