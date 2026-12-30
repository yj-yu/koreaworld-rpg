// What the other drivers do after a crash or a blast. Called every frame from carjack/street-traffic.js.
//  The car that was hit: hazard lights, to the kerb if there is room, and after a real hit the driver gets out, looks at the damage, photographs it
//   for the insurance, has a word with the player, rings the insurer, gets back in and drives on.
//  A parcel truck that stands at the kerb with its hazards on (src/traffic hail): the driver takes a box off the back, puts it down at a door across the
//   pavement, photographs it there and drives on. One at a time.
//  The cars around it: slow down early, the last one of the queue puts its hazards on, they pass at walking pace, stop at once near a blast, back off
//   or turn round if the road allows it, and keep about 15 m from a burning car. How they steer round it is the traffic manager's own rule.
// It moves cars only through what the manager already offers: maxSpeed (set anew every frame by street-traffic flow), motion[2] (standing time),
//  hl (kerb stop), skid.hold (stay where the crash left it) and hz (hazard lights). Shares, times and distances are estimates.
import { street } from '../npc/street-events.js';
import { createBubble } from '../npc/speech-bubble.js';
import { reachable, stagger } from '../life/blow.js';
import { RUN as CRY } from '../npc/street-reacts.js';
import { loadCitizen, loadPerson, releaseCitizen, keepDoing } from '../npc/citizen-double.js';
import { drivingBody, touch, strikePerson } from './street-contact.js';
import { casualties as CA, harmOf, STREET } from '../life/casualties.js';

const { min, max, abs, sin, cos, atan2, hypot, sqrt, floor, PI, exp, imul } = Math;
export const TAP = 2.3, HARD = 6.5;       // m/s of closing speed: below TAP a knock, above HARD nobody moves the car first
export const CLEAR = 15, NEAR = 45, BODIES = 2, LONGEST = 62, LAW = 190; // m kept from a fire, m within which a driver gets out, drivers outside at once, s for the whole scene, and for one that waits for the police
const PASS = 5.5, WALK = 1.35, RUN = 3.6;
const HEAVY = new Set(['container', 'mixer', 'dump', 'crane', 'excav', 'garbage', 'sweeper', 'coach']);
const rnd = (a, b, k = 0) => { let h = imul(a + 1 | 0, 73856093) ^ imul(b + 7 | 0, 19349663) ^ imul(k + 3, 83492791); h = imul(h ^ h >>> 16, 0x7feb352d); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const wrap = a => atan2(sin(a), cos(a));

// Somebody who carries parcels for a living: work jacket, work trousers, a plain cap in one of three colours (no company's)
// What they carry, metres: a box from the load bed of a truck, a paper bag with food or a small packet from the box behind the saddle (sizes are estimates)
export const LOADS = { truck: { w: .4, h: .3, d: .3, color: 0xb08a5a }, meal: { w: .27, h: .25, d: .19, color: 0xc9b089 }, delivery: { w: .27, h: .25, d: .19, color: 0xc9b089 }, post: { w: .27, h: .09, d: .2, color: 0xb9925f } };
const courier = id => look => {
  const seed = look.hashOf(id), f = !(seed % 6), s = f ? 'f' : 'm', shirt = ['#2b3a52', '#3a4038', '#4a3630'][seed >>> 4 & 3] || '#2f3136', p = look.archAvatar({ uuid: id, age: 27 + seed % 30 }, 'kr-office-' + s);
  delete p.trim; delete p.outer;
  // a padded jacket when it is cold, the plain shirt otherwise; no reflective vest: its orange turns blue under a dark dye
  Object.assign(p, { top: s + '-adventurer-top', legs: s + '-worker-legs', feet: s + '-worker-feet' }, f ? null : { hair: 'm-crop' }, look.seasonOf(new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1) === 'w' && { trim: 'puffer' });
  p.colors = { ...p.colors, top: shirt, bottom: '#2a2d33', shoes: '#26231f' };
  return { profile: p, opts: { id, gear: { hat: ['cap', shirt], sleeve: shirt, dye: { legs: { Brown: '#2a2d33', Brown_02: '#2a2d33', Brown2: '#1d2024' } } } } };
};

export const LINES = {
  tap: ['아이, 조심 좀 하세요!', '살짝 닿은 거 같은데...', '괜찮아요, 그냥 가세요'],
  calm: ['괜찮으세요? 다치신 데 없어요?', '아이고, 깜짝이야...'],
  cross: ['아니 앞을 보고 다니셔야죠!', '아니 이렇게 받으시면 어떡해요'],
  hot: ['아니 운전을 어떻게 하시는 거예요!', '눈은 어디다 두고 다니세요!'],
  other: ['아이고, 이게 무슨 일이야', '뒤에서 밀려서 받은 거예요'],
  sorry: ['죄송합니다! 앞을 못 봤어요', '정말 죄송해요, 다치신 데 없으세요?'], struck: ['아니, 서 있는 차를 받으시면 어떡해요!', '아이고 목이야... 앞을 보셔야죠'],
  agree: ['제 과실이에요, 보험 부를게요', '제 보험사에 접수할게요'], fine: ['네, 접수번호 받으면 알려 주세요', '일단 사진부터 찍을게요'],
  photo: ['일단 사진부터 찍을게요', '사진 좀 찍고 뺄게요', '번호판도 찍어 둘게요'],
  end: ['범퍼 다 나갔네, 이거', '범퍼 갈아야겠는데요'],
  side: ['문짝 찌그러진 거 보이시죠?', '이거 판금 해야겠는데요'],
  insurer: ['보험 부를게요', '보험사에 접수할게요', '보험 처리 하시죠'],
  cop: ['경찰관이 다쳤습니다, 지원 바랍니다!', '순찰차가 파손됐습니다, 구급차 보내 주세요!'],
  bye: ['연락 갈 거예요. 조심히 가세요', '다음부턴 조심하세요'],
  gone: ['어디 가세요! 번호판 찍었어요!', '저기요! 그냥 가시면 뺑소니예요!'],
  scared: ['저는 그냥 차 안에 있을게요...', '문 잠갔어요, 오지 마세요!'],
  run: ['살려 주세요!', '왜 이러세요, 진짜!'],
  fire: ['불났어요! 다들 떨어지세요!', '119죠? 차에 불이 났어요!'],
  hitrun: '112죠? 뺑소니를 당했어요!',
  fell: ['아야... 무릎이야...', '바닥이 미끄러웠어요...'], smoke: '어? 보닛에서 연기가 나는데?',
  taken: ['어어, 그거 제 차예요!', '저기요! 내 차 어디 가져가요!'],
};

// How this driver takes it. Always the same for the same car, so the queue behind does not change its mind either.
//  -> tap: 'go' | 'wait'; hit: 'away' scared off, 'stay' in the car with the hazards on, 'run' out and away from it, 'out' the usual scene
export function reaction({ f, mine = true, wanted = 0, kind = '', bus = false, wid = 1.8, condition = 100, near = true, c = 2, h = .5, h2 = .5 }) {
  if (condition < 15) return bus || !near ? 'stay' : 'run';           // it burns
  if (f < TAP) return h < .28 ? 'wait' : 'go';
  if (mine && wanted > 0 && f > 7) return !near || bus || wid < 1.3 || h2 < .55 ? 'stay' : 'run';
  if (bus || HEAVY.has(kind) || wid < 1.3 || !c || !near) return 'stay';
  if (mine && h < .1 && condition > 40 && f < 11) return 'away';
  return 'out';
}

// Eight places round a car, half a metre off the body: [along, left]. 0 the driver's door, then clockwise seen from above past the front bumper.
//  door: how far ahead of the middle one stands clear of an opened front door
export function ring(hl, hw, door = -.1 * hl) {
  return [[door, hw + .76], [hl + .55, hw + .6], [hl + .8, 0], [hl + .55, -hw - .6], [door, -hw - .76], [-hl - .55, -hw - .6], [-hl - .8, 0], [-hl - .55, hw + .6]];
}
// The shorter free way round the car from one place to another, or null
export function way(from, to, free) {
  let best = null;
  for (const d of [1, 7]) {
    const p = []; let i = from, ok = true;
    while (i !== to && ok) { i = (i + d) % 8; if (free && !free[i]) ok = false; p.push(i); }
    if (ok && (!best || p.length < best.length)) best = p;
  }
  return best;
}
// Getting out and in, with t from 0 to 1: -> [how far the door is open, how far the body is out]. left: the door stays open behind somebody who runs
const ease = f => f <= 0 ? 0 : f >= 1 ? 1 : f * f * (3 - 2 * f);
export const doorway = (t, into, left) => [min(ease(t / .3), left && !into ? 1 : 1 - ease((t - .74) / .24)), into ? 1 - ease((t - .22) / .52) : ease((t - .22) / .52)];
const inBox = (x, z, bx, bz, fx, fz, hl, hw, m) => { const dx = x - bx, dz = z - bz; return abs(dx * fx + dz * fz) < hl + m && abs(dx * fz - dz * fx) < hw + m; };
// Two cars, one of them moved by nothing: do their footprints touch? (separating axes)
export function overlap(ax, az, afx, afz, al, aw, bx, bz, bfx, bfz, bl, bw, m = 0) {
  const dx = bx - ax, dz = bz - az;
  for (const [x, z] of [[afx, afz], [afz, -afx], [bfx, bfz], [bfz, -bfx]]) {
    const r = al * abs(afx * x + afz * z) + aw * abs(afz * x - afx * z) + bl * abs(bfx * x + bfz * z) + bw * abs(bfz * x - bfx * z);
    if (abs(dx * x + dz * z) > r + m) return false;
  }
  return true;
}
// The speed that still allows a stop within d metres, braking gently (2.5 m/s2)
export const slowTo = (v, d) => sqrt(v * v + 5 * max(0, d));

export function createAfterCrash({ THREE = null, G = () => globalThis.__game || {}, uturns = new Map(), unseen = () => true, events = street, load = loadCitizen, dress = loadPerson } = {}) {
  const held = new Set() /* cars whose crash accident.js settles: here they only stand in the road */, cases = new Map(), near = new Map(), bodies = [], outOb = [], fires = new Map(), blasts = new Map();
  let clock = 0, scanT = 0, sources = [], roundT = 0;
  const stats = { hits: 0, out: 0, photos: 0, pulled: 0, parcels: 0, reversed: 0, turned: 0, away: 0 };
  const bubble = createBubble(G);
  const pick = (a, k) => a[floor(rnd(k, floor(clock), 5) * a.length)];
  const player = () => { const st = G().st; return st ? st.mode === 'drive' && st.car?.pos || st.pos : null; };
  const spec = () => { const s = G().fleet?.currentSpec; return { length: +s?.length || 4.6, width: +s?.width || 1.85, mass: +s?.mass || 1.5, kind: s?.kind || 'car' }; };
  const agents = () => G().traffic?.agents || [];
  const honk = m => { const p = player(), far = p ? hypot(m[4] - p.x, m[6] - p.z) : 99; globalThis.__koopHonk = { x: m[4], z: m[6], t: performance.now() }; if (far < 90) globalThis.__koopSfx?.cue?.('horn', .6 * (1 - far / 110), undefined, undefined, { own: true }); };
  const ground = (x, z, y) => G().surfaceAt?.(x, z, y + .6, 1.2) ?? y;

  // traffic-ext/impacts.js: closing in m/s, mine: the player's car did it, (x, z) where the other one stood
  // pair: { ag, mine } the driver of the other car, and whether this one is to blame
  function hit(ag, closing, mine, x, z, pair = null) {
    const tr = G().traffic, m = ag.motion;
    if (!m || ag.parked || ag.flung /* thrown out: road-effects.js */ || !ag.edge || ag.police || ag.emg || ag.pursuit || ag.fr || ag.sr || ag.em || ag.towed || held.has(ag) || ag === tr?.riding?.agent || !(closing > 1)) return;
    let c = cases.get(ag);
    if (c && c.n !== ag.spawnN) { end(c); c = null; }
    const dx = x - m[4], dz = z - m[6], a = dx * m[7] + dz * m[8], s = dx * m[8] - dz * m[7], hl = ag.len / 2, hw = ag.wid / 2;
    const k = max(abs(a) / hl, abs(s) / hw) || 1, side = [a / k, s / k, abs(a) / hl >= abs(s) / hw];
    if (c) { c.f = max(c.f, closing); c.side = side; c.mine ||= mine; if (c.ph === 'go' || c.ph === 'wait') { c.ph = 'skid'; c.t = 0; } return; }
    if (cases.size > 14) return;
    stats.hits++;
    cases.set(ag, { ag, n: ag.spawnN, f: closing, mine, side, ph: 'skid', t: 0, all: 0, stood: 0, say: '', sayT: 0, honked: false, b: null, pair });
  }

  // ---- the car
  const stay = (c, s = .6) => { const m = c.ag.motion; m[1] = 0; m[2] = max(m[2], s); c.ag.sig = 3; };
  function lamps(ag, on) { // a car lying where a crash left it is skipped by the manager's lamp code
    const im = ag.im; if (!im?.sigA || !(ag.slot >= 0)) return;
    const v = (on && clock * 1.5 % 1 < .5 ? 3 : 0) + im.sigA[ag.slot] % 1; if (im.sigA[ag.slot] !== v) { im.sigA[ag.slot] = v; im.sigU = 1; }
  }
  // Room at the kerb: enough road left, and nobody in the lanes to cross or behind in them
  function room(ag) {
    const e = ag.edge, m = ag.motion;
    if (!e.c || e.ys || e.bridge || e.tun || e.ring || e.rw || ag.cv || e.L - m[0] < 26 + ag.len / 2 || m[0] < 2) return false;
    for (const q of agents()) if (q !== ag && q.active && q.edge === e && q.lo > ag.lo - .5 && q.motion[0] > m[0] - 12 && q.motion[0] < m[0] + 26 + q.len / 2) return false;
    return true;
  }
  // Nobody is coming through the place this car wants to roll back into
  function free(ag) {
    const m = ag.motion, e = ag.edge;
    for (const q of agents()) {
      if (q === ag || !q.active || q.edge !== e) continue;
      const d = m[0] - q.motion[0]; if (d > -ag.len && d < 5 + ag.len / 2 + q.len / 2 + q.motion[1] * 1.6 && q.motion[1] > .4) return false;
    }
    const st = G().st, p = st?.mode === 'drive' && st.car;
    return !(p && abs(p.speed) > 1 && hypot(p.pos.x - m[4], p.pos.z - m[6]) < 9);
  }
  function end(c) {
    if (c.b) orphan(c.b, true);
    dents()?.gone?.(c.ag, false);
    if (c.door && c.ph !== 'taken') setDoor(c, c.doorSide, 0);
    if (c.lid) dents()?.door?.(c.ag, 'lid', c.lid = 0);
    bubble(c, null);
    if (cases.get(c.ag) === c) cases.delete(c.ag);
    saddle(c, true);
    if (c.ag.spawnN === c.n && c.ph !== 'taken') { if (c.ag.skid) c.ag.skid.hold = 0; if (c.own) c.ag.hl = null; c.ag.hz = 0; }
  }
  function drive(c, dt) {
    const { ag } = c, m = ag.motion;
    if (!ag.active || ag.spawnN !== c.n || ag.respawn === 3 || !ag.edge) return end(c);
    if (c.ph === 'taken') return;
    if (ag.flung && !c.b?.o.visible) return end(c);
    if (c.lid || c.lidUp) lid(c, dt);
    if (!c.b) dents()?.gone?.(ag, false);
    if (c.door && !c.b) setDoor(c, c.doorSide, max(0, c.door - dt * 2)); // nobody is coming back to it
    if (ag.condition === 0) { // it has blown up: nothing left to drive
      if (c.b) orphan(c.b, false);
      return end(c);
    }
    c.t += dt; c.all += dt;
    const K = ag.skid;
    if (c.sayT > 0) { c.sayT -= dt; const p = player(); bubble(c, p && hypot(p.x - m[4], p.z - m[6]) < 40 ? { x: m[4], y: m[5] + 2, z: m[6] } : null); }
    if (K && c.ph !== 'go' && c.ph !== 'pull') { if (!K.tip) K.hold = 1; m[2] = max(m[2], .6); lamps(ag, c.t > .6); }
    if (c.ph === 'ride') { if (c.t > 12) end(c); return; }             // about to fall (spill), its rider being dressed
    if (c.ph === 'fell') { if (c.b) return; if (c.away) ag.respawn ||= 1; else go(c); return; } // back in the saddle, or taken away by the ambulance
    if (c.ph === 'skid') {
      if (!K) stay(c);
      if (K && (hypot(K.vx, K.vz) > .25 || K.height > 0 || abs(K.spin) > .1 || K.tip) && c.t < 7) return;
      c.still = (c.still || 0) + dt;
      if (!c.honked && c.still > .25) { c.honked = true; if (c.mine) honk(m); }
      if (c.still < (c.f < TAP ? .5 : 1.1)) return;
      const p = player(), h = rnd(ag.slot | 0, ag.spawnN | 0, 1), dp = p ? hypot(p.x - m[4], p.z - m[6]) : 1e9;
      c.how = reaction({ f: c.f, mine: c.mine, wanted: +(G().traffic?.wanted?.level) || 0, kind: ag.kind, bus: ag.isBus, wid: ag.wid, condition: ag.condition ?? 100,
        near: dp < NEAR && !!THREE && bodies.length < BODIES, c: ag.edge.c, h, h2: rnd(ag.slot | 0, ag.spawnN | 0, 2) });
      c.stood = 0; if (c.pair?.flee && c.pair.mine) c.how = 'flee';
      if (c.how === 'go' || c.how === 'away') { if (c.how === 'away') { stats.away++; c.fast = 8; } else if (c.mine && h < .5) talk(c, pick(LINES.tap, ag.slot)); return go(c); }
      if (c.how === 'flee') c.stand = 1.6 + 2 * h;
      else if (c.how === 'wait') { if (c.mine) talk(c, pick(LINES.tap, ag.slot)); c.stand = 3 + 4 * h; }
      else if (c.how === 'stay') { c.stand = 8 + 7 * h; if (c.mine && c.f > 7 && !ag.isBus && G().traffic?.wanted?.level > 0) talk(c, pick(LINES.scared, ag.slot)); }
      else { c.stand = 0; out(c); }
      if (c.how !== 'run' && !c.pair /* first the pictures, then the kerb */ && c.f < HARD && (ag.condition ?? 100) > 30 && room(ag)) { c.ph = 'pull'; c.t = 0; c.still = 0; if (K) K.hold = 0; ag.hz = 1; }
      else { c.ph = 'stand'; c.t = 0; }
      return;
    }
    if (c.ph === 'pull') { // roll to the kerb. hl is how the manager's own kerb stops keep the car at the kerb line
      if (K) { if (K.hold) K.hold = 0; if (c.t > 9) { K.hold = 1; c.ph = 'stand'; c.t = 0; ag.hz = 0; } return; }
      if (c.at == null) { c.at = m[0] + max(17, m[1] * m[1] / 4 + 8); c.e = ag.edge; c.t0 = c.t; if (!c.lane) { ag.hl = { a: null, s: c.at, t: 0 }; c.own = true; } m[2] = min(m[2], .1); }
      if (!c.lane) { ag.hl ||= { a: null, s: c.at, t: 0 }; ag.hl.s = m[0] + 30; }
      ag.maxSpeed = min(ag.maxSpeed, c.smoke ? 99 : 4.2, ag.edge === c.e ? slowTo(0, c.at - m[0]) : 0);
      if (ag.edge !== c.e || m[0] > c.at - .6 || c.t - c.t0 > 11) { if (m[1] > .4) return; c.ph = 'stand'; c.t = 0; ag.hz = c.smoke ? 1 : 0; stats.pulled++; stay(c); }
      return;
    }
    if (c.ph === 'stand') {
      if (!K) { stay(c); if (c.own && ag.hl) ag.hl.s = m[0] + 30; }
      if (c.smoke && !c.b) return;
      if (c.how === 'flee' && c.t > c.stand) { stats.away++; c.fast = 12; return go(c); }
      if (c.b ? false : c.how === 'out' || c.how === 'run' || c.how === 'parcel' ? c.t > 7 : c.t > c.stand) go(c); // body gone back in, never arrived, or nobody got out
      return;
    }
    if (c.ph === 'go' && c.door) { c.t = 0; if (!K) stay(c); return; }
    if (c.ph === 'go') { // left indicator, then off
      if (c.fast > 0) { c.fast -= dt; ag.maxSpeed *= 1.25; }
      if (K) { lamps(ag, true); if (K.hold) { if (free(ag) || c.t > 25) { K.hold = 0; m[2] = .4; } else m[2] = max(m[2], .6); } if (c.t > 45) end(c); return; }
      if (!c.off) { if (m[1] < .3 && c.t < 25 && !free(ag)) { stay(c); return; } c.off = true; if (c.own) ag.hl = null; c.own = false; if (!c.fast && m[2] > 0) { m[2] = 1.4; ag.sig = 3; } c.t = 0; }
      if (!(c.fast > 0) && c.t > 2 && !(c.sayT > 0) || c.t > 12) end(c);
    }
  }
  // ---- without a crash (incidents.js)
  const alone = (ag, o) => { if (!THREE || cases.has(ag) || held.has(ag) || bodies.length >= BODIES) return null; const c = { ag, n: ag.spawnN, f: 0, mine: false, side: [ag.len / 2, 0, true], t: 0, all: 0, stood: 0, say: '', sayT: 0, honked: true, b: null, pair: null, ...o }; cases.set(ag, c); out(c); return c; };
  // Smoke from under the bonnet: to the kerb, or straight to a halt, and everybody away from it
  const smoke = ag => { const c = alone(ag, { how: 'run', ph: 'pull', smoke: true, lane: !room(ag) }); if (c) { ag.hz = 1; talk(c, LINES.smoke); } return c; };
  // The rider of a two-wheeler, dressed before they fall: ready once c.b.n.d is there. Then impacts.js slip() and spill() in the same frame
  const rider = ag => alone(ag, { how: 'fell', ph: 'ride', bike: true });
  // Off the saddle and along the ground at v m/s. harm: health it costs; with none left they wait for the ambulance
  function spill(c, v, side, harm) {
    const { ag, b } = c, m = ag.motion; c.ph = 'fell'; c.t = 0; saddle(c, false); b.o.visible = true; b.seat = 0; b.home = 1; b.q = []; [b.x, b.z] = local(ag, -.2, -side * .5); b.y = m[5] + .3; b.yaw = m[9];
    b.down = { vx: m[7] * v * .8 + m[8] * -side * 1.6, vy: .2, vz: m[8] * v * .8 - m[7] * -side * 1.6, t: 0, slide: 6.5 }; // clear of the machine, on the side it lies to
    if (CA.hurt(b.key ||= 'out-' + ++struckN, harm) <= 0) layDown(b);
  }
  function rise(b) {
    const { c } = b, ok = places(c.ag); b.door = ok[0] ? 0 : ok[4] ? 4 : 0; b.node = b.door; b.path = null; b.dumb = 0; b.t = 0;
    b.q = [{ k: 'do', t: 2.4, act: 'lean_knees', face: 'car', line: pick(LINES.fell, b.h * 97 | 0) }, { k: 'go', i: b.door, home: 1 }, { k: 'do', t: 1.6, act: 'pick_up', face: 'car', lift: 1 }, { k: 'do', t: 2.4, act: 'look', face: 'car' }, { k: 'in', t: 1.6 }];
  }
  // ---- a parcel
  // The nearest wall straight across the pavement from the back of the car, or null: nothing in the way, no steps higher than a kerb
  const left = []; // the parcel at a door, until nobody looks. The next one waits for that: one box is one draw
  function doorstep(ag) {
    const m = ag.motion, coll = G().streamer?.collider; if (!coll?.push) return null;
    let best = null;
    for (const a of [-.5, -.15, -.85, .2]) {
      const [x0, z0] = local(ag, a * ag.len, -ag.wid / 2 - .6); let y = m[5], paved = false;
      for (let d = 0; d < 13; d += .25) {
        const x = x0 - m[8] * d, z = z0 + m[7] * d, g = ground(x, z, y); if (abs(g - y) > .35) break; y = g;
        if (coll.sidewalkAt?.(x, z) > -1e8) paved = true;
        probe.x = x; probe.z = z; if (!coll.push(probe, .3, y + .9)) continue;
        // a wall, not a post or a tree: it goes on to both sides
        const wall = [-.7, .7].every(s => { probe.x = x + m[7] * s - m[8] * .2; probe.z = z + m[8] * s + m[7] * .2; return coll.push(probe, .3, y + .9); });
        if (wall && paved && d > 2 && (!best || d < best.d)) best = { d, x: x + m[8] * .55, z: z - m[7] * .55, x0, z0, yaw: atan2(-m[8], m[7]) };
        break;
      }
    }
    return best;
  }
  function errands(dt) {
    if ((roundT -= dt) > 0) return; roundT = .7;
    const p = player(); if (!THREE || !p || bodies.length || left.length) return;
    for (const ag of agents()) {
      const m = ag.motion;
      if (!LOADS[ag.kind] || !ag.active || ag.unseated || !(m[2] > 7) || !(ag.hc > 60) || ag.sig !== 3 || ag.hl || ag.skid || ag.fz || ag.parked || ag._errand === ag.spawnN || cases.has(ag) || held.has(ag) || hypot(m[4] - p.x, m[6] - p.z) > NEAR - 5 || !ag.edge?.c) continue;
      ag._errand = ag.spawnN; const at = doorstep(ag); if (!at) continue;
      const c = { ag, n: ag.spawnN, f: 0, mine: false, side: [-ag.len / 2, 0, true], ph: 'stand', how: 'parcel', load: LOADS[ag.kind], bike: ag.kind !== 'truck', at, t: 0, all: 0, stood: 0, say: '', sayT: 0, honked: true, b: null };
      cases.set(ag, c); out(c); return;
    }
  }
  // The rider seen on the scooter (scooter-people.js) makes room for the same person on foot, and comes back
  function saddle(c, on) {
    if (!c.bike || !!c.empty !== on) return; const ag = c.ag; c.empty = !on; ag.unseated = !on;
    if (on) { ag.im?.unseated?.delete(ag.slot); c.sits?.back(); if (c.sits && ag.spawnN === c.n) c.sits.o.visible = true; c.sits = null; }
    else if (ag.im) { (ag.im.unseated ||= new Set()).add(ag.slot); c.sits = ag.im.people?.(ag.slot) || null; if (c.sits) c.sits.o.visible = false; } // in the same frame, never two of them
  }
  function box(b) {
    if (b.box) return b.box;
    const L = b.load, mesh = b.box = new THREE.Mesh(new THREE.BoxGeometry(L.w, L.h, L.d), new THREE.MeshStandardMaterial({ color: L.color, roughness: .92 }));
    mesh.name = 'parcel'; mesh.castShadow = true; return mesh;
  }
  // k: 0 in both hands before the belly, 1 on the ground ahead
  function holdBox(b, k) {
    const m = box(b), L = b.load, h = b.n.height || 1.7, y = (h * .53 + .05 + L.h / 2) * (1 - k) + (L.h / 2 + .005) * k, z = (.17 + L.d / 2) * (1 - k) + .5 * k;
    if (!m.parent) G().scene?.add(m);
    b.held = 1; m.position.set(b.x + sin(b.yaw) * z, b.y + y, b.z + cos(b.yaw) * z); m.rotation.y = b.yaw;
  }
  function clearBox(m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
  function go(c) { c.ph = 'go'; c.t = 0; c.ag.hz = 0; }

  // ---- the driver outside
  function out(c) {
    const { ag } = c, m = ag.motion, o = new THREE.Group(); o.name = 'after-crash-driver'; o.visible = false; G().scene?.add(o);
    const h = rnd(ag.slot | 0, ag.spawnN | 0, 3), n = { o, own: true }, b = { n, c, o, x: m[4], y: m[5], z: m[6], yaw: m[9], speed: 0, q: null, t: 0, seat: 1, node: 0, say: '', sayT: 0, h,
      heat: h < .3 ? 0 : h < .75 ? 1 : 2, pose: { gesture: 'none', yaw: 0, knock: 0 }, act: null, all: 0, dumb: 0 };
    c.b = b; bodies.push(b);
    const id = 'driver-' + ag.model + '-' + ag.slot + '-' + ag.edge?.id;
    b.load = c.load;
    if (c.bike) import('./scooter-people.js').then(m => { if (!n.closed) return dress(n, m.dress(ag.im?.name + '-' + ag.slot), G()); }).catch(() => { n.failed = true; });
    else if (c.how === 'parcel') dress(n, courier(id), G()); else load(n, id, null, G());
  }
  function drop(b) {
    const i = bodies.indexOf(b); if (i < 0) return;
    bodies.splice(i, 1); if (b.down?.ca) CA.drop(b.down.ca.key); if (b.box) { if (b.box.parent) left.push(b.box); else clearBox(b.box); b.box = null; } keepDoing(b.n, null); releaseCitizen(b.n); b.o.removeFromParent(); bubble(b, null);
    if (b.c && !b.c.away) saddle(b.c, true);
    if (b.c?.b === b) b.c.b = null;
  }
  // Their car is gone (taken, towed, burnt out). They stay in the street and ring somebody until nobody looks.
  function orphan(b, taken) {
    const c = b.c; b.c = null; if (c) { c.b = null; saddle(c, true); }
    if (!b.o.visible) return drop(b);
    b.lost = 1; b.q = [{ k: 'do', t: 3, act: 'surprise', face: 'car', line: taken ? pick(LINES.taken, b.h * 99 | 0) : null }, { k: 'do', t: 16, act: 'call', line: taken ? null : LINES.fire[1] }, { k: 'do', t: 1e9, act: null }]; b.t = 0;
    if (c?.smoke) b.q = [{ k: 'do', t: 6, act: 'hips', face: 'car' }, { k: 'do', t: 16, act: 'call', face: 'car', line: LINES.insurer[1] }, { k: 'do', t: 1e9, act: null }]; // the fire is out
    b.look = { x: b.x + sin(b.yaw) * 4, z: b.z + cos(b.yaw) * 4 };
  }
  // Somebody thrown out of a car who has health left (road-effects.js): lies for a moment, gets up, walks to the pavement and rings somebody
  function adopt(n, { x, z, floor, yaw, key, cop }) {
    const h = rnd(Math.floor(x * 10), Math.floor(z * 10), 3), b = { n, c: null, o: n.o, x, y: floor, z, yaw, speed: 0, t: 0, seat: 0, node: 0, say: '', sayT: 0, h, heat: 1, pose: { gesture: 'none', yaw: 0, knock: 0 }, act: null, all: 0, dumb: 0,
      key, lost: 1, down: { vx: 0, vy: 0, vz: 0, t: 0 }, look: { x: x + sin(yaw) * 4, z: z + cos(yaw) * 4 } };
    const coll = G().streamer?.collider; let best = null;
    for (let i = 0; i < 16 && coll?.sidewalkAt; i++) { // the nearest pavement in a straight line
      const u = i / 8 * PI;
      for (let d = 1; d < 16 && !(best?.d <= d); d++) { probe.x = x + sin(u) * d; probe.z = z + cos(u) * d; const px = probe.x, pz = probe.z; if (coll.push?.(probe, .3, floor + .9)) break; if (coll.sidewalkAt(px, pz) > -1e8) { best = { x: px + sin(u) * .8, z: pz + cos(u) * .8, d }; break; } }
    }
    b.q = [...(best ? [{ k: 'run', x: best.x, z: best.z, v: 1.1 }] : []), { k: 'do', t: 16, act: 'call', face: 'car', line: pick(cop ? LINES.cop : LINES.insurer, h * 97 | 0) }, { k: 'do', t: 1e9, act: null }];
    bodies.push(b); return true;
  }
  function talk(o, line, s = 2.8) { o.say = line; o.sayT = s; }
  // the player's fists (life/fight.js) on somebody who stands beside their car
  function punched(b, harm, nx, nz) {
    if (CA.hurt(b.key ||= 'out-' + ++struckN, harm) <= 0) { b.down = { vx: nx * 1.6, vy: .8, vz: nz * 1.6, t: 0 }; b.act = null; b.sayT = 0; layDown(b); return 'down'; }
    stagger(b.n.d.acts, b.yaw, harm, nx, nz); b.speed = 0; if (!(b.sayT > 0)) talk(b, CRY[(b.shouts = (b.shouts || 0) + 1) % CRY.length], 2.2); return 'hit';
  }
  const unlist = reachable((add, P) => { for (const b of bodies) if (b.n.d && b.o.visible && !b.down && b.seat < .5 && hypot(b.x - P.x, b.z - P.z) < 4) add({ ref: b, kind: 'driver', x: b.x, y: b.y, z: b.z, hit: (h, x, z) => punched(b, h, x, z) }); });
  function layDown(b) { const d = b.down; d.ca = CA.collapse({ who: 'walker', key: b.key, pos: b, onUp: () => { d.ca = null; }, onAway: () => { d.ca = null; d.away = true; } }); }
  const local = (ag, a, s) => { const m = ag.motion; return [m[4] + m[7] * a + m[8] * s, m[6] + m[8] * a - m[7] * s]; };
  const probe = { x: 0, z: 0 }; let struckN = 0;
  const dents = () => globalThis.__koopStreetDents;
  const hinge = ag => dents()?.hinge?.(ag, 0) || null; // [left, along] of the driver's door
  const round = ag => { const h = hinge(ag); return ring(ag.len / 2, ag.wid / 2, h ? h[1] - 1.2 : undefined); };
  // The front door of the car, f: 0 shut, 1 wide open (street-dents.js draws it; false when it cannot)
  function setDoor(c, side, f) {
    const was = c.door || 0; if (f === was) return;
    c.doorSide = side; c.door = f; const ok = dents()?.door?.(c.ag, side, f), p = player(), m = c.ag.motion, d = p ? hypot(p.x - m[4], p.z - m[6]) : 99;
    if (ok && d < 24 && (!was || !f)) globalThis.__koopSfx?.cue?.(f ? 'door_open' : 'door_close', .5 * (1 - d / 26));
  }
  // The lid of the box behind the saddle: up while its rider reaches in (lidUp is set anew on every frame of that), otherwise it comes down
  function lid(c, dt) {
    const was = c.lid || 0, f = c.lid = max(0, min(1, was + (c.lidUp ? dt : -dt) / .55)), p = player(), m = c.ag.motion, d = p ? hypot(p.x - m[4], p.z - m[6]) : 99; c.lidUp = false;
    if (dents()?.door?.(c.ag, 'lid', ease(f)) && d < 20 && was && !f) globalThis.__koopSfx?.cue?.('door_close', .22 * (1 - d / 22));
  }
  // Which of the eight places round the car can be stood on
  function places(ag) {
    const m = ag.motion, st = G().st, car = st?.mode === 'drive' || st?.car?.pos && hypot(st.car.pos.x - m[4], st.car.pos.z - m[6]) < 14 ? st.car : null, S = car && spec(), cy = car ? car.yaw + PI : 0, coll = G().streamer?.collider;
    return round(ag).map(([a, s]) => {
      const [x, z] = local(ag, a, s);
      if (car && inBox(x, z, car.pos.x, car.pos.z, sin(cy), cos(cy), S.length / 2, S.width / 2, .28)) return false;
      for (const L of [agents(), G().traffic?.parked || []]) for (const q of L) {
        const b = q.motion; if (q === ag || !b || q.active === false || abs(b[4] - x) > 9 || abs(b[6] - z) > 9) continue;
        if (inBox(x, z, b[4], b[6], b[7], b[8], q.len / 2, q.wid / 2, .28)) return false;
      }
      if (coll?.push) { probe.x = x; probe.z = z; if (coll.push(probe, .25, m[5] + .9) && hypot(probe.x - x, probe.z - z) > .12) return false; }
      return true;
    });
  }
  const nearest = (ag, a, s, ok) => round(ag).reduce((o, [x, y], i) => ok[i] && hypot(x - a, y - s) < o[1] ? [i, hypot(x - a, y - s)] : o, [-1, 1e9])[0];
  // The scene as a list of things to do
  function plan(b) {
    const { c } = b, { ag } = c, ok = places(ag), K = b.h * 97 | 0;
    b.door = ok[0] ? 0 : ok[4] ? 4 : -1; if (b.door < 0) return false;
    b.node = b.door;
    if (c.how === 'parcel') {
      if (!way(b.door, 6, ok) || !ok[5]) return false;
      const { at } = c;
      b.q = [{ k: 'out', t: 1.9 }, { k: 'go', i: 6 }, { k: 'do', t: c.bike ? 2.6 : 2, act: 'take', face: 'car', box: 'take' }, { k: 'go', i: 5, box: 'hold' }, { k: 'run', x: at.x0, z: at.z0, v: 1.15, box: 'hold' }, { k: 'run', x: at.x, z: at.z, v: 1.15, box: 'hold' },
        { k: 'do', t: 1.7, act: 'pick_up', yaw: at.yaw, box: 'put' }, { k: 'do', t: .9, act: null }, { k: 'do', t: 2.6, act: 'photo', yaw: at.yaw }, { k: 'run', x: at.x0, z: at.z0, v: 1.7 }];
      stats.parcels++; back(b); return true;
    }
    if (c.how === 'run') {
      const p = player() || b, m = ag.motion, burns = c.smoke || (ag.condition ?? 100) < 15, coll = G().streamer?.collider; let best = null;
      // along or beside the road, away from the player or the flames, on the pavement if it can be reached in a straight line
      for (let i = 0; i < 16; i++) {
        const u = i / 16 * 2 * PI, R = burns ? 19 : 14, x = m[4] + sin(u) * R, z = m[6] + cos(u) * R; let clear = true;
        for (let k = 3; k <= 8 && clear; k++) { probe.x = m[4] + sin(u) * R * k / 8; probe.z = m[6] + cos(u) * R * k / 8; if (coll?.push?.(probe, .3, m[5] + .9)) clear = false; }
        if (!clear) continue;
        const v = (coll?.sidewalkAt?.(x, z) > -1e8 ? 12 : 0) + (burns ? 0 : hypot(x - p.x, z - p.z));
        if (!best || v > best.v) best = { x, z, v };
      }
      if (!best) return false;
      b.q = [{ k: 'out', t: 1.05, left: 1 }, { k: 'run', x: best.x, z: best.z, line: burns ? LINES.fire[0] : pick(LINES.run, K) }];
      b.q.push(burns ? { k: 'do', t: 20, act: 'call', face: 'car', line: LINES.fire[1] } : { k: 'do', t: 9, act: 'surprise', face: 'me' });
      if (c.smoke) { b.q.push({ k: 'do', t: 1e9, act: null, face: 'car' }); return true; } // it burns out, they stay
      back(b); // a burning car blows up long before that, and then they stay outside
      return true;
    }
    const [ha, hs, end_] = c.side, i = nearest(ag, ha, hs, ok), j = i < 0 ? -1 : [1, 7, 2, 6].map(d => (i + d) % 8).find(k => ok[k] && way(i, k, ok)) ?? -1;
    if (i < 0 || !way(b.door, i, ok)) return false;
    if (c.pair) return settle(b, i, ok, K);
    const first = c.mine ? [LINES.calm, LINES.cross, LINES.hot][b.heat] : LINES.other, q = b.q = [{ k: 'out', t: 1.9 }];
    if (c.mine) q.push({ k: 'do', t: 2.6, act: b.heat ? 'talk_both' : 'talk_hand', face: 'me', line: pick(first, K) });
    q.push({ k: 'go', i }, { k: 'do', t: 1.8, act: 'hips', face: 'hit', line: c.mine ? null : pick(first, K) });
    q.push({ k: 'do', t: 4.3, act: 'photo', face: 'hit', line: pick(LINES.photo, K) });
    if (j >= 0) q.push({ k: 'go', i: j }, { k: 'do', t: 3.6, act: 'photo', face: 'hit' });
    if (c.mine) q.push({ k: 'do', t: 2.4, act: 'point', face: 'hit', line: pick(end_ ? LINES.end : LINES.side, K) });
    q.push({ k: 'do', t: 6 + 5 * b.h, act: 'call', face: c.mine ? 'me' : 'hit', line: pick(LINES.insurer, K) });
    if (c.mine) q.push({ k: 'do', t: 1.8, act: b.heat ? 'nod' : 'bow', face: 'me', line: pick(LINES.bye, K) });
    back(b);
    return true;
  }
  // Two citizens: whoever was to blame bows and says so, the other one is cross for a moment. Both look, photograph, ring the insurer and drive on
  function settle(b, i, ok, K) {
    const { c } = b, me = c.pair.mine, q = b.q = [{ k: 'out', t: me ? 1.7 : 2.1 }, { k: 'go', i }];
    // the other one has driven off: 112, and beside the car until the police have been (incidents.js sets c.free)
    if (c.pair.flee) { q.push({ k: 'do', t: 2.4, act: 'point', face: 'peer', line: LINES.gone[1] }, { k: 'do', t: 3.6, act: 'photo', face: 'hit' }, { k: 'do', t: 5, act: 'call', face: 'hit', line: LINES.hitrun, tell: 1 }, { k: 'do', t: LAW - 60, act: null, face: 'cop', wait: 1 }); back(b); return true; }
    if (me) q.push({ k: 'do', t: 2.6, act: 'bow', face: 'peer', line: pick(LINES.sorry, K) }, { k: 'do', t: 3.2, act: null, face: 'peer' }, { k: 'do', t: 4.3, act: 'photo', face: 'hit' }, { k: 'do', t: 3, act: 'talk_hand', face: 'peer', line: pick(LINES.agree, K) }, { k: 'do', t: 8 + 5 * b.h, act: 'call', face: 'hit' }, { k: 'do', t: 1.8, act: 'bow', face: 'peer' });
    else q.push({ k: 'do', t: 1.6, act: 'hips', face: 'hit' }, { k: 'do', t: 3, act: b.heat ? 'talk_both' : 'talk_hand', face: 'peer', line: pick(LINES.struck, K) }, { k: 'do', t: 4.3, act: 'photo', face: 'hit' }, { k: 'do', t: 3, act: 'nod', face: 'peer', line: pick(LINES.fine, K) }, { k: 'do', t: 6 + 5 * b.h, act: 'call', face: 'hit' }, { k: 'do', t: 1.8, act: 'nod', face: 'peer' });
    back(b); return true;
  }
  const back = b => { b.q.push({ k: 'go', i: b.door, home: 1 }, { k: 'in', t: 1.9 }); };
  const goHome = (b, line) => { if (b.home || !b.q) return; b.home = 1; b.q = line ? [{ k: 'do', t: 1.8, act: 'point', face: 'me', line }] : []; b.t = 0; b.path = null; back(b); };
  function turn(b, yaw, dt) { b.yaw += wrap(yaw - b.yaw) * (1 - exp(-dt * 8)); }
  function walk(b, x, z, v, dt, stop = true) { // -> true when there
    const dx = x - b.x, dz = z - b.z, d = hypot(dx, dz);
    if (d < .12) { if (stop) b.speed = 0; return true; }
    const off = abs(wrap(atan2(dx, dz) - b.yaw)); turn(b, atan2(dx, dz), dt);
    b.speed = min(b.speed + 5 * dt, (off > 1.2 ? .3 : 1) * v, stop ? sqrt(5 * d) : v);
    const s = min(d, b.speed * dt); b.x += dx / d * s; b.z += dz / d * s; return false;
  }
  function person(b, dt) {
    const { c, n, o } = b, ag = c?.ag, m = ag?.motion, p = player(), st = G().st;
    b.all += dt;
    if (b.sayT > 0) b.sayT -= dt;
    if (!b.q) { // still in the car: waiting for the car to stand and for the body to load
      if (c.ph === 'stand' && (n.failed || c.t > 5 && !n.d || p && hypot(p.x - m[4], p.z - m[6]) > NEAR + 10)) return drop(b);
      if (c.ph !== 'stand' || !n.d) return;
      if (c.pair?.flee) { const w = c.pair.ag, q = w.motion; if (c.t < 25 && w.active && hypot(q[4] - m[4], q[6] - m[6]) < 30 && (q[4] - m[4]) * m[7] + (q[6] - m[6]) * m[8] < (ag.len + w.len) / 2 + 1) return; } // not out in front of somebody who is driving off
      if (!plan(b)) { if (c.mine) talk(c, pick(LINES.insurer, ag.slot)); c.how = 'stay'; c.stand = c.t + 8; return drop(b); }
      stats.out++; b.y = m[5]; b.yaw = m[9]; [b.x, b.z] = local(ag, .02 * ag.len, ag.wid * .21);
    }
    const dP = p ? hypot(p.x - b.x, p.z - b.z) : 1e9;
    if (b.lost && unseen(b.x, b.z, b.all > 90 ? 900 : 8100)) return drop(b);
    if (dP > 130) { if (c) c.b = null; return drop(b); }
    // run over by the player, like anybody else in the street
    if (!b.down && b.seat < .5 && st?.mode === 'drive' && hypot(st.car.speed || 0, st.car.kickX || 0, st.car.kickZ || 0) > 1.2 && dP < 14) {
      const S = spec();
      if (/car|bus|moto/.test(S.kind)) { const B = drivingBody(st.car, S), t = touch(B, b, .32, dt);
        if (t?.speed > 2.2) { const k = strikePerson(st.car, B, t); b.down = { vx: k.vx, vy: k.vy, vz: k.vz, t: 0 }; b.act = null; if (CA.hurt(b.key ||= 'out-' + ++struckN, harmOf(t.speed, 40, STREET)) <= 0) layDown(b); G().traffic?.wanted?.add?.(t.speed > 9 ? 2 : 1, globalThis.__koopLib?.lifeText?.('rPed')); } }
    }
    let real = true;
    if (b.down) {
      const d = b.down, bed = d.ca?.bed, lie = 3.6; d.t = d.ca ? min(d.t + dt, lie - .1) : d.t + dt; b.speed = 0; if (d.away) { if (c?.ph === 'fell') c.away = true; return drop(b); }
      if (bed) { b.x = bed.x; b.y = bed.y; b.z = bed.z; b.yaw = bed.yaw; d.vx = d.vy = d.vz = 0; }
      else if (d.vy || b.y > ground(b.x, b.z, b.y) + .02) { b.x += d.vx * dt; b.z += d.vz * dt; d.vy -= 9.8 * dt; b.y += d.vy * dt; const g = ground(b.x, b.z, b.y); if (b.y <= g) { b.y = g; d.vy = 0; if (!d.slide) { d.vx *= .4; d.vz *= .4; } } }
      else { const k = d.slide ? max(0, 1 - d.slide * dt / (hypot(d.vx, d.vz) || 1)) : .9; d.vx *= k; d.vz *= k; b.x += d.vx * dt; b.z += d.vz * dt; }
      if (!bed) { probe.x = b.x; probe.z = b.z; if (G().streamer?.collider?.push?.(probe, .3, b.y + .5)) { b.x = probe.x; b.z = probe.z; } }
      b.act = bed ? 'on_stretcher' : d.t < lie ? 'knocked_down' : null; real = keepDoing(n, b.act);
      o.rotation.set(real ? 0 : -min(1.5, d.t * 4 + .6) * (d.t < lie ? 1 : 0), b.yaw, 0, 'YXZ');
      if (d.t > lie + 1.6) { b.down = null; b.act = null; if (c?.ph === 'fell') rise(b); else if (!b.lost) { b.home = 0; b.path = null; goHome(b); } }
    } else {
      const q = b.q[0]; b.t += dt;
      if (!q) { if (b.lost) b.q.push({ k: 'do', t: 1e9 }); else return drop(b); return; }
      if (!q.on) { q.on = 1; b.t = 0; if (q.line) talk(b, q.line, max(2.4, min(4, q.t || 3))); if (q.act === 'photo') stats.photos++; if (q.lift && ag?.skid) ag.skid.lies = false; }
      if (c?.bike && (q.k === 'out' || q.k === 'in')) { // off the saddle and on again, facing ahead all the time
        const f = ease(min(1, b.t / q.t)), k = b.seat = q.k === 'in' ? f : 1 - f, s = b.door === 4 ? -1 : 1, R = round(ag)[b.door], u = 1 - ease((k - .1) / .75), a = -.05 + (R[0] + .05) * u, S = R[1] * u;
        const ready = q.k === 'out' || abs(wrap(m[9] - b.yaw)) < .15 || b.t > 1.5; if (!ready) b.t = 0; b.turnT = ready ? 0 : (b.turnT || 0) + dt; if (b.turnT > 1.5) b.yaw = m[9];
        if (ready) { [b.x, b.z] = local(ag, a, S); b.yaw = m[9]; } else turn(b, m[9], dt);
        saddle(c, false); o.visible = true; b.speed = 0; b.y = ground(b.x, b.z, m[5]) * u + m[5] * (1 - u); b.act = ready ? 'saddle' : null;
        const z = 1 / (n.d.body?.size || 1); b.on = { k, s, x: -S * z, z: -a * z };
        if (b.t >= q.t) {
          if (q.k === 'in') return drop(b);
          // Fetch the resting scooter geometry while the rider walks to the
          // box. Reading its lid indices from the GPU would stall this frame.
          const shape = ag.im?.rIM?.geometry;
          if (c.how === 'parcel' && shape) globalThis.__koopRest?.whole(shape, []);
          b.seat = 0; b.q.shift();
        }
      } else if (q.k === 'out' || q.k === 'in') {
        const f = min(1, b.t / q.t), s = b.door === 4 ? -1 : 1, R = round(ag)[b.door], [open, k] = doorway(f, q.k === 'in', q.left), h = hinge(ag), a0 = h ? h[1] - .8 : .02 * ag.len, s0 = s * ag.wid * .21;
        o.visible = k > .02; dents()?.gone?.(ag, k > .02); // seated, the figure behind the glass stands in for them
        setDoor(c, s > 0 ? 0 : 1, q.k === 'in' && f < .3 ? max(open, c.door || 0) : open);
        [b.x, b.z] = local(ag, a0 + (R[0] - a0) * k * k, s0 + (R[1] - s0) * k); // straight out past the sill, then back, clear of the door
        b.seat = 1 - k; turn(b, m[9] + s * (PI / 2) * k, dt); b.speed = 0; b.act = 'car_seat';
        b.y = ground(b.x, b.z, m[5]);
        if (f >= 1) { if (q.k === 'in') return drop(b); b.seat = 0; b.q.shift(); }
      } else if (q.k === 'go') {
        b.act = null;
        const R = round(ag), dx = b.x - m[4], dz = b.z - m[6], a = dx * m[7] + dz * m[8], s = dx * m[8] - dz * m[7];
        if (!b.path) {
          const ok = b.dumb > 6 ? null : places(ag);
          let i = b.node; if (hypot(R[i][0] - a, R[i][1] - s) > .6) i = nearest(ag, a, s, ok || Array(8).fill(true)); // from further away: first the nearest place
          b.path = i < 0 ? null : way(i, q.i, ok); if (b.path && i !== b.node) b.path.unshift(i);
          if (!b.path) { b.dumb += dt; b.speed = 0; if (!q.home && b.dumb > 1.5) { b.dumb = 0; b.q.shift(); } }
        }
        if (b.path) { if (!b.path.length) { b.path = null; b.dumb = 0; b.speed = 0; b.q.shift(); }
          else { const i = b.path[0], [x, z] = local(ag, R[i][0], R[i][1]); if (walk(b, x, z, b.hurry ? 2.6 : WALK, dt, b.path.length < 2)) { b.node = i; b.path.shift(); } } }
        b.y = ground(b.x, b.z, b.y);
      } else if (q.k === 'run') {
        b.act = null; if (walk(b, q.x, q.z, q.v || RUN, dt) || b.t > (q.v ? 20 : 9)) b.q.shift(); b.y = ground(b.x, b.z, b.y);
      } else {
        b.speed = 0; b.act = q.act || null; if (q.tell && b.t > q.t - .2) c.called = true;
        let f = null; if (q.face === 'cop') f = c?.cop || null; else if (q.face === 'me') f = p; else if (q.face === 'peer') { const o = cases.get(c?.pair?.ag), w = c?.pair?.ag.motion; f = o?.b?.o.visible ? o.b : w && { x: w[4], z: w[6] }; } else if (q.face === 'hit' && m) { const [x, z] = local(ag, c.side[0], c.side[1]); f = { x, z }; } else if (q.face === 'car') f = m ? { x: m[4], z: m[6] } : b.look;
        if (f) turn(b, atan2(f.x - b.x, f.z - b.z), dt); else if (q.yaw != null) turn(b, q.yaw, dt);
        if (b.t > q.t || q.wait && c?.free) b.q.shift();
      }
      const longest = c?.pair?.flee ? LAW : LONGEST;
      if (c && !b.home && b.seat < .1 && c.how !== 'run' && c.how !== 'parcel') { // the player drives off, or it has taken long enough
        b.goneT = dP > 16 && (st?.mode === 'drive' && abs(st.car?.speed || 0) > 3 || dP > (c.pair?.flee ? 48 : 32)) ? (b.goneT || 0) + dt : 0;
        if (b.goneT > .7) goHome(b, c.mine ? pick(LINES.gone, b.h * 97 | 0) : null); else if (c.t > longest - 14) goHome(b);
      }
      if (c && c.t > longest) b.hurry = 1;
      let act = b.act, arg = act === 'car_seat' ? { k: b.seat } : act === 'saddle' ? b.on : undefined;
      if (q.box === 'take' && c?.bike) c.lidUp = b.t > .1 && b.t < 1.9;
      if (q.box) { const L = b.load, HOLD = { two: 1, wide: L.w / 2, deep: L.d, hold: 'carry_box' }; // the box goes from the load bed to the hands to the ground
        const k = q.box !== 'put' ? 0 : b.t < .9 ? doorway(.22 + .52 * b.t / .9)[1] : 1;
        if (q.box === 'hold' || q.box === 'put' && b.t < .9 || q.box === 'take' && b.t > (c?.bike ? 1.2 : .8)) { holdBox(b, k); act = 'carry_box'; arg = HOLD; }
        if (q.box === 'put') { act = 'pick_up'; arg = { ...HOLD, point: [0, b.box ? b.box.position.y - b.y : L.h / 2, .5], k: b.t < .9 ? k : 1 - min(1, (b.t - .9) / .7), got: b.t < .9 }; }
      }
      keepDoing(n, act, arg ? { arg } : undefined); o.rotation.set(0, b.yaw, 0);
    }
    if (b.box && !b.held) { const q = b.box.position; q.y = max(ground(q.x, q.z, b.y) + b.load.h / 2, q.y - 3 * dt); } // let go of: it drops
    b.held = 0;
    o.position.set(b.x, b.y, b.z);
    b.pose.yaw = b.yaw;
    if (!n.d) return;
    n.d.obj.position.y = n.foot;
    n.d.step(dt, b.speed, undefined, b.pose, b.sayT > 0 ? b.say : '');
    bubble(b, b.sayT > 0 && dP < 40 ? { x: b.x, y: b.y + (n.height || 1.7) + .25, z: b.z } : null);
  }
  // ---- everybody else on the road
  function look() {
    sources = [];
    for (const c of cases.values()) if (c.ph !== 'go' && c.how !== 'parcel' && (c.ag.motion[1] < 2 || c.ag.skid)) sources.push({ x: c.ag.motion[4], y: c.ag.motion[5], z: c.ag.motion[6], ag: c.ag, k: 'crash' });
    for (const ag of held) if (ag.active) sources.push({ x: ag.motion[4], y: ag.motion[5], z: ag.motion[6], ag, k: 'crash' }); else held.delete(ag);
    const W = globalThis.__koopWear, burning = W?.recs?.size || W?.fx ? W.fires() : [];
    for (const f of burning) if (!f.aloft && f.y > -1000) { if (!fires.has(f.id)) fires.set(f.id, clock); sources.push({ x: f.x, y: f.y, z: f.z, ag: f.id?.motion ? f.id : null, k: 'fire', at: fires.get(f.id) }); }
    if (fires.size) for (const k of fires.keys()) if (!burning.some(f => f.id === k)) fires.delete(k);
    if (W?.recs) for (const r of W.recs.values()) if (r.wrecked && r.ag && !r.boat && !r.ag.towed && (r.ag.motion[2] = max(r.ag.motion[2], 1)) /* a standing obstacle, so the manager steers round it */ && !burning.some(f => f.id === r.ag)) sources.push({ x: r.x, y: r.y, z: r.z, ag: r.ag, k: 'crash' });
    if (events.any) for (const e of events.list) if (e.kind === 'blast') { if (!blasts.has(e.id)) blasts.set(e.id, clock); if (clock - blasts.get(e.id) < 1.2) sources.push({ x: e.x, y: e.y, z: e.z, ag: e.who?.ag || null, k: 'blast', id: e.id }); }
    if (blasts.size && !events.any) blasts.clear();
  }
  const rec = ag => { let r = near.get(ag); if (!r) near.set(ag, r = { n: ag.spawnN, cap: 1e9, hz: 0, hold: 0, boost: 0, wait: 0, rv: null, blast: 0, tryT: 0, seen: 0 }); return r; };
  const ours = ag => ag.active && ag.edge && !ag.police && !ag.emg && !ag.pursuit && !ag.sr && !ag.fr && !ag.em && !ag.towed && !held.has(ag) && ag.condition !== 0 && ag !== G().traffic?.riding?.agent;
  function scan() {
    look();
    for (const r of near.values()) { r.cap = 1e9; r.hz = 0; r.fire = 0; }
    if (sources.length) mark();
    react();
  }
  function mark() {
    for (const ag of agents()) {
      if (!ours(ag) || ag.skid || cases.has(ag) || uturns.has(ag)) continue;
      const m = ag.motion, hl = ag.len / 2;
      for (const s of sources) {
        const dx = s.x - m[4], dz = s.z - m[6]; if (s.ag === ag || abs(dx) > 75 || abs(dz) > 75 || abs(s.y - m[5]) > 4) continue;
        const a = dx * m[7] + dz * m[8], l = abs(dx * m[8] - dz * m[7]), d = hypot(dx, dz), r = near.get(ag), h = rnd(ag.slot | 0, ag.spawnN | 0, 4);
        if (s.k === 'crash') { if (l < 9 && a > -7 && a < 70) rec(ag).cap = min(rec(ag).cap, slowTo(s.ag?.edge === ag.edge ? PASS : 8, a - 10)); }
        else if (s.k === 'fire') {
          if (a > hl + 2 && l < 7.5 && a < 70) { const q = rec(ag), gap = a - hl - CLEAR, past = clock - s.at > 20 + 12 * h; q.fire = past ? 1 : max(1, -gap); q.cap = min(q.cap, past ? slowTo(3, gap + 5) : gap > 0 ? slowTo(0, gap) : 0); }
          else if (l < 14 && abs(a) < 30) rec(ag).cap = min(rec(ag).cap, 8);
        } else if (!r || r.blast !== s.id) {
          if (d > 60) continue; const q = rec(ag); q.blast = s.id;
          if (a > 0 && l < 25) { q.hold = clock + 2.2 + 2.5 * h; if (d < 34) q.wish = h < .5 ? 'turn' : 'back'; } else if (a <= 0 && d < 45) q.boost = clock + 4;
        }
      }
    }
    // the last car of a queue behind the scene warns the next one
    for (const s of sources) {
      if (!s.ag?.edge || s.k === 'blast') continue; let last = null;
      for (const ag of agents()) { const m = ag.motion; if (ag === s.ag || ag.edge !== s.ag.edge || !ours(ag) || ag.skid || m[1] > 4 || cases.has(ag) || uturns.has(ag)) continue; const g = s.ag.motion[0] - m[0]; if (g > 0 && g < 60 && abs(ag.lo - s.ag.lo) < 1.8 && (!last || m[0] < last.motion[0])) last = ag; }
      if (last) rec(last).hz = 1;
    }
  }
  function react() {
    for (const [ag, r] of near) if (r.rv) r.rv.left = min(r.rv.left, max(0, behind(ag) - .4)); // somebody drives up behind
    for (const [ag, r] of near) if (r.wish && clock > r.hold - 1 && ag.motion[1] < .1) { if (r.wish === 'turn' && turnBack(ag)) r.wish = null; else { reverse(ag, r, 9); r.wish = null; } }
      else if (r.fire > 3 && !r.rv && ag.motion[1] < .1 && !r.backed) { r.backed = 1; reverse(ag, r, min(12, r.fire)); }
      else if (r.fire && r.wait > 5 + 8 * rnd(ag.slot | 0, 9) && clock > r.tryT) { r.tryT = clock + 2.5; if (rnd(ag.slot | 0, ag.spawnN | 0, 6) < .6) turnBack(ag); }
  }
  // Metres free behind a car on its own road, for reversing
  function behind(ag) {
    const m = ag.motion, hl = ag.len / 2; let g = m[0] - hl - 3;
    const see = (x, z, r, w) => { const dx = x - m[4], dz = z - m[6], a = -(dx * m[7] + dz * m[8]), l = abs(dx * m[8] - dz * m[7]); if (a > 0 && l < ag.wid / 2 + w + .3) g = min(g, a - hl - r - 1.8); };
    for (const q of agents()) if (q !== ag && q.active && abs(q.motion[4] - m[4]) < 45 && abs(q.motion[6] - m[6]) < 45) see(q.motion[4], q.motion[6], q.len / 2 + q.motion[1] * 1.5, q.wid / 2);
    const N = G().npc, p = player(); for (const L of [N?.active, N?.crowd]) if (L) for (const q of L) if (q && !q.ab) see(q.x, q.z, .4, .5);
    if (p) see(p.x, p.z, G().st.mode === 'drive' ? 2.6 : .4, 1);
    return g;
  }
  // The straight piece of road behind it, m
  function straight(ag, need) {
    const { pts: P, cumLen: C } = ag.edge, s = ag.motion[0] - need; if (!P || !C) return false; const tx = ag.motion[7], tz = ag.motion[8];
    for (let i = 0; i + 1 < C.length; i++) { if (C[i + 1] < s - 1 || C[i] > ag.motion[0] + 1) continue; const dx = P[i * 2 + 2] - P[i * 2], dz = P[i * 2 + 3] - P[i * 2 + 1], L = hypot(dx, dz) || 1; if ((dx * tx + dz * tz) / L < .9994) return false; }
    return true;
  }
  function reverse(ag, r, need) {
    if (ag.isBus || HEAVY.has(ag.kind) || ag.cv || ag.edge.ring) return; const g = min(need, behind(ag));
    if (g < 2.5 || !straight(ag, g + 2)) return; r.rv = { left: g, v: 0 }; stats.reversed++;
  }
  // Round to the other side of a two-way road without a median: only from an outer lane, with 8 m to turn in and nobody coming
  function turnBack(ag) {
    const e = ag.edge, m = ag.motion, g = G().traffic?.graph; if (!g?.nodes || !g.edges || ag.isBus || ag.len > 5.3 || e.sep || e.ys || e.bridge || e.ow || e.ring || !e.c || ag.cv || !(ag.lo >= 3.9)) return false;
    const p = g.nodes[e.v]?.[3]?.map(i => g.edges[i]).find(q => q && q.v === e.u && q.ri === e.ri && !q.dead && abs(q.L - e.L) < 3); if (!p) return false;
    const s = p.L - m[0], D = 2 * ag.lo, tx = m[7], tz = m[8]; if (s < 12 || p.L - s < 14 || D > 16 || !straight(ag, 1)) return false;
    const block = (x, z, v, len, along) => { const dx = x - m[4], dz = z - m[6], a = dx * tx + dz * tz, l = dx * tz - dz * tx; return l > -1.4 && l < D + 2 && a > (l < D / 2 ? -6 : -11) - len / 2 && a < 9 + len / 2 + (l > D / 2 - 1 && along < -.3 ? max(6, v * 4) : 0); };
    for (const q of agents()) if (q !== ag && q.active) { const b = q.motion; if (abs(b[4] - m[4]) < 70 && abs(b[6] - m[6]) < 70 && block(b[4], b[6], b[1], q.len, b[7] * tx + b[8] * tz)) return false; }
    const N = G().npc, pl = player(); for (const L of [N?.active, N?.crowd]) if (L) for (const q of L) if (q && !q.ab && !(G().streamer?.collider?.sidewalkAt?.(q.x, q.z) > -1e8) && block(q.x, q.z, 1, 1, 0)) return false;
    if (pl && block(pl.x, pl.z, abs(G().st.car?.speed || 0), 5, -1)) return false;
    const x0 = m[4], z0 = m[6], x1 = x0 + tz * D, z1 = z0 - tx * D, k = D * .67 + 1.5;
    uturns.set(ag, { e, p, n: ag.spawnN, go: 1, t: 0, v: 1, y: m[5], b: [x0, z0, x0 + tx * k, z0 + tz * k, x1 + tx * k, z1 + tz * k, x1, z1], L: D * 1.6 + k, s, lo: ag.lo });
    m[1] = 0; m[2] = max(m[2], .25); ag.hz = 0; stats.turned++; return true;
  }
  function steer(dt) {
    for (const [ag, r] of near) {
      const m = ag.motion;
      if (!ours(ag) || ag.spawnN !== r.n || ag.skid || cases.has(ag) || uturns.has(ag)) { near.delete(ag); if (!held.has(ag) && (ag.spawnN !== r.n || !cases.has(ag))) ag.hz = 0; continue; }
      let cap = r.cap; if (clock < r.hold) cap = 0;
      if (r.rv) { // backwards along the lane, the manager keeps the car standing meanwhile
        const v = r.rv; v.v = min(2.2, v.v + 1.4 * dt, sqrt(2.4 * max(0, v.left)) + .05); const d = min(v.left, v.v * dt); v.left -= d; m[0] -= d; m[4] -= m[7] * d; m[6] -= m[8] * d; m[1] = 0; m[2] = max(m[2], .3); ag.sig = 3;
        const wR = ag.im?.hi?.[1]?.wR || ag.im?.wR || .33; ag.wp = ((ag.wp || 0) - d / (6.283 * wR) + 1) % 1;
        if (v.left < .03 || m[0] < 3) { r.rv = null; } continue;
      }
      if (r.fire && m[1] < .3) r.wait += dt;
      if (cap < 1e8) ag.maxSpeed = min(ag.maxSpeed, cap); else if (clock < r.boost) ag.maxSpeed *= 1.2;
      ag.hz = r.hz || clock < r.hold ? 1 : 0;
      if (cap > 1e8 && !r.hz && clock > r.hold && clock > r.boost && !r.wish) { if ((r.seen += dt) > .6) { ag.hz = 0; near.delete(ag); } } else r.seen = 0;
    }
  }

  const api = {
    hit, adopt, smoke, rider, spill, talk, doorstep, stats, cases, bodies, near, held,
    // carjack.js: the player takes this car. true if its driver is standing outside
    take(ag) { const c = cases.get(ag); if (!c) return false; c.ph = 'taken'; ag.hz = 0; if (ag.skid) ag.skid.hold = 0; if (c.own) ag.hl = null; bubble(c, null); const b = c.b, was = !!b?.o.visible; if (b) orphan(b, true); cases.delete(ag); return was; },
    update(dt) {
      clock += dt; errands(dt);
      for (let i = left.length; i--;) { const m = left[i]; if (left.length > 1 || unseen(m.position.x, m.position.z, 2500)) { clearBox(m); left.splice(i, 1); } }
      if (!cases.size && !held.size && !bodies.length && !near.size && !events.any && !globalThis.__koopWear?.recs?.size) { // only a look now and then whether the player's own car burns
        if ((scanT -= dt) > 0) return; scanT = .5; if (!(globalThis.__koopWear?.fx?.mine?.()?.strength > 0)) { if (sources.length) sources = []; return; }
        scanT = 0;
      }
      for (const c of cases.values()) drive(c, dt);
      for (let i = bodies.length; i--;) if (bodies[i]) person(bodies[i], dt);
      if ((scanT -= dt) <= 0) { scanT = .2; scan(); }
      if (near.size) steer(dt);
      // the traffic sees the drivers on the carriageway like any other person (src/traffic addWalkers)
      const N = G().npc; if (N && (bodies.length || outOb.length)) { outOb.length = 0; for (const b of bodies) if (b.o.visible && b.seat < .5) outOb.push(Object.assign(b.ob ||= {}, { x: b.x, y: b.y, z: b.z, kdT: b.down ? 1 : 0 })); N.outOb = outOb; }
    },
    dispose() { unlist(); for (const c of [...cases.values()]) end(c); for (const b of [...bodies]) drop(b); left.splice(0).forEach(clearBox); for (const ag of near.keys()) ag.hz = 0; near.clear(); if (globalThis.__koopAfterCrash === api) globalThis.__koopAfterCrash = null; },
  };
  return globalThis.__koopAfterCrash = api;
}
