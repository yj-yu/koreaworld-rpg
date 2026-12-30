// The squad exercise with MILES laser gear in the mock town (시가지 교장): gear at the desk, two squads of ten, computer trainees in every
// place no player has taken. Nobody is hurt: a hit only makes the vest say 경상, 중상 or 사망, and nothing here touches the player's
// health, the police or the citizens. The rules are in miles-rules.js, the trainees in miles-squad.js, what is worn in miles-gear.js.
//
//   const m = await openMiles({ THREE, scene, coll, arena, walls, toast, sayAt, onDone });   m.near(x, z, out)   m.step(dt, P)   m.close()   m.busy
//     arena   { id, x, z, y(x, z), bounds, starts: { blue, red }, flag, desk }    walls: [{ pts, low, top }], what stops a laser (grounds/plan.js walls)
//     onDone({ side, won, hits, state, seconds })   once when a round has ended, or when somebody who is out hands the gear in; not after leaving midway
//
// Everybody in the channel sees the same round without help from the server: it follows from its starting time (miles-squad.js), and each
// player's word (globalThis.__koopMiles.token, sent as part of the look by online/univ-online.js) says which place they hold and who is out.
import { SQUAD, ROUNDS, RULE, SHAPE, FINE, LIGHT, SERIOUS, STEP, lot, verdict, zoneOf, sideOf, hitBody, createWorld, pack, unpack } from './miles-rules.js';
import { createGround, createBout, JOG } from './miles-squad.js';
import { COLOUR, MOVES, PLAIN, geared } from './miles-gear.js';
import { openHud, SAID, HITS } from './miles-hud.js';
import { loadPerson, releaseCitizen, keepDoing } from '../../npc/citizen-double.js';
import { lock } from '../../life/carried.js';
import { samePlayer } from '../../lib/visitor.js';
import { serviceClock } from '../../metro/metro-clock.js';

const { sin, cos, atan2, hypot, min, max, abs, PI, floor, ceil, exp } = Math;
const wrap = a => atan2(sin(a), cos(a)), REACH = 2.4, SHOW = 10, BEHIND = 25, GAP = { single: .16, burst: .09 }, SPREAD = { still: .003, moving: .014 }, OUT_WALK = 1.35, WAIT = 3.5; // m, s, m, s between shots, rad, m/s, s

export async function openMiles({ THREE, scene, arena, walls = arena.walls || [], toast = () => {}, sayAt = () => {}, onDone = () => {} }) {
  const G = () => globalThis.__game, st = () => G().st, clock = serviceClock(), seconds = () => clock.now() / 1000, cue = (name, gain, x, z, o) => globalThis.__koopSfx?.cue(name, gain, x, z, { own: true, ...o });
  const place = { bounds: arena.bounds, ground: arena.y(arena.x, arena.z), starts: [arena.starts.blue, arena.starts.red], flag: arena.flag }, world = createWorld(walls), B = arena.bounds, uniform = await import('./uniform.js').catch(() => null);
  let ground = null, S = null, me = null, hud = null, closed = false, peers = [], peerT = 0, sleeper = 0; clock.sync();
  const humans = new Map(), heard = new Map(), marks = makeMarks();

  // ---- one box drawn many times: the flag and its pole, the sign over the own squad, a blink at a muzzle ----
  function makeMarks() {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x202020 }), 44), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(); let n = 0;
    mesh.frustumCulled = false; mesh.castShadow = false; mesh.count = 0; mesh.name = 'miles-marks'; mesh.visible = false; scene.add(mesh);
    return { mesh, begin() { n = 0; }, box(x, y, z, a, b, d, yaw, tilt, colour, k = 1) { if (n >= 44) return; mesh.setMatrixAt(n, m.compose(p.set(x, y, z), q.setFromEuler(e.set(0, yaw, tilt, 'YXZ')), s.set(a, b, d))); mesh.setColorAt(n++, c.set(colour).multiplyScalar(k)); },
      end() { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }, close() { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.(); } };
  }

  // ---- a round ----
  function open(start) {
    shut(); ground ||= createGround(place, world);
    S = { start, bout: createBout(place, world, ground, start), men: Array.from({ length: 20 }, (_, slot) => ({ slot, n: null, x: 0, z: 0, yaw: 0, arg: { low: 0, pitch: 0, kick: 0 }, kick: 0, flash: 0, pose: {}, out: null, rest: 0 })), plan: 0, overAt: 0, loading: false };
  }
  function shut() { if (S) for (const m of S.men) releaseCitizen(m.n); S = null; }
  const time = () => S ? seconds() - S.start * STEP : 0;
  function dressed(slot) {
    return look => {
      const id = `miles-${S.start}-${slot}`; let r = uniform?.reservist?.(look, id);
      if (!r) { const age = 22 + look.hashOf(id) % 9; r = { profile: look.archAvatar({ uuid: id, age }, 'kr-office-m', { ht: look.hashOf(id) % 3 - 1 }), opts: { id, age, gear: PLAIN } }; }
      return { profile: r.profile, opts: geared(r.opts, sideOf(slot)) };
    };
  }
  // one body after the other, the own squad and the nearest first
  function bodies() {
    if (S.loading) return; const own = me?.side ?? 0, next = S.men.filter(m => !m.n && !humans.has(m.slot)).sort((a, b) => (sideOf(a.slot) !== own) - (sideOf(b.slot) !== own) || a.slot - b.slot)[0]; if (!next) return;
    const now = S, n = next.n = { o: new THREE.Group(), own: true }; now.loading = true; n.o.visible = false; scene.add(n.o); loadPerson(n, dressed(next.slot), G()).finally(() => { now.loading = false; const root = n.d?.obj.getObjectByName('Root'); if (root) root.visible = false; }); // the joints are empty groups: the renderer need not walk through them
  }

  // ---- players ----
  const word = () => me && S ? pack({ slot: me.slot, state: me.state, low: me.low, start: S.start, down: S.bout.down, target: me.target, hits: me.told, shots: me.shots }) : '';
  function listen() {
    const now = seconds(), id = G().online?.status?.().id; peers = (G().online?.miles?.() || []).map(p => ({ ...p, w: unpack(p.text, now) })).filter(p => p.w); humans.clear(); let start = null;
    for (const p of peers) if (now < p.w.start * STEP + RULE.bout && (start == null || p.w.start < start)) start = p.w.start;
    if (me && time() < 0 && start != null && start < S.start && start * STEP > now + 3) { const { side, slot } = me; open(start); me.slot = slot; me.side = side; }          // somebody else was a little earlier: theirs counts
    if (!me) { const here = hypot(st().pos.x - arena.x, st().pos.z - arena.z) < 95; if (start != null && here) { if (S?.start !== start) open(start); } else if (S && (start == null || !here)) shut(); }
    if (!S) return;
    for (const p of peers) {
      if (p.w.start !== S.start) continue; const other = humans.get(p.w.slot);
      if (me && p.w.slot === me.slot && String(p.id) < String(id)) { const free = freeSlot(me.side); if (free != null) { me.slot = free; if (time() < 0) stand(); } }                // two took one place: one moves over
      if (!other || String(p.id) < String(other.id)) humans.set(p.w.slot, { id: p.id, x: p.x, y: p.y, z: p.z, low: p.w.low, moving: p.speed > .5, speed: p.speed, state: p.w.state, mine: false, peer: p });
      S.bout.put(p.w.down); if (p.w.state >= SERIOUS) S.bout.put(1 << p.w.slot);
      const h = heard.get(p.id) || heard.set(p.id, { hits: p.w.hits, shots: p.w.shots, aim: 0 }).get(p.id), shots = (p.w.shots - h.shots + 36) % 36, hits = (p.w.hits - h.hits + 36) % 36; h.shots = p.w.shots; h.hits = p.w.hits; h.aim -= .1;
      if (shots) { h.aim = 2; cue('miles_shot', .4, p.x, p.z, { rate: .97 + .06 * Math.random() }); }
      if (me && hits && hits < 6 && p.w.target === me.slot && sideOf(p.w.slot) !== me.side) for (let i = 0; i < hits; i++) struck(zoneOf(lot(S.start, p.w.hits - i, p.w.slot, 11)), lot(S.start, p.w.hits - i, p.w.slot, 12));
    }
    if (me) humans.set(me.slot, me.body);
    for (const m of S.men) if (m.n && humans.has(m.slot)) { releaseCitizen(m.n); m.n = null; }
  }
  // somebody new steps into the place of a trainee who is still in
  function freeSlot(side) { for (let i = 0; i < SQUAD; i++) { const s = side * SQUAD + i; if (!humans.has(s) && !(S?.bout.isDown(s))) return s; } return null; }

  // ---- taking and handing in the gear ----
  const joinable = () => S && !S.bout.over && time() < RULE.bout - 60;
  function take() {
    if (me || closed || st().mode !== 'walk') return; listen(); if (!joinable()) open(ceil((seconds() + RULE.brief) / STEP));
    const n = [0, 0]; for (const s of humans.keys()) n[sideOf(s)]++; const side = n[1] < n[0] ? 1 : 0, slot = freeSlot(side) ?? freeSlot(1 - side); if (slot == null) return toast('지금은 자리가 없어요. 다음 판을 기다려 주세요');
    const s = st(), P = s.pos; me = { slot, side: sideOf(slot), state: FINE, lights: 0, hits: 0, told: 0, shots: 0, rounds: ROUNDS, burst: false, low: false, k: 0, aim: 0, scope: false, held: false, queue: 0, gap: 0, kick: 0, flash: 0, target: null, near: 0, done: false,
      body: { x: P.x, y: P.y, z: P.z, low: false, moving: false, speed: 0, state: FINE, mine: true }, owns: samePlayer({ G }), from: s.tpFrom, was: { costume: s.costume, mul: s.walkMul, fov: G().camera.fov }, doing: { do: 'rifle_low', over: true, still: false, arg: { low: 0, pitch: 0, kick: 0, walks: false } }, at: { x: P.x, z: P.z }, joined: seconds() };
    s.costume = { id: `miles-${me.side}`, dress: p => geared(uniform?.PLAYER?.dress(p) || { gear: PLAIN }, slot < SQUAD ? 0 : 1) };
    hud = openHud({ fire: down => trigger(down), low: () => crouch(), mode: () => mode(), leave: () => leave() }); lock('miles', true); for (const k of ['miles_shot', 'miles_near', 'miles_out']) cue(k, 0); listenKeys(true);
    sayAt(arena.desk.x, place.ground, arena.desk.z, '헬멧과 조끼의 감지기를 확인하고 자기 분대 자리로 가세요'); hud.veil(true); const mine = me; setTimeout(() => { if (me !== mine) return; stand(); hud.veil(false); }, 320);
  }
  function stand() { const p = S.bout.spot(me.slot), s = st(); s.pos.set(p.x, place.ground, p.z); G().velVec?.set(0, 0, 0); s.yaw = p.yaw; s.camYaw = p.yaw + PI; s.camPitch = .06; me.at.x = p.x; me.at.z = p.z; }
  function leave(note = '장비를 반납했어요') {
    if (!me) return; const s = st(), m = me; listenKeys(false); me = null; lock('miles', false); hud?.close(); hud = null; if (s.doing === m.doing) s.doing = null; if (s.costume?.id?.startsWith('miles-')) s.costume = m.was.costume || null; s.walkMul = m.was.mul;
    const c = G().camera; if (c.fov !== m.was.fov) { c.fov = m.was.fov; c.updateProjectionMatrix(); } globalThis.__koopMiles = null; if (note) toast(note);
  }
  function report(won) { if (me.done) return; me.done = true; onDone({ side: me.side ? 'red' : 'blue', won, hits: me.hits, state: ['fine', 'light', 'serious', 'dead'][me.state], seconds: Math.round(max(0, time())) }); }
  const handIn = () => { report(false); leave(); };

  // ---- keys: only while the gear is on ----
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || ''), eat = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  const crouch = () => { if (me.state < SERIOUS) me.low = !me.low; }, mode = () => { me.burst = !me.burst; cue('latch', .12); }, trigger = down => { if (!me) return; if (down && !me.held) me.queue = me.burst ? 3 : 1; me.held = down; };
  const DOWN = { KeyQ: () => trigger(true), KeyT: crouch, KeyN: mode };
  const onDown = e => { if (!DOWN[e.code] || e.metaKey || e.ctrlKey || e.altKey || typing()) return; eat(e); if (!e.repeat) DOWN[e.code](); }, onUp = e => { if (e.code === 'KeyQ') { trigger(false); } };
  const onMouse = e => { if (!document.pointerLockElement || e.target !== document.pointerLockElement) return; if (e.button === 0) { eat(e); trigger(true); } else if (e.button === 2) { eat(e); me.scope = true; } }, offMouse = e => { if (e.button === 0) trigger(false); else if (e.button === 2 && me) me.scope = false; }, onBlur = () => { trigger(false); if (me) me.scope = false; };
  function listenKeys(on) { const f = on ? 'addEventListener' : 'removeEventListener'; for (const [k, g] of [['keydown', onDown], ['keyup', onUp], ['mousedown', onMouse], ['mouseup', offMouse], ['blur', onBlur]]) globalThis[f](k, g, true); }

  // ---- a hit on the player's own vest ----
  function struck(zone, r) {
    if (!me || me.state >= SERIOUS || S.bout.over) return; const v = verdict(zone, r, me.lights); hud.struck(); globalThis.navigator?.vibrate?.(v === LIGHT ? 60 : 200);
    if (v === LIGHT) { me.lights++; me.state = LIGHT; cue('miles_near', .5); toast('판정: 경상. 걸음이 느려집니다. 한 번 더 맞으면 아웃입니다'); }
    else { me.state = v; me.low = me.scope = me.held = false; me.queue = 0; S.bout.put(1 << me.slot); cue('miles_out', .5); toast(v === SERIOUS ? '판정: 중상. 아웃입니다. 다친 곳은 없어요' : '판정: 사망. 아웃입니다. 다친 곳은 없어요'); }
    me.body.state = me.state;
  }

  // ---- the player's own laser: from the middle of the picture to what is there, then from the rifle to that spot ----
  const F = { x: 0, y: 0, z: 0 }, eye = { x: 0, y: 0, z: 0 }, end = { x: 0, y: 0, z: 0 };
  function first(o, d, far) { // the first foe on the way, or null, and how far the way is free
    const b = { x: o.x + d.x * far, y: o.y + d.y * far, z: o.z + d.z * far }, k = world.ray(o, b); let free = min(1, k) * far, hit = null; if (d.y < 0) free = min(free, (place.ground - o.y) / d.y);
    const ray = { x: o.x, y: o.y, z: o.z, dx: d.x, dy: d.y, dz: d.z };
    for (let s = me.side ? 0 : SQUAD, n = s + SQUAD; s < n; s++) { const w = humans.get(s); if (w ? w.state >= SERIOUS : S.bout.isDown(s)) continue; const p = w || S.men[s].pose, h = hitBody(ray, p, p.low, 1.12); if (h && h.t < free && (!hit || h.t < hit.t)) hit = { ...h, slot: s, human: !!w }; }
    return { free, hit };
  }
  function shoot() {
    const cam = G().camera.position, moving = me.body.moving, wide = (moving ? SPREAD.moving : SPREAD.still) * (me.scope || me.low ? .5 : 1), a = lot(S.start, me.shots, me.slot, 21) * 2 * PI, r = wide * lot(S.start, me.shots, me.slot, 22);
    const seen = first(cam, F, RULE.range + 4), far = max(2.5, seen.hit?.t ?? seen.free), y = st().yaw; end.x = cam.x + F.x * far; end.y = cam.y + F.y * far; end.z = cam.z + F.z * far;
    let dx = end.x - eye.x, dy = end.y - eye.y, dz = end.z - eye.z; const l = hypot(dx, dy, dz) || 1; dx = dx / l + cos(a) * r * cos(y); dz = dz / l - cos(a) * r * sin(y); dy = dy / l + sin(a) * r; const u = hypot(dx, dy, dz), hit = first(eye, { x: dx / u, y: dy / u, z: dz / u }, RULE.range).hit;
    me.shots++; me.rounds--; me.kick = 1; me.flash = .05; me.aim = 2; cue('miles_shot', .55, undefined, undefined, { rate: .97 + .06 * Math.random() }); globalThis.__koopFeel?.(.03);
    if (!hit) return; me.hits++;
    if (hit.human) { me.target = hit.slot; me.told++; hud.hit(HITS[0]); } else hud.hit(HITS[S.bout.hit(hit.slot, hit.zone, lot(S.start, me.shots, hit.slot, 23))]);
    cue('miles_near', .2, undefined, undefined, { rate: 1.25 });
  }

  // ---- every frame, the player ----
  function player(dt, t) {
    const s = st(), P = s.pos, g = G(), v = g.velVec, sp = v ? hypot(v.x, v.z) : 0, o = me.body, out = me.state >= SERIOUS, live = t >= 0 && !S.bout.over;
    if (!me.owns()) return leave(''); if (s.mode !== 'walk' || s.tpFrom !== me.from || s.metro || hypot(P.x - me.at.x, P.z - me.at.z) > 12 && seconds() - me.joined > 1) return leave('교장을 벗어나 장비를 반납했어요'); me.at.x = P.x; me.at.z = P.z;
    if (P.x < B.x0 - 5 || P.x > B.x1 + 5 || P.z < B.z0 - 5 || P.z > B.z1 + 5) return leave('교장을 벗어나 장비를 반납했어요');
    Object.assign(o, { x: P.x, y: P.y, z: P.z, low: me.low, moving: sp > .4, speed: sp }); me.k += ((me.low ? 1 : 0) - me.k) * min(1, dt * 9);
    s.walkMul = t < 0 ? .0001 : (me.state === LIGHT ? RULE.slow : 1) * (me.low ? .55 : me.scope ? .7 : 1);          // before the start everybody stays in their place

    // where the picture looks, and the camera over the right shoulder. In first person it only goes down with the knees
    const cam = g.camera, cp = cos(s.camPitch), y = s.camYaw; F.x = -sin(y) * cp; F.y = -sin(s.camPitch); F.z = -cos(y) * cp;
    const h = SHAPE.up.eye + (SHAPE.low.eye - SHAPE.up.eye) * me.k; eye.x = P.x + cos(y) * .12; eye.y = P.y + h; eye.z = P.z - sin(y) * .12;
    if (g.cj?.fp) cam.position.y -= (SHAPE.up.eye - SHAPE.low.eye) * me.k;
    else {
      const d = me.scope ? 1.2 : 2.5, side = (me.scope ? .42 : .55) * min(1, cam.aspect * .85 + .1), from = { x: P.x, y: P.y + h + .1, z: P.z }, to = { x: P.x + cos(y) * side - F.x * d, y: from.y + .08 - F.y * d, z: P.z - sin(y) * side - F.z * d }, k = max(.12, min(1, world.ray(from, to)) * (world.ray(from, to) < 1 ? .88 : 1));
      cam.position.set(from.x + (to.x - from.x) * k, max(place.ground + .25, from.y + (to.y - from.y) * k), from.z + (to.z - from.z) * k); cam.lookAt(cam.position.x + F.x, cam.position.y + F.y, cam.position.z + F.z);
    }
    me.fov = (me.fov ?? 65) + ((me.scope ? 42 : 62) - (me.fov ?? 65)) * min(1, dt * 12); if (abs(cam.fov - me.fov) > .01) { cam.fov = me.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();

    // the trigger
    me.gap -= dt; me.kick *= exp(-dt * 16); me.flash -= dt; me.aim -= dt; if (me.held && !out && live) me.aim = max(me.aim, .5);
    if (!live || out) me.queue = 0; else if (me.queue > 0 && me.gap <= 0) { if (me.rounds > 0) { shoot(); me.queue--; me.gap = me.burst && me.queue ? GAP.burst : GAP.single; } else { me.queue = 0; me.gap = .4; cue('latch', .15); hud.hit('레이저를 다 썼습니다'); } }
    // the body: the rifle up while aiming, facing where the picture looks
    const up = !out && t > -2 && !S.bout.over && (me.aim > 0 || me.scope || me.low && sp < .4), a = me.doing.arg; me.doing.do = out ? 'rifle_out' : up ? 'rifle_aim' : 'rifle_low'; a.low = me.k; a.kick = me.kick; a.walks = sp > .4; a.pitch = up ? -s.camPitch : 0; me.doing.still = up && sp < .4;
    if (up) s.yaw += wrap(y + PI - s.yaw) * min(1, dt * 16); if (!s.doing || s.doing === me.doing || /^(guard|jab|cross|hook)$/.test(s.doing.do)) s.doing = me.doing;

    hud.show({ left: S.bout.left(humans), clock: t < 0 ? RULE.bout : RULE.bout - t, side: me.side, flag: { ...S.bout.flag, need: RULE.flagHold }, rounds: me.rounds, burst: me.burst, state: me.state, low: me.low, out, live }, dt);
    if (t < 0) hud.brief(ceil(-t), RULE.flagHold);
    else if (S.bout.over) { if (!S.overAt) S.overAt = seconds(); report(S.bout.over.won === me.side); hud.result(S.bout.over, me); if (seconds() - S.overAt > SHOW) leave(); }
    else if (out) hud.card(SAID[me.state], '총을 든 채로 교장을 걸어 나가면 아무도 겨누지 않습니다', '끝까지 지켜보거나 장비 반납을 누르세요'); else hud.card('');
  }

  // ---- every frame, the trainees ----
  const spot = { x: 0, y: 0, z: 0 }, ray = { x: 0, y: 0, z: 0 };
  function sunward() { const s = G().sun, a = s?.position, b = s?.target?.position; if (!b) return null; const l = hypot(a.x - b.x, a.y - b.y, a.z - b.z) || 1; ray.x = (a.x - b.x) / l; ray.y = (a.y - b.y) / l; ray.z = (a.z - b.z) / l; return ray; }
  function trainees(dt, t) {
    const cam = G().camera, e = cam.matrixWorld.elements, P = st().pos, sun = sunward(); sleeper++;
    for (const m of S.men) {
      if (humans.has(m.slot)) continue; const p = S.bout.pose(m.slot, max(0, t), m.pose), down = S.bout.isDown(m.slot); let speed = p.moving ? JOG : 0, yaw = p.yaw, act = p.moving || t < 0 ? 'rifle_low' : 'rifle_aim', pitch = 0; m.kick *= exp(-dt * 16); m.flash -= dt;
      if (S.bout.over && !m.stop) m.stop = { x: p.x, z: p.z, yaw: m.yaw };
      if (down) { // out: they wait a moment with a hand up and then walk back to their own side
        m.out ||= { x: m.set ? m.x : p.x, z: m.set ? m.z : p.z, t: 0, i: 1, way: null }; const w = m.out; w.t += dt; p.low = false; act = 'rifle_out'; speed = 0; yaw = m.yaw;
        if (w.t > WAIT) { if (!w.way && !S.busy) { S.busy = true; const q = S.bout.spot(m.slot); w.way = ground.way(ground.nearest(w.x, w.z), ground.nearest(q.x, q.z)) || []; } const tx = w.way?.[w.i * 2], tz = w.way?.[w.i * 2 + 1]; if (tx != null) { const dx = tx - w.x, dz = tz - w.z, d = hypot(dx, dz), go = OUT_WALK * dt; if (d <= go) w.i++; else { w.x += dx / d * go; w.z += dz / d * go; } speed = OUT_WALK; yaw = atan2(dx, dz); } }
        p.x = w.x; p.z = w.z;
      } else if (m.stop) { Object.assign(p, m.stop, { low: false, moving: false }); speed = 0; act = 'rifle_low'; }
      else { const a = S.bout.aim[m.slot]; if (a && t < a.until) { yaw = atan2(a.x - p.x, a.z - p.z); act = 'rifle_aim'; } }
      m.x = p.x; m.z = p.z; m.yaw = m.set ? m.yaw + wrap(yaw - m.yaw) * min(1, dt * 10) : yaw; m.set = true; m.arg.low += ((p.low ? 1 : 0) - m.arg.low) * min(1, dt * 7); m.arg.kick = m.kick; m.arg.walks = speed > 0; m.arg.pitch = pitch;
      const n = m.n; if (!n?.d) continue;
      // wholly behind a house of the town: not drawn. Nearer ones stay ready, they may step round the corner in a moment (as in people/levels.js)
      if ((sleeper + m.slot) % 4 === 0 || m.hid == null) { spot.x = p.x; spot.y = place.ground; spot.z = p.z; m.hid = hypot(p.x - cam.position.x, p.z - cam.position.z) > BEHIND && world.hides(cam.position, spot, sun); }
      n.o.visible = !m.hid; n.o.position.set(p.x, place.ground, p.z); n.o.rotation.y = m.yaw; keepDoing(n, act, { arg: m.arg });
      // those behind the camera move on less often
      const dx = p.x - cam.position.x, dz = p.z - cam.position.z, back = m.hid || dx * e[8] + dz * e[10] > 3, far = hypot(p.x - P.x, p.z - P.z); m.rest += dt; if ((back ? 6 : far > 45 ? 2 : 1) > 1 && (sleeper + m.slot) % (back ? 6 : 2)) continue; n.d.step(min(.2, m.rest), speed); m.rest = 0;
    }
  }
  // other players keep their own body (online/univ-online.js); here it only gets the rifle and the movements
  function others() { for (const w of humans.values()) { const p = w.peer, A = p?.acts; if (!A) continue; const h = heard.get(p.id), out = w.state >= SERIOUS, name = out ? 'rifle_out' : h?.aim > 0 || w.low && !w.moving ? 'rifle_aim' : 'rifle_low'; for (const k of MOVES) if (k !== name) A.stop(k); A.start(name, { arg: { low: w.low ? 1 : 0, walks: w.moving, pitch: 0, kick: 0 }, seconds: 1e9 }); if (h) h.acts = A; } }
  function quiet() { for (const [id, h] of heard) if (!peers.some(p => p.id === id)) { for (const k of MOVES) h.acts?.stop(k); heard.delete(id); } }

  function event(e) {
    const m = S.men[e.slot]; if (!m) return; m.kick = 1; m.flash = .05; if (lot(e.slot, floor(time() * 2), 3) < .55) cue('miles_shot', .34, m.x, m.z, { rate: .96 + .08 * Math.random() });
    if (!me || e.to !== me.slot || me.state >= SERIOUS) return; if (e.hit) struck(e.zone, e.r); else if (e.r < .3 && me.near <= 0) { me.near = 1.2; cue('miles_near', .16); }
  }
  function draw() {
    marks.begin(); const y = place.ground, f = arena.flag, side = S.bout.over?.why === 'flag' ? S.bout.over.won : S.bout.flag.side, top = 2.1; marks.box(f.x, y + top / 2, f.z, .035, top, .035, 0, 0, '#c9ccd0', .8); marks.box(f.x + .33, y + top - .25, f.z, .62, .42, .012, 0, .02, side == null ? '#e9e6da' : COLOUR[side], .85);
    for (const m of S.men) if (m.flash > 0 && m.n?.d) marks.box(m.x + sin(m.yaw) * 1.05, y + (m.pose.low ? 1 : 1.45), m.z + cos(m.yaw) * 1.05, .07, .07, .1, m.yaw, .7, '#ffd890', 4);
    if (me) for (let i = 0, s = me.side * SQUAD; i < SQUAD; i++, s++) { if (s === me.slot) continue; const w = humans.get(s), p = w || S.men[s]; if (w ? w.state >= SERIOUS : S.bout.isDown(s)) continue; marks.box(p.x, (w ? w.y : y) + 2.12 - (w ? w.low : p.pose.low ? 1 : 0) * .45, p.z, .085, .085, .02, st().camYaw, PI / 4, COLOUR[me.side], 1.3); }
    marks.end();
  }

  return {
    /** true while the player wears the gear: a round is on */
    get busy() { return !!me; }, get round() { return S; }, get me() { return me; }, take, leave,
    near(x, z, out) {
      const q = arena.desk, d = hypot(q.x - x, q.z - z); if (closed || d > REACH) return; const L = (label, run) => out.push({ kind: 'visit', s: q, x: q.x, z: q.z, d, r: REACH, low: -1, icon: '🎽', label: globalThis.__i18n?.tr?.(label) ?? label, run });
      if (!me) L(joinable() ? '진행 중인 모의전에 합류하기' : '마일즈 장비 받기', take); else if (me.state >= SERIOUS && !me.done) L('장비 반납하고 끝내기', handIn);
    },
    step(dt) {
      if (closed) return; if ((peerT -= dt) <= 0) { peerT = .1; listen(); quiet(); } if (me) me.near -= dt; if (!S) { if (marks.mesh.visible) { marks.begin(); marks.end(); } return; } S.busy = false;
      if (S.plan < 20) S.bout.prepare(S.plan++); bodies(); const t = time();
      if (t >= 0 && S.plan >= 20) S.bout.advance(t, humans, event); others(); if (me) player(dt, t); if (S) { trainees(dt, t); draw(); } // the camera first: who is hidden follows from where it ends up
      const w = word(); if (w) globalThis.__koopMiles = { token: w };
    },
    close() { if (closed) return; leave(''); closed = true; peers = []; quiet(); shut(); marks.close(); },
  };
}
