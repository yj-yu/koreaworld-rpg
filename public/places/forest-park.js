// Gyeongui Line Forest Park in Yeonnam-dong (경의선숲길 연남동 구간), from Hongik University station exit 3 toward Gajwa.
//   Facts: a park on the bed of the old Gyeongui freight line, opened here on 27 June 2015, 1,268 m long, with a row of ginkgo trees and a shallow
//   brook fed by ground water of the airport railroad, after a stream that is gone (mediahub.seoul.go.kr/archives/885186); a lawn beside the track,
//   real rails kept in places (mediahub.seoul.go.kr/archives/2017162). Outline, paths, line of the brook: OpenStreetMap (forest-park-plan.js).
//   Estimates (추정): where the track, decks, lamps, mat rental and busker are, every size, price, word and opening hour, how many people sit on
//   the lawn at which hour and season. That the brook also runs in winter is an estimate too.
//   The tune is our own. Shapes: forest-park-build.js. Two draws outdoors, only the stretch round the camera.
import { samePlayer, visitor } from '../lib/visitor.js';
import { materials, units, build, loose, along, inPark, trunkAt, brookAt, railAt, pathAt } from './forest-park-build.js';
import { PARK, PATH, STAND, STAGE, THROW } from './forest-park-plan.js';
import { loadPerson, releaseCitizen, keepDoing } from '../npc/citizen-double.js';
import { pickCitizenArchetype } from '../npc/core.js';
import { pools } from './pools.js';
import { speak, bubble } from '../street/encounters.js';
import { isRestDay } from '../lib/kr-holidays.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, floor, random } = Math, D = document;
const wrap = a => atan2(sin(a), cos(a)), rnd = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); }, wait = ms => new Promise(r => setTimeout(r, ms));
const FEE = { mat: 3000, rug: 2000, deposit: 5000, beer: 5000, tea: 4000 }, won = v => v.toLocaleString();

// ---- own finger-picked tune: eight bars, bass and broken chord, the melody on top. Semitones over A2
const SONG = { bpm: 92, bass: [0, 7, 5, 0, -4, 3, 5, 7], third: [4, 4, 3, 4, 4, 4, 3, 4], tune: [[12, 0, 16, 0, 19, 0, 16, 14], [11, 0, 14, 0, 19, 0, 0, 0], [12, 0, 17, 0, 20, 0, 17, 0], [16, 0, 0, 14, 12, 0, 0, 0], [15, 0, 20, 0, 19, 0, 15, 0], [14, 0, 19, 0, 22, 0, 19, 0], [17, 0, 20, 0, 24, 0, 20, 0], [23, 0, 19, 0, 14, 0, 11, 0]] };
function sound(K) {
  const ctx = globalThis.__koopAC; let out = null, next = 0, n = 0; const ok = () => K.g.ui?.settings?.snd && ctx?.state === 'running' && !D.hidden;
  const bus = () => { if (!out) { out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination); } return out; };
  const pluck = (t, st, g, len) => { const f = 110 * 2 ** (st / 12); for (const [m, a, ty] of [[1, 1, 'triangle'], [2.003, .32, 'sine'], [3.01, .12, 'sine']]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = ty; o.frequency.value = f * m; e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g * a, t + .006); e.gain.exponentialRampToValueAtTime(.0004, t + len / m ** .5); o.connect(e); e.connect(bus()); o.onended = () => { o.disconnect(); e.disconnect(); }; o.start(t); o.stop(t + len + .02); } };
  const noise = (t, f, g, len) => { const b = ctx.createBuffer(1, max(1, len * ctx.sampleRate | 0), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (random() * 2 - 1) * (1 - i / d.length) ** 2; const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), e = ctx.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 1.1; e.gain.value = g; s.connect(q); q.connect(e); e.connect(bus()); s.onended = () => { s.disconnect(); q.disconnect(); e.disconnect(); }; s.start(t); };
  return {
    len: 30 / SONG.bpm,
    /** plays on while called. vol 0..1 by distance */
    play(vol) { if (!ok() || vol < .01) { next = 0; return; } if (!next || next < ctx.currentTime - .5) { next = ctx.currentTime + .05; } while (next < ctx.currentTime + .18) { const bar = floor(n / 8) % 8, e = n % 8, b = SONG.bass[bar], g = vol * .16, a = b + SONG.third[bar]; if (e === 0 || e === 4) pluck(next, b - 12 + (e ? 7 : 0), g * 1.25, 1.5); else pluck(next, [0, 12, 19, a - b + 12, 0, 19, a - b + 12, 19][e] + b, g * .5, .9); const m = SONG.tune[bar][e]; if (m && n >= 16) pluck(next, m + 12, g * .95, 1.25); n++; next += 30 / SONG.bpm; } },
    /** 0 to 1 from beat to beat */
    get phase() { const q = 60 / SONG.bpm, t = (ctx.currentTime - next) / q - (n % 2) / 2; return t - floor(t); }, get live() { return !!next && ok(); },
    clap(g = .3) { if (ok()) noise(ctx.currentTime, 1500 + random() * 500, g, .07); }, clink() { if (ok()) for (const [d, f] of [[0, 28], [.07, 33], [.13, 31]]) pluck(ctx.currentTime + d, f + 24, .09, .22); },
    yip() { if (!ok()) return; const t = ctx.currentTime, o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(760, t + .05); o.frequency.exponentialRampToValueAtTime(330, t + .15); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(.06, t + .02); e.gain.exponentialRampToValueAtTime(.0004, t + .17); o.connect(e); e.connect(bus()); o.onended = () => { o.disconnect(); e.disconnect(); }; o.start(t); o.stop(t + .2); },
    whirr() { if (ok()) noise(ctx.currentTime, 700, .10, .5); }, creak() { if (ok()) pluck(ctx.currentTime, 26 + random() * 4, .035, .12); }, free() { out?.disconnect(); out = null; },
  };
}

// ---- small meter at the bottom: a title, a bar with a marker, a line of help. A tap on it counts as the action key
const CSS = `.fpk{position:fixed;left:50%;bottom:max(76px,calc(env(safe-area-inset-bottom) + 60px));transform:translateX(-50%);z-index:12;width:min(272px,76vw);padding:9px 13px 10px;border-radius:14px;background:rgba(16,20,18,.72);color:#fff;font:600 13px/1.35 system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;cursor:pointer}
.fpk .h{display:flex;justify-content:space-between;gap:10px}.fpk .b{position:relative;height:12px;margin:7px 0 6px;border-radius:6px;background:rgba(255,255,255,.18);overflow:hidden}.fpk .z{position:absolute;top:0;bottom:0;border-radius:6px;background:#8fbf7f}.fpk .m{position:absolute;top:-1px;bottom:-1px;left:0;width:5px;margin-left:-2px;border-radius:3px;background:#fff}.fpk small{display:block;font:500 12px/1.35 system-ui,sans-serif;opacity:.86}`;
function meter(K, title, help, zone) {
  if (!D.getElementById('fpk-css')) { const c = D.createElement('style'); c.id = 'fpk-css'; c.textContent = CSS; D.head.append(c); }
  const el = D.createElement('div'); el.className = 'fpk'; el.translate = false; el.innerHTML = '<div class="h"><span></span><b></b></div><div class="b"><div class="z"></div><div class="m"></div></div><small></small>'; const [t, b] = el.querySelectorAll('.h>*'), z = el.querySelector('.z'), m = el.querySelector('.m'), s = el.querySelector('small'), bar = el.querySelector('.b'); let was = '', px = -1;
  t.textContent = K.tr(title); s.textContent = K.tr(help); if (zone) { z.style.left = zone[0] * 100 + '%'; z.style.width = (zone[1] - zone[0]) * 100 + '%'; } else bar.style.display = 'none'; D.body.append(el); const q = { tap: false, at(v) { const n = max(0, min(1, v)) * bar.clientWidth | 0; if (n !== px) { px = n; m.style.transform = `translateX(${n}px)`; } }, count(v) { if (v !== was) b.textContent = was = v; }, help(v) { s.textContent = K.tr(v); }, off() { el.remove(); } };
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); q.tap = true; }); return q;
}

const G = () => window.__game;

// A mat is local to this visit. The quest module survives a body switch and
// reads the next wallet into the same object, so return the deposit before that.
export function matCounter(K, putAway) {
  let busy = false, refund = null;
  function paid(wallet) {
    const owns = samePlayer({ G });
    function close() {
      if (refund !== close) return false;
      refund = null;
      window.removeEventListener('koop:body-save', close);
      window.removeEventListener('pagehide', close);
      K.signal.removeEventListener('abort', close);
      const returned = owns() && wallet.addWon(FEE.deposit) !== false;
      putAway();
      return returned;
    }
    refund = close;
    window.addEventListener('koop:body-save', close);
    window.addEventListener('pagehide', close);
    K.signal.addEventListener('abort', close);
  }
  return {
    get refund() { return refund; },
    async hire(price, ready, take) {
      if (busy || refund) return false;
      const here = visitor({ G, signal: K.signal });
      const valid = () => here() && ready();
      busy = true;
      try {
        if (!valid() || await take(here) === false || !valid()) return false;
        return await K.pay(price + FEE.deposit, { valid, paid }) && !!refund;
      } finally { busy = false; }
    },
  };
}

export async function create(K) {
  const g = K.g, st = g.st, P = st.pos, id = K.site.id; units(K.THREE);
  const mat = materials(K.THREE), snd = sound(K), { solidsOf } = await import('../traffic-ext/moving-solids.js');
  let B = null, solid = null, dead = false, busy = 0, clock = 0, tCheck = 0, tFolk = 0, tDark = 9, act = null, list = null, folkKey = '', lx = 1e9, lz = 1e9;
  const T = loose(K, mat), probes = PARK.filter((_, i) => i % 4 === 0).concat(PATH), marks = new Float32Array(probes.length);
  const near = (p, r) => hypot(p.x - P.x, p.z - P.z) < r, hour = () => (K.hour() % 24 + 24) % 24, kst = () => new Date(Date.now() + 9 * 36e5), month = kst().getUTCMonth() + 1, cold = month > 10 || month < 3, rainy = () => /rain|snow|storm|shower/i.test(String(g.weather?.mode || ''));

  // ---- built once the ground is there, again if the ground of this place changes
  const drift = () => { let q = false; probes.forEach(([x, z], i) => { if (hypot(x - P.x, z - P.z) < 260 && abs(g.heightAt(x, z) - marks[i]) > .04) q = true; }); return q; }, sample = () => probes.forEach(([x, z], i) => { marks[i] = g.heightAt(x, z); });
  let glow = null;
  function close() { act?.stop(); if (!B) return; K.unsolid(B.solids); if (solid) { solidsOf()?.remove(solid); solid = null; } K.drop(B.still); K.drop(B.water); if (glow) K.drop(glow.m); glow = null; B = null; empty(); }
  async function open() {
    if (busy) return; busy = 1; try { sample(); await wait(1200); if (dead || drift()) return; close(); const b = build(K, mat); B = b; K.add(b.still); K.add(b.water); glow = pools(K, id, b.lamps); K.solid(b.solids); const S = solidsOf(); solid = S.add(b.plates.map(p => ({ ...p })), id); S.move(solid, K.x, 0, K.z, 0, 1); view(true); folkKey = ''; } finally { busy = 0; }
  }
  let v0 = 1e9; function view(force) { const s = along(P.x, P.z), cam = st.camYaw + PI, f = sin(cam) * -.539 + cos(cam) * -.842, m = s + f * 38; if (!force && abs(m - v0) < 5) return; v0 = m; const off = pathOff(); B.still.visible = B.water.visible = off < 150; if (off < 150) B.window(m - 84, m + 84); }
  const pathOff = () => abs((P.x + 4640) * .842 - (P.z - 880) * .539);

  // ---- people who stay: on mats and decks, at the counter, round the busker, one walking a dog. The street crowd draws them
  const dog = { q: null, i: 0, dir: 1, halt: 0 }, guest = (k, x, y, z, yaw, o) => ({ id: `${id}-${k}`, uid: `${id}-${k}-p`, age: 20 + (k * 11 % 17), sex: k * 7 % 5 < 3 ? '여자' : '남자', x, y, z, yaw, mode: 'stand', smile: .4, p: k * .37 % 1, ...o });
  function share(h) { const v = h < 10 ? 0 : h < 14 ? .4 : h < 17 ? .62 : h < 22 ? .75 : h < 23.5 ? .3 : 0; return rainy() ? 0 : min(1, v + (v && isRestDay() ? .25 : 0)) * (cold ? .42 : month === 3 || month === 11 ? .7 : 1); }
  const openStand = () => { const h = hour(); return h >= 10 && h < 22.5; }, openStage = () => { const h = hour(); return h >= 13 && h < 22 && !rainy(); };
  function empty() { const c = K.coll(); if (c && list && c.outdoorVisitors === list) delete c.outdoorVisitors; list = null; dog.q = null; folkKey = ''; }
  function folk() {
    const c = K.coll(); if (!c || !B) return; if (c.outdoorVisitors && c.outdoorVisitors !== list) { list = null; dog.q = null; return; }
    const h = hour(), v = share(h), key = [floor(h), v.toFixed(2), openStand(), openStage(), Math.round(P.x / 40), Math.round(P.z / 40), rent.laid ? 1 : 0].join(); if (key === folkKey && list) return; folkKey = key;
    const on = [], out = [], cap = K.low ? 9 : 15, day = floor(Date.now() / 864e5), M = B.mats.filter(m => !(rent.laid && hypot(m.x - rent.laid.x, m.z - rent.laid.z) < 2.8)); for (const m of M) on[m.i] = v > 0 && (rnd(m.i + 3, day % 97) < v || m.i === 1 && v > .1 || m.i === 9 && v > .1); B.show(on);
    const s = B.stand; if (openStand() && near(s, 150)) out.push(guest(1, s.seller.x, s.seller.y, s.seller.z, s.yaw, { duty: true, task: 'serve', age: 33, sex: '여자' }));
    if (v > 0 && near({ x: -4800, z: 595 }, 170)) { if (!dog.q) { const p = PATH[3]; dog.q = guest(2, p[0], K.ground(p[0], p[1]), p[1], 0, { mode: 'walk', age: 41 }); dog.i = 4; } out.push(dog.q); } else dog.q = null;
    if (openStage() && near(STAGE, 120)) { const L = B.stage; L.stools.forEach((p, i) => { p.taken = i === 0; if (!i) out.push(guest(3, p.x, p.y, p.z, p.yaw, { mode: 'sit', seatHeight: p.h })); }); for (const [k, a, r] of [[4, .62, 4.9], [5, .42, 5.2]]) { const x = L.x + sin(L.yaw + a) * r, z = L.z + cos(L.yaw + a) * r; if (trunkAt(x, z) > .6) out.push(guest(k, x, K.ground(x, z), z, L.yaw + a + PI, { an: k === 5 ? -1 : 0, smile: .6 })); } }
    const N = M.filter(m => on[m.i] && near(m, 130)).sort((a, b) => K.away(a) - K.away(b)); for (const m of N) m.sit.slice(0, m.i % 3 === 2 ? 3 : 2).forEach((q, k) => { if (out.length < cap) out.push(guest(10 + m.i * 4 + k, q.x, q.y + .02, q.z, q.yaw, { mode: 'sit', seatHeight: .09, an: k === 1 && m.i % 4 === 1 ? -1 : 0, smile: .55 })); });
    B.seats.forEach((q, i) => { q.taken = v > 0 && rnd(i, 7) < v * .4; if (q.taken && out.length < cap && near(q, 110)) out.push(guest(100 + i, q.x, q.y, q.z, q.yaw, { mode: 'sit', seatHeight: q.h, an: i % 2 ? -1 : 0 })); });
    list = c.outdoorVisitors = out;
  }
  function walkDog(dt) {
    const q = dog.q; if (!q) return; if (q.lk && q.lk.activity !== 'dog_walk') q.lk.activity = 'dog_walk'; if (dog.halt > 0) { dog.halt -= dt; q.mode = 'stand'; q.yaw += wrap(atan2(P.x - q.x, P.z - q.z) - q.yaw) * min(1, dt * 4); return; }
    const p = PATH[dog.i], dx = p[0] - q.x, dz = p[1] - q.z, d = hypot(dx, dz); if (d < .4) { dog.i += dog.dir; if (dog.i > PATH.length - 3 || dog.i < 1) { dog.dir *= -1; dog.i += 2 * dog.dir; } return; }
    q.mode = 'walk'; const v = min(d, .95 * dt); q.x += dx / d * v; q.z += dz / d * v; q.y = K.ground(q.x, q.z, q.y); q.yaw += wrap(atan2(dx, dz) - q.yaw) * min(1, dt * 5);
  }
  const mouths = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, height: 1.6 })); let mouth = 0;
  /** words over somebody of the crowd */
  function talk(p, text, s = 4, h = 1.6) { const m = mouths[mouth++ % 3]; m.x = p.x; m.y = p.y; m.z = p.z; m.height = h; speak(m, K.tr(text), s); }

  // ---- two persons of our own: the busker and somebody with a disc
  const cast = { busker: { n: { uuid: 'forest-busker', age: 27, sex: 'm' } }, mate: { n: { uuid: 'forest-disc', age: 24, sex: 'f' } } }, make = (A, x, z, yaw, doing) => { Object.assign(A, { x, z, y: K.ground(x, z), yaw, closed: false, failed: false, d: null, o: new K.THREE.Group(), pose: { gesture: 'none', yaw }, here: 1, v: 0, to: null, face: null, does: doing || null }); A.o.name = 'forest-person'; A.o.userData.place = id;
    loadPerson(A, look => { const arch = pickCitizenArchetype(A.n); return { profile: look.archAvatar(A.n, arch, {}), opts: { id: A.n.uuid, age: A.n.age, job: 'youth' } }; }, g).then(() => { if (!A.d || A.closed || dead) return A.d && releaseCitizen(A); A.o.position.set(A.x, A.y, A.z); A.o.rotation.y = A.yaw; g.scene.add(A.o); if (A.does) keepDoing(A, A.does, { seconds: 1e9 }); }); };
  const unmake = A => { if (!A.here) return; A.here = 0; A.el?.remove(); A.el = null; keepDoing(A, null); releaseCitizen(A); }, does = (A, name) => { if (A.does === name) return; A.does = name; if (A.d) keepDoing(A, name, name ? { seconds: 1e9 } : {}); }, once = (A, n) => A.d?.acts?.start(n, { side: 'R' }), say = (A, t, s = 4) => { if (A.d) speak(A, K.tr(t), s); };
  function stepPerson(A, dt) {
    if (!A.d) return; let v = 0, yaw = A.yaw0 ?? A.yaw; if (A.to) { const dx = A.to[0] - A.x, dz = A.to[1] - A.z, d = hypot(dx, dz); if (d < .12) A.to = null; else { v = min(A.to[2] || 1.3, .4 + d * 2.4); const k = min(1, v * dt / d); A.x += dx * k; A.z += dz * k; yaw = atan2(dx, dz); } } else if (A.face) yaw = atan2(A.face.x - A.x, A.face.z - A.z);
    A.yaw += wrap(yaw - A.yaw) * min(1, dt * 7); const y = K.ground(A.x, A.z, A.y); A.y += (y - A.y) * min(1, dt * 12); A.o.position.set(A.x, A.y, A.z); A.o.rotation.y = A.yaw; A.pose.yaw = A.yaw; A.v += (v - A.v) * min(1, dt * 9); A.d.step(dt, A.v < .06 ? 0 : A.v, undefined, A.pose); if (A.el) bubble(A, dt);
  }

  // ---- what the player does with the whole body. step(dt, k) answers false to end; k: { x, fwd, back, tap }
  const K0 = new Set(), HELD = c => g.keys.has(c), key = { x: 0, fwd: false, back: false, tap: false };
  function begin(step, { doing = null, m = null, focusY, onStop } = {}) {
    act?.stop(); const me = { stop }, here = visitor({ G, signal: K.signal }); act = me; let on = true, first = true; const was = { x: P.x, z: P.z }; g.hands?.stop?.();
    const c = dt => {
      if (!on || dead || st.seat !== c || !here() || st.mode !== 'walk' || hypot(P.x - was.x, P.z - was.z) > 6) { stop(); return false; } const tap = HELD('Space') || !!m?.tap, had = K0.has('tap'); if (m) m.tap = false; tap ? K0.add('tap') : K0.delete('tap');
      const mv = g.mobile?.moveVector; key.x = (HELD('KeyD') || HELD('ArrowRight') ? 1 : 0) - (HELD('KeyA') || HELD('ArrowLeft') ? 1 : 0) || (mv && abs(mv.side) > .3 ? mv.side : 0); key.fwd = HELD('KeyW') || HELD('ArrowUp') || mv?.fwd > .4; key.back = HELD('KeyS') || HELD('ArrowDown') || mv?.fwd < -.4; key.tap = tap && !had && !first; first = false; st.vy = 0; st.onGround = true; g.velVec.set(0, 0, 0);
      if (step(min(.1, dt), key, c) === false) { stop(); return false; } was.x = P.x; was.z = P.z; return on;
    };
    function stop() { if (!on) return; on = false; if (act === me) act = null; if (st.seat === c) st.seat = null; const b = g.getPerson(); if (b) b.rotation.z = 0; m?.off(); onStop?.(); }
    c.doing = doing; c.focusY = focusY; st.seat = c; me.c = c; return me;
  }
  const body = (x, y, z, yaw, roll = 0, seat = 0) => { P.set(x, y, z); st.yaw = yaw; const b = g.getPerson(); if (b) { b.position.copy(P); b.rotation.set(0, yaw, roll); if (seat) g.avatar?.sit?.(seat); } };

  // ---- balancing on the old rail
  let best = 0;
  function balance(R, back) {
    const dir = back ? -1 : 1, side = .7525 * (hypot(...diff(R.P(back ? R.L : 0, .7525, 0))) < hypot(...diff(R.P(back ? R.L : 0, -.7525, 0))) ? 1 : -1), yaw = R.yaw + (back ? PI : 0), L = R.L - .6; let s = .3, v = 0, lean = .04, dl = 0, t = 0, over = 0, far = 0; const m = meter(K, '레일 위 걷기', 'W로 앞으로, 기우는 반대쪽으로 A 또는 D', [.3, .7]), seed = random() * 90;
    begin((dt, k, c) => {
      t += dt; const p = R.P(back ? R.L - s : s, side, .28);
      if (over) { over += dt; const u = min(1, over / .38), o = over > 0 ? 1 : 0, q = lean > 0 ? -1 : 1, sx = cos(yaw) * q * .62 * u, sz = -sin(yaw) * q * .62 * u; body(p[0] + sx, p[1] + (.02 - .28) * u + sin(u * PI) * .16 * o, p[2] + sz, yaw, lean * .3 * (1 - u)); return u < 1; }
      if (k.back) { over = .001; lean *= .3; return true; }
      v += ((k.fwd ? .95 : 0) - v) * min(1, dt * 4); s += v * dt; const hard = .55 + min(.75, s / 26); dl += (lean * 2.6 + hard * (sin(t * 1.31 + seed) * .9 + sin(t * 2.17 + seed * 2) * .7 + sin(t * .61 + seed) * .5) * (v > .15 ? 1 : .45) + k.x * 4.4) * dt; dl *= 1 - dt * 1.5; lean += dl * dt; m.at(.5 + lean / 2); m.count(floor(s) + ' m');
      if (floor(s) !== far) { far = floor(s); if (far % 2) snd.creak(); }
      body(p[0], p[1], p[2], yaw, -lean * .3); g.velVec.set(sin(yaw) * v, 0, cos(yaw) * v); if (v > .1) st.walkPhase += dt * v * 1.9; st.onWalk?.(g.getPerson(), v > .1, dt); st.camYaw += wrap(yaw - PI - st.camYaw) * min(1, dt * 1.2);
      if (abs(lean) > 1) { over = .001; end(false); } else if (s >= L) { over = .001; lean = .3; end(true); } return true;
    }, { m, doing: { do: 'hover', over: true, still: false } });
    function end(done) { const n = floor(s), rec = n > best && best > 0; best = max(best, n); K.cue('step_land', .3, P.x, P.z); if (done) K.reward('rail', 40, { fx: 'fit', icon: '🛤️' }).then(() => K.say('레일 끝까지 {n} m, 한 번도 안 떨어졌어요!', { n })); else if (n >= 8) K.reward('rail-part', 20, { fx: 'fit', icon: '🛤️' }).then(() => K.say(rec ? '{n} m! 아까보다 멀리 왔어요' : '{n} m에서 삐끗. 그래도 꽤 갔어요', { n })); else K.say('{n} m에서 삐끗! 다시 올라가 봐요', { n }); }
  }
  const diff = p => [p[0] - P.x, p[2] - P.z];

  // ---- hopping down the stepping stones
  function hop(back) {
    const L = back ? B.stones.slice().reverse() : B.stones; let i = -1, u = 1, wet = 0, t = 0, mark = 0, pace = .75, wob = 0, sway = 0; const from = { x: P.x, y: P.y, z: P.z }, m = meter(K, '징검다리', '표시가 초록에 올 때 Space', [.36, .64]), arg = { v: 1 }, doing = { do: 'jump', arg, over: false }; let bank = null;
    const lay = i => i < L.length ? L[i] : bank, last = L[L.length - 1], pre = L[L.length - 2]; { const dx = last.x - pre.x, dz = last.z - pre.z, l = hypot(dx, dz); bank = { x: last.x - dz / l * 1.45, z: last.z + dx / l * 1.45 }; if (trunkAt(bank.x, bank.z) < .5) bank = { x: last.x + dz / l * 1.45, z: last.z - dx / l * 1.45 }; bank.y = K.ground(bank.x, bank.z); }
    let a = from, b = L[0]; i = 0; u = 0; K.cue('step_run', .2, P.x, P.z);
    begin((dt, k, c) => {
      t += dt; if (k.back && u >= 1) { const e = K.ground(P.x, P.z); P.y = max(e, P.y - .2); return false; }
      if (u < 1) { u = min(1, u + dt / .46); const yaw = atan2(b.x - a.x, b.z - a.z), h = sin(u * PI) * .3; arg.v = 1 - 2 * u; c.doing = doing; body(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + h, a.z + (b.z - a.z) * u, st.yaw + wrap(yaw - st.yaw) * min(1, dt * 14)); st.camYaw += wrap(yaw - PI - st.camYaw) * min(1, dt * 1.6);
        if (u >= 1) { c.doing = null; if (i >= L.length) { done(); return false; } if (sway === 2) { wet++; K.cue('puddle', .5, P.x, P.z); if (wet === 1) K.toast('첨벙! 양말까지 젖었어요'); wob = .9; } else { K.cue('step_land', .22, P.x, P.z); wob = sway ? .7 : 0; } mark = 0; pace = min(1.35, .75 + i * .045); }
        return true; }
      wob = max(0, wob - dt); mark += dt * pace; const x = 1 - abs(1 - mark % 2); m.at(x); m.count(`${i + 1}/${L.length}`); body(b.x, b.y - (sway === 2 && wob > .3 ? .12 : 0), b.z, st.yaw, sin(t * 13) * .12 * wob); c.doing = wob ? { do: 'hover', over: true } : null;
      if (k.tap || k.fwd && mark > .25 && !hold) { hold = k.fwd; const e = abs(x - .5); sway = e < .14 ? 0 : e < .3 ? 1 : 2; a = { ...b }; i++; b = lay(i); u = 0; K.cue('step_run', .16, P.x, P.z); } if (!k.fwd) hold = false; return true;
    }, { m }); let hold = true;
    function done() { K.reward('stones', wet > 3 ? 20 : 35, { fx: 'fit', icon: '🪨' }).then(() => wet ? K.say('다 건넜어요! 젖은 발은 {n}번', { n: wet }) : K.toast('물 한 방울 안 튀기고 건넜어요!')); }
  }

  // ---- mat, blanket, a drink on the lawn
  const rent = { carry: false, laid: null, rug: false, drink: '', left: 0 }; let ringing = false, okAt = 0, okV = false;
  const counter = matCounter(K, putAway);
  function putAway() { if (rent.carry) g.hands?.carry?.(null); rent.carry = false; rent.laid = null; rent.drink = ''; rent.left = 0; T.roll.visible = T.mat.visible = T.rug.visible = false; folkKey = ''; }
  async function hire() {
    if (ringing || counter.refund || !B || !openStand() || !K.onFoot()) return; ringing = true; try {
      const s = B.stand; talk(s.seller, cold ? '추운데 오셨네요! 담요도 챙겨 드릴까요?' : '어서 오세요! 해 질 때가 제일 좋아요', 5);
      const set = cold ? [['돗자리랑 담요, 유자차', 1, 'tea'], ['돗자리랑 담요, 맥주', 1, 'beer'], ['돗자리만', 0, '']] : [['돗자리랑 맥주', 0, 'beer'], ['돗자리랑 유자차', 0, 'tea'], ['돗자리만', 0, '']], cost = e => FEE.mat + (e[1] ? FEE.rug : 0) + (e[2] ? FEE[e[2]] : 0);
      const i = await K.ask('숲길 한잔', '돗자리 보증금 5,000원은 돌려받아요.', set.map(e => `${K.tr(e[0])} ${K.fill(K.tr('{w}원'), { w: won(cost(e)) })}`));
      if (i < 0) return;
      const e = set[i], ready = () => !dead && B?.stand === s && openStand() && K.onFoot() && K.away(s.front) <= 5;
      const take = valid => g.hands?.do?.('take', s.top, { hand: 'cup', away: .75, hold: .35, valid, mustFinish: true });
      if (!await counter.hire(cost(e), ready, take) || !counter.refund) return;
      K.cue('card_pay', .4, s.x, s.z);
      rent.carry = true; rent.rug = !!e[1]; rent.drink = e[2]; rent.left = e[2] ? 5 : 0; T.roll.visible = true; g.hands?.carry?.('carry_thing', { arg: { two: true, wide: .2 } }); talk(s.seller, '잔디 아무 데나 펴세요. 나무 사이가 명당이에요', 5); K.toast('마음에 드는 잔디를 찾아 돗자리를 펴요');
    } finally { ringing = false; }
  }
  const spot = { x: 0, z: 0 };
  function lawn() { if (clock < okAt) return okV; okAt = clock + .2; const x = P.x + sin(st.yaw) * 1.15, z = P.z + cos(st.yaw) * 1.15, c = K.coll(); spot.x = x; spot.z = z; okV = inPark(x, z) && !c?.kindAt?.(x, z, true) && trunkAt(x, z) > 1.1 && brookAt(x, z) > 1.9 && railAt(x, z) > 2.4 && pathAt(x, z) > 2.2 && !c?.hits?.(spot, .9) && !B.mats.some(m => m.on !== false && hypot(m.x - x, m.z - z) < 2.5); return okV; }
  async function spread() {
    const loan = counter.refund, yaw = st.yaw, x = spot.x, z = spot.z, y = K.ground(x, z);
    if (!loan || !rent.carry) return;
    const valid = visitor({ G, signal: K.signal });
    const laid = await g.hands?.do?.('pick_up', { x, y: y + .1, z }, { hold: .5, away: 1.0, stand: { x: P.x, z: P.z }, valid, mustFinish: true });
    if (laid === false || !valid() || !K.onFoot() || !rent.carry || counter.refund !== loan) return;
    rent.carry = false; T.roll.visible = false; g.hands?.carry?.(null); rent.laid = { x, y, z, yaw, t: 0 }; const m = T.mat, e = .4, n = [K.ground(x + e, z) - K.ground(x - e, z), K.ground(x, z + e) - K.ground(x, z - e)]; m.position.set(x, y, z); m.rotation.set(atan2(n[1], 2 * e) * -1, yaw + PI / 2, atan2(n[0], 2 * e), 'XYZ'); m.scale.set(.02, 1, 1); m.visible = true; K.cue('step_land', .2, x, z); folkKey = ''; okAt = 0;
  }
  function rest() {
    if (!rent.laid) return;
    const L = rent.laid, sx = L.x, sz = L.z; L.sat = true; const y = K.ground(sx, sz) + .03; let t = 0, sipT = 0, paid = 0, said = 3; const cup = !!rent.drink, m = meter(K, cup ? (rent.drink === 'tea' ? '따뜻한 유자차' : '시원한 맥주') : '잔디밭에서 쉬기', cup ? 'Space로 한 모금, 움직이면 일어나요' : '움직이면 일어나요'); let face = L.yaw + PI; const idle = { do: cup ? 'cup' : 'hands_lap' }, sip = { do: 'sip', fresh: true };
    T.rug.visible = rent.rug; T.rug.position.set(sx, y, sz); T.rug.rotation.y = face; const near2 = (list || []).filter(q => q.mode === 'sit' && hypot(q.x - sx, q.z - sz) < 12);
    begin((dt, k, c) => {
      if (rent.laid !== L) return false;
      t += dt; if (k.fwd || k.back || k.x) return false; body(sx, y, sz, face, 0, .09); if (cup) m.count('●'.repeat(rent.left) + '○'.repeat(5 - rent.left));
      if (sipT > 0) { sipT -= dt; if (sipT <= 0) { c.doing = rent.left ? idle : { do: 'hands_lap' }; if (rent.left === 3) K.toast(rent.drink === 'tea' ? '목부터 배까지 따뜻해져요' : '캬, 이 맛에 여기 와요'); } }
      else if (k.tap && rent.left > 0) { rent.left--; sip.fresh = true; c.doing = sip; sipT = 3.6; }
      if ((said -= dt) < 0) { said = 9 + random() * 6; const q = near2[floor(random() * near2.length)]; if (q) talk(q, TALK[floor(random() * TALK.length)], 5, .85); }
      if (!paid && t > 12 && (!cup || rent.left <= 3)) { paid = 1; K.reward('mat', 45, { fx: 'leisure', icon: '🧺' }).then(() => K.toast(cold ? '담요 속이 이렇게 따뜻할 줄이야' : '눕고 싶은 잔디, 지나가는 구름')); } return true;
    }, { m, doing: cup && rent.left ? idle : { do: 'hands_lap' }, focusY: .75, onStop() { T.rug.visible = false; } }); st.camYaw = face + PI + .5;
  }
  const TALK = cold ? ['핫팩 하나 더 있어?', '추운데 이상하게 좋다', '김 나는 거 봐, 찍어 찍어', '십 분만 더 있다가 가자'] : ['여기 바람 진짜 좋다', '감자튀김 누가 다 먹었어?', '오늘은 막차 타지 말자', '저기 강아지 봐!'];
  async function pack() {
    const L = rent.laid; if (!L) return;
    const valid = visitor({ G, signal: K.signal });
    const packed = await g.hands?.do?.('pick_up', { x: L.x, y: L.y + .05, z: L.z }, { hold: .5, away: .9, valid, mustFinish: true });
    if (packed === false || !valid() || rent.laid !== L) return;
    rent.laid = null; T.mat.visible = false; rent.carry = true; rent.left = 0; rent.drink = ''; T.roll.visible = true; g.hands?.carry?.('carry_thing', { arg: { two: true, wide: .2 } }); folkKey = ''; K.toast('빌린 곳에 돌려주면 보증금을 받아요'); }
  async function giveBack() {
    const s = B?.stand, refund = counter.refund;
    if (!s || !refund || !rent.carry) return;
    const valid = visitor({ G, signal: K.signal });
    const done = await g.hands?.do?.('give', s.top, { away: .75, hold: .3, valid, mustFinish: true });
    if (done === false || !valid() || !rent.carry || !refund()) return;
    K.cue('card_pay', .3, s.x, s.z); talk(s.seller, '깨끗이 쓰셨네요, 고맙습니다!', 4); K.say('보증금 {w}원을 돌려받았어요', { w: won(FEE.deposit) }); }

  // ---- the busker: sit in front and clap along, drop a coin in the case
  let thrown = null, thanks = 0;
  function listen(p) {
    let t = 0, hit = 0, k0 = 0, paid = 0; const m = meter(K, '작은 공연', '박자에 맞춰 Space로 박수', [.36, .64]), clap = { do: 'clap' }, lap = { do: 'hands_lap' }; p.taken = 1;
    begin((dt, k, c) => {
      t += dt; if (k.fwd || k.back || k.x) return false; body(p.x, p.y, p.z, p.yaw, 0, p.h); const f = snd.live ? snd.phase : t * SONG.bpm / 60 % 1, off = min(f, 1 - f); m.at((f + .5) % 1); if ((k0 -= dt) <= 0) c.doing = lap;
      if (k.tap) { c.doing = clap; k0 = .5; snd.clap(.34); if (off < .17) { hit++; if (hit === 8) { say(cast.busker, '박자 좋으신데요!', 3); for (const q of list || []) if (q.lk && hypot(q.x - p.x, q.z - p.z) < 6) q.lk.lauW = .5; } } } m.count('♪ ' + hit); m.help(hit < 1 ? '표시가 초록에 올 때 Space로 박수' : '움직이면 일어나요');
      if (!paid && hit >= 12) { paid = 1; once(cast.busker, 'nod'); K.reward('song', 35, { fx: 'leisure', icon: '🎸' }).then(() => K.toast('박수 소리에 지나가던 사람들도 멈춰 섰어요')); } return true;
    }, { m, doing: lap, focusY: 1.15, onStop() { p.taken = 0; } }); st.camYaw = p.yaw + PI + .35;
  }
  async function tip() {
    const q = B.stage.case, at = { x: q.x, y: q.y + .12, z: q.z }; if (thanks > clock || !await K.pay(1000)) return; thanks = clock + 9; await g.hands?.do?.('pick_up', at, { hand: 'pinch', away: .7, hold: .25 }); if (dead) return; thrown = { t: 0, x: P.x + (q.x - P.x) * .6, y: q.y + .5, z: P.z + (q.z - P.z) * .6, to: at };
    await wait(700); if (dead) return; const A = cast.busker; does(A, null); once(A, 'bow'); say(A, '고맙습니다! 이 곡은 숲길에서 썼어요'); K.reward('tip', 20, { fx: 'leisure', icon: '🪙' }).then(r => r.first && K.toast('기타 케이스에 1,000원을 넣었어요')); await wait(2300); if (!dead && A.here) does(A, 'guitar');
  }

  // ---- the dog on its walk
  const dogAt = { x: 0, y: 0, z: 0 }; function pup() { const a = dog.q?.lk?._dog; if (!a) return null; dogAt.x = a.x; dogAt.y = a.y; dogAt.z = a.z; return dogAt; }
  function pet() {
    const q = dog.q, d0 = pup(); if (!q || !d0) return; dog.halt = 12; talk(q, '안 물어요. 쓰다듬어도 돼요!', 4); let t = 0, n = 0, paid = 0, tw = .8; const yaw0 = atan2(d0.x - P.x, d0.z - P.z), D0 = { x: d0.x, z: d0.z }, gap = .62, x = d0.x - sin(yaw0) * gap, z = d0.z - cos(yaw0) * gap, y = K.ground(x, z), pat = { do: 'pat' }, sx = P.x, sz = P.z;
    begin((dt, k) => { t += dt; if (t > .5 && (k.fwd || k.back || k.x)) return false; const u = min(1, t / .5), d = pup() || D0; dog.halt = max(dog.halt, 1); body(sx + (x - sx) * u, y, sz + (z - sz) * u, atan2(d.x - P.x, d.z - P.z)); if ((tw -= dt) < 0) { tw = 1.7; if (n++ < 2) snd.yip(); if (n === 2) talk(q, '사람을 이렇게 좋아한다니까요', 4); } if (!paid && t > 4.2) { paid = 1; K.reward('dog', 25, { fx: 'leisure', icon: '🐕' }).then(() => K.toast('복슬복슬! 손에 온기가 남았어요')); } return t < 6.5; }, { doing: pat, focusY: .8, onStop() { dog.halt = min(dog.halt, 1.2); if (dog.q) talk(dog.q, '또 봐요!', 2.5); } });
  }

  // ---- throwing a disc with somebody: walk into the ring to catch, look at the other one to throw
  let F = null; const mate = cast.mate, clearLine = (ax, az, bx, bz) => { for (let k = .1; k < .95; k += .08) if (trunkAt(ax + (bx - ax) * k, az + (bz - az) * k) < .5) return false; return true; };
  const free = (x, z) => inPark(x, z) && trunkAt(x, z) > .8 && !K.coll()?.hits?.({ x, z }, .4) && railAt(x, z) > 1.7 && brookAt(x, z) > 1.5;
  function toss(from, to, who) { Object.assign(F, { ph: who === 'me' ? 'tome' : 'toher', t: 0, a: from, b: to, len: max(1.15, hypot(to.x - from.x, to.z - from.z) / 6.6), bend: (random() - .5) * 1.6 }); T.disc.visible = true; snd.whirr(); if (who === 'me') { T.spot.visible = true; T.spot.position.set(to.x, K.ground(to.x, to.z) + .05, to.z); } }
  function play() { F = { ph: 'ready', t: 0, n: 0, wait: .6 }; say(mate, '좋아요! 조금 떨어져서 서 봐요', 4); once(mate, 'wave'); K.toast('예닐곱 걸음 떨어지면 원반이 날아와요'); }
  function endPlay(text) { if (!F) return; F = null; T.disc.visible = T.spot.visible = false; mate.to = [THROW[0][0], THROW[0][1], 1.4]; if (text) say(mate, text, 4); }
  function disc(dt) {
    if (!F) return; F.t += dt; const d = T.disc, m = mate; if (!m.here || K.away(m) > 26 || st.mode !== 'walk') return endPlay('다음에 또 던져요!'); m.face = P;
    if (F.ph === 'ready') { const r = K.away(m); hand(d, m.x, m.y, m.z, m.yaw); d.visible = true; if (!m.to && F.t > F.wait && r > 5.5 && r < 14 && clearLine(m.x, m.z, P.x, P.z) && K.onFoot()) { let b = null; for (let i = 0; i < 14 && !b; i++) { const a = random() * 6.28, q = i > 9 ? .3 : 1.1 + random() * 1.7, x = P.x + sin(a) * q, z = P.z + cos(a) * q; if (free(x, z) && clearLine(m.x, m.z, x, z)) b = { x, z, y: K.ground(x, z) }; } if (b) { once(m, 'reach'); say(m, F.n ? '갑니다!' : '받아요!', 2); toss({ x: m.x, y: m.y, z: m.z }, b, 'me'); } } else if (F.t > 9 && r < 5.5) { say(m, '조금만 더 멀리요!', 3); F.t = 0; } else if (F.t > 9) { say(m, '이쪽으로 나와요, 나무가 있어요', 3); F.t = 0; } return; }
    if (F.ph === 'tome' || F.ph === 'toher') {
      const u = min(1, F.t / F.len), { a, b } = F, L = hypot(b.x - a.x, b.z - a.z) || 1, s = sin(u * PI) * F.bend; d.position.set(a.x + (b.x - a.x) * u - (b.z - a.z) / L * s, a.y + (b.y - a.y) * u + 1.15 + sin(u * PI) * 1.0 - u * u * .12, a.z + (b.z - a.z) * u + (b.x - a.x) / L * s); d.rotation.set(.12, F.t * 14, F.bend * .22);
      if (F.ph === 'tome') { if (u > .8 && hypot(P.x - b.x, P.z - b.z) < 1.25 && !F.arm) { F.arm = 1; g.hands?.react?.('reach', { seconds: .7 }); } if (u >= 1) { F.arm = 0; T.spot.visible = false; F.t = 0; if (hypot(P.x - b.x, P.z - b.z) < 1.25) { F.ph = 'mine'; F.n++; K.cue('step_land', .35, P.x, P.z); say(m, F.n > 4 ? '손이 자석이네요!' : '나이스 캐치!', 3); once(m, 'cheer'); } else { F.ph = 'down'; d.position.set(b.x, b.y + .03, b.z); d.rotation.set(0, 0, 0); say(m, '아깝다! 주워서 던져 줘요', 3); } } }
      else if (u >= 1) { F.t = 0; if (hypot(m.x - b.x, m.z - b.z) < 1.1) { F.n++; once(m, 'reach'); K.cue('step_land', .3, m.x, m.z); if (F.n >= 8) return won8(); say(m, ['나이스!', '오, 잘 던지는데요', '딱 좋아요'][F.n % 3], 2.5); ready(); } else { F.ph = 'fetch'; d.position.set(b.x, b.y + .03, b.z); d.rotation.set(0, 0, 0); m.to = [b.x, b.z, 3.2]; say(m, '앗, 제가 주울게요!', 2.5); } } return;
    }
    if (F.ph === 'mine') hand(d, P.x, P.y, P.z, st.yaw); else if (F.ph === 'fetch' && !m.to) { once(m, 'pick_up'); ready(); F.wait = 1.4; }
  }
  const ready = () => { F.ph = 'ready'; F.t = 0; F.wait = 1; }, hand = (d, x, y, z, yaw) => { d.position.set(x - cos(yaw) * .3 + sin(yaw) * .22, y + .92, z + sin(yaw) * .3 + cos(yaw) * .22); d.rotation.set(1.1, yaw, 0); };
  function won8() { K.reward('disc', 45, { fx: 'fit', icon: '🥏' }).then(() => K.say('원반을 {n}번 주고받았어요!', { n: 8 })); endPlay('덕분에 신났어요! 더 던지고 싶으면 불러요'); once(mate, 'high_five'); }
  function throwIt() { if (F?.ph !== 'mine') return; const a = st.camYaw + PI, to = atan2(mate.x - P.x, mate.z - P.z), r = K.away(mate), e = wrap(a - to), yaw = to + max(-1.1, min(1.1, e)), q = r * (.94 + random() * .12); st.yaw = yaw; let x = P.x + sin(yaw) * q, z = P.z + cos(yaw) * q; if (!free(x, z)) { x = mate.x + sin(yaw + PI / 2) * .6; z = mate.z + cos(yaw + PI / 2) * .6; } const b = { x, z, y: K.ground(x, z) }; g.hands?.react?.('reach', { seconds: .6 }); toss({ x: P.x, y: P.y, z: P.z }, b, 'her'); mate.to = [b.x, b.z, 4.2]; }

  // ---- E
  const Q = {
    rail: { icon: '🛤️', label: '레일 위로 올라서기', r: 1.9, run() { balance(Q.rail.R, Q.rail.back); } }, stone: { icon: '🪨', label: '징검다리 건너기', r: 2.4, run() { hop(Q.stone.back); } },
    hire: { icon: '🧺', label: '돗자리 빌리기', r: 2.3, ok: () => openStand() && !rent.carry && !rent.laid, run: hire }, back: { icon: '🧺', label: '돗자리 돌려주기', r: 2.3, ok: () => rent.carry && openStand(), run: giveBack },
    lay: { icon: '🧺', label: '여기에 돗자리 펴기', r: 3, run: spread }, sit: { icon: '🌿', label: '돗자리에 앉기', r: 1.7, run: rest }, pack: { icon: '🧺', label: '돗자리 걷기', r: 1.9, low: -2, run: pack },
    stool: { icon: '🎸', label: '앉아서 노래 듣기', r: 1.7, run() { listen(Q.stool.p); } }, tip: { icon: '🪙', label: '케이스에 1,000원 넣기', r: 1.6, run: tip }, dog: { icon: '🐕', label: '강아지 쓰다듬기', r: 1.9, run: pet },
    play: { icon: '🥏', label: '같이 원반 던지기', r: 2.6, run: play }, pick: { icon: '🥏', label: '원반 줍기', r: 1.6, async run() { const b = F?.b; if (!b) return; await g.hands?.do?.('pick_up', { x: b.x, y: b.y + .04, z: b.z }, { away: .5, hold: .2 }); if (F?.ph === 'down') { F.ph = 'mine'; F.t = 0; } } }, fling: { icon: '🥏', label: '보는 쪽으로 던지기', r: 3, run: throwIt }, bench: { icon: '🪵', label: '평상에 앉기', r: 1.3, run() { const p = Q.bench.p; let t = 0, paid = 0; begin((dt, k) => { t += dt; if (k.fwd || k.back || k.x || k.tap) return false; body(p.x, p.y, p.z, p.yaw, 0, p.h); if (!paid && t > 10) { paid = 1; K.reward('deck', 20, { fx: 'leisure', icon: '🪵' }); } return true; }, { doing: { do: 'hands_lap' }, focusY: 1.15 }); } },
  };
  const offer = (out, q, x, z, r) => { q.x = x; q.z = z; if (r) q.r = r; K.prompt(out, q); };
  return {
    near(x, z, out) {
      if (!B || act || !K.onFoot() || pathOff() > 60) return; const h = hour();
      if (F) { if (F.ph === 'mine') offer(out, Q.fling, x, z); else if (F.ph === 'down') offer(out, Q.pick, F.b.x, F.b.z); return; }
      offer(out, Q.hire, B.stand.front.x, B.stand.front.z); offer(out, Q.back, B.stand.front.x, B.stand.front.z); if (rent.laid) { offer(out, Q.sit, rent.laid.x, rent.laid.z); if (!rent.left && rent.laid.sat) offer(out, Q.pack, rent.laid.x, rent.laid.z); } if (rent.carry) { if (K.away(B.stand.front) > 3 && lawn()) offer(out, Q.lay, x, z); return; }
      let rd = 1.9, rp = null; for (const R of B.rails) R.ends.forEach((p, i) => { const d = hypot(p[0] - x, p[2] - z); if (d < rd) { rd = d; rp = p; Q.rail.R = R; Q.rail.back = i > 1; } }); if (rp) offer(out, Q.rail, rp[0], rp[2]);
      const S = B.stones, a = S[0], e = S[S.length - 1], da = hypot(a.x - x, a.z - z), de = hypot(e.x - x, e.z - z); if (min(da, de) < 2.4) { Q.stone.back = de < da; const p = de < da ? e : a; offer(out, Q.stone, p.x, p.z); }
      if (cast.busker.d) { const L = B.stage; for (const p of L.stools) if (!p.taken && hypot(p.x - x, p.z - z) < 1.7) { Q.stool.p = p; offer(out, Q.stool, p.x, p.z); } if (thanks < clock) offer(out, Q.tip, L.case.x, L.case.z); }
      const d = dog.q && pup(); if (d) offer(out, Q.dog, d.x, d.z); if (mate.d && !F) offer(out, Q.play, mate.x, mate.z);
      for (const p of B.seats) if (!p.taken && hypot(p.x - x, p.z - z) < 1.3) { Q.bench.p = p; offer(out, Q.bench, p.x, p.z); }
    },
    tick(dt) {
      clock += dt; if ((tCheck -= dt) < 0) { tCheck = 3; if (!B ? pathOff() < 400 : !act && !rent.laid && !F && drift()) open(); } if (!B) return; glow?.tick(dt);
      view(false); if ((tDark += dt) > .5) { tDark = 0; const k = max(K.dark(), { night: 1, sunset: .45 }[g.env?.tod] || 0); mat.still.emissiveIntensity = k * k * 2.1; /* the clock's dusk, or a sky somebody picked */ } if (B.water.visible) { const m = mat.water.map; m.offset.y = (m.offset.y + dt * .16) % 1; }
      if ((tFolk -= dt) < 0) { tFolk = 1; if (pathOff() < 160) folk(); else if (list) empty(); if (counter.refund && !act && K.away(rent.laid || B.stand) > (rent.laid ? 90 : 420) && counter.refund()) { K.toast('두고 간 돗자리는 반납해 두었어요. 보증금도 돌려받았어요'); }
        const L = B.stage, b = cast.busker; if (!b.here && openStage() && near(L, 38)) { make(b, L.x, L.z, L.yaw, 'guitar'); } else if (b.here && (!openStage() || !near(L, 46)) && !act) unmake(b);
        const h = hour(), t = THROW[0]; if (!mate.here && h >= 10 && h < 21.5 && !rainy() && hypot(t[0] - P.x, t[1] - P.z) < 34) { make(mate, t[0], t[1], atan2(THROW[1][0] - t[0], THROW[1][1] - t[1])); mate.yaw0 = mate.yaw; } else if (mate.here && !F && hypot(t[0] - P.x, t[1] - P.z) > 42) unmake(mate); }
      walkDog(dt); for (const m of mouths) if (m.el) bubble(m, dt); const b = cast.busker; if (b.here) { stepPerson(b, dt); if (b.d) snd.play(max(0, 1 - K.away(b) / 34) ** 1.5); } if (mate.here) { if (!F) mate.face = K.away(mate) < 7 ? P : null; stepPerson(mate, dt); if (!F && !mate.said && mate.d && K.away(mate) < 7) { mate.said = 1; say(mate, '혹시 원반 던질 줄 아세요?', 5); } } disc(dt);
      if (rent.carry) { const r = T.roll; r.position.set(P.x + sin(st.yaw) * .36, P.y + .98, P.z + cos(st.yaw) * .36); r.rotation.y = st.yaw; r.visible = st.mode === 'walk' && !g.traffic?.riding; } if (rent.laid && rent.laid.t < 1) { rent.laid.t = min(1, rent.laid.t + dt * 1.8); T.mat.scale.x = max(.02, rent.laid.t); }
      if (thrown) { const c = T.coin, q = thrown; q.t += dt * 2.6; const u = min(1, q.t); c.visible = true; c.position.set(q.x + (q.to.x - q.x) * u, q.y + (q.to.y - .07 - q.y) * u + sin(u * PI) * .3, q.z + (q.to.z - q.z) * u); c.rotation.x = q.t * 11; if (u >= 1) { snd.clink(); thrown = null; c.visible = false; } }
    },
    dispose() { dead = true; act?.stop(); endPlay(); counter.refund?.(); for (const k in cast) unmake(cast[k]); empty(); for (const m of mouths) { m.el?.remove(); m.el = null; } if (solid) { solidsOf()?.remove(solid); solid = null; } snd.free(); mat.free(); B = null; },
    get B() { return B; }, get F() { return F; }, get act() { return act; }, rent, cast, dog, Q, get list() { return list; }, mat, // for tests
  };
}
