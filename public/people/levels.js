// Everybody in the street, from the face in front of you to the crowd at the end of the road: one system for PC and phone.
// Each person has up to five shapes. Which one is drawn follows from its size on the screen, never from the kind of device.
// The far crowd (flock.js) borrows from a cast: one shape there serves many people, who differ in the colours of their clothes.
import { createSwing } from './swing.js';
import { createArt } from './art.js';
import { createBatches, LIVE_BONES } from './batch.js';
import { createWalks } from './crowd.js';
import { createBody } from './pose.js';
import { createFeet } from './feet.js';
import { createMoves } from './faces.js';
import { fadeOf } from './actor.js';
import { DYES } from './parts-layout.js';
import { trouble } from './switch.js';
import { behind, dark, shades, sunward } from './behind.js';
import { createHelper } from './parts-helper.js';

// packs: bytes the worker keeps unpacked, besides bodies and faces.
// near: how many people may use each of the three closer shapes at once. sharp: pixels one metre covers on the screen from
// which on a shape is used (on a 1080 pixel high picture 3, 8 and 40 m away).
const GROUND = 70; // metres: further away the dark under the shoes is less than a pixel or two
export const SHADE = 20; // metres: a point of the sun shadow map is about 14 cm wide (7 cm beside the palaces), so from here on the light shape casts the same shadow with a fifth of the triangles
const SHARP = [280, 105, 21], PATIENCE = 4;
// Who stands behind a building is left out from here on, metres. Nearer people stay ready, since they may step round the corner in a moment.
export const HIDE = 25;
export const TINY = 14;       // below this (60 m, somebody is under 25 pixels tall) the fifth shape: the points of the fourth with a fifth of the triangles
// The stores hold everybody `near` allows at once (tests/people-levels.mjs counts it): one that is short keeps people coarse.
export function needsToolPose(p, available) {
  return !!(p.handTool && p.seen && p.distance < 38 && available > 0 && p.least < 3);
}
export const QUALITY = {
  high: { near: [4, 14, 46], people: 320, flock: 1700, art: { skin: 2048, big: 1024, bigLayers: 28, small: 256, smallLayers: 96 }, stores: { skin: [160e3, 640e3], eyes: [12e3, 44e3], teeth: [18e3, 90e3], lash: [50e3, 160e3], cloth: [250e3, 1200e3], prop: [70e3, 230e3], hair: [520e3, 1300e3], far: [480e3, 2100e3] }, packs: 40e6, upload: 2 },
  phone: { near: [1, 4, 16], people: 160, flock: 540, art: { skin: 1024, big: 512, bigLayers: 18, small: 256, smallLayers: 64 }, stores: { skin: [41e3, 205e3], eyes: [4e3, 15e3], teeth: [6e3, 27e3], lash: [18e3, 53e3], cloth: [80e3, 383e3], prop: [22e3, 66e3], hair: [159e3, 410e3], far: [250e3, 1080e3] }, packs: 12e6, upload: 1 },
  // for a phone whose browser closed the page for its memory: the same people, fewer of them sharp at once
  lite: { near: [1, 2, 6], people: 100, flock: 240, art: { skin: 512, big: 512, bigLayers: 10, small: 128, smallLayers: 64 }, stores: { skin: [26e3, 130e3], eyes: [3e3, 11e3], teeth: [4e3, 19e3], lash: [12e3, 35e3], cloth: [50e3, 240e3], prop: [13e3, 40e3], hair: [100e3, 260e3], far: [170e3, 740e3] }, packs: 8e6, upload: 1 },
};
const NEAR = ['skin', 'eyes', 'lash', 'cloth', 'hair', 'teeth', 'prop'];

// Individuals can occupy any of the reserved seats. The following crowd
// seats are packed anew, including walkers seen only in a shadow.
export function placeRange(texture, reserved, far, shadow, ground) {
  if (texture.image.height !== 1) return;
  let end = reserved;
  for (const list of [far, shadow, ground]) {
    for (let i = 1; i < list.length; i += 3) end = Math.max(end, list[i] + list[i + 1]);
  }
  texture.clearUpdateRanges();
  if (end * 4 < texture.image.width) texture.addUpdateRange(0, end * 16);
}

/** The far shape in a leaning seat: the turn and the lean ([x, y, z, w], before the turn) as one rotation, in the places batch.js reads it from */
export function lean(place, o, yaw, [x, y, z, w]) {
  const c = Math.cos(yaw / 2), s = Math.sin(yaw / 2), k = c * w - s * y < 0 ? -1 : 1;
  place[o + 8] = k * (c * x + s * z) + 4; place[o + 9] = k * (c * y + s * w); place[o + 7] = k * (c * z - s * x);
}

// How far the people of the street are kept from those of the room while both are drawn, m: less than a pixel tall from there, and
// near enough for the joints to stay exact to a fraction of a millimetre
export const AWAY = 4e3;

// The crowd borrows a small cast of shapes. On a busy street there may never be
// a frame with an idle worker. Let one of the two regular requests serve the
// closest missing walker in view, within the 15 m where walkers appear at once.
// The remaining cast is still prepared only in idle time.
export function createCastQueue() {
  const waiting = [];
  let active = false, lastCast = false, nearest = null, best = Infinity;
  function add(s, soon = false) {
    if (s.dead || s.mesh || waiting.includes(s)) return;
    if (soon) waiting.unshift(s); else waiting.push(s);
  }
  function remove(s) {
    if (s === nearest) { nearest = null; best = Infinity; }
    const i = waiting.indexOf(s); if (i >= 0) waiting.splice(i, 1);
  }
  function notice(s, d2, clock) {
    if (d2 > 15 * 15 || d2 >= best || s.asking >= 0 || s.failed > clock || s.mesh || s.dead) return;
    nearest = s; best = d2;
  }
  function start(clock, busy, other, fetch) {
    const near = nearest;
    nearest = null; best = Infinity;
    if (busy >= 2) return false;
    // When both kinds of requests keep coming, give individual bodies
    // the next free turn even if a shared shape took less than a frame.
    if (other && lastCast) { lastCast = false; return false; }
    if (active || !waiting.length) return false;
    const s = near || (!busy && !other && waiting.find(w => w.failed <= clock));
    if (!s || s.dead || s.mesh || s.asking >= 0) return false;
    remove(s); active = lastCast = true;
    // fetchShape records the retry time on failure. An uncast shape stays gone.
    void fetch(s, 3).finally(() => { active = false; add(s); });
    return true;
  }
  return { add, remove, notice, start };
}

// A doorway can reveal a roomful of individual people at once. After
// the usual choice (including the shared street cast), use the spare
// worker slot for their first bodies. Start at most two extra requests
// per frame, even when the helper has every garment in memory.
export function createGuestQueue(canStart, fetch) {
  const waiting = [];
  let at = 0, left = 0, now = 0, active = false;
  function begin(clock) { waiting.length = at = 0; now = clock; left = 2; }
  function start() {
    if (active || !left || at === waiting.length || !canStart()) return;
    while (at < waiting.length) {
      const p = waiting[at++], s = p.shape;
      if (p.dead || !p.visible || !p.seen || s.mesh || s.dead || s.asking >= 0 || s.failed > now) continue;
      left--; active = true;
      // fetchShape handles failures and records the retry time.
      void fetch(s, 3).then(() => { active = false; start(); });
      break;
    }
  }
  return { begin, add(p) { waiting.push(p); }, start };
}

// While a shop door is opening, use one free worker for the first shape
// of an actual guest. Never wait at the door for this work. During play
// the usual visible-people queue takes over, with its own frame budget.
export function createDoorQueue(spare, fetch) {
  let take = null, working = false;
  function resume() {
    if (!take || working || !spare()) return;
    for (;;) {
      const p = take();
      if (!p) { take = null; return; }
      const s = p.shape;
      if (p.dead || !p.roomGuest || s.dead || s.mesh || s.asking >= 0 || s.failed) continue;
      working = true;
      // fetchShape records any failure. A new visit can replace this one
      // before the answer comes back, even if it is to the same address.
      void fetch(s, 3).then(() => { working = false; resume(); });
      return;
    }
  }
  return { resume, open(next) { take = next; resume(); } };
}

export async function createLevels({ THREE, renderer, camera, base, motion, bank, quality = 'high', people, pictures, deadline, worker = () => new Worker(new URL('./parts-worker.js', import.meta.url), { type: 'module' }), shadowRange = 110, far = 420 }) {
  const Q = typeof quality === 'string' ? QUALITY[quality] : quality, live = Q.near[0] + Q.near[1] + Q.near[2], art = createArt({ THREE, renderer, base, sizes: Q.art, pictures });
  // The face packs and pictures need no rig. Start them alongside the
  // worker so a retry need not wait for a second round of downloads.
  let B, helper, rigs, walks;
  try {
    B = createBatches({ THREE, renderer, live, people: Q.people + Q.flock, sizes: Q.stores, art, lost: () => walks && refill() });
    helper = createHelper({ worker, start: { base: new URL(base, document.baseURI).href, motion: new URL(motion, document.baseURI).href, room: Q.packs }, failed: e => trouble('worker', e) });
    const ready = Promise.all([helper.start(), people.pack('faces'), people.pack('body-f'), art.ready]);
    const [loaded, faces, body] = await (deadline ? Promise.race([ready, deadline]) : ready);
    rigs = loaded;
    walks = createWalks({ THREE, bank, rigs, ...(renderer.writeLayer && { first: 4096 }) /* WebGPU keeps the table it was given */ });
    B.bake.value = walks.texture; B.setRigs(rigs, bank.bones);
    B.look.uMoves.value = createMoves(THREE, faces, body).face(body, body.a.position, { seed: 0 }).uniforms.uMoves.value;
  } catch (e) {
    // No stage will own these listeners or buffers after a failed start.
    helper?.dispose(); art.dispose(); walks?.texture.dispose(); B?.dispose();
    throw e;
  }
  const group = B.group, all = new Map();

  const rows = Array.from({ length: live }, (_, i) => live - 1 - i), seats = Array.from({ length: Q.people }, (_, i) => Q.people - 1 - i), jointData = B.joints.image.data, place = B.place.image.data;
  const frustum = new THREE.Frustum(), vp = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.25), order = [], origin = group.position, count = { live: 0, far: 0, shown: [0, 0, 0, 0], triangles: 0 }; let frame = 0;
  let busy = 0, clock = 0, street = null; const shapes = new Set(), cast = createCastQueue(), flocks = new Set();
  const guests = createGuestQueue(() => busy < 2 && !globalThis.document?.hidden, fetchShape);
  const door = createDoorQueue(() => busy < 2, fetchShape);

  // What is drawn of a person: up to five shapes. Usually one person's own; a member of the cast lends theirs to many.
  class Shape {
    constructor(look) { Object.assign(this, { look, info: null, mesh: null, near: [null, null, null], sat: ['', '', ''], folded: null, foldedFor: '', unused: [0, 0, 0], asking: -1, failed: 0, full: -1, dead: false }); shapes.add(this); }
    get ready() { return !!this.mesh; }
    drop(l) { const r = this.near[l]; if (!r) return; for (const k in r) B.stores[k].drop(r[k]); this.near[l] = null; }
    unfold() { if (this.folded) B.stores.far.drop(this.folded); this.folded = null; this.foldedFor = ''; }
    gone() { for (let l = 0; l < 3; l++) this.drop(l); this.unfold(); if (this.mesh) B.stores.far.drop(this.mesh); this.mesh = null; this.dead = true; shapes.delete(this); }
  }

  class Person {
    constructor(id, look, seat, shape, dye) {
      Object.assign(this, { shape: shape || new Shape(look), lent: !!shape, dye, mine: null, id, look, seat, size: look.scale || 1, position: new THREE.Vector3(), yaw: 0, clip: 'stand', phase: 0, visible: true, falls: false /* about to lie on the ground: the clothes for that are asked for while they fall */, onPose: null, grounded: false, footing: null, feet: undefined, shown: false, late: 0, hold: -1, least: 0, level: -1, want: 3, distance: 0, seen: false, body: null, row: -1, fade: 0, lastClip: '', lastPhase: 0, own: null, pose: '', foldClip: '', wears: [[], []] });
      for (let i = 0; i < 4; i++) place[seat * 16 + 12 + i] = i < 3 ? dye?.packed[i] || 0 : 1;
      this.face = { set: m => this.mood(m), look: (x = 0, y = 0) => { const l = this.info?.slots[0].uLife; if (l) { l[0] = Math.max(-.35, Math.min(.35, x)); l[1] = Math.max(-.2, Math.min(.2, y)); this.tell(0); } }, lively: k => { const l = this.info?.slots[0].uLife; if (l) { l[3] = k; this.tell(0); } } };
    }
    get mesh() { return this.shape.mesh; } get near() { return this.shape.near; }
    // settings of a borrowed shape are copied, because the colours and the mood are this person's own
    get info() { const s = this.shape.info; if (!this.lent || !s) return s; return this.mine ||= { ...s, slots: s.slots.map(u => { const c = structuredClone(u), k = this.dye?.[DYES[u.dye - 1]]; if (k) c.uTint = c.uTint.map((x, i) => x * k[i]); return c; }) }; }
    get ready() { return !!this.mesh; } get bones() { return this.body?.bones || null; } get hands() { return this.body?.hands || null; } get leg() { return this.info?.leg || .8; } get bodyY() { return this.info?.bodyY || .95; }
    mood(m) { const s = this.info?.slots[0]; if (!s) { this.look = { ...this.look, mood: { ...this.look.mood, ...m } }; return; } for (const k in m) { const i = ['smile', 'open', 'round', 'frown', 'sad', 'brows', 'blink', 'talk'].indexOf(k); if (i >= 0) (i < 4 ? s.uMood : s.uMood2)[i & 3] = m[k]; } this.tell(0); }
    joint(name, m) { return this.row >= 0 && this.body.joint(name, m); }           // relative to levels.group; null while the person is far
    tell(slot) { if (this.row < 0) return; const u = this.info.slots[slot]; B.set(this.row, slot, u, slot ? B.layouts[u.kind] : B.layouts.face); }

    frame() { return this.body ||= createBody(THREE, bank, this.info, rigs[this.info.rig], this.info.scale); }
    // settings and clothes for a person who gets a joint row of their own
    enter(row) {
      this.row = row; this.body ||= this.of ? this.of.frame() : this.frame(); this.lastClip = ''; this.feet?.reset();
      this.info.slots.forEach((u, i) => { if (i) this.dress(u, i, false); this.tell(i); });
    }
    dress(u, i, sharp) {
      if (u.kind === 'skin') { u.at_skin = u.map === 'skin-m' ? 1 : 0; u.at_old = u.uOld === 'skin-m-old' ? 1 : 0; art.skinLayer(u.map); if (u.uOld !== u.map) art.oldLayer(u.uOld); return; }
      if (u.kind !== 'cloth') return; const piece = u.map.replace(/-c$/, ''), k = sharp ? 1 : 0, list = this.wears[k]; if (!sharp) { u.at_big = -1; u.at_weave = art.weaveLayer(u.uDet).layer; } if (list[i]) return;
      const again = () => { if (this.row >= 0 && list[i] === e) { if (sharp) u.at_big = e.layer; this.tell(i); } }, e = (sharp ? art.bigShelf : art.smallShelf).take(piece, again); if (!e) return; list[i] = e; e.piece = piece;
      if (sharp) u.at_big = e.ready ? e.layer : -1; else u.at_small = e.layer;
    }
    sharpen(on) { if (!this.info || this.row < 0) return; if (on) this.info.slots.forEach((u, i) => { if (u.kind === 'cloth' && !this.wears[1][i]) { this.dress(u, i, true); this.tell(i); } }); else this.undress(1); }
    undress(k) { this.wears[k].forEach((e, i) => { if (!e) return; (k ? art.bigShelf : art.smallShelf).give(e.piece); if (k) { this.info.slots[i].at_big = -1; this.tell(i); } }); this.wears[k] = []; }
    // The lines of an older face are a picture of their own (uOld). Until it has arrived the shader mixed in an empty one: the face
    // of anybody over about forty went dark brown beside pale hands for the first seconds near them, at night like a face in shadow.
    get dressed() { return this.info.slots.every(u => u.kind !== 'skin' || art.skinLayer(u.map).ready && (u.uOld === u.map || art.oldLayer(u.uOld).ready)) && this.wears[0].every(e => !e || e.ready); }
    leave() { if (this.row < 0) return; this.undress(1); this.undress(0); rows.push(this.row); this.row = -1; }
    gone() { this.leave(); if (!this.lent) this.shape.gone(); seats.push(this.seat); this.dead = true; }
    // the far one. Only people with their own shape ever sit down.
    get far() { const s = this.shape; return this.pose && s.foldedFor === this.pose ? s.folded : s.mesh; }
    get unfolded() { return !!this.mesh && !!this.pose && this.shape.foldedFor !== this.pose && (this.seen ? this.want === 3 || this.distance < shadowRange : false); }
    lacks(l) { return !this.near[l] || this.shape.sat[l] !== this.pose; }
  }

  // A shape that arrived is put into the stores. Shapes nobody has looked at for a while make room first, then the store grows,
  // and when it is as large as it may be, every shape out of sight goes.
  const LONG = 20; // seconds
  function fit(s, k, a) { const to = B.stores[k]; let r = to.put(a, false); while (!r && spare(s, LONG)) r = to.put(a, false); r ||= to.put(a); while (!r && spare(s)) r = to.put(a); return r; }
  function keep(s, l, kinds, pose) {
    s.drop(l); s.sat[l] = pose;
    const r = {}; for (const k in kinds) { const a = fit(s, k, kinds[k]); if (!a) { for (const q in r) B.stores[q].drop(r[q]); return false; } r[k] = a; } s.near[l] = r; return true;
  }
  function spare(but, idle = 0) { let best = null, at = -1, worst = Infinity; for (const s of shapes) for (let l = 0; l < 3; l++) if (s.near[l] && s !== but && s.unused[l] < clock - idle && s.unused[l] < worst) { best = s; at = l; worst = s.unused[l]; } if (!best) return false; best.drop(at); return true; }
  // far shapes: when there is no room, folded clothes of people out of sight go first
  function keepFar(mesh) { let r = B.stores.far.put(mesh); if (!r) for (const p of all.values()) if (p.shape.folded && !p.seen) { p.shape.unfold(); if ((r = B.stores.far.put(mesh))) break; } return r; }
  // The graphics context was lost and came back: every shape is built again, the closest people first. What is known about a person stays.
  function refill() { guests.begin(clock); walks.whole(); for (const s of shapes) { const had = s.mesh; Object.assign(s, { mesh: null, near: [null, null, null], sat: ['', '', ''], folded: null, foldedFor: '', failed: 0, full: -1 }); if (had && s.lend) cast.add(s); } }
  async function fetchShape(s, l, wanted = '') {
    busy++; s.asking = l; const pose = l < 3 || s.mesh ? wanted : '';
    try {
      const o = await helper.ask({ look: s.look, level: l, pose }); if (s.dead) return;
      if (l === 3 && s.mesh) { s.unfold(); if ((s.folded = keepFar(o.mesh))) s.foldedFor = pose; else s.failed = clock + 10; } else if (l === 3) { const { mesh, ...info } = o, r = keepFar(mesh); if (!r) throw new Error('people: the far store is full'); s.info ||= info; s.mesh = r; } else if (!keep(s, l, o.kinds, pose)) { s.failed = clock + 2; s.full = B.room(); }
    } catch (e) { s.failed = clock + 5 * 2 ** Math.min(6, s.tries = (s.tries || 0) + 1); if (/store is full/.test(e.message)) console.warn('people', e); else trouble(s.look.id || 'shape', e); } finally { busy--; s.asking = -1; door.resume(); }
  }

  // hair swings where it can be seen; further away it settles
  function sway(p, l, dt) {
    const o = (p.row * LIVE_BONES + LIVE_BONES - 1) * 12; if (l > 1) { p.swing?.stop(); jointData.fill(0, o, o + 4); return; }
    const h = p.body.head(), s = (p.swing ||= createSwing(p.seat)).step(dt, h[0] + origin.x, h[1] + origin.z, h[2]); for (let i = 0; i < 4; i++) jointData[o + i] = s[i];
  }

  // The pose of one frame, once: somebody seen in a mirror as well (mirror.js) is drawn a second time from the same joints.
  function stance(p, l, dt) {
    if (p.posed === frame) return; p.posed = frame; const q = p.position, x = q.x - origin.x, y = q.y - origin.y, z = q.z - origin.z - (p.outside ? AWAY : 0);
    const c = bank.clips.get(p.clip) || bank.clips.get('stand');
    if (c.name !== p.lastClip) {
      // A brief pause or interjection can reverse an unfinished blend.
      // Keep both weights continuous, just as the solo driver does.
      const back = p.lastClip && c === p.fromClip && p.fade < 1;
      p.fromClip = p.lastClip ? bank.clips.get(p.lastClip) : null;
      p.fromPhase = p.lastPhase;
      p.fade = back ? 1 - p.fade : p.fromClip ? 0 : 1;
      p.lastClip = c.name;
    }
    p.fade = Math.min(1, p.fade + dt / fadeOf(p.fromClip, c)); p.lastPhase = p.phase;
    p.body.play(c, p.phase, p.fromClip, p.fromPhase, p.fade * p.fade * (3 - 2 * p.fade)); if (l === 0) p.body.hands.live(clock); p.onPose?.(p.body.bones, p); const pose = p.body.settle() || (p.falls && p.info.lies ? 'lie' : ''); if (!p.lent) p.pose = pose; const joints = p.body.world(x, y, z, p.yaw, p.size); if (p.grounded) (p.feet ??= createFeet(p.info.bones))?.step(joints, dt, x, y, z, origin.x, origin.z, p.size, c.stride > 0, c.stride > 0 && p.fade >= 1, p.footing, origin.y); else p.feet?.reset();
  }

  const levels = {
    group, rigs, stats: () => ({ people: all.size, ...count, rows: walks.used, art: Math.round(art.bytes() / 1048576) }), clock: B.clock, people: all, art, batches: B,
    cast(look, soon = false) { const s = new Shape(look); s.lend = true; cast.add(s, soon); return s; },
    uncast(s) { cast.remove(s); s.gone(); },
    approaching(s, d2) { cast.notice(s, d2, clock); },
    flocks, firstFree: Q.people, room: Q.flock, live, tiny: TINY, sharp: SHARP[2], walks, place, seats,
    // shape: one of the cast. dye: { top, bottom, shoes: factors on the cloth's linear colour, packed: the same for the far shape }
    add(look, id = Symbol('person'), { shape, dye } = {}) { if (all.has(id)) return all.get(id); if (!seats.length) return null; const p = new Person(id, look, seats.pop(), shape, dye); all.set(id, p); return p; },
    remove(id) { const p = all.get(id); if (!p) return; p.gone(); all.delete(id); },
    // k below 1: somebody seen from high above thins out. The closer shapes cannot do that, so it is always the far one.
    fade(p, k) { place[p.seat * 16 + 15] = k; p.hold = k < 1 ? 3 : -1; },
    // builds the shape of somebody before they are seen
    arriving: door.open,
    prepare: p => (p.mesh || p.shape.asking >= 0 ? null : fetchShape(p.shape, 3)),
    get pending() { let n = busy + art.waiting; for (const p of all.values()) n += p.visible && p.seen && (!p.ready || p.level !== p.want || (p.want < 3 ? p.lacks(p.want) : p.unfolded)) ? 1 : 0; return n; },
    // Call once a frame, before drawing. height: of the picture in real pixels.
    update(dt, height = renderer.domElement.height) {
      clock += dt; B.clock.value += dt; art.work(Q.upload); walks.work(); camera.updateMatrixWorld(); const out = globalThis.__game?.scene?.userData?.outlook; out?.toRoom(); const eye = camera.getWorldPosition(ball.center.clone()), focal = height / 2 * camera.projectionMatrix.elements[5];
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); origin.set(Math.round(eye.x / 16) * 16, Math.round(eye.y / 16) * 16, Math.round(eye.z / 16) * 16); group.updateMatrixWorld();
      // In a shop with windows the people of the street are in the same lists as those in the room, seen from the street and kept `away` from the room (interact/street-live.js).
      const away = out ? AWAY : 0, eye2 = out ? eye.clone() : eye, view2 = out ? street ||= new THREE.Frustum() : frustum; if (out) { out.toStreet(); camera.getWorldPosition(eye2); view2.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
      order.length = 0; frame++; sunward();
      for (const p of all.values()) {
        p.follow?.();
        const q = p.position, e = p.outside ? eye2 : eye;
        p.distance = Math.max(.3, Math.hypot(q.x - e.x, q.y + 1.2 - e.y, q.z - e.z));
        ball.center.set(q.x, q.y + .9, q.z);
        p.seen = p.visible && p.distance < far && (p.outside ? view2 : frustum).intersectsSphere(ball)
          && !(p.distance > HIDE && !p.outside && behind(q.x, q.y, q.z, 1, e.x, e.z));
        p.rank = p.distance + (p.seen ? 0 : 1e3);
        if (p.visible && p.distance < far) order.push(p);
        else { p.want = 3; p.leave(); }
      }
      order.sort((a, b) => a.rank - b.rank);

      // who may be how detailed: by size on the screen, a little stubborn so nobody flickers between two shapes
      guests.begin(clock);
      const left = [...Q.near]; let needed = 0;
      for (const p of order) {
        if (p.roomGuest && p.seen && !p.mesh) guests.add(p);
        const sharp = focal / p.distance;
        let l = p.seen ? 0 : 3;
        while (l < 3 && (sharp * (p.want <= l ? 1.1 : 1) < SHARP[l] || left[l] < 1 || l < p.least)) l++;
        // The baked walk has no hand targets. Keep the coarsest live
        // skeleton for shovel operators, within the normal row budget.
        if (l === 3 && needsToolPose(p, left[2])) l = 2;
        if (p.hold >= 0) l = p.hold;
        if (l < 3) { left[l]--; if (p.row < 0 && p.info) needed++; }
        if (p.want !== l) p.full = -1;
        p.want = l;
      }
      // A turn of the camera may replace the entire front row at once.
      // Return enough rows even when their old owners are behind us.
      const reserve = Math.max(4, needed);
      for (const p of order) if (p.want === 3 && p.row >= 0 && (p.seen || rows.length < reserve)) p.leave();
      for (const p of order) if (p.want < 3 && p.row < 0 && p.info && rows.length) p.enter(rows.pop());

      // what to build next: people without any shape first, except that nobody within a few metres waits for those behind them; then the closest whose shape is too plain
      // somebody who falls, in clothes that have to come to rest on their legs, comes before all of them: it takes them less than a second. The same once they get up again
      if (busy < 3) for (const p of order) { const s = p.shape; if ((p.falls && p.pose || s.sat[p.want] === 'lie') && p.mesh && p.want < 3 && p.lacks(p.want) && s.asking < 0 && s.failed <= clock && s.full !== B.room()) { void fetchShape(s, p.want, p.pose); break; } }
      let next = null, l = -1, pose = '';
      if (busy < 2) {
        let later = null, close = false;
        for (const p of order) { const s = p.shape; if (s.asking >= 0 || s.failed > clock) continue; if (!p.mesh) { if (!close) { next = s; l = 3; pose = ''; } break; } if (!next && p.want < 3 && p.lacks(p.want) && s.full !== B.room()) { next = s; close = p.want < 2; pose = p.pose; l = p.want === 0 && !p.near[1] && !p.near[2] ? 2 : p.want; } if (!next && p.level > p.want && p.level < 3 && p.near[p.level] && p.lacks(p.level)) { next = s; pose = p.pose; l = p.level; } if (!later && p.unfolded) later = p; }
        if (!next && later) { next = later.shape; pose = later.pose; l = 3; }
      }
      if (!cast.start(clock, busy, !!next, fetchShape) && next) void fetchShape(next, l, pose);
      guests.start();

      // moving and placing
      const lists = NEAR.map(() => []), farList = [], shadow = [], under = []; let near1 = 0; count.live = count.far = count.triangles = 0; count.shown.fill(0);
      for (const p of order) {
        if (!p.mesh) { p.level = -1; continue; } const q = p.position, o = p.seat * 16, x = q.x - origin.x, y = q.y - origin.y, z = q.z - origin.z - (p.outside ? away : 0); let l = 3;
        if (p.row >= 0 && p.want < 3 && p.dressed) { l = p.want; if (!p.near[l]) l = p.near[l + 1] && l + 1 < 3 ? l + 1 : p.near[l - 1] ? l - 1 : p.near[2] ? 2 : p.near[1] ? 1 : 3; }
        // within a few metres the far shape is a mask with holes: whoever comes into view that close waits a moment for a better one. Somebody already in view never vanishes.
        const early = l === 3 && p.want < 2 && !p.shown && (p.late += dt) < PATIENCE; p.shown = p.seen && !early; if (!p.seen) p.late = 0;
        p.sharpen(p.want < 2); if (early) { p.level = -1; p.own = false; p.foldClip = ''; continue; } if (!p.seen && (p.distance >= shadowRange || !p.outside && !shades(frustum, q.x, q.y, q.z, eye.x, eye.z))) { p.level = -1; if (p.own) { p.own = false; p.foldClip = ''; } continue; } // neither they nor their shadow show
        const own = p.row >= 0 && p.seen && (l < 3 || p.onPose); p.wasOwn = p.own; p.own = own;
        if (own) {
          const m = p.of || p; count.live++; place[o + 3] = p.row + 1;
          // Somebody who is stepped now and then (calm) keeps the joints written last, until the next step or until they are asked for from elsewhere
          const at = p.row * LIVE_BONES * 12, kept = p.calm?.() && p.keptRow === p.row && p.keptBody === p.body && p.keptLevel === l && p.keptX === q.x && p.keptY === q.y && p.keptZ === q.z && p.keptYaw === p.yaw && p.keptEast === origin.x && p.keptUp === origin.y && p.keptSouth === origin.z && p.fade >= 1;
          if (kept) p.waited += dt;
          else { stance(m, l, dt + (p.waited || 0)); m.body.write(jointData, at); if (p.of) p.turn(jointData, at, origin); sway(p, l, dt); B.poses?.mark(p.row); p.waited = 0; if (p.calm) { p.keptEast = origin.x; p.keptUp = origin.y; p.keptSouth = origin.z; p.keptRow = p.row; p.keptBody = p.body; p.keptLevel = l; p.keptX = q.x; p.keptY = q.y; p.keptZ = q.z; p.keptYaw = p.yaw; } }
        } else {
          p.onFar?.();
          if (!p.lent && (p.foldClip !== p.clip || p.wasOwn)) { p.foldClip = p.clip; p.pose = walks.fold(p.info, p.clip); }
          walks.at(p.info.rig, p.farClip || p.clip, p.phase, place, o, p.info.knees); place[o + 3] = 0;
        }
        place[o + 4] = x; place[o + 5] = y - (p.footing?.drop || 0); place[o + 6] = z; place[o + 8] = Math.cos(p.yaw); place[o + 9] = Math.sin(p.yaw); place[o + 10] = p.info.scale * p.size; place[o + 11] = p.info.rig; if (p.tip && !own) lean(place, o, p.yaw, p.tip); // in a leaning seat
        const small = l === 3 && focal / p.distance < levels.tiny && p.far.soft || p.far; if (p.distance < shadowRange && !p.of && dark(p.distance, eye.y - q.y, focal)) shadow.push(p.distance > SHADE && p.far.soft || small, p.seat); p.level = p.seen ? l : -1; if (!p.seen) continue; count.shown[l]++; if (p.distance < GROUND && !p.tip) under.push(B.square, p.seat);
        if (l === 3) { farList.push(small, p.seat); count.triangles += (small.solid || small.ni) / 3; count.far++; } else { p.shape.unused[l] = clock; const r = p.near[l]; NEAR.forEach((k, i) => { if (r[k]) { lists[i].push(r[k], p.row); count.triangles += r[k].ni / 3; } }); if (l < 2) near1 = lists[4].length; }
      }
      const farMany = [], shadowMany = [], underMany = []; if (flocks.size) { const c = { clock, dt, eye: eye2, focal, tiny: levels.tiny, frustum: view2, out, origin: out ? { x: origin.x, y: origin.y, z: origin.z + away } : origin, shadowRange, ground: GROUND, square: B.square, farMany, shadowMany, underMany, count }; for (const f of flocks) f.draw(c); }
      placeRange(B.place, Q.people, farMany, shadowMany, underMany);
      NEAR.forEach((k, i) => B.stores[k].show(lists[i])); const h = lists[4], soft = []; for (let i = near1 - 2; i >= 0; i -= 2) { soft.push(h[i].soft || h[i], h[i + 1]); if (!h[i].soft) count.triangles += h[i].ni / 3; } B.stores.soft.show(soft);
      B.stores.ground.show(under, undefined, underMany); B.lists.far = farList; B.lists.shadow = shadow; B.lists.farMany = farMany; B.lists.shadowMany = shadowMany; B.place.needsUpdate = true;
      if (!B.poses) B.joints.needsUpdate = true;
    },
    dispose() { door.open(null); guests.begin(clock); helper.dispose(); art.dispose(); walks.texture.dispose(); B.dispose(); all.clear(); },
  };
  return levels;
}
