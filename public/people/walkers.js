// The far street crowd (npc/ambient-crowd.js) as realistic people. It walks by its own rules; this file gives every walker a
// body from a shared cast, clothes in their own colours and a recorded walk, and hands whoever comes close over to levels.js
// as a full person with the same shape, clothes, clip and step, so nothing changes in the moment it happens.
import { citizenAvatar } from '../npc/citizen-avatar.js';
import { walkClip, standClip, timing } from '../npc/motion-pick.js';
import { STYLES } from '../npc/walk-style.js';
import { packDye } from './batch.js';
import { gripOf, handAt } from './crowd.js';
import { createFlock } from './flock.js';
import { behind, shades } from './behind.js';
import { AWAY as APART, HIDE } from './levels.js';
import { createActor } from './gestures.js';
import { createPoser } from './poser.js';
import { getStage, air } from './stage.js';
import { inColour, keepsColour, lookFrom, piece, VEST } from './wardrobe.js';
import { around, pull, schoolAt, wearing, wearJacket } from './campus.js';

// How many different people stand for each body type, and how old they are. An estimate: enough that twins are rarely in one view.
const CAST = { 'kr-office-m': [9, 28, 58], 'kr-office-f': [9, 26, 54], 'kr-youth-m': [9, 19, 34], 'kr-youth-f': [10, 18, 34], 'kr-worker': [4, 32, 60], 'kr-senior-m': [6, 65, 82], 'kr-senior-f': [6, 64, 82], 'kr-child-boy': [3, 7, 12], 'kr-child-girl': [3, 7, 12] };
const PLAIN = '#b4b4b4', DENIM = ['#33415c', '#46597a', '#22283a', '#5d7391', '#2b2d33', '#7d8fa6', '#1d1f25', '#8fa8c6'], LEATHER = ['#17181b', '#2a1e18', '#4a3022', '#1c1d20'], RUBBER = ['#ecebe6', '#1c1d20', '#6d7178', '#d9d3c6'];
const DENIMS = /^jeans|denim/;
const CROWD = 18; // this many walkers at most in a shape of their own, the nearest ones (about 8,000 triangles each against 1,500): the busier the street, the nearer that begins
// Contact uses the preceding draw. A mesh can still be waiting for its first
// close pose, or have been released during graphics context recovery. Turning
// the camera away from an existing walker does not make them disappear.
export function canMeet(w) {
  return !!w?.m.shape.mesh && w.ready > 0 && w.show >= .5 && (!w.body?.seen || w.body.shown);
}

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

// In winter a citizen's profile says whether the outer layer is a padded jacket or a wool coat, and takes its colour from the
// palette of that kind (avatar/look.js: PUFF, COAT). The shape used to be drawn from the whole cast, so a quilted shape came out in
// camel or brown and a wool coat in ivory or light grey down colours. Now the shape is one of the same kind where the cast has one.
// Other tops (work jackets, a top of one's own) and the other seasons are picked as before.
export const outerKind = name => (/^(puffer|fleece)/.test(name) ? 'puffer' : /^coat/.test(name) ? 'coat' : '');
export function memberFor(pool, seed, outer) {
  const m = pool[mixed(seed) % pool.length], kind = outerKind(m.look.dye.top); if (!outer || !kind || kind === outer) return m;
  const same = (pool.kinds ||= {})[outer] ||= pool.filter(o => outerKind(o.look.dye.top) === outer); return same.length ? same[mixed(seed) % same.length] : m;
}

// Two walkers with one face and one cut of clothes within TWIN metres are seen as doubles. Of the bodies of the same kind (and the
// same kind of outer layer) the one whose double is furthest away. around: the walkers of this and the last frame, the first n count.
const TWIN = 20;
export function apart(m, pool, around, n, w) {
  const far = o => { let d = TWIN; for (let i = 0; i < n; i++) { const q = around[i]; if (q !== w && q.m === o) d = Math.min(d, Math.hypot(q.x - w.x, q.z - w.z)); } return d; };
  const kind = outerKind(m.look.dye.top), start = pool.indexOf(m); let best = m, most = far(m);
  for (let i = 1; i < pool.length && most < TWIN; i++) { const o = pool[(start + i) % pool.length]; if (!o.shape.mesh || outerKind(o.look.dye.top) !== kind) continue; const d = far(o); if (d > most) { most = d; best = o; } }
  return best;
}

export function castLooks(archs, share = 1, when = { season: 'm' }, dress) {
  const out = [];
  for (const { id } of archs) {
    const [many, from, to] = CAST[id] || [4, 25, 60], n = Math.max(2, Math.round(many * share)), coats = new Set(), first = out.length, kinds = [];          // kinds: the outer layer each member came out in, before a place dresses them its own way
    for (let k = 0, redo = false; k < n; k++) {
      const age = Math.round(from + (to - from) * (k + .5) / n), job = id.split('-')[1], wool = coats.has(k), vest = k < Math.round(n * VEST); let uuid, raw, look, again = 0;
      do { // a painted jacket cannot be dyed, and lent to many the same one would be seen everywhere
        uuid = `walker-${id}-${k}${again ? '-' + again : ''}`; raw = structuredClone(citizenAvatar({ uuid, age }, id)); raw.colors.top = PLAIN; raw.colors.bottom = PLAIN; if (wool) { raw.outer = 'coat'; if (raw.trim === 'puffer') delete raw.trim; } look = lookFrom(raw, { id: uuid, age, ...when, job, vest }); // few of the cast are workers, so the share in a vest is counted out, not drawn
      } while ((look.wear.some(w => keepsColour(w.name)) || wool && !/^coat/.test(look.wear.at(-1).name)) && ++again < (wool ? 30 : 9));
      kinds[k] = outerKind(look.wear.at(-1).name);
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
      // The young are cast in padded jackets only, yet about one in four of them has the colours of a wool coat (avatar/look.js
      // PUFF_P), and memberFor found no coat to give them: 9 walkers in 100 were a quilted shape in camel or brown. Where a
      // winter cast came out without a coat, a fifth of it (an estimate, 추정), spread over the ages, is cast again in one.
      if (k === n - 1 && !redo && when.season === 'w' && id !== 'kr-worker') { const padded = kinds.flatMap((x, i) => (x === 'puffer' ? [i] : []));
        if (padded.length && !kinds.includes('coat')) { const want = Math.max(1, Math.round(n * .2)); for (let j = 0; j < want; j++) coats.add(padded[Math.floor((j + .5) * padded.length / want)]); out.length = first; k = -1; redo = true; } }
    }
  }
  return out.sort((a, b) => a.k - b.k); // one of every kind first, so the street is mixed while the rest is being made
}

// Students in the jacket of their university (campus.js) join the cast while the player is near a campus. They are extra bodies, so
// nobody else is cast again. plan: whose jackets, for how many places: the nearest campus gets the most, both sexes where it has both.
export function campusPlan(sites, places) {
  const schools = [...new Set(sites.map(s => s.school))], out = []; if (!schools.length) return out;
  for (let i = 0; out.length < places; i++) { const s = schools[[0, 1, 0, 2, 0, 1][Math.floor(i / 2) % 6] % schools.length], female = i % 2 === 0; if (s.women && !female) { if (schools.every(x => x.women)) out.push([s, true]); continue; } out.push([s, female]); }
  return out;
}
export function student(school, female, n, when) {
  for (let again = 0; again < 12; again++) {
    const id = female ? 'kr-youth-f' : 'kr-youth-m', uuid = `student-${school.id}-${id}-${n}${again ? '-' + again : ''}`, age = 19 + (n * 2 + again) % 7, raw = structuredClone(citizenAvatar({ uuid, age }, id)); raw.colors.bottom = '#46597a';
    const look = lookFrom(raw, { id: uuid, age, ...when, job: 'youth' }), seed = [...uuid].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261); if (!wearJacket(look, school, seed, piece, when.season === 'w')) continue;
    const low = look.wear.find(w => w.name !== 'leggings'), denim = DENIMS.test(low.name); low.tint = inColour(low.name, denim ? '#46597a' : PLAIN); if (!keepsColour(look.shoes.name)) look.shoes.tint = BASE.map(x => x / .785);
    look.dye = { top: '', bottom: low.name, shoes: keepsColour(look.shoes.name) ? '' : look.shoes.name };          // the jacket is shown as it was painted
    return { arch: id, k: n, look, female, age, denim, blue: denim, leather: /derby|boots|pumps|flats|loafers/.test(look.shoes.name), school };
  }
  return null;
}

export async function createWalkers({ archs, look: colours, dress }) {
  const stage = await getStage(), { levels, bank } = stage, { walks } = levels, cast = castLooks(archs, levels.room > 1000 ? 1 : .6, air(), dress);
  const byArch = archs.map(a => cast.filter(m => m.arch === a.id)), shapes = cast.map(m => (m.shape = levels.cast(m.look))); cast.forEach((m, i) => { m.at = i; }); const EXTRA = levels.room > 1000 ? 12 : 6, guests = new Array(EXTRA).fill(null); // places for students, behind the cast
  const flock = createFlock({ place: levels.place, first: levels.firstFree, room: levels.room, members: cast.length + EXTRA }), list = [], close = new Set(); let used = 0, before = 0, clock = 0, fit = 1, wantClose = 0, hidden = true, gone = false, above = false;
  const eye = { x: 0, y: 0, z: 0 }; let focal = 900; const drawn = { seen: 0 };

  // ---- things done on top of a walk: an umbrella, an arm up for a taxi
  const posers = new Map(), acting = (key, gesture) => { const a = createActor(); a.start(gesture); a.step(5); const g = a.step(0); return { key, g, pose(rig, body) { let p = posers.get(rig); if (!p) posers.set(rig, p = createPoser(bank, { bones: body.bones, list: walks.rigs[rig].bones, leg: body.leg, bodyY: body.bodyY })); p.apply({}, g); } }; };
  // several gestures at a chosen second each, held
  const doing = (key, list) => { const act = acting(key, list[0][0]); act.g.splice(0, 9, ...list.flatMap(([name, t]) => { const a = createActor(); a.start(name); a.step(t); return a.step(0); })); return act; };
  const ACTS = { umbrella: acting('umbrella', 'umbrella'), hail: acting('hail', 'high_hand') };
  // The table of baked walks fills up within a minute and gives no row back. A walk under an umbrella baked only when the rain
  // comes found no room then, and everybody walked on with empty hands. The plain walk and the plain stand of every rig are baked
  // with the umbrella at the start, and stand in for any clip that could not be. The arm up for a taxi is only ever raised standing.
  // far-things.js lends the two with the umbrella to the citizens of npc.js who are too far for a body of their own.
  for (let r = 0; r < walks.rigs.length; r++) { for (const n of ['plain', 'stand']) walks.bake(r, n, 9, ACTS.umbrella); walks.bake(r, 'stand', 9, ACTS.hail); }
  // When something happens in the street (npc/ambient-events.js) many need the same few moves at once: a run, a crouch with the arms
  // over the head, a telephone held up. They are baked one a frame at the start, so that nobody waits for them then and there is room.
  ACTS.duck = doing('duck', [['pick_up', 1.1], ['bag_shield', 1]]); ACTS.film = doing('film', [['photo', 1.5]]);
  ACTS.lie = doing('lie', [['knocked_down', 3]]); // hit by a car: seen lying from afar as well
  const kidRig = r => walks.rigs[r].leg < .72, runOf = w => (w.kid || w.m.shape.info && kidRig(w.m.shape.info.rig) ? 'runKid' : 'run'), warm = walks.rigs.flatMap((_, r) => [[r, kidRig(r) ? 'runKid' : 'run'], [r, 'stand', ACTS.duck], [r, 'stand', ACTS.lie], ...(kidRig(r) ? [] : [[r, 'stand', ACTS.film]])]);

  // ---- one walker
  function person(archIndex, seed, archId) {
    const pool = byArch[archIndex], first = pool[mixed(seed) % pool.length], c = colours(archId, seed, first.look.dye.top), m = memberFor(pool, seed, c.look?.outer);
    return { m, base: m, student: /^kr-youth/.test(archId) ? mixed(seed ^ 0x3c6ef372) / 4294967296 : 1, seed, own: timing(seed), kid: m.age < 13, pool, colours: c, dye: dyeFor(m, seed, c), style: -1, walk: null, name: '', act: null, e: null, row: 0, was: 0, since: -9, slot: -1, still: '', stillFor: -9, met: 0, born: -1, ready: 0, body: null, seenAt: 0, phase: 0, x: 0, y: 0, z: 0, yaw: 0, show: 1, lean: 0 };
  }
  function dyeFor(m, seed, c) {
    const h = mixed(seed ^ 0x5bd1e995), low = Math.abs(c.lk?.[2] ?? 0x202020), wish = [low >> 16 & 255, low >> 8 & 255, low & 255].map(x => x / 255);
    const top = over(linear(c.c), BASE), bottom = m.blue ? over(m.denim && !bluish(wish) ? linear(hex(DENIM[h % DENIM.length])) : wish, DENIM_BASE) : over(wish, BASE), shoes = over(linear(hex((m.leather ? LEATHER : RUBBER)[(h >>> 8) % 4])), BASE);
    return { top, bottom, shoes, packed: [packDye(top), packDye(bottom), packDye(shoes)] };
  }
  // ---- students. The places are looked through once a second; a school out of reach gives its places back when nobody wears it.
  // They wait until the first of the ordinary people stand in the street, then go before the rest.
  let sites = [], share = 0, looked = -9, begun = false;
  function campuses() {
    if (clock - looked < 1 || !(begun ||= cast.filter(m => m.shape.mesh).length >= Math.min(EXTRA, cast.length))) return; looked = clock; sites = around(eye.x, eye.z, 200); const when = air(); share = sites.length ? wearing(when) : 0; const plan = share ? campusPlan(sites, EXTRA) : [], free = [];
    guests.forEach((m, i) => { const k = m ? plan.findIndex(([s, f]) => s === m.school && f === m.female) : -1; if (k >= 0) { plan.splice(k, 1); return; } if (m && clock - m.usedAt < 4) return; if (m) { m.left = true; levels.uncast(m.shape); guests[i] = null; } free.push(i); });
    for (const [s, f] of plan) { if (!free.length) break; const i = free.shift(), m = student(s, f, i, when); if (!m) continue; m.at = cast.length + i; m.usedAt = clock; m.shape = shapes[m.at] = levels.cast(m.look, true); guests[i] = m; }
  }
  // the bodies this walker can have as a student of the campus they are at, or null
  function fellows(w) {
    if (w.student >= share || !sites.length) return null; const female = w.pool[0].female, k = Math.max(...sites.map(s => pull(s, w.x, w.z))); if (w.student >= share * Math.min(1, k * 1.5)) return null;
    const school = schoolAt(w.x, w.z, female, (mixed(w.seed ^ 0x1b873593) >>> 0) / 4294967296, sites), all = guests.filter(m => m && m.school === school && m.female === female && m.shape.mesh); return all.length ? all : null;
  }
  // The first time somebody is shown, and every few seconds while they are out of the picture and far away: with their double close
  // by they get another body of their kind. Nobody ever changes in view.
  const AGAIN = 3, AWAY = 30;
  function meet(w) {
    w.met = clock + AGAIN * (.7 + .6 * w.own.phase); const mates = fellows(w), other = mates ? apart(mates.includes(w.m) ? w.m : mates[mixed(w.seed) % mates.length], mates, list, Math.max(used, before), w) : apart(w.m.school ? w.base : w.m, w.pool, list, Math.max(used, before), w); if (other === w.m) return;
    change(w, other);
  }
  function change(w, other) {
    w.m = other; w.dye = dyeFor(other, w.seed, w.colours); w.style = w.slot = -1; w.walk = w.act = w.e = null; w.name = ''; w.since = -9;
  }
  const walkOf = (w, style, tipsy) => { const k = style + (tipsy ? 16 : 0); if (w.style !== k) { const s = STYLES[style & 15]?.[0] || 'plain'; w.style = k; w.walk = bank.clips.get(walkClip(w.kid && s === 'plain' ? 'kid' : s, { seed: w.seed, female: w.m.female, tipsy })); } return w.walk; };
  const sizeOf = w => w.m.shape.info.scale * (w.m.look.scale || 1);
  const legOf = w => w.m.leg || (w.m.shape.info ? w.m.leg = walks.rigs[w.m.shape.info.rig].leg * sizeOf(w) : .8); // of one of the cast, whose shape stays the same
  // step of this walker: metres in, phase out
  const phase = (w, p, metres, style, run) => { const x = p + metres / ((run && w.e?.clip.kind === 'run' ? w.e.clip : walkOf(w, style, false)).stride * legOf(w)); return x - Math.floor(x); };

  // gait: 1 walking, 2 running, 0 standing, -1 at the phone, -3 arm up, -4 filming, -5 a call, -6 crouched, -7 lying. held: an umbrella is open
  const DOES = { 2: w => [runOf(w), null], '-4': () => ['stand', ACTS.film], '-5': w => [w.seed & 1 ? 'standCall' : 'standCallR', null], '-6': () => ['stand', ACTS.duck], '-7': () => ['stand', ACTS.lie] };
  function does(w, gait) { const [name, act] = DOES[gait](w); if (w.name === name && w.act === act && w.e) return; const e = walks.soon(w.m.shape.info.rig, name, act); if (w.e) { w.was = w.row; w.since = clock; } w.name = name; w.act = act; w.e = e; }
  function choose(w, gait, style, waiting, held, tipsy) {
    if (gait > 1 || gait < -3) return does(w, gait);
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
  let lead = null;              // the nearest walker in view, the only one in the finest shape (about 100,000 triangles, the next one 25,000)
  let outside = false;          // the player looks at them through a shop window
  function release(w) { if (!w.body) return; levels.remove(w.body.id); w.body = null; close.delete(w); }
  function engage(w) {
    const p = levels.add(w.m.look, w, { shape: w.m.shape, dye: w.dye }); if (!p) return; w.body = p; p.outside = outside; close.add(w); let poser = null, palm = null, fell = null, then = 0, hands = null, knock = null, act = null;
    p.onPose = bones => {
      const make = () => poser ||= createPoser(bank, { bones, list: p.info.bones, leg: p.leg, bodyY: p.bodyY });
      if (w.fall || fell) { // knocked down by a car, on the stretcher, getting up again: the same moves as the citizens with a body of their own
        const fresh = !fell; fell ||= createActor(); const name = w.fall ? w.bed ? 'on_stretcher' : 'knocked_down' : ''; for (const a of ['on_stretcher', 'knocked_down']) if (a !== name) fell.stop(a);
        if (name) fell.start(name, name === 'knocked_down' ? { arg: { k: w.fall } } : undefined); const g = fell.step(fresh ? (w.fall < 1 ? .02 : 1) : Math.min(.1, clock - then)); then = clock; p.falls = !!name;
        if (g.length) return make().apply({}, g); fell = null;
      }
      let blows = null; // hit by the player, fists up, hitting back (npc/ambient-fight.js): the same moves as the citizens with a name
      if (w.knock || w.blow || hands) {
        if (!hands) { hands = createActor(); then = clock; }
        if (w.knock !== knock && (knock = w.knock)) hands.start('bumped', { key: 'knock', t: 0, seconds: 1.2, arg: knock });
        if (w.blow !== act) { if (act?.hold) hands.stop(act.name); if (act = w.blow) hands.start(act.name, { key: 'act', side: act.side || 'R', arg: act.arg, t: 0 }); }
        blows = hands.step(Math.min(.1, clock - then)); then = clock; if (!blows.length && !knock && !act) hands = blows = null;
      }
      if (!w.act && !blows && Math.abs(w.lean) < .01) return; make(); poser.apply({ look: w.lean ? [w.lean, 0] : null }, blows ? w.act ? [...w.act.g, ...blows] : blows : w.act ? w.act.g : []); };
    w.palm = () => (p.own && p.body ? handAt(p.body, palm ||= gripOf(p.info.bones)) : null);
  }

  const walkers = {
    person, phase, canMeet, cast, guests, levels, thing: (...a) => (outside ? false : stage.far.put(...a)), get busy() { return cast.some(m => !m.shape.mesh); }, stats: () => ({ cast: cast.filter(m => m.shape.mesh).length + '/' + cast.length, close: close.size, seen: drawn.seen, listed: used }),
    begin(dt, camera, height) { clock += dt; if (warm.length) walks.bake(warm[0][0], warm[0][1], 9, warm.shift()[2]); before = used; used = 0; hidden = false; outside = !!globalThis.__game?.scene?.userData?.outlook; for (const w of close) w.body.outside = outside; camera.getWorldPosition(stage.eye ||= camera.position.clone()); Object.assign(eye, { x: stage.eye.x, y: stage.eye.y, z: stage.eye.z }); focal = height / 2 * camera.projectionMatrix.elements[5]; wantClose = 0; campuses(); },
    // One walker of this frame. Returns where the handle of the umbrella is, when `held` and close enough to matter.
    add(w, x, y, z, yaw, p, gait, style, show, { waiting = false, held = false, tipsy = false, turn = 0, seen = true, fall = 0, bed = false, plain = false, knock = null, act = null } = {}) {
      if (w?.m.left) change(w, w.base);
      if (!w?.m.shape.mesh) {
        if (w && seen && !plain && !stage.guest) levels.approaching(w.m.shape, (x - eye.x) ** 2 + (y + 1.2 - eye.y) ** 2 + (z - eye.z) ** 2);
        return null;
      }
      w.m.usedAt = clock; const own = held && w.body && w.palm(), ox = w.x, oy = w.y, oz = w.z; w.x = x; w.y = y; w.z = z; w.yaw = yaw; w.lean = turn; w.phase = p; w.fall = fall; w.bed = bed; w.knock = knock; w.blow = act; w.seenAt = clock; if (!w.met || clock > w.met && !seen && !w.body && (x - eye.x) ** 2 + (z - eye.z) ** 2 > AWAY * AWAY) meet(w); list[used++] = w; above = plain;
      choose(w, gait, style, waiting, held, tipsy);
      const dx = x - eye.x, dy = y + 1.2 - eye.y, dz = z - eye.z;
      const d = Math.max(1, Math.sqrt(dx * dx + dy * dy + dz * dz)), sharp = focal / d;
      w.show = show * arrival(w, clock, d);
      if (w.show >= .99 && !plain && !stage.guest && (w.body ? sharp > levels.sharp * KEEP * fit : seen && sharp > levels.sharp * .93 * fit)) { wantClose++; if (!w.body) engage(w); } else if (w.body && (plain || stage.guest || w.show < .9 || sharp < levels.sharp * KEEP * fit)) release(w);
      if (w.body) { const b = w.body; b.position.set(x, y, z); b.yaw = yaw; b.clip = w.e.clip.name; b.phase = rowsOf(w, rows); b.grounded = !fall && !b.falls; }
      held ||= gait === -4; // the telephone is a thing in the hand too
      if (!held || !w.e.grip || sharp < 4) return null;
      const c = Math.cos(yaw), s = Math.sin(yaw), g = w.e.grip, o = levels.group.position;
      if (own) { hand[0] = own[0] + o.x + x - ox; hand[1] = own[1] + o.y + y - oy; hand[2] = own[2] + o.z + z - oz + (outside ? APART : 0); return hand; } // the hand of the last picture, moved on by the step since
      // between two rows, as the body is drawn: the rows of a stand are a second apart
      const f = rowsOf(w, rows) * w.e.n, a = Math.min(w.e.n - 1, Math.floor(f)), t = f - a, at = a * 3, k = sizeOf(w), gx = g[at] + (g[at + 3] - g[at]) * t, gy = g[at + 1] + (g[at + 4] - g[at + 1]) * t, gz = g[at + 2] + (g[at + 5] - g[at + 2]) * t;
      hand[0] = x + (c * gx + s * gz) * k; hand[1] = y + gy * k; hand[2] = z + (c * gz - s * gx) * k; return hand;
    },
    // after the last add() of a frame: whoever was not named has left
    end() {
      let next = null, best = Infinity;
      for (const w of close) { if (w.seenAt !== clock) { release(w); continue; } const b = w.body; if (b.seen && b.distance * (w === lead ? .8 : 1) < best) { best = b.distance * (w === lead ? .8 : 1); next = w; } }
      lead = next; for (const w of close) w.body.least = w === lead ? 0 : 1;
      const most = Math.min(levels.live, CROWD); fit = wantClose > most ? Math.min(3, fit * 1.03) : Math.max(1, fit * .995); return drawn.seen;
    },
    hide() { if (hidden) return; hidden = true; used = 0; for (const w of [...close]) release(w); },
    // called by levels.update(), after the full people have been placed
    draw(c) {
      drawn.seen = 0; if (hidden || !c.out && levels.group.parent !== globalThis.__game?.scene) return; flock.begin(above ? { ...c, tiny: c.tiny * 4 } : c); // from the air everybody is in the plainest shape
      const ball = drawn.ball ||= new stage.THREE.Sphere(new stage.THREE.Vector3(), 1.25);
      for (let i = 0; i < used; i++) {
        const w = list[i]; if (w.body) { drawn.seen++; continue; } if (!w.m.shape.mesh) continue; /* the graphics context came back and the shape is still being built */ ball.center.set(w.x, w.y + .9, w.z); const q = (w.x - c.eye.x) ** 2 + (w.z - c.eye.z) ** 2; let seen = c.frustum.intersectsSphere(ball);
        if (seen && q > HIDE * HIDE && !c.out && behind(w.x, w.y, w.z, 1, c.eye.x, c.eye.z)) seen = false;
        if (!seen && (q > c.shadowRange ** 2 || !c.out && !shades(c.frustum, w.x, w.y, w.z, c.eye.x, c.eye.z))) continue; // only their shadow may still show
        rowsOf(w, rows); if (flock.put(w.m.at, w.x, w.y, w.z, Math.cos(w.yaw), Math.sin(w.yaw), rows[0], rows[1], w.show, w.dye.packed, seen) && seen) drawn.seen++;
      }
      flock.end(shapes);
    },
    dispose() { if (gone) return; gone = true; walkers.hide(); levels.flocks.delete(walkers); for (const m of [...cast, ...guests]) if (m) levels.uncast(m.shape); },
  };
  levels.flocks.add(walkers); return walkers;
}
