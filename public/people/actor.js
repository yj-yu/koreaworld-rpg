// Acting people: which recorded clip plays and how fast, and what the body and the face do on top of it. Shape and drawing live
// in people.js (one person with all their detail) and levels.js (everybody in the street).
import { createStance } from './feet.js';
import { phaseStep, naturalSpeed } from '../avatar/motion-clips.js';
import { walkClip, standClip, sitClip, timing } from '../npc/motion-pick.js';
import { STYLES } from '../npc/walk-style.js';
import { createPoser, jointsOf } from './poser.js';
import { at as moment, createActor, inPockets } from './gestures.js';
import { carriesCane } from './habits.js';

const FADE = .28, SHIFT = .7, SETTLE = 14, SEAT_PAD = .09, WIDE = .085;          // seconds, the same from one way of standing or sitting to another, seconds, metres from the seat to the pelvis joint
// 'short' above the knee, true below it: knees stay together
export const inSkirt = look => { const n = (look.wear || []).map(w => w.name).join(' '); return /skirt-(short|school)/.test(n) ? 'short' : /skirt|dress|chima/.test(n); };
// skirts, leggings and dresses have none, a coat or jacket over them does
export const hasPockets = look => { const n = (look.wear || []).map(w => w.name).join(' '); return /coat|puffer|jacket|parka|blazer|windbreaker|hoodie|fleece/.test(n) || !/skirt|dress|chima|leggings/.test(n); };
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const ease = (a, b, k) => a + (b - a) * Math.min(1, k);

// How long one clip takes to become another: nobody rearranges their whole body in a quarter of a second.
export const fadeOf = (from, to) => (from && !from.stride && !from.once && !to.stride && !to.once && from.kind === to.kind ? SHIFT : FADE);

// The clip for a moment. `c` is the street citizen when there is one (npc.js fields), otherwise only the speed counts.
// c.pace: the speed somebody is on their way to, so that a run does not go through every gait below it.
export function pickClip(speed, c, { seed, female, age = 30, slot = 0, talking = 0, skirt = false, pockets = true, more = false }) {
  const wish = STYLES[(c?.ws ?? 0) & 15]?.[0] || 'plain', style = wish === 'pocket' && !pockets ? 'plain' : wish, cane = c?.cane || carriesCane(c) ? 1 : 0, kid = age < 13;
  if (seated(c)) return c.spoon || c.cup || c.st.tableYaw != null ? (talking > 1 ? 'sitTalk' : 'sit') : sitClip({ seed, slot, talking, phone: !!c.sph, back: !!c.st.back, skirt, more, female });          // at a table the hands have something to do
  if (c?.transfer && c.transfer.stand < .5) return 'sit';
  const running = c?.gaitMode === 2 || (c?.gaitMode == null && speed > 2.6), moving = c?.gaitMode == null ? speed > .1 : c.gaitMode > 0 || speed > .3;
  if (running) return walkClip(style, { seed, running: Math.max(c?.pace ?? speed, 2.2), kid });
  if (moving) return walkClip(kid && style === 'plain' ? 'kid' : style, { seed, female, cane });
  const stand = standClip(style, { seed, slot, talking, cane, waiting: !!c?.waiting, more, female, merry: !!c?.chat && c.mo > 0 }); return stand === 'standPocket' && !pockets ? 'stand' : stand;
}

// Which clip a person is in and how far through it. Shared by the bodies drawn here and by the crowd in levels.js.
export function createMind(bank, look, seed) {
  const own = timing(seed), female = look.sex === 'f', skirt = inSkirt(look), pockets = hasPockets(look); let slot = 0, since = own.phase * SETTLE, fresh = true, more = false;
  const mind = {
    clip: null, phase: own.phase, changed: false, close: true,          // close: near enough for the long recordings; asked when somebody settles anew
    // leg: metres from the hip to the ground. talking: 0 no, 1 listening, 2 speaking.
    step(dt, speed, c, talking, leg) {
      if ((since += dt) > SETTLE && !mind.clip?.stride) { since = 0; slot++; more = !!bank.more && mind.close; }
      const slowing = c?.gaitMode === 0 && mind.clip?.stride > 0 && speed > .3 && !seated(c) && !c.transfer;          // the last steps are those of the same gait
      const next = slowing ? mind.clip : bank.clips.get(pickClip(speed, c, { seed, female, age: look.age, slot, talking, skirt, pockets, more })) || bank.clips.get('stand');
      mind.changed = next !== mind.clip;
      if (mind.changed) {
        // walking clips all start on the same foot, so a change of gait keeps the step; the first step comes from the citizen
        if (next.stride > 0 && fresh && Number.isFinite(c?.p)) mind.phase = c.p - Math.floor(c.p);
        else if (!(mind.clip?.stride > 0 && next.stride > 0)) mind.phase = next.stride > 0 || next.once ? 0 : own.phase;
        if (mind.clip?.stride > 0 && !next.stride) since = 0;          // a new way to stand comes later, not in the frame after stopping
        mind.clip = next; fresh = false;
      }
      const clip = mind.clip, natural = clip.stride > 0 ? naturalSpeed(clip, leg) : 0;
      const phase = mind.phase + phaseStep(clip, dt * (natural ? 1 : own.tempo), natural ? speed || natural : 0, leg);
      mind.phase = clip.once ? Math.min(1, phase) : phase % 1;
      return mind;
    },
  };
  return mind;
}

// Turns the head by `yaw` about the upright axis, a third of it in the neck. parent(name) names the joint above.
export function createHeadTurn(THREE, parent) {
  const above = new THREE.Quaternion(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const one = (bones, name, yaw) => {
    const b = bones[name]; if (!b) return; above.set(0, 0, 0, 1);
    for (let n = parent(name); n && bones[n]; n = parent(n)) above.premultiply(bones[n].quaternion);
    turn.setFromAxisAngle(up, yaw); b.quaternion.premultiply(above).premultiply(turn).premultiply(above.invert());
  };
  return (bones, yaw) => { if (Math.abs(yaw) < .01) return; one(bones, 'Neck', yaw * .35); one(bones, 'Head', yaw * .65); };
}

export const seated = c => !!c?.sit && c.st?.seatHeight > 0;
export const seatLift = (y, c, size, k) => y + ((c.st.seatHeight + SEAT_PAD) / size - y) * k;
export const seedOf = hash;


// Today's code poses riders and workers through a skeleton with a Root and names without dots. This is that view of a new body:
// `root` stands on the ground under it, `bones` are its joints by name, `list` their modelled pose (shape.js).
export function skeletonView(THREE, root, bones, list) {
  const one = new THREE.Vector3(1, 1, 1), holder = new THREE.Group(); holder.isSkinnedMesh = true; holder.name = 'joints'; root.name = 'Root';
  holder.skeleton = { bones: [root, ...list.map(b => bones[b.name])], boneInverses: [new THREE.Matrix4(), ...list.map(b => new THREE.Matrix4().compose(new THREE.Vector3(...b.bindP), new THREE.Quaternion(...b.bindQ), one).invert())] };
  for (const b of list) bones[b.name].name = b.name.replace('.', ''); return holder;
}

// What both kinds of body share: clip, gestures, seat, gaze and face. body: { bones, list, leg, bodyY, look, marks }
export function createDriver(bank, look, seed) {
  if (typeof seed !== 'number') seed = hash(seed); // names and ids too, or everybody would move in step
  const mind = createMind(bank, look, seed), acts = createActor(), size = look.scale || 1, gaze = [0, 0]; let poser = null, talk = 0, seat = 0, wide = null, last = null, k = 1, lastPhase = 0, sitting = null;
  // hands in the pockets while such a clip plays, unless that hand has something else to do
  const pockets = (lap, list) => {
    const was = last && k < 1 && inPockets(last.name) ? 1 - k : 0, w = (inPockets(mind.clip?.name) ? k : 0) + was; if (w < .002) return list;
    return [...['L', 'R'].map(s => { const busy = Math.min(1, list.reduce((m, g) => Math.max(m, g.side === s ? g.w : 0), 0) * 1.5); return moment('pocket', 1, { side: s, w: w * w * (3 - 2 * w) * (1 - busy), arg: lap?.[s].pouch }); }), ...list];
  };
  // a bag in the hand hangs beside the coat this person wears
  const beside = (lap, list) => {
    if (!lap) return list; for (const g of list) if (g.name === 'bag') g.arg ??= lap[g.side];
    wide ??= ['L', 'R'].filter(s => Math.max(...lap[s].beside.slice(1, 4)) > WIDE); if (!wide.length || mind.clip?.kind === 'sit' || seat > 0 || inPockets(mind.clip?.name)) return list;
    return [...wide.map(s => moment('beside', 1, { side: s, w: last && k < 1 && (inPockets(last.name) || last.kind === 'sit') ? k * k * (3 - 2 * k) : 1, arg: lap[s].beside })), ...list];
  };
  const driver = {
    mind, acts, get steady() { return k >= 1; }, get marks() { return poser?.marks; },
    // speed in m/s. move: 'wave' and the like. c: the citizen, if there is one. line: the words being said right now.
    think(dt, speed, move, c, line, leg) {
      const before = mind.clip, at = mind.phase; mind.step(dt, speed, c, line ? 2 : c?.talkT > 0 || c?.chat ? 1 : 0, leg);
      // turned round halfway: back the same way
      if (mind.changed && before) { const back = mind.clip === last && k < 1; if (back) mind.phase = lastPhase; k = back ? 1 - k : 0; last = before; lastPhase = at; }
      k = Math.min(1, k + dt / fadeOf(last, mind.clip));
      if (/^wave$/i.test(move || '')) { if (!acts.playing('wave')) acts.start('wave'); }
      const on = seated(c), t = c?.transfer; if (on) sitting = { height: c.st.seatHeight / size, table: c.st.table ? c.st.table / size : undefined }; else if (t?.stand < 1 && t.height > 0) sitting = { height: t.height / size };
      seat = !on && t?.stand < 1 ? 1 - t.stand : Math.max(0, Math.min(1, seat + (on ? dt : -dt) * 3));          // getting up from a chair follows the chair's own clock
      gaze[0] = (c?.hdY || 0) + (c?.eyeYaw || 0) * .3;
      // The player's head is already animated. A conversation partner
      // receives a target pitch (different heights, stairs), not a pose.
      gaze[1] = c?.chatGaze?.head ?? ease(gaze[1], c?.chatGaze?.pitch || 0, dt * 7);
      talk = ease(talk, line ? 1 : 0, dt * 8);
    },
    // puts the pose on the bones. played: levels.js has already done the clip.
    pose(body, dt, played = false) {
      poser ||= createPoser(bank, body); const s = { look: Math.abs(gaze[0]) + Math.abs(gaze[1]) > .01 ? gaze : null, seat: seat > .01 && sitting ? { ...sitting, k: seat } : null };
      if (!played) Object.assign(s, { clip: mind.clip, phase: mind.phase, from: last && k < 1 ? { clip: last, phase: lastPhase, k } : null });
      const r = poser.apply(s, pockets(body.lap, beside(body.lap, acts.step(dt)))), mood = {}; for (const n of ['smile', 'open', 'round', 'frown', 'sad', 'brows', 'blink']) mood[n] = (look.mood?.[n] || 0) + (r.mood[n] || 0); mood.talk = Math.max(talk, r.mood.talk || 0); return mood;
    },
    eyes: c => [Math.max(-.35, Math.min(.35, c?.eyeYaw || 0)), c?.chatGaze?.eye || 0],
  };
  return driver;
}

const rest = () => typeof document === 'undefined' ? null : new Promise(r => setTimeout(r, 17));
// One person with all their detail and a scene of their own choice: the player, a portrait, a fitting room.
export async function createSolo({ THREE, people, props, bank }, look, id = '') {
  const person = await people.make(look), obj = new THREE.Group(), kit = props.attach(person), driver = createDriver(bank, look, hash(id)), size = look.scale || 1, leg = person.leg * size; let gone = false;
  // Fitting what they carry and laying the pattern on the cloth take a while each: one per frame, before anyone sees them.
  await rest(); kit.wear(look.props || []); await rest(); props.patterns(person, look.wear); await rest(); person.bind = jointsOf(person);
  const list = Object.entries(person.bind).map(([name, b]) => ({ name, parent: b.parent, bindP: b.p, bindQ: b.q }));
  obj.add(skeletonView(THREE, person.group, person.bones, list), person.group); obj.scale.setScalar(size);
  let stance = null;
  return {
    ground: null, get down() { return stance?.down || 0; },  // heights around for feet on a slope or stairs, and how far the body goes down for them
    afoot: false,  // on their own feet on the ground: those stay where they are put (feet.js)
    obj, look, person, kit, driver, acts: driver.acts,
    step(dt, speed = 0, move, c, line = '') { if (gone) return; dt = dt > 0 ? Math.min(dt, .25) : 0; driver.think(dt, speed > 0 ? speed : 0, move, c, line, leg); this.pose(dt, c); },
    pose(dt, c) { person.face.set(driver.pose(person, dt)); person.face.look(...driver.eyes(c)); this.stand(dt); person.settle(dt); kit.hold(driver.acts.needs()); kit.update(dt); },
    stand(dt) {
      if (!this.afoot) { if (stance) { stance.reset(); stance.down *= Math.exp(-12 * dt); } return; } if (!(dt > 0)) return; stance ||= createStance(THREE, person.bones, list); obj.updateWorldMatrix(true, false); const e = obj.matrixWorld.elements;
      stance?.step(dt, e[12], e[13], e[14], Math.hypot(e[4], e[5], e[6]), driver.mind.clip.stride > 0, driver.mind.clip.stride > 0 && driver.steady, this.ground);
    },
    dispose() { if (gone) return; gone = true; kit.dispose(); person.dispose(); obj.removeFromParent(); },
  };
}
