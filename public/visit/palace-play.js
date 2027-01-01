// Things to do with the body inside the palaces and Jongmyo. Rules and sources: palace-play-core.js.
//   court bow     at the rank stones of three throne halls, in time with the call
//   stone animals of the terraces of Geunjeongjeon, found by looking at them
//   lantern       from a rack behind the gates of the two palaces that open in the evening, carried through the dark
//   Jongmyo       the three lanes of rough stone from the gate, the middle one for the spirits
//   cat           one in most of the palaces, on most days
// Racks, cats and the widths of the lanes are placed by eye (estimates). One mesh for each place, made near it and given back.
import * as R from './palace-play-core.js';
import { GESTURES } from '../people/gestures.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';

const { sin, cos, PI, hypot, min, max, abs, floor, exp, atan2 } = Math;
const smooth = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
const COURTS = [['palace-gyeongbokgung', 'geunjeongjeon', 37, 81], ['palace-deoksugung', 'junghwajeon', 22, 54], ['changgyeonggung', 'myeongjeongjeon', 18, 59]];          // rows of stones as palaces/grounds.js sets them
const CATS = [['gyeongbokgung', 15, -1545, 'cheese'], ['changdeokgung', 1262, -1330, 'mackerel'], ['changgyeonggung', 1452, -1364, 'calico'], ['deoksugung', -244, 60, 'tuxedo'], ['jongmyo', 1484, -716, 'mackerel']];

// ---- two movements of our own, in the way of people/gestures.js. arg: bend, down, arms 0..1, k: how far the hands are there at all
const both = f => { f('L', 1); f('R', -1); };
function courtBow(o) {
  const a = o.arg || {}, k = smooth(a.k ?? 1), bend = smooth(a.bend || 0) * k, down = (a.down || 0) * k, arms = smooth(a.arms || 0) * k, kn = smooth(down / .6), low = smooth((down - .5) / .5), S = o.scale;
  if (kn > .001) {          // down on both knees, back onto the heels, and the forehead to the hands
    const H = o.joint('Hips'), u = o.joint('UpperLeg.L'), l = o.joint('LowerLeg.L'), f = o.joint('Foot.L'), up = hypot(u[1] - l[1], u[2] - l[2]), shin = hypot(l[1] - f[1], l[2] - f[2]), ankle = .085 * S, sit = (.12 + .83 * low) * kn, back = (.12 + .83 * low + PI / 2) * kn;
    const knee = up * cos(sit), y = max(knee + .055 * S, knee + shin * cos(back - sit) + ankle * (1 - .3 * kn)); o.height(o.floor + y + H[1] - u[1]);
    both(s => o.knee(s, sit, back, .08 * kn));
  }
  o.spine(.48 * bend * (1 - low) + .20 * kn * (1 - low) + 1.12 * low - .06 * arms); o.head(.22 * bend * (1 - low) + .30 * low - .10 * arms);
  if (arms < .99 && low < .99) both((s, q) => o.hand(s, { at: 'lap', off: [.02, .055 + (q > 0 ? .008 : 0), q > 0 ? .052 : .022], palm: [-.15, .15, -1], fingers: [-.80, -.55, -.05], pole: [1, -.8, -.4], hand: 'rest', via: 'palm', k: k * (1 - low) * (1 - arms) }));
  if (low > .01) { const h = o.joint('Head'); both((s, q) => o.hand(s, { point: [q * .085 * S, o.floor + .025, h[2] + .10 * S], palm: [0, -1, 0], fingers: [-.55, -.05, .85], pole: [1, .25, -.3], hand: 'flat', k: low })); o.mood({ blink: .9 * low }); }
  if (arms > .01) both((s, q) => o.hand(s, { off: [-.26, .62, .42], palm: [-.25, .1, 1], fingers: [-.55, .85, .05], pole: [1, -.4, -.1], hand: 'flat', k: arms }));
}
function lanternHand(o) { o.hand(o.side, { off: [.02, -.40, .52], palm: [-1, 0, -.05], fingers: [-.08, .10, 1], pole: [.5, -1, -.4], hand: 'shaft', via: 'grip' }); }
function catHand(o) {          // squatting on both feet, one hand held out low
  const a = o.arg || {}, k = smooth(a.k ?? 1), p = a.point; o.hips(0, -.60 * o.leg * k, -.12 * o.scale * k); o.spine(.42 * k); o.head(.05 * k);
  if (p) o.hand(o.side, { point: p, palm: [-.1, -1, 0], fingers: [-.1, -.35, .95], pole: [.8, -.5, -.3], hand: 'loose', k }); o.hand(o.other, { at: 'knee', off: [0, .06, .03], palm: [0, -.8, -.6], fingers: [-.2, -.7, .5], pole: [1, -.3, -.2], hand: 'rest', k }); o.mood({ smile: .5 * k });
}
for (const [name, run, ease] of [['court_bow', courtBow, .12], ['hold_lantern', lanternHand, .3], ['cat_hand', catHand, .1]]) GESTURES[name] ||= { name, seconds: 0, run, ease, need: null };

const noise = (a, b = 0) => { const h = sin(a * 127.1 + b * 311.7) * 43758.5453; return h - floor(h); };

export function create(K) {
  const { THREE } = K, G = K.G, L = K.L, P = () => G().st.pos, cue = (n, g, x, z, o) => globalThis.__koopSfx?.cue?.(n, g, x, z, o), near = (x, z) => hypot(P().x - x, P().z - z), v3 = new THREE.Vector3();
  const loaded = (x, z) => G().streamer?.isChunkLoaded?.(floor(x / 500), floor(z / 500)) !== false;
  let clock = 0, slow = 0, closed = false; const at0 = { x: P().x, z: P().z };

  // ---- words over a place, one at a time
  const css = document.createElement('style'); css.textContent = '.pp-say{position:fixed;left:0;top:0;z-index:4;max-width:min(300px,86vw);padding:7px 13px;border-radius:12px;background:rgba(255,253,246,.95);color:#1d1a16;font:500 13px/1.45 system-ui,sans-serif;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.28);text-align:center;word-break:keep-all;will-change:transform}.pp-say b{display:block;font-size:17px;font-weight:700}.pp-say[data-s=good]{background:#e8f4dc}.pp-say[data-s=bad]{background:#f3dfd6}'; document.head.append(css);
  let say = null;
  function words(p, title, text, s) {
    if (!say) { say = { el: document.createElement('div'), p: { x: 0, y: 0, z: 0 }, t: 0 }; say.el.className = 'pp-say'; say.el.setAttribute('role', 'status'); say.el.translate = false; document.body.append(say.el); }
    say.el.replaceChildren(); const b = document.createElement('b'); b.textContent = title; say.el.append(b, text || ''); say.el.dataset.s = ''; Object.assign(say.p, { x: p.x, y: p.y, z: p.z }); say.t = s; say.w = 0;
  }
  function wordsStep(dt) {
    if (!say) return; if ((say.t -= dt) <= 0) { say.el.remove(); say = null; return; }
    say.w ||= say.el.offsetWidth; const cam = G().camera; v3.set(say.p.x, say.p.y, say.p.z).project(cam); const back = v3.z > 1, x = back ? innerWidth / 2 : (v3.x + 1) / 2 * innerWidth, y = back ? 90 : (1 - v3.y) / 2 * innerHeight;
    say.el.style.transform = `translate(${max(8, min(innerWidth - say.w - 8, x - say.w / 2)) | 0}px,${max(84, min(innerHeight * .6, y - 64)) | 0}px)`;
  }
  const entry = id => G().landmarks?.entries?.find(e => e.id === id), inScene = o => { while (o?.parent) o = o.parent; return !!o?.isScene; };

  // ---- 1. the court bow
  let court = null, rite = null; const beat = { };
  function findCourt() {
    if (court && inScene(court.o) && near(court.x, court.z) < 90) return; court = null;
    for (const [id, hall, a, b] of COURTS) {
      const e = entry(id); if (!e?.nearObj || near(e.x, e.z) > 260) continue; const o = e.nearObj.getObjectByName('grounds-' + hall); if (!o) continue; o.updateWorldMatrix(true, false);
      const w = (x, z) => { v3.set(x, 0, z).applyMatrix4(o.matrixWorld); return { x: v3.x, z: v3.z }; }, mid = w(0, (a + b) / 2); if (near(mid.x, mid.z) > 80) continue; const y0 = P().y;
      court = { o, ...mid, front: { ...w(0, a - 3), y: y0 + 4 }, stones: [] };
      for (const side of [1, -1]) R.RANKS.forEach((name, i) => { const z = a + 1 + (b - a - 2) * i / 11, s = w(side * 4.6, z); court.stones.push({ ...s, i, name, side, stand: w(side * 5.55, z + .1), hall: w(side * 5.55, z - 12) }); });
      return;
    }
  }
  function nearStone(x, z, out) {
    if (!court || rite || hypot(court.x - x, court.z - z) > 40) return; let s = null, bd = 1.9; for (const q of court.stones) { const d = hypot(q.x - x, q.z - z); if (d < bd) { bd = d; s = q; } }
    if (s) out.push({ kind: 'visit', s, x: s.x, z: s.z, d: bd, r: 1.9, low: 0, icon: '🙇', label: L(s.side > 0 ? '{rank} 문관 자리에 서기' : '{rank} 무관 자리에 서기', { rank: L(s.name) }), run: () => attend(s) });
  }
  async function attend(s) {
    if (rite || !K.onFoot()) return; const a = R.audience(), g = K.ground(s.x, s.z), k = K.kept, own = R.promote(k.rank, -1, 0), me = rite = { a, s, live: false }, arg = { bend: 0, down: 0, arms: 0 };
    me.arg = arg; words({ x: s.x, y: g + 2.1, z: s.z }, L(s.name), L(s.i === own ? '여기가 그대의 자리입니다. 구령이 들리면 바로 따르세요' : s.i < own ? '아직 높은 자리입니다. 그대의 품계는 {rank}' : '지나온 자리입니다. 그대의 품계는 {rank}', { rank: L(R.RANKS[own]) }), 4.5);
    const ok = await G().hands.do('court_bow', { x: s.x, y: g + .9, z: s.z }, { stand: s.stand, facing: s.hall, arg, reach: .5, back: .6, hold: .1, until: () => a.over || closed, touch: d => { me.live = true; me.arg = d.arg; } }).catch(() => false);
    if (rite === me) rite = null; if (!ok || !a.over || closed) return; const score = a.score(), next = R.promote(k.rank, s.i, score), n = a.hits, all = R.CALLS.length; k.best = max(k.best || 0, n);
    if (score >= R.PASS) K.fun();
    if (next !== own) { k.rank = next; K.reward(30); cue('temple_bell', .3); K.say('조회가 끝났습니다. 구령 {n}/{all}. {rank}에 올랐습니다', { n, all, rank: L(R.RANKS[next]) }); }
    else if (score >= R.PASS) { cue('ripple_chime', .35); K.say('조회가 끝났습니다. 구령 {n}/{all}. 예를 다했습니다', { n, all }); }
    else K.say('조회가 끝났습니다. 구령 {n}/{all}. 구령이 들린 뒤 바로 움직여 보세요', { n, all }); K.save();
  }
  const FEEL = { good: ['note', .22], early: ['step_land', .3], late: ['step_land', .2] };
  function press() { const m = rite; if (!m?.live) return; const r = m.a.press(); if (!r) return; if (r === 'early') words(m.voice || m.s, L('아직입니다'), L('구령을 기다리세요'), 1.2); if (say) say.el.dataset.s = r === 'good' ? 'good' : 'bad'; cue(...FEEL[r]); }
  function riteStep(dt) {
    const m = rite; if (!m?.live) return; const e = m.a.step(dt), p = m.a.pose; m.arg.bend = p[0]; m.arg.down = p[1]; m.arg.arms = p[2];
    if (e === 'call') { const c = R.CALLS[m.a.i], f = court?.front || m.s.hall; m.voice = { x: f.x, y: (f.y || P().y + 3), z: f.z }; words(m.voice, `${L(c.ko)} ${c.hanja}`, L(c.gloss), c.s - .15); cue('step_land', .85, m.s.x, m.s.z, { rate: .55, lp: 700 }); cue('kiosk_tap', .25, m.s.x, m.s.z, { rate: .5 }); }
    else if (e === 'late' && say) say.el.dataset.s = 'bad';
  }

  // ---- 2. the stone animals
  let hall = null, eye = { b: null, t: 0 }, lookT = 0;
  function findHall() {
    const e = entry('palace-gyeongbokgung'); if (hall && inScene(hall.o)) return; hall = null; if (!e?.nearObj || near(e.x + 20, e.z + 160) > 75) return;
    const o = e.nearObj.getObjectByName('khs-geunjeongjeon'); if (!o) return; o.updateWorldMatrix(true, false); const inv = o.matrixWorld.clone().invert();
    hall = { o, inv, beasts: R.BEASTS.map(b => ({ b, at: b.at.map(p => new THREE.Vector3(...p).applyMatrix4(o.matrixWorld)) })) };
  }
  function lookStep(dt) {
    if (!hall || rite || !K.onFoot() || (lookT += dt) < .12) return; const t = lookT; lookT = 0; const p = P(), v = G().velVec, cam = G().camera, found = K.kept.beasts || {}; let best = null, bw = 9, spot = null;
    if (!(v && hypot(v.x, v.z) > R.LOOK.still)) for (const h of hall.beasts) if (!found[h.b.id]) for (const q of h.at) { const d = hypot(q.x - p.x, q.y - p.y - 1.4, q.z - p.z); if (d > R.LOOK.near) continue; const n = v3.copy(q).project(cam); if (R.inView(n, d) && abs(n.x) + abs(n.y) < bw) { bw = abs(n.x) + abs(n.y); best = h.b; spot = q; } }
    if (best !== eye.b) { eye.b = best; eye.t = 0; return; } if (!best || (eye.t += t) < R.LOOK.hold) return;
    const k = K.kept; (k.beasts ||= {})[best.id] = 1; const n = Object.keys(k.beasts).length, all = R.BEASTS.length; v3.copy(p).applyMatrix4(hall.inv); const side = R.nextSide(k.beasts, v3.x, v3.z);
    words({ x: spot.x, y: spot.y + .45, z: spot.z }, L(best.name), `${L(best.line)} ${n < all ? L('돌짐승 {n}/{all}. 다음은 {side}', { n, all, side: L(side) }) : ''}`, 6.5); cue('ripple_chime', .3); eye.b = null;
    if (n === all) { K.reward(120); setTimeout(() => !closed && K.say('근정전 월대의 돌짐승 열다섯을 모두 찾았습니다'), 1500); } K.save();
  }

  // ---- 3. the lantern
  const RACKS = [{ id: 'changgyeonggung', x: 1603, z: -1361, yaw: PI / 2 }, { id: 'deoksugung', x: -139, z: 171, yaw: -PI / 2 }];
  const RED = 0xb8322a, BLUE = 0x2a4fa6, WOOD = 0x5a3a22, glow = { value: 0 }; let rack = null, held = null;
  // the body of a lantern as rows of [radius, height, colour, brightness], hung at y 0. Red silk above, blue below, as the palaces lend them now
  const ROWS = [[.030, -.02, WOOD, .0], [.092, -.035, WOOD, .0], [.092, -.055, WOOD, .0], [.100, -.058, RED, .75], [.112, -.13, RED, 1.25], [.114, -.235, RED, 1.15], [.114, -.236, BLUE, 1.5], [.110, -.33, BLUE, 1.3], [.098, -.395, BLUE, .8], [.092, -.397, WOOD, .0], [.092, -.42, WOOD, .0], [.02, -.42, WOOD, .0]], SIDES = 10;
  const isNight = () => R.lending(K.hour(), K.kst().getUTCDay());
  function makeRack(r) {
    const S = K.shapes(), y = K.ground(r.x, r.z), lx = cos(r.yaw), lz = -sin(r.yaw), g = u => K.ground(r.x + lx * u, r.z + lz * u) - y; S.at(r.x, y, r.z, r.yaw);
    for (const u of [-1.25, 1.25]) { const b = g(u); S.box(0x6f675c, u, b - .1, 0, .34, .16, .66); S.box(WOOD, u, b, 0, .075, 1.72, .075); for (const s of [-1, 1]) S.add(new THREE.BoxGeometry(.05, .62, .05), WOOD, u, b + .30, s * .15, { rx: -s * .42 }); }
    S.box(WOOD, 0, 1.66, 0, 2.86, .07, .09); S.box(0x3f2917, 0, 1.73, 0, 2.95, .03, .16);
    r.hooks = [-.96, -.48, 0, .48, .96]; r.top = 1.60;
    for (const u of r.hooks) { S.box(0x2a2a2a, u, r.top - .03, 0, .008, .09, .008); for (let i = 0; i + 1 < ROWS.length; i++) { const [r1, y1, c] = ROWS[i], [r0, y0, d] = ROWS[i + 1]; if (y1 - y0 < .003) continue; S.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, SIDES, 1, true), c === d ? c : i === 2 ? RED : i === 8 ? BLUE : c, u, r.top - .02 + (y0 + y1) / 2, 0); } S.box(0xb3261c, u, r.top - .60, 0, .022, .16, .022); }
    // a small board: where the lanterns come back to
    S.box(0x8a7f70, 1.72, g(1.72), .1, .05, 1.0, .05); r.tri = S.triangles; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#2c3a33'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#f0ead8'; x.textAlign = 'center'; x.font = 'bold 50px serif'; x.fillText('청사초롱', 128, 58); x.font = '26px sans-serif'; x.fillText('빌리는 곳 18-21시', 128, 100);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; S.add(new THREE.BoxGeometry(.62, .34, .03), 0x2c3a33, 1.72, g(1.72) + 1.1, .1).add(new THREE.PlaneGeometry(.6, .3), 0xffffff, 1.72, g(1.72) + 1.1, .118, { uv: [0, 0, 1, 1] }).add(new THREE.PlaneGeometry(.6, .3), 0xffffff, 1.72, g(1.72) + 1.1, .082, { ry: PI, uv: [0, 0, 1, 1] });
    const m = S.mesh('visit-lantern-rack', { map, roughness: .7 }), first = m.material.onBeforeCompile;
    m.material.onBeforeCompile = s => { first(s); s.uniforms.uGlow = glow; s.fragmentShader = 'uniform float uGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float hi=max(vColor.r,max(vColor.g,vColor.b)),lo=min(vColor.r,min(vColor.g,vColor.b));totalEmissiveRadiance+=(vColor.rgb+vec3(.05,.03,.01))*smoothstep(.27,.33,hi-lo)*uGlow;}'); }; m.material.customProgramCacheKey = () => 'visit-lantern'; return K.show(m);
  }
  function rackStep() {
    for (const r of RACKS) { const d = near(r.x, r.z); if (r.mesh && d > 190) { K.drop(r.mesh); r.mesh = null; } else if (!r.mesh && d < 150 && loaded(r.x, r.z)) r.mesh = makeRack(r); if (r.mesh) r.mesh.visible = d < 170; if (d < 60) rack = r; else if (rack === r) rack = null; }
    const h = K.hour(); glow.value = h >= 17.2 || h < 6.5 ? 2.2 : .0;
    if (held && (near(held.r.x, held.r.z) > 700 || !isNight())) giveBack(true); else if (held && held.mesh) held.mesh.visible = K.onFoot();
  }
  function rackNear(x, z, out) {
    const r = rack; if (!r?.mesh) return; const d = hypot(r.x - x, r.z - z); if (d > 2.3 || !held && !isNight()) { if (d < 2.3) out.push({ kind: 'visit', s: r, x: r.x, z: r.z, d, r: 2.3, low: 1, icon: '🏮', label: L('청사초롱은 저녁 6시부터 빌려줍니다'), run: () => K.say('월요일을 뺀 저녁 6시부터 9시까지, 궁이 어두워지면 오세요') }); return; }
    out.push({ kind: 'visit', s: r, x: r.x, z: r.z, d, r: 2.3, low: 0, icon: '🏮', label: L(held ? '초롱 돌려주기' : '청사초롱 들기'), run: () => held ? giveBack(false) : take(r) });
  }
  const hook = r => { const c = cos(r.yaw), s = -sin(r.yaw), u = (P().x - r.x) * c + (P().z - r.z) * s, h = r.hooks.reduce((a, b) => abs(a - u) < abs(b - u) ? a : b); return { x: r.x + c * h, y: K.ground(r.x, r.z) + r.top, z: r.z + s * h }; };
  let busy = false;
  async function take(r) { if (busy || held) return; busy = true; const q = hook(r); await G().hands.do('use_at', q, { away: .55, hand: 'shaft', palm: [-.6, 0, .8], fingers: [-.1, 1, .2], reach: .5, hold: .15, touch: () => { if (closed) return; light(r); cue('suit_clink', .12); } }).catch(() => {}); busy = false; if (held) { carry(); K.say('초롱을 들었습니다. 어두운 길을 비춰 보세요'); } }
  const carry = () => G().hands.carry('hold_lantern');
  async function giveBack(away) {
    const h = held; if (!h || busy) return; if (!away) { busy = true; const ok = await G().hands.do('use_at', hook(h.r), { away: .55, hand: 'shaft', palm: [-.6, 0, .8], fingers: [-.1, 1, .2], reach: .5, hold: .15 }).catch(() => false); busy = false; if (closed || held !== h) return; if (!ok) return carry(); cue('suit_clink', .12); }
    held = null; G().hands.carry(null); K.drop(h.mesh); const m = Math.round(h.walk), k = K.kept; if (away) { K.say('초롱을 궁 직원에게 맡겼습니다'); return; }
    K.say(m > 80 ? '초롱을 돌려주었습니다. 밤 궁궐을 {m} m 걸었습니다' : '초롱을 돌려주었습니다', { m }); if (m > 250 && k.lantern !== h.day) { k.lantern = h.day; K.reward(30); K.save(); }
  }
  // the lantern in the hand and its light on the ground: one mesh. Colours with alpha 0 are added to what lies below, those with 1 cover it
  const RINGS = [0, .5, 1.1, 1.9, 3, 4.6], ARC = 14, STICK = .46;
  function light(r) {
    const nd = 1 + (RINGS.length - 1) * ARC, nl = ROWS.length * SIDES, nt = 12, N = nd + nl + nt, pos = new Float32Array(N * 3), col = new Float32Array(N * 4), ix = [], paint = (i, hex, k, a) => { col[i * 4] = lin(hex >> 16 & 255) * k; col[i * 4 + 1] = lin(hex >> 8 & 255) * k; col[i * 4 + 2] = lin(hex & 255) * k; col[i * 4 + 3] = a; };
    for (let j = 0; j < RINGS.length; j++) for (let i = 0; i < (j ? ARC : 1); i++) { const n = j ? 1 + (j - 1) * ARC + i : 0, q = RINGS[j], h = .75, f = (h / hypot(h, q)) ** 2.2 * smooth(1 - q / RINGS.at(-1)); paint(n, 0xffb060, .5 * f, 0); }
    for (let i = 0; i < ARC; i++) { const b = (i + 1) % ARC; ix.push(0, 1 + i, 1 + b); for (let j = 1; j + 1 < RINGS.length; j++) { const a0 = 1 + (j - 1) * ARC, a1 = a0 + ARC; ix.push(a0 + i, a1 + i, a1 + b, a0 + i, a1 + b, a0 + b); } }
    const s0 = nd + nl; for (const [a, b, c, d] of [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [3, 2, 6, 7]]) ix.push(s0 + a, s0 + b, s0 + c, s0 + a, s0 + c, s0 + d); ix.push(s0 + 8, s0 + 9, s0 + 10, s0 + 8, s0 + 10, s0 + 11); for (let i = 0; i < nt; i++) paint(s0 + i, i < 8 ? 0x6b4426 : 0xb3261c, i < 8 ? .5 : .9, 1);
    ROWS.forEach(([, , c, k], j) => { for (let i = 0; i < SIDES; i++) { paint(nd + j * SIDES + i, c, k ? k * 1.9 : .35, 1); if (k) { col[(nd + j * SIDES + i) * 4] += .10 * k; col[(nd + j * SIDES + i) * 4 + 1] += .05 * k; } if (j + 1 < ROWS.length) { const a = nd + j * SIDES + i, b = nd + j * SIDES + (i + 1) % SIDES; ix.push(a, a + SIDES, b + SIDES, a, b + SIDES, b); } } });
    const geo = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(pos, 3); pa.usage = 35048; geo.setAttribute('position', pa); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setIndex(ix); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = K.show(new THREE.Mesh(geo, mat)); mesh.name = 'visit-lantern'; mesh.renderOrder = 3; held = { r, mesh, pos, nd, nl, walk: 0, px: P().x, pz: P().z, gx: 1e9, gz: 0, sw: [0, 0], sv: [0, 0], lv: [0, 0], hy: new Float32Array(nd), day: K.kst().toISOString().slice(0, 10), arm: null, armT: 0 };
  }
  function armOf(h, dt) { const p = G().getPerson?.(); if (!p) return null; if ((h.armT -= dt) <= 0 || !h.arm) { h.armT = 1; h.arm = null; p.traverse(b => { if (!/^Wrist\.?R$/.test(b.name)) return; let o = b; while (o && o !== p) { if (!o.visible) return; o = o.parent; } h.arm = b; }); } return h.arm; }
  function lanternStep(dt) {
    const h = held; if (!h || !h.mesh.visible) return; const st = G().st, p = P(), fx = sin(st.yaw), fz = cos(st.yaw), step = hypot(p.x - h.px, p.z - h.pz), vx = (p.x - h.px) / max(dt, .008), vz = (p.z - h.pz) / max(dt, .008); if (step < 3) h.walk += step; h.px = p.x; h.pz = p.z;
    const w = armOf(h, dt); let x = p.x + fx * .36 - fz * .22, y = p.y + 1.02, z = p.z + fz * .36 + fx * .22; if (w) { w.updateWorldMatrix(true, false); const e = w.matrixWorld.elements; if (hypot(e[12] - p.x, e[14] - p.z) < 1.4) { x = e[12] + fx * .06; y = e[13]; z = e[14] + fz * .06; } }
    // it swings behind the walk and comes to rest (a pendulum of about 1.1 s)
    for (const [i, v] of [[0, vx], [1, vz]]) { const a = max(-9, min(9, (v - h.lv[i]) / max(dt, .008))); h.lv[i] = v; h.sv[i] += (-32 * h.sw[i] - 2.2 * h.sv[i] - (step < 3 ? a : 0) * .55) * dt; h.sw[i] = max(-.5, min(.5, h.sw[i] + h.sv[i] * dt)); }
    const ex = x + fx * STICK, ey = y + .10, ez = z + fz * STICK, A = h.pos, m = h.mesh; m.position.set(p.x, p.y, p.z); const put = (i, X, Y, Z) => { A[i * 3] = X - p.x; A[i * 3 + 1] = Y - p.y; A[i * 3 + 2] = Z - p.z; };
    const lx = ex + sin(h.sw[0]) * .3, lz = ez + sin(h.sw[1]) * .3; if (hypot(lx - h.gx, lz - h.gz) > .22) { h.gx = lx; h.gz = lz; let n = 0; for (let j = 0; j < RINGS.length; j++) for (let i = 0; i < (j ? ARC : 1); i++, n++) { const a = i / ARC * 2 * PI; h.hy[n] = K.ground(lx + sin(a) * RINGS[j], lz + cos(a) * RINGS[j], p.y) + .035; } }
    let n = 0; for (let j = 0; j < RINGS.length; j++) for (let i = 0; i < (j ? ARC : 1); i++, n++) { const a = i / ARC * 2 * PI; put(n, h.gx + sin(a) * RINGS[j], h.hy[n], h.gz + cos(a) * RINGS[j]); }
    for (const [rr, ry] of ROWS) for (let i = 0; i < SIDES; i++, n++) { const a = i / SIDES * 2 * PI; put(n, ex + sin(a) * rr - ry * sin(h.sw[0]), ey - .07 + ry, ez + cos(a) * rr - ry * sin(h.sw[1])); }
    const t = .009; for (let i = 0; i < 8; i++, n++) { const end = i > 3, a = i & 3, r = (a === 1 || a === 2 ? 1 : -1) * t, q = a > 1 ? t : -t; put(n, (end ? ex : x - fx * .1) - fz * r, (end ? ey : y - .02) + q, (end ? ez : z - fz * .1) + fx * r); }
    const tx = ex + .43 * sin(h.sw[0]), tz = ez + .43 * sin(h.sw[1]); for (let i = 0; i < 4; i++, n++) { const r = i === 1 || i === 2 ? .012 : -.012; put(n, tx - fz * r, ey - (i > 1 ? .68 : .49), tz + fx * r); } m.geometry.attributes.position.needsUpdate = true;
  }

  // ---- 4. Jongmyo: the stone lanes. A slab to a lane, rows of cobbles between (photograph of 2008 on Wikimedia Commons, by eye)
  const way = { mesh: null, job: null, tri: 0 }, tmp = {}, pil = R.pilgrim(); let lane = '';
  const nearWay = () => min(R.along(R.WAY, P().x, P().z, tmp).d, R.along(R.SPIRIT, P().x, P().z, tmp).d);
  function* pave() {
    way.strips = []; const pos = [], col = [], dome = [], O = { x: 1420, y: K.ground(1440, -683), z: -745 }, SLAB = [0x787872, 0x85837b, 0x6e706b, 0x8b887e, 0x7d7a72], tri = (a, b, c, hex, k) => { for (const p of [a, b, c]) { pos.push(p[0] - O.x, p[1] - O.y, p[2] - O.z); col.push(lin(hex >> 16 & 255) * k, lin(hex >> 8 & 255) * k, lin(hex & 255) * k); } }, quad = (a, b, c, d, hex, k = 1) => { tri(a, b, c, hex, k); tri(a, c, d, hex, k); };
    const W = R.LANE.w, F = W + R.LANE.gap; let seed = 0;
    function* strip(line, lanes, cob, ends) {          // lanes: [middle, height] of each, cob: middle of every row of cobbles
      const total = R.along(line, 0, 0, {}).length, pitch = .72, rows = floor((total - ends) / pitch), lo = min(...cob) - .1, hi = max(...cob) + .1, cuts = [lo, ...lanes.flatMap(([m]) => [m - W / 2 - .05, m + W / 2 + .05]), hi];
      const at = s => { let i = 0; for (; i + 2 < line.length; i++) { const l = hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]); if (s <= l) break; s -= l; } const [ax, az] = line[i], [bx, bz] = line[i + 1], l = hypot(bx - ax, bz - az); return [ax + (bx - ax) * s / l, az + (bz - az) * s / l, (bx - ax) / l, (bz - az) / l]; };
      const lift = u => { let h = .012; for (const [m, y] of lanes) if (abs(u - m) <= W / 2 + .06) h = y; return h; };
      const cross = s => { const [x, z] = at(s), e = at(min(total, s + .5)), b = at(max(0, s - .5)); let tx = e[2] + b[2], tz = e[3] + b[3]; const l = hypot(tx, tz) || 1; tx /= l; tz /= l; const f = u => [x - tz * u, z + tx * u]; const g = cuts.map(u => K.ground(...f(u))), c = { f, up: 0, y: u => { let i = 0; while (i + 2 < cuts.length && u > cuts[i + 1]) i++; return c.up + g[i] + (g[i + 1] - g[i]) * (u - cuts[i]) / (cuts[i + 1] - cuts[i]); } }; return c; };
      // the ground is folded every 10 m: where a fold would come through between two rows, both are laid that much higher
      const X = [cross(0)], ups = [];
      for (let r = 0; r < rows; r++) {
        const a = X[r], b = X[r + 1] = cross((r + 1) * pitch); let up = 0;
        for (let i = 0; i + 1 < cuts.length; i++) for (const w of [.33, .67]) { const u = cuts[i] + (cuts[i + 1] - cuts[i]) * w, A = a.f(u), B = b.f(u), ya = a.y(u), yb = b.y(u); for (const t of [0, .33, .67]) up = max(up, K.ground(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t) - ya - (yb - ya) * t); }
        ups.push(min(.14, up)); yield 1;
      }
      X.forEach((c, r) => { c.up = max(ups[r - 1] || 0, ups[r] || 0); }); way.strips.push({ line, lo, hi, X, pitch, lift }); let a = X[0];
      for (let r = 0; r < rows; r++) {
        const b = X[r + 1], p = (c, u, h) => { const q = c.f(u); return [q[0], c.y(u) + h, q[1]]; }, mix = (u, t, h) => { const m = p(a, u, h), q = p(b, u, h); return m.map((v, i) => v + (q[i] - v) * t); };
        for (let i = 0; i + 1 < cuts.length; i++) { const u0 = cuts[i], u1 = cuts[i + 1], h = lift((u0 + u1) / 2); quad(p(a, u0, lift(u0 - .001) * .8), p(a, u1, lift(u1 + .001) * .8), p(b, u1, lift(u1 + .001) * .8), p(b, u0, lift(u0 - .001) * .8), 0x9d907a, .72 + .1 * noise(r, i)); }
        for (const [m, h] of lanes) { const j = k => (noise(++seed, k) - .5) * .14, t0 = .03 + .10 * noise(seed, 5), t1 = .97 - .10 * noise(seed, 6), y = h + .014 + .012 * noise(seed, 7), k = .84 + .24 * noise(seed, 8); quad(mix(m - W / 2 + abs(j(1)), t0 + j(9) * .4, y), mix(m + W / 2 - abs(j(2)), t0, y), mix(m + W / 2 - abs(j(3)), t1, y), mix(m - W / 2 + abs(j(4)), t1 + j(10) * .4, y), SLAB[floor(noise(seed, 3) * 5)], k); }
        for (const u of cob) { const w = .075 + .04 * noise(++seed, 1), t0 = .06 + .1 * noise(seed, 2), t1 = .84 + .12 * noise(seed, 4), top = mix(u + (noise(seed, 5) - .5) * .05, (t0 + t1) / 2, .06 + .04 * noise(seed, 6)), c = [0x8d877b, 0x7b7a76, 0x97907f][floor(noise(seed, 7) * 3)], q = [mix(u - w, t0, .0), mix(u + w, t0, .0), mix(u + w, t1, .0), mix(u - w, t1, .0)]; dome.push(pos.length / 3, top[0] - O.x, top[2] - O.z); for (let i = 0; i < 4; i++) tri(q[i], q[(i + 1) % 4], top, c, .85 + .25 * noise(seed, 1)); }
        a = b; if (r % 6 === 5) yield 1;
      }
    }
    yield* strip(R.WAY, [[-F, .03], [0, .06], [F, .03]], [-1.5 * F - .02, -F / 2, F / 2, 1.5 * F + .02], 0); yield* strip(R.SPIRIT, [[0, .045]], [-F / 2, F / 2], 0); yield* strip(R.ROYAL, [[-F / 2, .03], [F / 2, .03]], [-F, F], 0);
    for (let i = 0; i < pos.length; i += 9) {          // every face looks up
      const ny = (pos[i + 5] - pos[i + 2]) * (pos[i + 6] - pos[i]) - (pos[i + 3] - pos[i]) * (pos[i + 8] - pos[i + 2]); if (ny < 0) for (let k = 0; k < 3; k++) { [pos[i + 3 + k], pos[i + 6 + k]] = [pos[i + 6 + k], pos[i + 3 + k]]; [col[i + 3 + k], col[i + 6 + k]] = [col[i + 6 + k], col[i + 3 + k]]; } if (i % 9000 === 0) yield 1;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); yield 1; geo.computeVertexNormals(); geo.computeBoundingSphere();
    const nn = geo.attributes.normal; for (let i = 0; i < dome.length; i += 3) for (let k = dome[i]; k < dome[i] + 12; k++) { const x = (pos[k * 3] - dome[i + 1]) * 5, z = (pos[k * 3 + 2] - dome[i + 2]) * 5, l = hypot(x, 1, z); nn.setXYZ(k, x / l, 1 / l, z / l); }          // the cobbles look round
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, envMapIntensity: .3 })); m.position.set(O.x, O.y, O.z); m.name = 'visit-jongmyo-way'; m.receiveShadow = true; way.tri = pos.length / 9; way.mesh = K.show(m);
  }
  // the soles stand on the slabs: one small invisible plate under the player, as high as the paving there
  const spot = {}; let plate = null;
  function lift(on) {
    if (on === -1) { if (plate) plate.on = false; return; } const p = P(); let y = -1e9;
    if (way.mesh && K.onFoot() && p.x > 1350 && p.x < 1475 && p.z < -625 && p.z > -872) for (const w of way.strips) {
      const a = R.along(w.line, p.x, p.z, spot); if (a.u <= w.lo || a.u >= w.hi || a.d > abs(a.u) + .3) continue; const q = max(0, min(w.X.length - 1.001, a.s / w.pitch)), i = floor(q), y0 = w.X[i].y(a.u); y = max(y, y0 + (w.X[i + 1].y(a.u) - y0) * (q - i) + w.lift(a.u) + .02);
    }
    if (y < p.y - .5 || y > p.y + .4) { if (plate) plate.on = false; return; }
    if (!plate) { const reg = solidsOf(); if (!reg) return; plate = reg.add([{ low: -.3, top: 0, see: true, pts: [[-.6, -.6], [.6, -.6], [.6, .6], [-.6, .6]] }]); }
    plate.x = p.x; plate.y = y; plate.z = p.z; plate.on = true;
  }
  const CHECK = [[1456, -644], [1446, -669], [1430.5, -706], [1418, -736], [1405, -766], [1383, -806], [1373, -845], [1424, -785]], levels = () => CHECK.map(([x, z]) => G().heightAt(x, z));
  function wayStep() {
    const d = nearWay(); if (way.mesh && d < 230) { const y = levels(); if (y.some((v, i) => abs(v - way.level[i]) > .015)) { K.drop(way.mesh); way.mesh = null; lift(-1); } }          // the finer ground has come: laid again on it
    if (way.mesh) { if (d > 260) { K.drop(way.mesh); way.mesh = null; lift(-1); } else way.mesh.visible = d < 230; return; }
    if (d > 190) way.job = null; else if (!way.job && loaded(1460, -640) && loaded(1390, -800) && loaded(1390, -1001)) { way.level = levels(); way.job = pave(); }
  }
  function feetStep(m) {
    const p = P(); if (!way.mesh || p.x < 1350 || p.x > 1475 || p.z > -625 || p.z < -870 || !K.onFoot()) { lane = ''; return; } const was = lane; lane = R.laneAt(p.x, p.z, tmp); if (m <= 0 || m > 3) return;
    const e = pil.step(lane, m), k = K.kept, here = { x: p.x, y: p.y + 2.1, z: p.z };
    if (e === 'spirit') { cue('temple_bell', .16, p.x, p.z, { rate: .6 }); G().hands?.look?.({ x: p.x + (p.x > 1440 ? 3 : 2), z: p.z }); words(here, L('신향로'), L('가운데 높은 길은 신과 향이 지나는 길입니다. 옆으로 내려서 주세요'), 5); }
    else if (e) { cue('ripple_chime', .35); K.say(e === 'king' ? '왕이 걷던 어로를 끝까지 걸었습니다' : '세자가 걷던 길을 끝까지 걸었습니다'); if (!(k.lanes ||= {})[e]) { k.lanes[e] = 1; K.reward(40); K.save(); } }
    else if (lane && lane !== was && lane !== 'spirit' && !(way.told ||= {})[lane]) { way.told[lane] = 1; words(here, L(lane === 'king' ? '어로' : '세자로'), L(lane === 'king' ? '동쪽 낮은 길은 제사 날 왕이 걷던 길입니다' : '서쪽 낮은 길은 세자가 걷던 길입니다'), 4.5); }
  }

  // ---- 5. the cat
  let cat = null, catWait = 0, Look = null; const gone = new Set();
  async function catStep() {
    const day = floor(K.kst() / 864e5), away = R.catPlace(day, CATS.length); if (cat) { if (near(cat.x, cat.z) > 60 || cat.out) { K.drop(cat.mesh); cat = null; } return; } if (catWait) return;
    for (let i = 0; i < CATS.length; i++) {
      const [id, x, z, coat] = CATS[i]; if (i === away || gone.has(id) && near(x, z) < 90) continue; gone.delete(id); if (near(x, z) > 40 || !loaded(x, z)) continue; catWait = 1;
      try {
        Look ||= await Promise.all([import('../journey/street-animals.js'), import('../journey/cat-core.js')]); if (closed) return; const coll = G().streamer?.collider; let q = null;
        for (let n = 0; n < 60 && !q; n++) { const a = n * 2.4, r = n * .16, px = x + sin(a) * r, pz = z + cos(a) * r, y = K.ground(px, pz); if (hypot(px - P().x, pz - P().z) > 5 && !coll?.hits?.({ x: px, y, z: pz }, .6) && [0, 1.6, 3.1, 4.7].every(b => abs(K.ground(px + sin(b) * .5, pz + cos(b) * .5) - y) < .08)) q = { x: px, y, z: pz }; }
        if (!q) { gone.add(id); return; } const c = Look[1].COATS.find(c => c.id === coat), geo = Look[0].catGeometry(THREE, c, 1), m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide })); m.name = 'visit-cat'; m.castShadow = true;
        cat = { ...q, id, mesh: K.show(m), yaw: noise(x, day) * 6.28, want: null, t: 0, run: 0, wait: 0 }; m.position.set(q.x, q.y, q.z); m.rotation.y = cat.yaw;
      } finally { catWait = 0; } return;
    }
  }
  function catFrame(dt) {
    const c = cat; if (!c) return; const p = P(), d = hypot(p.x - c.x, p.z - c.z), v = G().velVec, s = v ? hypot(v.x, v.z) : 0, m = c.mesh; c.t += dt;
    if (!c.run && !c.pet && d < R.CAT.scare && s > R.CAT.fast) { c.run = .001; c.dir = atan2(c.x - p.x, c.z - p.z) + (noise(clock) - .5); gone.add(c.id); if (d < 6) K.say('고양이가 놀라 달아났습니다. 천천히 다가가 보세요'); }
    if (c.run) { c.run += dt; c.yaw += atan2(sin(c.dir - c.yaw), cos(c.dir - c.yaw)) * min(1, dt * 10); const w = 6.5 * min(1, c.run * 3) * dt; c.x += sin(c.dir) * w; c.z += cos(c.dir) * w; const g = K.ground(c.x, c.z, c.y); if (abs(g - c.y) < .5) c.y = g; m.position.set(c.x, c.y + .16 * abs(sin(c.run * 11)), c.z); m.rotation.set(.22 * sin(c.run * 11), c.yaw, 0); m.scale.set(.92, .88, 1.15); if (c.run > 2.2 || G().streamer?.collider?.hits?.({ x: c.x, y: c.y, z: c.z }, .15)) { m.visible = false; c.out = 1; } return; }
    if (d < 9) { const w = atan2(p.x - c.x, p.z - c.z), t = atan2(sin(w - c.yaw), cos(w - c.yaw)); if (abs(t) > .5 || c.pet) c.yaw += t * min(1, dt * (c.pet ? 2 : 1.2)); }
    const lean = c.pet && c.trust ? .10 * sin(c.t * 3.2) : 0; m.rotation.set(0, c.yaw, lean); m.scale.set(1, 1 + .012 * sin(c.t * 2.1), 1);
  }
  async function crouch() {
    const c = cat; if (!c || c.run || c.pet || rite) return; c.pet = 1; const g = K.ground(c.x, c.z), hand = { x: 0, y: 0, z: 0 }, head = () => { const p = P(), d = hypot(p.x - c.x, p.z - c.z) || 1, k = c.trust ? .04 + .07 * sin(c.t * 2.6) : min(.24, d * .4), y = c.trust ? .335 - .05 * max(0, sin(c.t * 2.6 + 2)) : .24; hand.x = c.x + (p.x - c.x) / d * k; hand.z = c.z + (p.z - c.z) / d * k; hand.y = g + y; return hand; };
    const ok = await G().hands.do('cat_hand', head, { away: .62, reach: .8, back: .7, hold: R.CAT.trust + R.CAT.stroke, move: (d, t) => { if (t > R.CAT.trust && !c.trust) { c.trust = 1; words({ x: c.x, y: g + .62, z: c.z }, L('궁궐 고양이'), L('눈을 천천히 감았다 뜹니다. 만져도 된다는 뜻입니다'), 4.5); cue('engine_moto', .10, c.x, c.z, { rate: .32, lp: 170, dur: R.CAT.stroke, own: true }); } } }).catch(() => false);
    const liked = c.trust; c.pet = 0; c.trust = 0; if (!ok || !liked) return; const k = K.kept; if (!(k.cats ||= {})[c.id]) { k.cats[c.id] = 1; K.reward(25); K.save(); K.say('궁궐 고양이와 친해졌습니다'); }
  }
  function catNear(x, z, out) { const c = cat; if (!c || c.run || c.pet) return; const d = hypot(c.x - x, c.z - z); if (d < R.CAT.reach) out.push({ kind: 'visit', s: c, x: c.x, z: c.z, d, r: R.CAT.reach, low: 0, icon: '🐈', label: L('쪼그려 앉아 손 내밀기'), run: crouch }); }

  return {
    get state() { return { court, rite, hall, held, rack, cat, way, lane, triangles: { way: way.tri, rack: rack?.tri } }; }, light: r => { light(r || RACKS[0]); carry(); }, RACKS, CATS,
    near(x, z, out) {
      if (rite) { if (rite.live) out.push({ kind: 'visit', s: beat, x, z, d: 0, r: 1, low: -1, icon: '🙇', label: L('구령이 들리면 따르기'), run: press }); return; }
      if (busy || G().hands?.busy) return; nearStone(x, z, out); rackNear(x, z, out); catNear(x, z, out);
    },
    step(dt) {
      if (closed) return; clock += dt; const p = P(), m = hypot(p.x - at0.x, p.z - at0.z); at0.x = p.x; at0.z = p.z;
      if ((slow -= dt) <= 0) { slow = .5; findCourt(); findHall(); rackStep(); wayStep(); catStep().catch(e => console.warn('[visit] cat', e)); }
      if (way.job) { const t = performance.now(); while (performance.now() - t < 2.5) if (way.job.next().done) { way.job = null; break; } }
      feetStep(m); lift(); riteStep(dt); lookStep(dt); lanternStep(dt); catFrame(dt); wordsStep(dt);
      if (rack?.mesh && !busy && K.onFoot() && !G().hands?.busy) { const r = rack, c = cos(r.yaw), s = -sin(r.yaw), dx = p.x - r.x, dz = p.z - r.z, u = dx * c + dz * s, w = -dx * s + dz * c; if (abs(u) < 1.5 && abs(w) < .34) { const q = (w < 0 ? -.34 : .34) - w; p.x -= s * q; p.z += c * q; } }
    },
    dispose() { closed = true; if (plate) solidsOf()?.remove(plate); if (held) { held = null; G().hands?.carry?.(null); } say?.el.remove(); css.remove(); K.clear(); },
  };
}
