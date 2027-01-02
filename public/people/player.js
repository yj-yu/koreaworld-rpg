// The player's own body with the realistic people. avatar-motion.js still decides what the player is doing (its `mo`: in the
// air, landing, sitting, swimming, fidgeting); this turns that into recorded clips and gestures. What a place wants done with
// the hands comes from the place itself: `st.seat.doing`, or `st.doing` at the wheel, as { do: 'stir', side, arg, table, height, sit, lie, upright, still, off }. With `at` = { point, L, R, ... } (spots of
// the world) the hands go exactly there; `over` is a passing movement laid over the walk (public/interact/hands.js).
import { getStage, air } from './stage.js';
import { createSolo } from './actor.js';
import { lookFrom, piece } from './wardrobe.js';
import { gesture } from './gestures.js';
import { createStroke, STROKE, HOME, carryGoods } from './player-moves.js';
import './contact-moves.js';
import { pickCitizenArchetype } from '../npc/core.js';
import { createWeight } from './feet.js';
import { treadAt, propTreadAt, loadStairs } from './treads.js';
import { current } from '../god/body.js';
import { settle, worn as rented, under, outfitOf } from '../visit/hanbok-core.js';

const game = () => globalThis.__game, npc = () => { const n = game()?.npc; return typeof n === 'function' ? n() : n; }, wait = ms => new Promise(r => setTimeout(r, ms));
const RENT = () => globalThis.__god?.s?.visit?.hanbok; // a hanbok from a rental shop, worn until it goes back (public/visit/hanbok.js)
const PATIENCE = [30000, 8000]; // ms a new body may stay hidden: the first one, one in other clothes
const AIR = 1.6;          // metres above the ground at which nobody shades it any more

export async function createPlayer(host, localSkin) {
  const stage = await getStage(), stroke = createStroke(); let body = null, turn = 0, worn = '', want = null, cue = '', landed = 0, hit = 0, shade = null, layers = 0, jobs = new Set(), state0 = null, indoors0 = false, lent0, citizen = '', first = '', tall = 0, rise = 0, hanbok = '', tried = 0; const railArg = {}, held = new Set(), carried = new Map(), weight = createWeight(16);
  // gestures that last as long as their reason
  const keep = (name, on, options) => { if (on) { held.add(name); return body.acts.start(name, options); } if (held.delete(name)) body.acts.stop(name); };
  if (globalThis.__koopLib?.assetUrl) void loadStairs(globalThis.__koopLib.assetUrl('data/road-structures.bin'));
  const heights = (x, z) => { const t = treadAt(x, z, tall); return t > (game().heightAt?.(x, z) ?? -1e9) + .08 ? t : game().surfaceAt(x, z, tall, 1.2) - (game().st?.mud || 0); }; // mud: how deep the feet are in it (nature/flat-walk.js)
  const propHeights = (x, z) => propTreadAt(game()?.streamer?.collider?.streetDecks, x, z, tall);
  const c = { gaitMode: 0, hdY: 0, eyeYaw: 0, chatGaze: { head: 0, eye: 0 }, sit: false, st: { seatHeight: .45 }, talkT: 0, chat: false };

  // Living as a citizen: the same face and the same clothes as the person who was seen in the street (street.js), until the
  // player dresses them otherwise. Their own avatar never gets anything it was not given.
  async function lookOf(profile, indoors) {
    const id = current(); let n = null; if (id !== 'me') for (let i = 0; i < 20 && !(n = npc()?.life?.n); i++) await wait(100);
    const key = JSON.stringify(profile), who = n ? n.streetId || n.uuid : ''; if (who !== citizen) { citizen = who; first = key; }
    const a = n && npc()?.crowd?.find?.(x => x.npc?.uuid === who), arch = n && (a?.arch || pickCitizenArchetype(n));
    const lent = state0?.costume, set = lent ? null : rented(RENT(), id), look = lookFrom(set ? under(profile) : profile, set ? { ...(n && { id: who, age: +n.age || undefined }), gear: { outfit: outfitOf(set) } } : n ? { id: who, age: +n.age || undefined, ...(key === first && { ...air(), job: arch?.split('-')[1] }) } : {});
    // Clothes lent for a while (state.costume, public/journey/visit/hanbok.js): they go over nothing of the player's own but the body and the hair.
    if (lent?.dress) { const lib = await import('../avatar/look.js'), p = structuredClone(profile), o = lent.dress(p, lib), d = o.gear?.dye, one = x => x && Object.values(x)[0]; delete p.outer;   // 근무복(public/jobs): 얼굴과 머리는 그대로 두고 옷만 바꾼다
      return { look: lookFrom(p, { ...(n && { id: who }), age: +n?.age || undefined, gear: o.gear, dye: d && { top: one(d.top), legs: one(d.legs), feet: one(d.feet), vest: d.top?.Worker_Vest } }), id: who }; }
    if (lent) { look.wear = lent.wear(look.sex).map(([name, hex]) => piece(name, hex)); look.shoes = piece('gomusin', lent.shoes); look.props = (look.props || []).filter(x => /^(beard|glasses)/.test(x.name || x)); }
    if (indoors) look.shoes = { name: 'slides', tint: '#8f8a82' };          // nobody wears street shoes in a Korean home
    return { look, id: who };
  }
  async function dress(profile, indoors) {
    if (settle(RENT(), current())) globalThis.__god.sv?.(); hanbok = rented(RENT(), current())?.id || '';
    const k = JSON.stringify([profile, indoors, current(), hanbok, state0?.costume?.id]); if (k === worn) return; worn = k; const mine = ++turn; let next = null;
    try { const { look, id } = await lookOf(profile, indoors); if (mine !== turn) return; next = await createSolo(stage, look, id); } catch (e) { if (mine === turn) worn = ''; throw e; }
    if (mine !== turn) return next.dispose(); if (localSkin) next.obj.traverse(localSkin); next.step(0);
    await rehearse(next, mine); if (mine !== turn) return next.dispose();
    const seen = body; next.obj.name = 'seoul-quaternius-avatar'; next.obj.userData.settle = () => next.person.settle(0); next.obj.userData.sits = true; next.obj.userData.look = next.look; Object.defineProperty(next.obj.userData, 'person', { value: next.person }); /* for mirror.js; hidden, so that copies of the body do not try to copy it */
    body = next; held.clear(); carried.clear(); jobs = new Set(); cue = ''; layers = 0; shade = next.person.group.getObjectByName('ground'); next.step(0); seen?.dispose();
  }

  // A new body needs shaders of its own, and until those are made nothing of it can be drawn. So the present body, if there is
  // one, walks on, and the new one is drawn a thousand times smaller inside it, until the game has really drawn every part once.
  // Rooms are drawn separately and cannot tell, so nobody waits there, nor while the player is not to be seen.
  async function rehearse(next, mine) {
    const hitch = game()?.zeroHitch, o = next.obj, size = o.scale.x; if (!hitch?.drawnOnce) return host.add(o);
    o.scale.setScalar(size / 1000); o.position.y = 1; host.add(o);
    // A first parcel can be in the hand before its rigid shader has
    // drawn once. Rehearse it beside the hidden rig. Keep it out of
    // the rig's readiness check so the player never waits for a bag.
    const sample = !body && host.visible && host.layers.mask === 1 && game()?.renderer?.isWebGLRenderer
      ? stage.props.hold(next.person, 'shopping-bag', { parent: host }) : null;
    if (sample) {
      sample.object.scale.copy(o.scale);
      sample.object.position.copy(o.position);
      sample.object.castShadow = false;
    }
    try {
      for (const t0 = performance.now(); mine === turn && host.visible && host.layers.mask === 1 && !hitch.drawnOnce(o) && performance.now() - t0 < PATIENCE[body ? 1 : 0];) await wait(30);
    } finally {
      sample?.dispose();
    }
    o.scale.setScalar(size); o.position.y = 0;
  }

  // a spot of the world as the body sees it: metres of its own size, x to its left, z ahead
  function own(p) {
    const at = host.position, k = 1 / ((body.obj.scale.x || 1) * (host.scale.x || 1)), s = Math.sin(host.rotation.y), c0 = Math.cos(host.rotation.y), x = p.x - at.x, z = p.z - at.z;
    return [(x * c0 - z * s) * k - body.obj.position.x * k, (p.y - at.y - body.obj.position.y) * k, (x * s + z * c0) * k - body.obj.position.z * k];
  }

  // Rooms are drawn on a layer of their own. Everything of the body, and whatever it picks up later, follows the player's.
  function layer() { const n = body.obj.children.length + body.person.group.children.length, k = host.layers.mask * 64 + n; if (k === layers) return; layers = k; body.obj.traverse(o => { o.layers.mask = host.layers.mask; }); }

  // The shade on the ground stays on the ground while the feet leave it, and is gone in the water, in bed and on wheels.
  function ground(on, state) {
    if (!shade) return; const size = body.obj.scale.y || 1, up = on && !state.onGround ? Math.max(0, state.pos.y - (game()?.surfaceAt?.(state.pos.x, state.pos.z, state.pos.y) ?? state.pos.y)) : 0;
    shade.visible = on && up < AIR; shade.position.y = .006 - up / size;
  }

  return {
    get body() { return body; },
    wear(profile) { want = profile; return dress(profile, !!state0?.seat?.indoors); },
    // speed in m/s over the ground. gait: 0 standing, 1 walking, 2 running
    update(dt, mo, state, { speed, gait, wave, air }) {
      state0 = state; if (want && (!!state.seat?.indoors !== indoors0 || state.costume?.id !== lent0)) { lent0 = state.costume?.id; indoors0 = !!state.seat?.indoors; dress(want, indoors0).catch(e => console.warn('[people]', e)); }
      if (want && (tried += dt) > .4) { tried = 0; const r = RENT(); if (r?.on > 0 ? r.on < Date.now() || (rented(r, current())?.id || '') !== hanbok : hanbok) dress(want, indoors0).catch(e => console.warn('[people]', e)); }
      if (!body) return false; const asked = state.doing || state.seat?.doing || null, job = asked?.pose ? { ...HOME[asked.k], lie: asked.pose === 'lie' } : asked, falling = mo.fallW > .3, sitting = mo.sitW > .02 || !!job?.sit, swim = mo.swW > .1, fly = state.mode === 'fly', busy = !!job?.do && !job.over;
      const climb = state.swimP?.climb, prone = swim && climb == null;
      keep('leap', mo.jumpW > .15 && !falling && !busy, { arg: { v: (mo.vy || 0) / 5, kind: mo.jv, lead: mo.lead } }); keep('fall', falling && !air && !busy); keep('parachute', air);
      // in flight the whole person is already tipped forwards from outside, so the body itself stays straight
      const flying = keep('fly', fly && speed > 4, { arg: { pitch: .05 } }); if (flying) flying.weight = Math.min(1, speed / 22); keep('hover', fly && speed <= 22);
      const n = swim ? stroke(mo.swPh) : 0, b = keep('breaststroke_swim', prone && mo.swB >= .5), k = keep('crawl_swim', prone && mo.swC >= .5); if (b) b.t = n * STROKE.breaststroke - dt; if (k) k.t = n * STROKE.crawl - dt;
      keep('tread', prone && mo.swB < .5 && mo.swC < .5); keep('climb_out', climb != null, { arg: { k: climb } }); keep('book', (mo.readF || 0) > .2);
      // the place's own movements. Those with an end start over for as long as they are asked for
      const list = job?.do ? [].concat(job.do) : []; if (job?.at) for (const k in job.at) job.arg[k] = own(job.at[k]); for (const x of jobs) if (!list.includes(x)) { jobs.delete(x); body.acts.stop(x); }
      for (const x of list) { const g = gesture(x); if (!g) continue; jobs.add(x); const a = body.acts.start(x, { side: job.side || 'R', arg: job.arg || (job.height ? { height: job.height } : null), seconds: 1e9, out: .15 }); if (g.seconds && a.t > g.seconds) a.t -= g.seconds; if (job.fresh) a.t = 0; } if (job?.fresh) job.fresh = false;
      const hands = state.seat ? state.seat.hands : state.rainHands;
      const free = state.mode === 'walk' && !busy && !swim && !fly && !falling && !state.bike;
      const street = free && !state.seat, g = street && game();
      const order = g && !state.metro && !state.stay && !state.home?.active && !g.interact?.inside && !g.traffic?.riding && g.map?.mission?.();
      carryGoods(body, carried, host, free ? hands || state.hands : null, dt, street, order);
      if (mo.landT > 0 && landed <= 0 && !busy) body.acts.start('land', { arg: { force: mo.landS } }); landed = mo.landT; if (mo.hitT > 0 && hit <= 0) body.acts.start('hit'); hit = mo.hitT;
      const rail = street ? state.handrail : null; if (rail) { railArg.both = rail.two; railArg.rise = rail.rise; if (rail.two) { railArg.L = own(rail.L); railArg.R = own(rail.R); } else railArg.point = own(rail[rail.side]); } keep('hold_rail', rail, rail && { side: rail.side, arg: railArg });
      const now = !rail && mo.fid && !carried.size && !job?.do && !state.inTalk && !state.bike ? mo.fid.k : ''; if (now !== cue) { if (cue) body.acts.stop(cue); if (now) body.acts.start(now, { side: mo.fid.s > 0 ? 'R' : 'L' }); cue = now; }
      const still = swim || fly || air || falling || !!state.bike || state.mode === 'drive' || !!job?.still, high = job?.sit || mo.seatHeight; c.gaitMode = still || sitting ? 0 : gait; c.sit = sitting && !!high;
      if (c.sit) { c.st.seatHeight = high; c.st.table = job?.table ?? (mo.tableYaw != null ? .72 : undefined); c.st.tableYaw = asked?.tableYaw; }
      const chat = state.lifeChat, calm = mo.idleW > .1 && !busy; c.hdY = (mo.listenYaw || 0) + (calm ? mo.lookC[0] * mo.idleW : 0) + (busy ? 0 : mo.turn * .3); c.chatGaze.head = (mo.listenPitch || 0) + (calm ? mo.lookC[1] * mo.idleW : 0); c.eyeYaw = chat?.yaw || 0; c.chatGaze.eye = chat?.eye || 0; c.chat = !!chat;
      // a lean of the whole person about their toes: this body bends its back instead
      body.obj.rotation.x = job?.upright ? -host.rotation.x : 0; ground(!(swim || fly || air || job?.lie || state.bike || state.mode === 'drive' || job?.off), state);
      // Position and camera answer the keys at once; only the body is up to a hand's breadth or two behind and settles.
      const afoot = !still && !sitting && (!job || !!job.over), at = host.position, yaw = host.rotation.y, by = state.carried;
      if (by) { if (Math.abs(by.x) + Math.abs(by.z) < 5) { weight.x += by.x; weight.z += by.z; } by.x = by.z = 0; }                    // moved by the car or ship underfoot: no step of their own
      if (!afoot) weight.set(at.x, at.z, yaw); else weight.step(dt, at.x, at.z, yaw);
      const dx = weight.x - at.x, dz = weight.z - at.z, s = Math.sin(yaw), k0 = Math.cos(yaw); body.obj.position.x = dx * k0 - dz * s; body.obj.position.z = dx * s + dz * k0;
      // Up and down a step the position jumps; the body takes a moment for it, and stands as low as its lower foot needs.
      const jump = at.y - tall; tall = at.y; if (!afoot || !state.onGround) rise = 0; else { if (Math.abs(jump) > .03 && Math.abs(jump) < .45) rise = Math.max(-.4, Math.min(.4, rise - jump)); rise *= Math.exp(-11 * dt); } body.obj.position.y = rise + body.down;
      const floor = afoot && state.onGround ? game()?.surfaceAt?.(at.x, at.z, at.y, 1.2) : NaN;
      const onProp = floor < tall - .001 && game()?.streamer?.collider?.footingAt?.(at, floor, tall + .001) >= tall - .001;
      body.ground = onProp ? propHeights : Math.abs(floor - tall) < .3 ? heights : null;
      body.afoot = afoot && !!state.onGround && !falling;
      const pace = still || sitting ? 0 : !afoot ? speed : gait > 0 || weight.speed > .3 ? Math.max(.05, weight.speed) : 0;
      c.pace = speed; body.step(dt, pace, wave ? 'wave' : undefined, c, chat?.line || '');
      // The gesture has solved the hand in body coordinates. The host owns
      // the utensil and keeps drawing it in its original place setting.
      if (job?.do === 'spoon' && job.arg?.grip) job.placeSpoon?.(host, body.obj);
      layer(); return true;
    },
    shadow(on) { body?.person.group.traverse(o => { if (o.isMesh && /^(skin|hair|props)$|^cloth-/.test(o.name)) o.castShadow = on; }); },
    dispose() { turn++; body?.dispose(); body = null; worn = ''; },
  };
}
