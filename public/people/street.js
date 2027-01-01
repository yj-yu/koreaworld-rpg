// Everybody npc.js puts in the street, a shop, a station or a home, drawn with the realistic people. _av on a citizen says that a body
// shows them, _held what npc-places.js leaves out. Without a body, or while its files are on their way, nobody is drawn and the citizen lives on.
import { friends, here } from '../online/place.js';
import { citizenAvatar, NOBODY } from '../npc/citizen-avatar.js';
import { createDriver, inSkirt, seedOf } from './actor.js';
import { createHabits, DRAWN } from './habits.js';
import { createFooting, createWeight } from './feet.js';
import { treadAt } from './treads.js';
import { lookFrom, piece } from './wardrobe.js';
import { getStage, air } from './stage.js';
import { passer, under } from '../visit/hanbok-core.js';
import { schoolAt, strongest, wearing, wearJacket } from './campus.js';

const IN = 1.4, OUT = .9, NEAR = 25; // seconds somebody takes to show or to be gone when that happens in view, further away than NEAR metres (estimated)
const FAR_ENOUGH = 40; // metres from the camera at which somebody in the picture may give up their place
const KEEP = 30; // seconds a person out of the list keeps their shape, in case they come back

// What somebody at work in a shop wears over a shirt: the colour of the shop, an apron where food is made or served.
const APRON = /cook|server|barista|cafe|baker|staff/, WHITE = /doctor|pharm|nurse/;
const CLOTHES = { pharm: ['shirt #dfe6ee', 'coat #f4f5f3'], doctor: ['shirt #c9d8e6', 'coat #f4f5f3'], nurse: ['shirt-short #a8c4cc'], trainer: ['tee #22252b'] };   // no apron: a white coat, a tunic, a dark tee
// Airports: whole uniforms by post, plain and without any company's or office's mark (estimated). '*' is the colour of the post.
const n = (f, m) => ({ f, m }), AIRPORT = {
  'air-ground': n({ wear: ['skirt-knee *', 'blouse #f3f1ec', 'blazer *'], shoes: 'pumps #1c1d20', props: ['neckerchief #c9a24a', 'name-tag #d9c07a'] }, { wear: ['slacks #23262d', 'shirt-tie #f3f1ec', 'blazer *'], shoes: 'derby #1c1d20', props: ['name-tag #d9c07a'] }),
  'air-guide': n({ wear: ['slacks #2b2d32', 'blouse #f3f1ec', 'blazer *'], shoes: 'flats #1c1d20', props: ['neckerchief #e8b84a', 'name-tag #f0f0ec'] }, { wear: ['slacks #2b2d32', 'shirt-tie #f3f1ec', 'blazer *'], shoes: 'derby #1c1d20', props: ['name-tag #f0f0ec'] }),
  'air-security': n({ wear: ['slacks #1b202b', 'police-shirt *'], shoes: 'ankle-boots #17181b', props: ['duty-belt #17181b', 'radio #17181b', 'name-tag #e8e8e4'] }),
  'air-officer': n({ wear: ['slacks #1b202b', 'police-shirt *'], shoes: 'derby #17181b', props: ['name-tag #d9c07a'] }),
  'air-patrol': n({ wear: ['cargo #20242c', 'police-shirt #55738c', 'vest-tactical'], shoes: 'ankle-boots #17181b', props: ['duty-cap #1b202b', 'duty-belt #17181b', 'radio #17181b'] }),
  'air-shop': n({ wear: ['slacks #1f2126', 'blouse #f3f1ec', 'blazer *'], shoes: 'flats #1c1d20', props: ['name-tag #d9c07a'] }, { wear: ['slacks #1f2126', 'shirt-tie #f3f1ec', 'blazer *'], shoes: 'derby #1c1d20', props: ['name-tag #d9c07a'] }),
  'air-clean': n({ wear: ['slacks #3b4a55', 'shirt-short *'], shoes: 'sneakers #e3e3df', props: ['apron #3b4a55', 'cap #3b4a55'] }),
  'air-crew': n({ wear: ['skirt-knee #26304a', 'blouse #f3f1ec', 'blazer #26304a'], shoes: 'pumps #1c1d20', props: ['neckerchief #7fb3c9', 'name-tag #d9c07a'] }, { wear: ['slacks #1d2333', 'shirt-tie #f3f1ec', 'blazer #1d2333'], shoes: 'derby #1c1d20', props: ['duty-cap #1d2333', 'name-tag #d9c07a'] }),
  // a ski house: the ticket desk in fleece, rental and guides in the jacket of the resort. Every resort has its own; this is a plain one (estimate)
  'ski-desk': n({ wear: ['slacks #23262d', 'shirt #f3f1ec', 'fleece *'], shoes: 'sneakers #2a2c30', props: ['name-tag #f0f0ec'] }),
  'ski-rent': n({ wear: ['cargo #24272d', 'sweater #d9d8d3', 'puffer-light *'], shoes: 'winter-boots #24262a', props: ['name-tag #f0f0ec'] }),
  'ski-guide': n({ wear: ['cargo #24272d', 'sweater #d9d8d3', 'puffer *'], shoes: 'winter-boots #24262a', props: ['name-tag #f0f0ec', 'radio #17181b'] }),
};
// Guests of a ski house keep their snow clothes on indoors: a padded jacket, wide trousers, boots. Colours are a guess at an ordinary day.
const SNOW = { over: ['#26292e', '#d9d7d0', '#2c3a52', '#8f3a36', '#6d7378', '#3f6f8a', '#26292e', '#b98f45', '#4d6654', '#c9a0a6', '#5b5268'], legs: ['#22252b', '#2f3a4e', '#d8d6cf', '#4a4d52', '#5d5a44'] };
const snowWear = id => { const q = seedOf('snow:' + id) >>> 0, at = (l, k) => l[(q >>> k) % l.length]; return { gear: { outfit: { wear: ['cargo ' + at(SNOW.legs, 3), 'sweater #cfcdc6', 'puffer ' + at(SNOW.over, 8)], shoes: 'winter-boots ' + at(['#2a2c30', '#e4e2dc', '#6b6f76'], 14), props: (q >>> 18) % 3 ? ['beanie ' + at(SNOW.over, 21)] : [] } } }; };
// Behind the stands of a traditional market: what stallholders put on for a day outdoors, a padded or fleece jacket or a knitted vest
// over a sweater in the cold, a plain top in summer, always with an apron. No name tag, nobody wears one there. Read from
// news pictures and road view of Seoul markets, the shares are an estimate (추정). A fishmonger works in water: a rubber apron from chest to shin, long
// rubber gloves, rubber boots. A fish broker at the auction wears a numbered cap and a thick jacket, no apron.
const STALL = { over: ['#5a3f48', '#2c3a52', '#6b4a3a', '#4d6654', '#3a3c42', '#7a5560', '#26292e', '#55586b'], under: ['#cfcac0', '#8b8d90', '#7a4a4a', '#3a3c42', '#d8c7bd'], legs: ['#22252b', '#2f3440', '#3a3630', '#2a2c31'], feet: ['#2a2c30', '#e3e3df', '#6b6f76'] };
const RUBBERS = ['#a8468f', '#1d2f8f', '#a8468f', '#1c2f4a'], GLOVES = ['#d9b62e', '#d9b62e', '#d9566f'];
export function stallWear(duty, id, colour, season) {
  const q = seedOf('stall:' + id) >>> 0, at = (l, k) => l[(q >>> k) % l.length], cold = season === 'w', warm = season === 's', legs = 'slacks ' + at(STALL.legs, 2);
  const coat = ['fleece ', 'puffer-light ', 'vest ', 'puffer-light ', 'cardigan '][(q >>> 5) % 5] + at(STALL.over, 8), top = warm ? 'tee ' + at(STALL.under, 11) : 'sweater ' + at(STALL.under, 11);
  const wear = warm ? [legs, top] : [legs, top, cold || duty === 'fishbroker' ? coat : coat.replace('puffer-light', 'cardigan')], hat = (q >>> 14) % 10;
  if (duty === 'fishbroker') return { wear, shoes: 'long-boots #17181b', props: ['cap ' + at(['#b23a2e', '#23304a', '#d8b23a'], 17)] };
  if (duty === 'fishmonger') return { wear, shoes: 'long-boots ' + at(['#1f2a4c', '#17181b', '#c9708a'], 20), props: ['apron-rubber ' + at(RUBBERS, 22), 'gloves ' + at(GLOVES, 24), ...(hat < 5 ? ['cap ' + at(STALL.over, 17)] : [])] };
  return { wear, shoes: 'sneakers ' + at(STALL.feet, 20), props: ['apron ' + colour, ...(hat < 2 ? ['cap ' + at(STALL.over, 17)] : cold && hat < 4 ? ['beanie ' + at(STALL.over, 17)] : [])] };
}
const SLIPPERS = ['#8a8d90', '#4a5568', '#b8a78e', '#5f5148'];
const indoors = () => { const a = air(); return a.season === 'w' ? { season: 'm', temp: 16 } : { ...a, wet: false }; };
export function dressFor(a) {
  if (!a.duty && a.sport === 'snow') return snowWear(a.npc?.uuid || a.id || '');
  if (!a.duty) return { ...(a.inside ? indoors() : air()), job: a.arch?.split('-')[1] };          // coats come off indoors
  if (/^(stall|fishmonger|fishbroker)$/.test(a.duty)) return { gear: { outfit: stallWear(a.duty, a.id || a.npc?.uuid || '', a.avatar?.colors?.top || '#3f4a55', air().season) } };
  const c = a.avatar?.colors?.top || '#3f4a55', white = WHITE.test(a.duty), chest = [['name']]; if (!white && APRON.test(a.duty)) chest.unshift(['apron', c]);
  if (a.duty === true) return { gear: { chest }, dye: { top: c, legs: '#23262d', feet: '#1c1d20' } };          // airports: a uniform shirt in the colour of the desk
  const suit = AIRPORT[a.duty], set = suit && (a.avatar?.body === 'm' && suit.m || suit.f); if (set) return { gear: { outfit: { ...set, wear: set.wear.map(w => w.replace('*', c)) } } };
  const wear = CLOTHES[a.duty]; if (wear) return { gear: { chest, wear }, dye: { legs: a.duty === 'nurse' ? '#a8c4cc' : '#2b2d32', feet: a.duty === 'nurse' ? '#ecebe6' : '#1c1d20' } };
  return { gear: { chest, sleeve: white ? '#f1f1ee' : '#e9e6df' }, dye: { top: '#e9e6df', legs: '#2b2d32', feet: '#1c1d20' } };
}
// The plain figure under it: no coat of the season and no trim of the profile.
const work = av => ({ ...av, trim: null, outer: null, top: av.body === 'f' ? 'f-adventurer-top' : 'm-adventurer-top', legs: av.body === 'f' ? 'f-suit-legs' : 'm-suit-legs', feet: av.body === 'f' ? 'f-casual-feet' : 'm-casual2-feet' });

// A student near their campus may have the department jacket on (campus.js). Somebody with a job is no student.
export function campusJacket(look, a, id, age, when = air()) {
  if (a.duty || a.inside || !(age >= 19 && age <= 27) || a.npc?.occupation && !/학생|무직/.test(a.npc.occupation)) return false;
  const q = seedOf('campus:' + id) >>> 0, k = strongest(a.x, a.z); if (!k || (q % 1000) / 1000 >= wearing(when) * Math.min(1, k * 1.5)) return false;
  const school = schoolAt(a.x, a.z, look.sex === 'f', (q >>> 10) % 1000 / 1000); return !!school && wearJacket(look, school, q >>> 3, piece, when.season === 'w');
}

export function createNearAvatars({ scene, THREE, ground, foot }) {
  const cast = new Map(), grip = new THREE.Vector3(), axis = new THREE.Vector3(), tipped = new THREE.Quaternion(); let stage = null, levels = null, off = false, clock = 0, shown = 0;
  let riders = null; // on the scooters of the traffic
  const ready = getStage().then(s => { stage = s; levels = s.levels; if (!off) s.makeRoom = makeRoom; import('../traffic-ext/scooter-people.js').then(m => { if (!off) riders = m.createScooterPeople({ THREE: s.THREE, scene }); }); }).catch(e => console.warn('[people]', e));

  // stepGuest can change an outfit or replace a street body. Wait for
  // step to list the actual diners before fitting anybody at the door.
  let fitting;
  function arriving(guests, live) {
    if (off) return;
    fitting = () => {
      let i = 0;
      levels.arriving(() => {
        if (off || stage.guest || globalThis.document?.hidden || !live()) return;
        while (i < guests.length) {
          const q = guests[i++], e = cast.get(q.npc?.uuid);
          if (e?.listed && e.body.visible && e.a.guestScene === q.guestScene) return e.body;
        }
      });
    };
  }
  function enter(id, a) {
    if (!levels.seats.length && !forget()) return null; // full: nothing to work out
    const raw = a.avatar ?? citizenAvatar(a.npc, a.arch, a.hs0, a.hM), age = +a.npc.age || undefined, hanbok = !a.duty && !a.inside && passer(id, raw.body, age ?? 30, a.x, a.z, globalThis.__game?.clockH?.()); // visitors round the palaces in rented hanbok
    const look = lookFrom(a.duty ? work(raw) : hanbok ? under(raw) : raw, { id, age, ...(hanbok ? { gear: { outfit: hanbok } } : dressFor(a)) });
    if (!hanbok) campusJacket(look, a, id, age);
    if (look.sex === 'm' && look.shoes?.name === 'long-boots') look.shoes = { ...look.shoes, name: 'work-boots' }; // rubber boots of the fish stalls: the long ones are cut for women only
    if (a.inside === 'home') look.shoes = piece('slides', SLIPPERS[seedOf(id) % SLIPPERS.length]); // no street shoes in a Korean home
    let body = levels.add(look, id); if (!body && forget()) body = levels.add(look, id); if (!body) return null;
    const e = { id, body, raw, duty: a.duty, inside: a.inside || false, size: look.scale || 1, driver: createDriver(stage.bank, look, seedOf(id)), a: null, at: clock, dt: 0, deep: a.deep || 0, hands: null, posed: false, gripDirty: false, turn: seedOf(id) % REST, owed: 0, k: 0, weight: createWeight() };
    body.roomGuest = !!(a.inside && a.guestScene);
    body.visible = false; e.habits = createHabits(e.driver.acts, { seed: seedOf(id), skirt: inSkirt(look) });
    e.habits.masked = look.props.some(p => p.name === 'mask');
    const list = () => body.info.bones;
    let held = null;
    body.onPose = bones => {
      held = null;
      e.mood = e.driver.pose({ bones, list: list(), leg: body.leg, bodyY: body.bodyY, look, lap: body.info?.lap }, e.dt, true); const needs = e.driver.acts.needs(), down = e.habits.parked; body.falls = e.driver.acts.playing('knocked_down');
      if (needs.length || down.length || e.hands) (e.hands ||= stage.held.owner({ bones, list: list(), marks: e.driver.marks })).show(needs, down, body.position, body.yaw, body.size, e.dt);
      if (e.a) {
        e.a._held = (e.a._held & DRAWN.dog) | e.habits.drawn;
        table(e);
      }
      if (body.tip) { const b = bones.Body; tipped.fromArray(body.tip); b.position.applyQuaternion(tipped); b.quaternion.premultiply(tipped); } e.dt = 0; e.posed = true;
    };
    // The prop batch starts empty every frame. Decide which hands to use
    // after this frame's visibility and joint rows are known. On a skipped
    // animation tick keep the grip, but place it at the new world position.
    body.onFar = () => {
      const { acts } = e.driver;
      if (e.gripDirty || !held) {
        e.gripDirty = false;
        acts.advance(e.dt); e.dt = 0;
        if (acts.busy || e.habits.parked.length) {
          held ||= {};
          held.on = acts.active(); held.needs = acts.needs();
        } else held = null;
      }
      body.farClip = held ? stage.far.show(body, body.clip, held.on, held.needs, e.habits.parked) : null;
      if (e.a) {
        // A first bake can run out of time for a second prop. Never
        // duplicate one the distant body has already put in the draw.
        let bits = held ? e.habits.drawn : 0;
        if (bits && !stage.far.drew) {
          if (!stage.far.missing?.length) bits = 0;
          else for (const name of stage.far.missing) {
            if (name === 'grocery-bag' || name === 'shopping-bag' || name === e.a.buy?.id) bits &= ~DRAWN.bag;
            else bits &= ~DRAWN[name];
          }
        }
        e.a._held = (e.a._held & DRAWN.dog) | bits;
      }
    };
    cast.set(id, e); return e;
  }
  // The spoon and the cup of the table go where the hand has them.
  const world = (e, p, v) => { const a = e.a, s = e.size, c = Math.cos(a.yaw), n = Math.sin(a.yaw); return v.set(a.x + (c * p[0] + n * p[2]) * s, a._gy + p[1] * s, a.z + (c * p[2] - n * p[0]) * s); };
  function table(e) {
    const { a } = e, s = e.habits.get('spoon')?.arg, d = e.habits.get('drink')?.arg;
    if (s?.grip && a.spoon?.place && s.weight > .98) { const c = Math.cos(a.yaw), n = Math.sin(a.yaw), x = s.axis; a.spoon.place(world(e, s.grip, grip), axis.set(c * x[0] + n * x[2], x[1], c * x[2] - n * x[0])); }
    if (d?.at && a.cup) a.cup.place(world(e, d.at, grip), d.tilt);
  }
  // The person furthest in the past makes room.
  function forget() { let old = null; for (const e of cast.values()) if (!e.listed && (!old || e.at < old.at)) old = e; if (old) leave(old.id, old); return !!old; }
  // For the people of the story (stage.double): one that nobody lists, then the furthest one out of the picture, then the furthest one far away.
  function makeRoom() {
    if (forget()) return true; let far = null, worst = 0; for (const e of cast.values()) { const b = e.body, d = b.distance + (b.seen && b.visible ? 0 : 1000); if (d > FAR_ENOUGH && d > worst) { far = e; worst = d; } }
    if (far) leave(far.id, far); return !!far;
  }
  function leave(id, e) { rest(e); e.hands?.dispose(); levels.remove(id); cast.delete(id); }
  function fade(e) { const k = soft * e.k; if (e.soft !== k) { e.soft = k; levels.fade(e.body, k); } }
  function gone(e) { if (e.a) { e.a._av = 0; e.a._held = NOBODY; e.a = null; } }
  function rest(e) { gone(e); e.body.visible = false; }

  // Somebody behind the player's back or beyond the edge of the picture, too far for their shadow's step to be watched: their
  // clip and habits are worked out on every fourth frame, for all the time in between. Where they stand is right on every frame.
  // In the picture but small, over there: on every second frame.
  const REST = 4, ASIDE = 25, SMALL = 45; let turn = 0, soft = 1;
  const aside = (e, a) => (turn + e.turn) % (e.body.seen ? 2 : REST) !== 0 && e.body.ready && e.body.row < 0 && e.body.distance > (e.body.seen ? SMALL : ASIDE) && !e.deep && !a.deep && a.activity !== 'dog_walk';

  // A room without people of its own still has to be drawn for the friends in it (online/place.js). The street's citizens are put away meanwhile.
  const NOBODIES = [], company = () => friends().length ? here() : null; let lobby = null; // a station where only other players may be
  // One frame of the listed citizens. finish() has to follow before the scene is drawn.
  function step(dt, all, speaker) {
    if (off || !levels) return; clock += dt; turn++; if (stage.guest) return hideAll(); /* a stay room stands on the street: nobody walking there shows inside */ const inn = all[0]?.guestScene ? null : company(); if (inn) all = NOBODIES; stage.room(all[0]?.guestScene || inn?.scene || lobby || scene, all[0]?.guestLayer ?? inn?.layer);
    for (const e of cast.values()) e.listed = false; shown = 0; stage.dogs.begin();
    for (const a of all) {
      if (!a.npc?.uuid || a.ab || !Number.isFinite(a._gy)) continue; const id = a.npc.uuid; let e = cast.get(id), same = false;
      if (e?.listed) continue;                                                                  // the same citizen twice in the list
      if (e && a.avatar && e.raw !== a.avatar) { if (JSON.stringify(e.raw) !== JSON.stringify(a.avatar)) { same = e.body.visible; leave(id, e); e = null; } else e.raw = a.avatar; }
      if (e && (e.duty !== a.duty || e.inside !== (a.inside || false))) { same = e.body.visible; leave(id, e); e = null; }          // changed clothes: work, indoors
      e ||= enter(id, a); if (!e) { a._av = 0; a._held = NOBODY; continue; }
      if (e.a !== a) { gone(e); e.a = a; } e.listed = true; e.at = clock; e.dt = Math.min(.25, e.dt + dt);
      const { body, driver } = e; if (!body.visible) e.k = same || body.roomGuest ? 1 : 0; else if (e.k < 1 && body.ready) e.k = body.seen && body.distance > NEAR ? Math.min(1, e.k + dt / IN) : 1;
      body.visible = soft > .02; fade(e);
      body.tip = a.tip || null; // a seat of a ride carries them along
      if (a._av && aside(e, a)) { e.owed += dt; e.weight.set(a.x, a.z, a.yaw); if (body.footing) { body.footing.reset(); body.footing = null; } body.position.set(a.x, a._gy, a.z); body.yaw = a.yaw; a._av = 1; a._size = e.size; shown++; continue; }
      // Outside the shadow range neither pose callback runs. Age old
      // gestures before starting a new one when the person comes back.
      if (!body.seen && e.dt > dt) { driver.acts.advance(e.dt - dt); e.dt = dt; }
      if (a.tip) e.weight.set(a.x, a.z, a.yaw); const since = dt + e.owed; e.owed = 0; driver.mind.close = body.row >= 0; const line = a === speaker ? a._bt || '' : a.murmur || ''; /* people in a shop talk among themselves */ const on = e.weight.step(dt, a.x, a.z, a.yaw); body.grounded = !a.sit && !a.transfer && !(a.kdT > 0); driver.think(since, !(a.kdT > 0) && (a.gaitMode > 0 || on.speed > .3) ? Math.max(.05, on.speed) : 0, undefined, a, line, body.leg * e.size); a._size = e.size; e.habits.step(a, since, driver.mind.clip, line);
      // Habits can change outside the shadow range, without an onFar
      // call. Refresh the saved hands the next time the body is drawn.
      e.gripDirty = true;
      body.clip = driver.mind.clip.name; body.phase = driver.mind.phase; let y = a._gy;
      // Somebody drawn with joints of their own stands on the slope, step or kerb under each foot. Only those the street puts on the ground: _syT.
      if (foot && body.row >= 0 && body.seen && body.grounded && a._syT != null && !a.buskLift && !a.inside && !a.guestScene) { const g = body.footing = e.footing ||= createFooting(); g.tread = treadAt; y = g.step(dt, on.x, on.z, on.yaw, a._gy, foot, a) + g.drop; } else if (body.footing) { body.footing.reset(); body.footing = null; }
      body.position.set(on.x, y, on.z); body.yaw = on.yaw;
      // Back into the sofa, as far as the thighs reach: a child stays at the front edge.
      const deep = a.deep ? Math.max(0, Math.min(a.deep, .43 * body.leg * e.size - .2)) : 0; if (a.st) a.st.back = deep > .15; e.deep = deep ? Math.min(deep, e.deep + dt) : Math.max(0, e.deep - dt);
      if (e.deep) { body.position.x -= Math.sin(a.yaw) * e.deep; body.position.z -= Math.cos(a.yaw) * e.deep; }
      if (body.row >= 0 && e.mood) { e.mood.smile = Math.max(e.mood.smile, (a.smile || 0) * .5, /^laugh/.test(body.clip) ? .85 : 0); body.mood(e.mood); body.face.look(...driver.eyes(a)); e.mood = null; }
      // No umbrella without anybody while the shape is on its way.
      if (!body.ready) { a._av = 0; a._held = NOBODY; continue; }
      a._av = 1; // far away the arms come out of the baked walks
      const mine = e.posed || !body.seen;
      const dog = a.activity === 'dog_walk' && !a.sit && !(a.kdT > 0) && stage.dogs.walk(id, a, seedOf(id), dt, a.guestScene ? null : ground); a._held = (mine ? e.habits.drawn : 0) | (dog ? DRAWN.dog : 0); e.posed = false; shown++;
    }
    stage.dogs.end();
    if (fitting) { const start = fitting; fitting = null; start(); }
    for (const [id, e] of cast) if (!e.listed) { const b = e.body; if (b.visible && b.ready && b.seen && b.distance > NEAR && (e.k -= dt / OUT) > .02) { gone(e); fade(e); } else rest(e); if (clock - e.at > KEEP) leave(id, e); }
  }
  function hideAll() { fitting = null; for (const e of cast.values()) rest(e); shown = 0; stage?.dogs.begin(); stage?.dogs.end(); const inn = company(); stage?.room(stage.guest || inn?.scene || lobby || scene, inn?.layer); }
  function dispose() { fitting = null; off = true; if (stage?.makeRoom === makeRoom) stage.makeRoom = null; riders?.dispose(); if (levels) for (const [id, e] of cast) leave(id, e); }
  function walkers(visit) {
    for(const e of cast.values())if(e.listed && e.body.visible && e.body.ready && e.body.grounded)visit(e.a,e.body,levels.group.position);
  }
  return { step, walkers, arriving, set soft(k) { soft = k; }, set lobby(o) { lobby = o; }, set beside(o) { if (stage) stage.beside = o; }, finish: () => { if (stage && !off) { riders?.step(); stage.finish(); } }, hideAll, dispose, ready, ownShade: true, get levels() { return levels; }, get busy() { return !levels || levels.pending > 0; }, get count() { return shown; }, get built() { return cast.size; } };
}
