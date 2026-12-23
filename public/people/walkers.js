// The far street crowd (npc/ambient-crowd.js) as realistic people. It walks by its own rules; this file gives every walker a
// body from a shared cast, clothes in their own colours and a recorded walk, and hands whoever comes close over to levels.js
// as a full person with the same shape, clothes, clip and step, so nothing changes in the moment it happens.
import { citizenAvatar } from '../npc/citizen-avatar.js';
import { walkClip, standClip, timing } from '../npc/motion-pick.js';
import { STYLES } from '../npc/walk-style.js';
import { packDye } from './batch.js';
import { gripOf, handAt } from './crowd.js';
import { createFlock } from './flock.js';
import { createActor } from './gestures.js';
import { createPoser } from './poser.js';
import { getStage, air } from './stage.js';
import { inColour, keepsColour, lookFrom, piece } from './wardrobe.js';

// How many different people stand for each body type, and how old they are. An estimate: enough that twins are rarely in one view.
const CAST = { 'kr-office-m': [9, 28, 58], 'kr-office-f': [9, 26, 54], 'kr-youth-m': [9, 19, 34], 'kr-youth-f': [10, 18, 34], 'kr-worker': [4, 32, 60], 'kr-senior-m': [6, 65, 82], 'kr-senior-f': [6, 64, 82], 'kr-child-boy': [3, 7, 12], 'kr-child-girl': [3, 7, 12] };
const PLAIN = '#b4b4b4', DENIM = ['#33415c', '#46597a', '#22283a', '#5d7391', '#2b2d33', '#7d8fa6', '#1d1f25', '#8fa8c6'], LEATHER = ['#17181b', '#2a1e18', '#4a3022', '#1c1d20'], RUBBER = ['#ecebe6', '#1c1d20', '#6d7178', '#d9d3c6'];
const DENIMS = /^jeans|denim/;
const BLEND = .3, FADE = 1.2, KEEP = .82; // seconds between two clips, seconds to appear at first, how much smaller somebody may get before they are given back

// Close walkers already exist in the simulation when their mesh arrives.
// Only soften distant arrivals. Backing away must never fade a walker out.
export function arrival(w, clock, distance) {
  if (w.ready === 1) return 1;
  if (w.born < 0) w.born = clock;
  const t = Math.min(1, Math.max(0, (distance - 15) / 18));
  w.ready = Math.max(w.ready, 1 - t * t * (3 - 2 * t) * Math.max(0, 1 - (clock - w.born) / FADE));
  return w.ready;
}

const linear = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => { v /= 255; return Math.min(.82, v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }), hex = c => parseInt(c.slice(1), 16), over = (a, b) => a.map((x, i) => Math.max(.004, x) / b[i]);
const BASE = linear(hex(PLAIN)), DENIM_BASE = linear(hex('#46597a')), bluish = ([r, g, b]) => b >= r * .97 && b >= g * .95 && Math.max(r, g, b) < .5;
const mixed = n => { n = Math.imul(n ^ n >>> 16, 0x45d9f3b); return (n ^ n >>> 13) >>> 0; };

export function castLooks(archs, share = 1, when = { season: 'm' }, dress) {
  const out = [];
  for (const { id } of archs) {
    const [many, from, to] = CAST[id] || [4, 25, 60], n = Math.max(2, Math.round(many * share));
    for (let k = 0; k < n; k++) {
      const age = Math.round(from + (to - from) * (k + .5) / n), job = id.split('-')[1]; let uuid, raw, look, again = 0;
      do { // a painted jacket cannot be dyed, and lent to many the same one would be seen everywhere
        uuid = `walker-${id}-${k}${again ? '-' + again : ''}`; raw = structuredClone(citizenAvatar({ uuid, age }, id)); raw.colors.top = PLAIN; raw.colors.bottom = PLAIN; look = lookFrom(raw, { id: uuid, age, ...when, job });
      } while (look.wear.some(w => keepsColour(w.name)) && ++again < 9);
      let low = look.wear.find(w => w.name !== 'leggings'); // legs come first
      if (k % 5 < 3 && low.name === 'chinos' && !/worker|office/.test(id)) { raw.colors.bottom = '#46597a'; look = lookFrom(raw, { id: uuid, age, ...when, job }); low = look.wear.find(w => w.name !== 'leggings'); }
      // Select the same face, hair and body before applying any local
      // cut. A blue base chosen for the original jeans would tint slacks.
      if (dress?.(look, id, k, when.season, piece)) {
        low = look.wear.find(w => w.name !== 'leggings');
        raw.colors.bottom = PLAIN;
      }
      if (!keepsColour(look.shoes.name)) look.shoes.tint = BASE.map(x => x / .785); const top = look.wear.findLast(w => !/^(work-vest|vest-tactical|apron)/.test(w.name)); if (/^coat/.test(top.name) && top.pattern === 'check' && k % 3) delete top.pattern; // lent to many: the same checks would be seen too often
      const own = x => (keepsColour(x) ? '' : x); // painted shoes are not dyed
      const denim = DENIMS.test(low.name), blue = denim || raw.colors.bottom !== PLAIN; low.tint = inColour(low.name, blue ? '#46597a' : PLAIN); top.tint = inColour(top.name, PLAIN);
      look.dye = { top: top.name, bottom: low.name, shoes: own(look.shoes.name) };
      out.push({ arch: id, k, look, female: look.sex === 'f', age, denim, blue, leather: /derby|boots|pumps|flats|loafers/.test(look.shoes.name) });
    }
  }
  return out.sort((a, b) => a.k - b.k); // one of every kind first, so the street is mixed while the rest is being made
}

export async function createWalkers({ archs, look: colours, dress }) {
  const stage = await getStage(), { levels, bank } = stage, { walks } = levels, cast = castLooks(archs, levels.room > 1000 ? 1 : .6, air(), dress);
  const byArch = archs.map(a => cast.filter(m => m.arch === a.id)), shapes = cast.map(m => (m.shape = levels.cast(m.look))); cast.forEach((m, i) => { m.at = i; });
  const flock = createFlock({ place: levels.place, first: levels.firstFree, room: levels.room, members: cast.length }), list = [], close = new Set(); let used = 0, clock = 0, fit = 1, wantClose = 0, hidden = true, gone = false, above = false;
  const turned = new stage.THREE.Quaternion(), eye = { x: 0, y: 0, z: 0 }; let focal = 900; const drawn = { seen: 0 };

  // ---- things done on top of a walk: an umbrella, an arm up for a taxi
  const posers = new Map(), acting = (key, gesture) => { const a = createActor(); a.start(gesture); a.step(5); const g = a.step(0); return { key, g, pose(rig, body) { let p = posers.get(rig); if (!p) posers.set(rig, p = createPoser(bank, { bones: body.bones, list: walks.rigs[rig].bones, leg: body.leg, bodyY: body.bodyY })); p.apply({}, g); } }; };
  const ACTS = { umbrella: acting('umbrella', 'umbrella'), hail: acting('hail', 'high_hand') };
  // The table of baked walks fills up within a minute and gives no row back. A walk under an umbrella baked only when the rain
  // comes found no room then, and everybody walked on with empty hands. The plain walk and the plain stand of every rig are baked
  // with the umbrella at the start, and stand in for any clip that could not be. The arm up for a taxi is only ever raised standing.
  // far-things.js lends the two with the umbrella to the citizens of npc.js who are too far for a body of their own.
  for (let r = 0; r < walks.rigs.length; r++) { for (const n of ['plain', 'stand']) walks.bake(r, n, 9, ACTS.umbrella); walks.bake(r, 'stand', 9, ACTS.hail); }

  // ---- one walker
  function person(archIndex, seed, archId) {
    const pool = byArch[archIndex], m = pool[mixed(seed) % pool.length], c = colours(archId, seed, m.look.dye.top), h = mixed(seed ^ 0x5bd1e995), low = Math.abs(c.lk?.[2] ?? 0x202020), wish = [low >> 16 & 255, low >> 8 & 255, low & 255].map(x => x / 255);
    const top = over(linear(c.c), BASE), bottom = m.blue ? over(m.denim && !bluish(wish) ? linear(hex(DENIM[h % DENIM.length])) : wish, DENIM_BASE) : over(wish, BASE), shoes = over(linear(hex((m.leather ? LEATHER : RUBBER)[(h >>> 8) % 4])), BASE);
    return { m, seed, own: timing(seed), kid: m.age < 13, dye: { top, bottom, shoes, packed: [packDye(top), packDye(bottom), packDye(shoes)] }, style: -1, walk: null, name: '', act: null, e: null, row: 0, was: 0, since: -9, slot: -1, still: '', stillFor: -9, born: -1, ready: 0, body: null, seenAt: 0, phase: 0, x: 0, y: 0, z: 0, yaw: 0, show: 1, lean: 0 };
  }
  const walkOf = (w, style, tipsy) => { const k = style + (tipsy ? 16 : 0); if (w.style !== k) { const s = STYLES[style & 15]?.[0] || 'plain'; w.style = k; w.walk = bank.clips.get(walkClip(w.kid && s === 'plain' ? 'kid' : s, { seed: w.seed, female: w.m.female, tipsy })); } return w.walk; };
  const sizeOf = w => w.m.shape.info.scale * (w.m.look.scale || 1);
  const legOf = w => (w.m.shape.info ? walks.rigs[w.m.shape.info.rig].leg * sizeOf(w) : .8);
  // step of this walker: metres in, phase out
  const phase = (w, p, metres, style) => { const x = p + metres / (walkOf(w, style, false).stride * legOf(w)); return x - Math.floor(x); };

  // gait: 1 walking, 0 standing, -1 at the phone, -3 arm up. held: an umbrella is open
  function choose(w, gait, style, waiting, held, tipsy) {
    let name; if (gait > 0) name = walkOf(w, style, tipsy).name; else if (gait === -1) name = 'standScreen'; else { const slot = Math.floor(clock / 14 + w.own.phase); if (w.slot !== slot || w.stillFor !== style * 2 + waiting) { w.slot = slot; w.stillFor = style * 2 + waiting; w.still = standClip(held ? 'plain' : STYLES[style & 15]?.[0], { seed: w.seed, slot, waiting: !!waiting }); } name = w.still; }
    const act = gait === -3 ? ACTS.hail : held ? ACTS.umbrella : null; if (w.name === name && w.act === act && w.e) return;
    const rig = w.m.shape.info.rig; let e = walks.soon(rig, name, act, false);
    if (e && act && !e.grip) e = walks.soon(rig, gait > 0 ? 'plain' : 'stand', act); // no room for this clip with the act, and there never will be: the name stays, so it is not asked for again on every frame
    if (!e) { if (w.e && !!w.e.clip.stride === gait > 0) return; name = ''; e = walks.soon(rig, gait > 0 ? 'plain' : 'stand', act); } // moves plainly until the new clip is baked
    if (w.e) { w.was = w.row; w.since = clock; } w.name = name; w.act = act; w.e = e;
  }
  function rowsOf(w, out) {
    const e = w.e, p = e.clip.stride ? w.phase : clock * w.own.tempo / e.clip.T + w.own.phase, f = (e.once ? Math.min(.9999, p) : p - Math.floor(p)) * e.n, a = Math.floor(f), k = (clock - w.since) / BLEND; w.row = e.row + Math.round(f);
    if (k < 1) { out[0] = w.was + Math.max(0, k * k * (3 - 2 * k)); out[1] = w.row; } else { out[0] = e.row + a + Math.min(.999, f - a); out[1] = e.row + a + 1; } return p - Math.floor(p);
  }

  const rows = [0, 0], hand = [0, 0, 0];
  function release(w) { if (!w.body) return; levels.remove(w.body.id); w.body = null; close.delete(w); }
  function engage(w) {
    const p = levels.add(w.m.look, w, { shape: w.m.shape, dye: w.dye }); if (!p) return; w.body = p; close.add(w); let poser = null, palm = null;
    p.onPose = bones => {
      if (w.fall) { const b = bones.Body, k = Math.sin(w.fall / 2), q = turned.set(k, 0, 0, Math.cos(w.fall / 2)); b.position.applyQuaternion(q); b.position.y += .23 * Math.sin(w.fall); b.quaternion.premultiply(q); }
      if (!w.act && Math.abs(w.lean) < .01) return; poser ||= createPoser(bank, { bones, list: p.info.bones, leg: p.leg, bodyY: p.bodyY }); poser.apply({ look: w.lean ? [w.lean, 0] : null }, w.act ? w.act.g : []); };
    w.palm = () => (p.own && p.body ? handAt(p.body, palm ||= gripOf(p.info.bones)) : null);
  }

  const walkers = {
    person, phase, cast, levels, thing: stage.far.put, get busy() { return cast.some(m => !m.shape.mesh); }, stats: () => ({ cast: cast.filter(m => m.shape.mesh).length + '/' + cast.length, close: close.size, seen: drawn.seen, listed: used }),
    begin(dt, camera, height) { clock += dt; used = 0; hidden = false; camera.getWorldPosition(stage.eye ||= camera.position.clone()); Object.assign(eye, { x: stage.eye.x, y: stage.eye.y, z: stage.eye.z }); focal = height / 2 * camera.projectionMatrix.elements[5]; wantClose = 0; },
    // One walker of this frame. Returns where the handle of the umbrella is, when `held` and close enough to matter.
    add(w, x, y, z, yaw, p, gait, style, show, { waiting = false, held = false, tipsy = false, turn = 0, seen = true, fall = 0, plain = false } = {}) {
      if (!w?.m.shape.mesh) return null; const own = held && w.body && w.palm(), ox = w.x, oy = w.y, oz = w.z; w.x = x; w.y = y; w.z = z; w.yaw = yaw; w.lean = turn; w.phase = p; w.fall = fall; w.seenAt = clock; list[used++] = w; above = plain;
      choose(w, gait, style, waiting, held, tipsy);
      const dx = x - eye.x, dy = y + 1.2 - eye.y, dz = z - eye.z;
      const d = Math.max(1, Math.sqrt(dx * dx + dy * dy + dz * dz)), sharp = focal / d;
      w.show = show * arrival(w, clock, d);
      if (w.show >= .99 && !plain && (w.body ? sharp > levels.sharp * KEEP * fit : seen && sharp > levels.sharp * .93 * fit)) { wantClose++; if (!w.body) engage(w); } else if (w.body && (plain || w.show < .9 || sharp < levels.sharp * KEEP * fit)) release(w);
      if (w.body) { const b = w.body; b.position.set(x, y, z); b.yaw = yaw; b.clip = w.e.clip.name; b.phase = rowsOf(w, rows); b.grounded = !fall; }
      if (!held || !w.e.grip || sharp < 4) return null;
      const c = Math.cos(yaw), s = Math.sin(yaw), g = w.e.grip, o = levels.group.position;
      if (own) { hand[0] = own[0] + o.x + x - ox; hand[1] = own[1] + o.y + y - oy; hand[2] = own[2] + o.z + z - oz; return hand; } // the hand of the last picture, moved on by the step since
      // between two rows, as the body is drawn: the rows of a stand are a second apart
      const f = rowsOf(w, rows) * w.e.n, a = Math.min(w.e.n - 1, Math.floor(f)), t = f - a, at = a * 3, k = sizeOf(w), gx = g[at] + (g[at + 3] - g[at]) * t, gy = g[at + 1] + (g[at + 4] - g[at + 1]) * t, gz = g[at + 2] + (g[at + 5] - g[at + 2]) * t;
      hand[0] = x + (c * gx + s * gz) * k; hand[1] = y + gy * k; hand[2] = z + (c * gz - s * gx) * k; return hand;
    },
    // after the last add() of a frame: whoever was not named has left
    end() { for (const w of close) if (w.seenAt !== clock) release(w); const most = levels.live; fit = wantClose > most ? Math.min(3, fit * 1.03) : Math.max(1, fit * .995); return drawn.seen; },
    hide() { if (hidden) return; hidden = true; used = 0; for (const w of [...close]) release(w); },
    // called by levels.update(), after the full people have been placed
    draw(c) {
      drawn.seen = 0; if (hidden || levels.group.parent !== globalThis.__game?.scene) return; flock.begin(above ? { ...c, tiny: c.tiny * 4 } : c); // from the air everybody is in the plainest shape
      const ball = drawn.ball ||= new stage.THREE.Sphere(new stage.THREE.Vector3(), 1.25);
      for (let i = 0; i < used; i++) {
        const w = list[i]; if (w.body) { drawn.seen++; continue; } ball.center.set(w.x, w.y + .9, w.z); const seen = c.frustum.intersectsSphere(ball); if (!seen && (w.x - c.eye.x) ** 2 + (w.z - c.eye.z) ** 2 > c.shadowRange ** 2) continue;
        rowsOf(w, rows); if (flock.put(w.m.at, w.x, w.y, w.z, Math.cos(w.yaw), Math.sin(w.yaw), rows[0], rows[1], w.show, w.dye.packed, seen) && seen) drawn.seen++;
      }
      flock.end(shapes);
    },
    dispose() { if (gone) return; gone = true; walkers.hide(); levels.flocks.delete(walkers); for (const m of cast) levels.uncast(m.shape); },
  };
  levels.flocks.add(walkers); return walkers;
}
