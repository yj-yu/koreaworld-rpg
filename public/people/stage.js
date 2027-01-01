// One set of people for the whole game: citizens (street.js), and everybody the game makes one by one through
// avatar.makeDouble(): police, riders, workers, friends in together mode, portraits. They share the crowd of levels.js.
import { loadMotion, addMotion, makePose, samplePose } from '../avatar/motion-clips.js';
import { plainView } from '../lib/plain-view.js';
import { createPeople } from './people.js';
import { createShelf, createStore } from './pack.js';
import { createPictures } from './pictures.js';
import { AWAY, createLevels } from './levels.js';
import { createProps } from './props.js';
import { city } from './materials.js';
import { createHeld } from './held.js';
import { createFarThings } from './far-things.js';
import { createDogs } from './dogs.js';
import { lookFrom, monthTemp } from './wardrobe.js';
import { createDriver, createSolo, skeletonView } from './actor.js';
import { reason, onGiveUp, giveUp, lacking, lite, starting, createShaderCheck } from './switch.js';

const DOGS = new URL('../avatar-assets/dogs.bin', import.meta.url).href;
const PACKS = new URL('../people-packs/', import.meta.url).href, MOTION = new URL('../avatar-assets/motion.bin', import.meta.url).href, MORE = new URL('../avatar-assets/motion-more.bin', import.meta.url).href;
const RUSH = 20000; // ms after the first person: until then pictures start in their small version, so the world loads first
const CITY = [.2, .18, .145]; // see materials.js; in the units of the game's own lights. More on low quality, which has no light map of the street
let shared = null;
export const getStage = () => (shared ||= start().catch(e => { shared = null; giveUp('start', e, !!e.lacks); throw e; }));
let running = null;
/** The people that are up and running now, or null: for whoever cannot wait for them */
export const stageNow = () => running;

const PATIENCE = 6e4; // ms until a first load that has not ended counts as failed; nobody stands in the street until then
async function start() {
  if (reason()) throw new Error(reason()); const G = globalThis.__game, missing = G?.renderer ? lacking(G.renderer) : 'a running game'; if (missing) throw Object.assign(new Error('this device lacks ' + missing), { lacks: true });
  starting(); let timer;
  // The same deadline covers motion, the worker and its pictures. A
  // timeout must also release a worker that never sends a first reply.
  const deadline = new Promise((_, no) => { timer = setTimeout(() => no(new Error('too slow')), PATIENCE); });
  const opened = open(deadline);
  try {
    const stage = await Promise.race([opened, deadline]);
    if (reason()) throw new Error(reason()); const off = onGiveUp(() => { off(); shared = running = null; stage.close(); }); return running = stage;
  } catch (e) { opened.then(s => s.close(), () => {}); throw e; } finally { clearTimeout(timer); }
}

/** Is this body among the people that are drawn now: shown itself, and below one of the roots they stand in */
export function within(o, ...roots) { for (; o; o = o.parent) { if (!o.visible) return false; if (roots.includes(o)) return true; } return false; }

// 's' summer, 'm' spring and autumn, 'w' winter: by the live temperature, else by the month
export function season() { const t = globalThis.__game?.weather?.liveData?.tempC, m = new Date(Date.now() + 324e5).getUTCMonth() + 1; return Number.isFinite(t) ? (t < 9 ? 'w' : t > 23 ? 's' : 'm') : m === 12 || m < 3 ? 'w' : m > 5 && m < 10 ? 's' : 'm'; }

// what people dress for: the season, the degrees outside and whether rain or snow falls
// Without live weather spring and autumn get the usual temperature of the month (wardrobe.js monthTemp), so March is dressed for
// 6 degrees and May for 18: socks and tights in the one, bare ankles in the other. Winter and summer keep their one usual day.
export function air() { const w = globalThis.__game?.weather, t = w?.liveData?.tempC, s = season(); return { season: s, temp: Number.isFinite(t) ? t : s === 'm' ? monthTemp(new Date(Date.now() + 324e5).getUTCMonth() + 1) : undefined, wet: /rain|snow/.test(w?.mode || '') }; }

async function open(deadline) {
  const { THREE, renderer, camera, scene } = globalThis.__game, bank = await Promise.race([loadMotion(MOTION), deadline]), shelf = createShelf(PACKS), later = new Promise(ok => setTimeout(ok, RUSH)), pictures = createPictures({ THREE, renderer, base: PACKS, shelf, later, phone: lite() || plainView() || !!globalThis.__game.mobile?.enabled }), people = createPeople({ THREE, base: PACKS, pictures, pack: createStore(PACKS, undefined, { shelf, room: 40e6, idle: 15e3, open: pictures.open }) }), props = createProps({ THREE });
  const levels = await createLevels({ THREE, renderer, camera, deadline, base: PACKS, motion: globalThis.__koopKeyed?.(MOTION) ?? MOTION, bank, people, pictures, quality: lite() ? 'lite' : plainView() || globalThis.__game?.mobile?.enabled ? 'phone' : 'high' })
    .catch(e => { pictures.dispose(); throw e; });
  const extras = new Set(), shaders = createShaderCheck(renderer); let before = performance.now(), closed = false;
  // long recordings of standing, talking and sitting. The world comes first, and without them everybody moves as before.
  if (!lite()) void later.then(() => closed || loadMotion(MORE).then(m => addMotion(bank, m))).catch(e => console.warn('[people] long recordings', e.message));
  const held = createHeld({ THREE, props, renderer, group: levels.group, people: 224 + (levels.room >> 1) }), dogs = createDogs({ THREE, renderer, group: levels.group, camera, url: DOGS }), far = createFarThings({ THREE, bank, props, held, levels }); scene.add(levels.group);
  // Skin and cloth live from the light that comes back off walls and ceiling. A room without a picture of itself (shops, stations)
  // gets a plain one here, for people only: bright above, warm in the middle, dark below, weaker where the room's own fill is strong.
  // A room with one (homes) holds only the first bounce of its lamps, which leaves faces dark under a ceiling light, so people get more of it.
  const BOUNCES = 2.2; let bounce = null, inRoom = null, sky = null; const plain = new Map();
  function weak(room) { if (!room || room.environment) return 0; let hemi = 0; room.traverse(o => { if (o.isHemisphereLight || o.isAmbientLight) hemi += o.intensity; }); return Math.max(0, 1 - hemi / 3.2); }
  // Baking the plain picture takes one small shader, and the driver builds it after all it has been asked for before: 1 to 3 s in which the
  // page stood still. light() asks for it and bakes once it is there. Everything else the baking needs is in use for the sky already.
  let light = null, lit = false;
  async function bakeLater() {
    if (!renderer.isWebGLRenderer || !renderer.compile || !renderer.info?.programs || bounce) return;
    const before = new Set(renderer.info.programs), old = renderer.getRenderTarget(), target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, colorSpace: 'srgb-linear', depthBuffer: false }), pm = new THREE.PMREMGenerator(renderer);
    try {
      renderer.setRenderTarget(target); try { pm.compileEquirectangularShader(); } finally { renderer.setRenderTarget(old); }
      const fresh = renderer.info.programs.filter(p => !before.has(p) && p.isReady);
      for (const end = performance.now() + 6e4; !closed && !bounce && performance.now() < end && fresh.some(p => !p.isReady());) await new Promise(ok => setTimeout(ok, 60));
      if (!closed) plainPicture();
    } finally { target.dispose(); pm.dispose(); }
  }
  function plainPicture() {
    if (!bounce) { const w = 16, h = 8, d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (y + .5) / h, c = v > .75 ? [1.5, 1.42, 1.3] : v > .4 ? [.95, .88, .80] : [.42, .36, .31], o = (y * w + x) * 4; d.set(c.map(x => x * 160), o); d[o + 3] = 255; }
      const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat), pm = new THREE.PMREMGenerator(renderer); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; bounce = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose(); }
    return bounce;
  }
  function fill(room) {
    const own = room?.environment || null; if (inRoom === room && sky === own) return; inRoom = room; sky = own; const k = weak(room); if (k) plainPicture();
    levels.group.traverse(o => { const m = o.material; if (!m?.isMeshStandardMaterial) return; if (!plain.has(m)) plain.set(m, m.envMapIntensity); m.envMap = k ? bounce : own; m.envMapIntensity = plain.get(m) * (k ? k * 2.5 : own ? room.environmentIntensity * BOUNCES : 1); m.needsUpdate = true; });
  }
  // The same people in the street before the windows of the room: the plain picture stands for the sky there.
  const outlook = { group: levels.group, away: AWAY, lit(out) { if (!inRoom || inRoom.environment) return; for (const [m, i] of plain) { if (out) { kept.set(m, m.envMapIntensity); m.envMapIntensity = i * scene.environmentIntensity; } else m.envMapIntensity = kept.get(m) ?? m.envMapIntensity; } } }, kept = new Map();
  // The plain picture lives on the graphics card only: make it again after a lost context.
  const again = () => { const room = inRoom; bounce?.dispose(); bounce = null; if (room) { inRoom = null; fill(room); } }; renderer.domElement?.addEventListener?.('webglcontextrestored', again);
  // Height of the hips in a clip, for people who sit on something the far shape knows nothing about: `away` { clip, hips } of a double.
  const pose = makePose(bank), hipsIn = (name, body) => body.bodyY + samplePose(bank.clips.get(name), 0, pose).root[1] * body.leg;
  const stage = {
    close() { if (closed) return; closed = true; renderer.domElement?.removeEventListener?.('webglcontextrestored', again); extras.clear(); levels.group.removeFromParent(); held.dispose(); dogs.dispose?.(); far.dispose?.(); levels.dispose(); pictures.dispose(); bounce?.dispose(); },
    THREE, bank, people, props, levels, held, dogs, far,
    // The crowd is drawn in one place at a time: the street, or the room the player is in.
    room(parent, layer) { if (closed) return; if (levels.group.parent !== parent) parent.add(levels.group); fill(parent === scene ? null : parent); if (layer != null && stage.layer !== layer) { stage.layer = layer; levels.group.traverse(o => o.layers.enable(layer)); } },
    // The meshes people are drawn with, each given to job(mesh) in the light it will have in `room`: a room orders their shaders before anybody
    // stands in it. Dogs and things in hands only where they can be seen now.
    /** Until this is done a room without a picture of itself has to wait for it, see plainPicture() */
    light: () => light ||= bakeLater().catch(e => console.warn('[people] light', e)).finally(() => { lit = true; }), get lightReady() { return lit || !!bounce; },
    *lit(room, job) {
      const parts = [], env = weak(room) ? plainPicture() : room.environment || null; levels.group.traverse(o => { if (o.material && (o.visible || o.name.startsWith('people-'))) parts.push(o); });
      for (const o of parts) { if (closed) return; const m = o.material, was = m.envMap; if (m.isMeshStandardMaterial) m.envMap = env; try { job(o); } finally { if (m.isMeshStandardMaterial) m.envMap = was; } yield o; }
    },
    beside: null, // another root whose people are drawn with them: other players in a station (metro/metro-walk.js)
    // once a frame, after everybody has moved
    finish() {
      if (closed) return;
      const k = ({ night: 1, sunset: .35 }[globalThis.__game?.env?.tod] || 0) * (renderer.shadowMap.enabled ? 1 : 1.8) * (inRoom ? 0 : 1); for (let i = 0; i < 3; i++) city.value[i] = CITY[i] * k;
      const now = performance.now(), dt = Math.min(.25, (now - before) / 1000); before = now; for (const e of extras) e.follow(); people.clock.value += dt; held.begin(dt); far.begin(dt); levels.update(dt); held.end(); shaders(); if (scene.userData.outlook) scene.userData.outlook.people = outlook;
    },

    // the player and other single bodies in full detail
    solo: (profile, options = {}) => createSolo(stage, lookFrom(profile, options), options.id),

    // The handle of avatar.makeDouble(): an object that other code moves, poses by its joints, and steps.
    async double(raw, opts = {}) {
      const need = () => !opts.stillNeeded || opts.stillNeeded(); if (!need()) return null;
      const d = opts.gear?.dye, first = o => o && Object.values(o)[0], dye = d && { top: first(d.top), legs: first(d.legs), feet: first(d.feet), vest: d.top?.Worker_Vest };
      const id = opts.id, look = lookFrom(raw, { id, age: opts.age, ...(id != null && !opts.gear ? air() : {}), job: opts.job, gear: opts.gear, dye }), extra = { profile: raw, key: JSON.stringify(raw), detailFace: () => true, releaseFace: () => ({ dispose() {} }) };
      if (opts.alone) { const solo = await createSolo(stage, look, id); if (!need()) { solo.dispose(); return null; } solo.step(0); return Object.assign(solo, extra); }
      // Medics, officers and the like come before the passers-by: when the crowd is full, somebody the player does not look at makes room.
      let body = null;
      for (let n = 0; n < 3 && !body; n++) {
        if (n) { await new Promise(ok => setTimeout(ok, 300 * n)); if (closed || !need()) return null; for (let i = 0; i < 4; i++) stage.makeRoom?.(); }
        const b = levels.add(look) || (stage.makeRoom?.() ? levels.add(look) : null); if (!b) continue;
        b.visible = false; await levels.prepare(b); if (b.ready && need()) body = b; else { levels.remove(b.id); if (!need()) return null; }
      }
      if (!body) return null;

      const obj = new THREE.Group(), root = new THREE.Group(), joints = {}, list = body.info.bones, size = look.scale || 1, driver = createDriver(bank, look, opts.seed ?? id), at = new THREE.Vector3(), turned = new THREE.Quaternion(), scale = new THREE.Vector3(), level = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      for (const b of list) { const o = joints[b.name] = new THREE.Group(); o.position.fromArray(b.offset); o.quaternion.fromArray(b.rest); (b.parent ? joints[b.parent] : root).add(o); }
      obj.name = 'person'; obj.userData.look = look; obj.add(skeletonView(THREE, root, joints, list), root); obj.scale.setScalar(size); let step = 0, lift = 0, hands = null, tilt = false, gone = false, mood = null, citizen = null, led = false, stirred = true;
      body.onPose = bones => {
        // stepped: the clip leads. Otherwise the pose is what somebody has put on the joints.
        const stepped = !!step; if (step) { const dt = step.dt; mood = driver.pose({ bones, list, leg: body.leg, bodyY: body.bodyY, look, lap: body.info?.lap }, step.dt, true); for (const n in joints) { joints[n].quaternion.copy(bones[n].quaternion); joints[n].position.copy(bones[n].position); joints[n].matrixAutoUpdate = true; } step = 0; const needs = driver.acts.needs(); if (needs.length || hands) (hands ||= held.owner({ bones, list, marks: driver.marks })).show(needs, [], body.position, body.yaw, body.size, dt); }
        else for (const n in joints) if (!n.startsWith('Skirt')) { bones[n].quaternion.copy(joints[n].quaternion); bones[n].position.copy(joints[n].position); }
        if (!stepped && hands) hands.show(driver.acts.needs(), [], body.position, body.yaw, body.size, 0);          // a frame without a step: what is held stays in the hand
        const b = bones.Body; b.position.y -= lift / size; level.copy(root.quaternion);          // joints given in this very frame
         if (tilt) level.premultiply(turned); b.position.add(root.position); if (tilt || root.quaternion.w < .99999) { b.position.applyQuaternion(level); b.quaternion.premultiply(level); }
      };
      const e = {
        // hold: { x, y, z, yaw, speed, sits, own, gone, hdY, say } while npc/anybody.js leads this body and not whoever steps it. base: where the object itself stands
        hold: null, base: { x: 0, y: 0, z: 0, yaw: 0, seen: false }, sits: false, posed: false,
        // seldom: whoever moves this body steps it only now and then and never moves it in between, so that nothing needs work in the frames without a step
        seldom: false, at: -2,
        away: null, obj, look, body, driver, acts: driver.acts, ...extra,
        step(dt, speed = 0, move, c, line = '') { dt = dt > 0 ? Math.min(dt, .25) : 0; const h = e.hold; e.posed = false; e.sits = !!c?.sit; if (h) { if (h.own) { speed = h.speed; move = undefined; line = h.say; } if (!c || e.sits && !h.sits) c = h; else c.hdY = h.hdY; } driver.mind.close = body.row >= 0; driver.think(dt, speed > 0 ? speed : 0, move, c, line, body.leg * size); body.clip = driver.mind.clip.name; body.phase = driver.mind.phase; body.falls = driver.acts.playing('knocked_down'); citizen = c; step = { dt: (step?.dt || 0) + dt }; stirred = true; },
        still() { step = 0; e.posed = true; }, // from now on the joints as somebody else sets them, no clip
        // where the object stands now, whoever moved it
        follow() {
          if (e.seldom && !stirred && !(mood && body.row >= 0) && !e.hold && !led && e.at === body.row && e.base.seen) return; stirred = false; led = !!e.hold; e.at = body.row;
          body.visible = e.base.seen = within(obj, levels.group.parent, stage.beside, body.outside && scene); if (e.hold?.gone) body.visible = false; if (!body.visible) return; if (e.away) { const far = body.row < 0; body.clip = far ? e.away.clip : driver.mind.clip.name; if (far) body.phase = 0; }
          const down = body.row < 0 && driver.acts.active().filter(a => (a.name === 'on_stretcher' || a.name === 'knocked_down') && !a.ending); body.farClip = down?.length ? far.show(body, 'stand', down, [], []) : null; // lying is seen from afar as well (street.js does it for the citizens)
          obj.updateWorldMatrix(true, false); obj.matrixWorld.decompose(at, turned, scale); body.position.copy(at); lift = e.away && body.row < 0 ? e.away.hips - hipsIn(e.away.clip, body) * size : 0; body.position.y += lift;
          const x = 2 * (turned.x * turned.z + turned.w * turned.y), z = 1 - 2 * (turned.x * turned.x + turned.y * turned.y); body.yaw = Math.atan2(x, z);
          turned.premultiply(level.setFromAxisAngle(up, -body.yaw)); tilt = Math.abs(turned.w) < .99995;
          const w = e.base, h = e.hold; w.x = at.x; w.y = at.y; w.z = at.z; w.yaw = body.yaw; if (h) { body.position.set(h.x, h.y + lift, h.z); body.yaw = h.yaw; tilt = false; }
          if (mood && body.row >= 0) { body.mood(mood); body.face.look(...driver.eyes(citizen)); mood = null; }
        },
        dispose() { if (gone) return; gone = true; extras.delete(e); hands?.dispose(); levels.remove(body.id); obj.removeFromParent(); },
      };
      body.calm = () => e.seldom && !step && !e.hold && !hands && !led;
      extras.add(e); e.step(0); return e;
    },
  };
  return stage;
}
