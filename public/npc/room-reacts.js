// What the people inside a bus, a station, a train, a shop or a public hall do about the player: bumped into, run past, hit.
// They are guests of npc.js (citizen-avatar.js stepGuest): the place itself (bus-cabin.js, metro-passengers.js, shop-people.js, places/hall.js)
// decides where they stand and sit. This only lays a reaction over that, once a frame after stepGuest, and tells the place two things
// about a guest `q`: q.held (leave them where they are: they fight, or lie on the floor) and q.scared (they would rather leave).
// A bus and a train move, so nothing here uses a speed in the world: only how the distance between two people changes, and offsets
// kept in the person's own axes. No THREE and no DOM: tests/room-reacts.mjs runs it. Every time, distance and share is an estimate.
import { createStreetEvents, respond } from './street-events.js';
import { brave, BACK, RUN, ENOUGH, GUARD } from './street-reacts.js';
import { LAND, LENGTH } from '../people/fight-moves.js';
import { ADULT, REACH, noWall } from '../life/blow.js';
import { gather, apply, release } from './anybody.js';
const { min, max, abs, sin, cos, atan2, hypot, PI } = Math;
const cl = (x, a, b) => x < a ? a : x > b ? b : x, wrap = r => atan2(sin(r), cos(r));

// touch, seat: two bodies meet (m between their middles; brushing past in an aisle is none), near: a runner is felt, see: a fight is noticed, spare: health the player always keeps indoors
export const FEEL = { touch: .56, seat: .44, closing: .35, near: 2.2, run: 2.3, see: 14, spare: 12, thin: .35 };
// Korean first, English in public/i18n/en.json
const SAY = {
  bump: ['아야!', '어이쿠, 조심하세요.', '앞 좀 보고 다니세요.', '아, 놀래라.'],
  sit: ['아, 발 밟았어요.', '어머, 깜짝이야.', '좀 조심해 주세요.'],
  again: ['자꾸 왜 밀어요?', '그만 좀 미세요!', '일부러 그러시는 거예요?'],
  sorry: ['앗, 죄송합니다.', '잠시만 지나갈게요.'],
  run: { bus: ['버스에서 뛰면 위험해요!', '넘어져요, 손잡이 잡으세요.'], train: ['지하철에서 왜 뛰어다녀요?', '뛰지 마세요, 위험해요.'], station: ['많이 급하신가 봐.', '뛰지 마세요, 위험해요.'], shop: ['안에서 뛰지 마세요!', '아이고, 정신없어라.'], hall: ['안에서 뛰지 마세요!', '누가 저렇게 뛰어다녀?'], airport: ['비행기 시간 늦으셨나 봐.', '짐 조심하세요!'], home: ['집에서 뛰지 마!', '아래층에서 올라오겠다.'] },
  staffRun: { bus: '손님, 차 안에서 뛰지 마세요. 위험합니다!', shop: '손님, 매장에서는 뛰지 말아 주세요.', hall: '실내에서는 뛰지 말아 주세요.', station: '고객님, 역 안에서는 뛰지 마세요!', train: '고객님, 열차 안에서는 뛰지 마세요!', airport: '고객님, 뛰지 마시고 천천히 가 주세요.' },
  fight: ['지금 뭐 하시는 거예요!', '그만하세요, 사람을 왜 때려요!', '누가 경찰 좀 불러요!', '어머, 어떡해. 싸움 났어.'],
  staffFight: { bus: '그만하세요! 경찰에 신고합니다!', shop: '그만하세요! 경찰 부를 거예요!', hall: '그만하세요! 경찰 부를 거예요!', station: '그만하세요! 역무실에 알리고 신고합니다!', train: '그만하세요! 열차 안 폭행은 바로 신고합니다!', airport: '그만하세요! 공항경찰 부릅니다!', stay: '그만하세요! 여기서 이러시면 안 됩니다!' },
  driver: ['악! 운전 중이잖아요!', '이러면 다 죽어요! 차 세웁니다!', '때리지 마세요! 버스 세웁니다!'],
  family: ['왜 이래? 아파!', '그만해! 도대체 왜 그래?', '무서워. 하지 마!'],
  down: ['괜찮으세요? 정신 차려 보세요!', '사람이 쓰러졌어요!', '세상에, 못 일어나나 봐.'],
};
const CALL = { bus: '여보세요, 112죠? 버스에서 사람을 때리고 있어요!', train: '여보세요, 112죠? 지하철에서 사람을 때리고 있어요!', station: '여보세요, 112죠? 지하철역에서 사람을 때리고 있어요!', shop: '여보세요, 112죠? 가게에서 사람을 때리고 있어요!', hall: '여보세요, 112죠? 건물 안에서 사람을 때리고 있어요!', airport: '여보세요, 112죠? 공항에서 사람을 때리고 있어요!', stay: '여보세요, 112죠? 여기서 사람을 때리고 있어요!', home: '여보세요, 112죠? 집에서 사람을 때리고 있어요!' };
const HELP = { bus: '여보세요, 119죠? 버스에서 사람이 쓰러졌어요!', train: '여보세요, 119죠? 지하철에서 사람이 쓰러졌어요!', station: '여보세요, 119죠? 지하철역에 사람이 쓰러져 있어요!', shop: '여보세요, 119죠? 가게에 사람이 쓰러져 있어요!', hall: '여보세요, 119죠? 건물 안에 사람이 쓰러져 있어요!', airport: '여보세요, 119죠? 공항에 사람이 쓰러져 있어요!', stay: '여기 사람이 쓰러졌어요! 좀 도와주세요!', home: '여보세요, 119죠? 집에 사람이 쓰러졌어요!' };
export const LINES = [SAY.bump, SAY.sit, SAY.again, SAY.sorry, SAY.fight, SAY.down, SAY.driver, SAY.family, ...Object.values(SAY.run), Object.values(SAY.staffRun), Object.values(SAY.staffFight), Object.values(CALL), Object.values(HELP)].flat();

const COVER = { name: 'cover_head', hold: true, two: true, side: 'R', arg: {}, room: true }, BOWED = { ...COVER, arg: { sit: true } }, FILM = { name: 'photo', hold: true, two: true, side: 'R', arg: {}, room: true }, PHONE = { name: 'call', hold: true, side: 'R', arg: {}, room: true };
const ageOf = a => +a.npc?.age || 40;
const one = (seed, k) => { let h = Math.imul(seed ^ Math.imul(k * 101 + 7, 2654435761), 1597334677); h = Math.imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };

/** me(): the player { x, y, z, free: stands on their own feet with both hands free, speed: how fast they walk inside the place }.
 *  hp(), hurt(harm, nx, nz): the player's health and a blow to it. quiet(): seconds since the player's last punch.
 *  bars(P, a): something solid stands between them, so they are out of reach (a cell).
 *  CA: life/casualties.js where an ambulance can come (the yard), else whoever is beaten down lies there.
 *  bubble(o, at): speech-bubble.js. deed(id, 'b' | 'x'): what this citizen will remember. thud(x, z): the sound of a bump */
export function createRoom({ me, hp = () => 100, hurt = () => 0, quiet = () => 99, bubble = () => {}, deed = () => {}, thud = () => {}, CA = null, bars = () => false }) {
  const people = new Map(), voices = new Set(); let now = 0, kind = '', stamp = 0, rushed = 0, runSaid = -99, staffSaid = -99, fightSaid = -99, films = 0, bumped = [];
  const events = createStreetEvents(() => now);

  const say = (r, line, s = 2.6) => { if (voices.size > 1 && !voices.has(r)) for (const v of voices) { hush(v); break; } r.say = line; r.until = now + s; voices.add(r); };
  const hush = r => { bubble(r.voice, null); r.say = ''; voices.delete(r); };
  const pick = (list, r, k = 0) => list[(r.a.hs0 + k >>> 1) % list.length];
  // behind the glass: in the train while the player stands on the platform, or the other way round (metro-passengers.js)
  const apart = r => kind === 'station' ? r.q.platform === false : kind === 'train' && r.q.platform === true;
  const staff = r => !!(r.q.duty || r.q.driver), standing = r => !r.a.sit && !r.a.transfer, busy = r => r.ph === 'down' || r.ph === 'fight' || r.ph === 'cower' || !!r.call;
  // a push in the person's own axes, taken back afterwards. Whoever sits only sways
  function push(r, nx, nz, far, seconds) { const s = sin(r.yaw), c = cos(r.yaw); r.px = (nx * c - nz * s) * far; r.pz = (nx * s + nz * c) * far; r.pushed = now + seconds; }
  function knock(r, nx, nz, hard) { const s = sin(r.yaw + r.turn), c = cos(r.yaw + r.turn), x = nx * c - nz * s, z = nx * s + nz * c; r.a.shv = { t: 0, x, z, hard, fall: false, front: z > .35, k: 0, rise: false, fresh: false }; }
  // onto the floor. Standing people go over backwards. From a seat they slide towards the player: out of the row, or ahead with the head away from the seat
  function drop(r, fx, fz) {
    if (standing(r)) return push(r, -fx, -fz, .15, 1e9); const s = sin(r.yaw), c = cos(r.yaw), x = fx * c - fz * s, z = fx * s + fz * c, out = kind === 'shop' || kind === 'hall' || abs(x) > abs(z);
    r.px = out ? .6 * (x < 0 ? -1 : 1) : 0; r.pz = out ? 0 : .75; r.pushed = 1e9; r.flat = out ? 0 : PI;
  }
  const look = (r, s) => { r.look = max(r.look, now + s); };

  // ---- walked into: they stagger, look round and say something. Again within a minute, and they lose patience ----
  function bump(r, nx, nz, closing, speed) {
    r.hitAt = now; look(r, 2.6); knock(r, nx, nz, cl(.18 + closing * .12, .2, .75)); if (standing(r)) push(r, nx, nz, min(.24, .1 + closing * .04), .5);
    if (speed < .3) { if (quiet() > 20) say(r, pick(SAY.sorry, r), 1.8); return; }          // they walked into the player, who stood still
    thud(r.a.x, r.a.z, closing); r.bumps = now - r.bumpAt < 60 ? r.bumps + 1 : 1; r.bumpAt = now; bumped = bumped.filter(t => now - t < 30); bumped.push(now);
    if (r.bumps > 1) { say(r, pick(SAY.again, r, r.bumps * 2)); r.a.act = { name: 'shake_head', side: 'R', room: true }; }
    else if (closing > 1.6 || one(r.a.hs0, bumped.length) < .7) say(r, pick(r.a.sit ? SAY.sit : SAY.bump, r));
    if (closing > 2 && r.q.npc?.uuid) deed(r.q.npc.uuid, 'b');
  }
  // ---- somebody runs through the place: heads turn, whoever is close draws back, one says something, and the staff ask the player to stop ----
  function ran(r, d, nx, nz) {
    if (kind === 'yard' || now - r.ranAt < 7) return; // running is nothing special out of doors
    r.ranAt = now; look(r, 1.6 + one(r.a.hs0, 3)); if (standing(r) && !staff(r) && d < 1.4) push(r, nx, nz, .16, .7);
    if (!staff(r) && now - runSaid > 5 && one(r.a.hs0, 4 + (now | 0)) < .5) { runSaid = now; say(r, pick(SAY.run[kind] || SAY.run.hall, r)); }
  }

  // ---- a fist lands: 'hit', 'down' or false. Only those under 19 cannot be hit. The driver of the bus can: they cover their head and brake (traffic-ext/bus-cabin.js reads q.held) ----
  const strikable = r => ageOf(r.a) >= ADULT && r.ph !== 'down';
  function strike(q, harm, nx, nz) {
    const r = people.get(q); if (!r || !strikable(r)) return false; const a = r.a, P = me(); r.hp -= harm * (ageOf(a) >= 65 ? 1.3 : 1); r.hitAt = now; look(r, 6); if (r.call) r.call.on = false;
    const e = events.post('shock', a.x, a.z, { y: a._gy, who: 'fist-fight' });
    if (q.npc?.uuid) deed(q.npc.uuid, r.hp <= 0 ? 'x' : 'b');
    if (r.hp <= 0) { clear(r); r.ph = 'down'; r.at = now; q.held = true; a.shv = undefined; hush(r); drop(r, -nx, -nz); crowd(r, e, true);
      if (CA) { const key = 'yard-' + (q.npc?.uuid || q.uid || q.id || a.hs0); r.ca = CA.collapse({ who: 'citizen', key, name: q.npc?.name || '', pos: a, onUp: () => { r.ca = null; r.hp = CA.hp(key); r.ph = ''; r.pushed = 0; r.flat = 0; q.held = false; a.fell = null; }, onAway: () => { r.ca = null; a.fell = null; r.away = true; } }); }
      return 'down'; }
    knock(r, nx, nz, min(1, .3 + harm / 36)); if (standing(r)) push(r, nx, nz, .18, .5);
    if (r.ph === 'fight') { r.stun = .38; if (r.blow != null && !r.landed) { r.blow = null; a.act = GUARD; } }
    else if (r.ph !== 'cower') {
      const home = kind === 'home', up = standing(r) && !q.kid && !q.driver && !home && brave(a.hs0, ageOf(a), a.b5) && hp() > FEEL.spare + 8; clear(r); r.ph = up ? 'fight' : 'cower'; r.at = now; q.held = true;
      if (up) { r.stun = .45; r.beat = .4; r.blow = null; r.n = 0; r.limit = one(a.hs0, 22) < .5 ? 34 : 0; a.act = GUARD; } else { a.act = a.sit ? BOWED : COVER; q.scared = true; }
      say(r, pick(up ? BACK : q.driver ? SAY.driver : home ? SAY.family : RUN, r), 2.4);
    } else if (now - r.until > 1.5) say(r, pick(q.driver ? SAY.driver : kind === 'home' ? SAY.family : RUN, r, 2 + (now | 0)), 2);
    crowd(r, e, false); return 'hit';
  }
  // Everybody else in the place: look, draw back, film. Decided by the same rule as in the street, but a room is small: whoever is near looks at least
  function crowd(victim, e, down) {
    let first = null, fd = 9;
    for (const r of people.values()) {
      if (r === victim || busy(r) || apart(r) || abs(r.a._gy - victim.a._gy) > 1.5) continue; const a = r.a, dx = a.x - e.x, dz = a.z - e.z, d = hypot(dx, dz) || 1; if (d > FEEL.see) continue;
      look(r, 5 + 6 * one(a.hs0, 6)); r.from = victim; r.fromAt = now; if (!staff(r) && d < fd && ageOf(a) > 12) { fd = d; first = r; }
      if (r.seen === e.id && !down) { if (r.ph === 'film') r.at = now; continue; } r.seen = e.id;
      if (standing(r) && !staff(r) && d < 2.4) push(r, dx / d, dz / d, .34, 9);
      const does = respond(e, a.hs0, d * .6, ageOf(a), a.b5)?.act; if (does === 'film' && !staff(r) && films < 3 && !r.q.task && !r.q.goods && !r.a.spoon && !r.a.cup) { r.ph = 'film'; r.at = now + .8; films++; }
      if (!staff(r) && one(a.hs0, 8) < (down ? .7 : .35)) r.q.scared = true;
    }
    if (first && (down || now - fightSaid > 4)) { fightSaid = now; first.later = { at: now + .7, line: pick(down ? SAY.down : SAY.fight, first, down ? 0 : now | 0) }; }
    if (now - staffSaid > 9) for (const r of people.values()) if (staff(r) && r !== victim && !busy(r) && SAY.staffFight[kind]) { staffSaid = now; r.later = { at: now + 1.9, line: SAY.staffFight[kind], s: 3 }; look(r, 9); break; }
  }
  function clear(r) { if (r.ph === 'film') films = max(0, films - 1); if (r.a.act?.room || r.a.act?.fight) r.a.act = undefined; r.ph = ''; }

  // ---- one who hits back: fists up, a short step after the player, a blow now and then. They stop when the player has had enough ----
  function fight(r, dt, P, dx, dz, d) {
    const a = r.a, done = d > 5 || quiet() > 9 || r.hp < r.limit || hp() <= FEEL.spare + .5 || !P.free || now - r.at > 45;
    if (done) { if (d < 5 && r.hp < r.limit || hp() <= FEEL.spare + .5) say(r, pick(ENOUGH, r), 2.4); clear(r); r.q.held = false; r.q.scared = true; r.pushed = 0; look(r, 5); return; }
    look(r, 1); r.face = true; if (r.stun > 0) { r.stun -= dt; return; }
    if (r.blow != null) { r.blow += dt; if (!r.landed && r.blow > LAND[a.act?.name]) { r.landed = true; if (d < REACH.fist) hurt(min(7 + 3 * one(a.hs0, r.n + 31), hp() - FEEL.spare), -dx / d, -dz / d, a); } if (r.blow > LENGTH[a.act?.name]) { r.blow = null; a.act = GUARD; } return; }
    const bx = r.x - P.x, bz = r.z - P.z, b = hypot(bx, bz) || 1; push(r, -bx / b, -bz / b, cl(b - .92, 0, kind === 'bus' ? .3 : .7), .3);          // from their own place, not from where the last step took them
    if ((r.beat -= dt) <= 0 && d < REACH.fist - .05) { const side = ++r.n % 2 ? 'L' : 'R'; a.act = { name: side === 'L' ? 'jab' : 'cross', two: true, side, fight: true }; r.blow = 0; r.landed = false; r.beat = .8 + .9 * one(a.hs0, r.n + 32); }
  }
  // They lie where they fell, as in the street nobody gets up alone (life/casualties.js). In a room r.bed() says where the paramedics carry them (room-help.js).
  function lie(r) { const a = r.a, bed = r.ca?.bed || r.bed?.(); a.kdT = 9; if (r.ca || bed) a.fell = r.ca || (r.fell ||= { bed }); if (bed) { a.x = bed.x; a.z = bed.z; a._gy = a.y = bed.y; a.yaw = bed.yaw; } a.sit = false; a.st = null; a.transfer = a.spoon = a.cup = a.task = a.goods = a.handAt = a.scanAt = null; a.gesture = 'none'; a.murmur = ''; a.lean = a.pq = a.nodWeight = 0; a.act = a.shv = undefined; }

  function one_(r, dt, P) {
    const { a, q } = r, s = sin(a.yaw), c = cos(a.yaw), shift = () => { a.x = r.x + r.ox * c + r.oz * s; a.z = r.z + r.oz * c - r.ox * s; };
    if (r.away) a.ab = 1; q.lifted = !!(r.away || r.bed); r.x = a.x; r.z = a.z; r.yaw = a.yaw; shift(); const dx = a.x - P.x, dz = a.z - P.z, d = hypot(dx, dz) || .01, level = abs(a._gy - P.y) < 1.2 && !apart(r), closing = r.stamp === stamp - 1 && dt > 0 ? (r.d - d) / dt : 0; r.d = d; r.stamp = stamp;
    if (level && P.free && !busy(r) && closing < 9) {
      if (d < (a.sit ? FEEL.seat : FEEL.touch) && closing > max(FEEL.closing, P.speed * .5) && now - r.hitAt > 1.4) bump(r, dx / d, dz / d, closing, P.speed);
      else if (d < FEEL.near && closing > 1 && P.speed > FEEL.run) ran(r, d, dx / d, dz / d);
    }
    r.face = false; if (r.ph === 'fight') fight(r, dt, P, dx, dz, d);
    else if (r.ph === 'cower' && now - r.at > 4 && quiet() > 3) { clear(r); q.held = false; r.pushed = 0; look(r, 4); }
    else if (r.ph === 'film') { if (now > r.at && !a.act) a.act = FILM; if (now - r.at > 9) clear(r); }
    if (r.call) { r.call.t += dt; if (!r.call.on) { r.call = null; if (a.act === PHONE) a.act = undefined; q.held = busy(r); } else { a.act = PHONE; if (!r.call.said && r.call.t > 1.4) { r.call.said = true; say(r, r.call.line || CALL[kind] || CALL.hall, 4.5); } if (r.call.ends && r.call.t > r.call.ends) r.call.on = false; } }
    if (r.later && now > r.later.at) { if (!busy(r)) say(r, r.later.line, r.later.s); r.later = null; }
    // where they really are: beside their own place for a moment
    const k = min(1, dt * 7), on = now < r.pushed; r.ox += ((on ? r.px : 0) - r.ox) * k; r.oz += ((on ? r.pz : 0) - r.oz) * k; if (!on && abs(r.ox) + abs(r.oz) < .004) r.ox = r.oz = 0;
    shift();
    // the head follows, and the whole body of somebody who stands and has a reason to turn
    const at = r.from && now - r.fromAt < 10 && !r.face && r.ph !== 'cower' ? r.from.a : P,          // the one who was hit, not a place: the train has moved on
       want = now < r.look && r.ph !== 'down' ? wrap(atan2(at.x - a.x, at.z - a.z) - a.yaw) : null, turns = want != null && standing(r) && !q.task && q.mode !== 'walk' && (r.face || r.bumps > 1 || at !== P || r.ph === 'cower' || !!r.call);
    r.turn = r.ph === 'down' ? r.flat || 0 : r.turn + (cl(turns ? want : 0, r.face ? -PI : -1.5, r.face ? PI : 1.5) - r.turn) * min(1, dt * (r.face ? 9 : 4)); if (abs(r.turn) > .003) a.yaw += r.turn; else r.turn = 0;
    const head = want == null ? 0 : cl(wrap(want - r.turn), -1.15, 1.15); r.head += (head - r.head) * min(1, dt * 8); if (abs(r.head) > .01 || want != null) a.hdY = (a.hdY || 0) * (want == null ? 1 : .2) + r.head;
    if (a.shv && (a.shv.t += dt) > 1.4) a.shv = undefined;
    if (r.ph === 'down') lie(r); else if (a.kdT) a.kdT = 0;
    if (r.say) { a.murmur = r.say; if (now > r.until) hush(r); else { r.voice.say = r.say; bubble(r.voice, { x: a.x, y: a._gy + (a.sit ? 1.42 : a.hM + .22), z: a.z }); } }
  }

  const api = {
    /** place: 'bus' | 'train' | 'station' | 'shop' | 'hall' | 'airport' | 'stay' (emergency room, police station) | 'home'. pairs: [q, a, q, a, ...], everybody drawn this frame */
    step(dt, place, pairs) {
      if (place !== kind) { api.end(); kind = place; } dt = min(dt, .1); now += dt; stamp++; const P = me();
      for (let i = 0; i < pairs.length; i += 2) { const q = pairs[i]; let r = people.get(q); if (!r) people.set(q, r = { q, a: pairs[i + 1], hp: 100, d: 0, stamp: -9, hitAt: -99, bumpAt: -99, bumps: 0, ranAt: -99, look: -1, until: -1, say: '', voice: {}, ph: '', at: 0, ox: 0, oz: 0, px: 0, pz: 0, pushed: -1, x: 0, z: 0, yaw: 0, turn: 0, head: 0, seen: -1 }); r.a = pairs[i + 1]; one_(r, dt, P); }
      for (const [q, r] of people) if (r.stamp !== stamp) { if (r.say) hush(r); if (stamp - r.stamp > 600) { clear(r); if (r.ca) CA.drop(r.ca.key); if (r.away) r.a.ab = 0; r.q.lifted = false; people.delete(q); } }
      // the staff speak up when the running goes on
      rushed = P.free && P.speed > FEEL.run ? rushed + dt : max(0, rushed - dt * .3);
      if (rushed > 1.6 && now - staffSaid > 14 && SAY.staffRun[kind]) for (const r of people.values()) if (staff(r) && r.stamp === stamp && !busy(r) && r.d < 12) { staffSaid = now; rushed = 0; look(r, 3); say(r, SAY.staffRun[kind], 3); break; }
    },
    end() { for (const r of [...people.values()]) { if (r.say) hush(r); clear(r); if (r.ca) CA.drop(r.ca.key); if (r.away) r.a.ab = 0; r.q.lifted = false; } people.clear(); events.clear(); kind = ''; api.help?.end(); films = rushed = 0; bumped = []; },
    get kind() { return kind; }, people,
    /** what life/fight.js can hit */
    strikables() { const L = [], P = me(); for (const r of people.values()) if (r.stamp === stamp && !apart(r) && strikable(r) && r.d < 4 && !bars(P, r.a)) L.push({ ref: r.q, kind: 'citizen', grave: !!r.q.driver, x: r.a.x, y: r.a._gy, z: r.a.z, hit: (h, x, z) => strike(r.q, h, x, z) }); if (api.help) L.push(...api.help.strikables()); return L; },
    says: q => !!people.get(q)?.say, spare: FEEL.spare, tell: (r, line, s) => say(r, line, s),
    /** somebody here rings 119 for r, who lies on the floor (room-help.js) -> { done() }, or null while nobody can */
    ring(r) {
      const who = api.caller({ x: r.a.x, y: r.a._gy, z: r.a.z }, 40, {}); if (!who) return null; who.phone(true, HELP[kind] || HELP.hall, 6.5);
      return { done: () => !who.ok() };
    },
    fists: () => !!kind && !!me().free, strike,
    /** how much of a step towards (dx, dz) is left where somebody stands in the way: people squeeze past each other, nobody is ever stuck */
    ease(dx, dz) {
      const L = hypot(dx, dz); if (!kind || !L) return 1; const P = me(), led = api.help?.ease(dx, dz) ?? 1; if (led < 1) return led;
      for (const r of people.values()) { if (r.stamp < stamp - 1 || r.ph === 'down' || apart(r) || !standing(r) || abs(r.a._gy - P.y) > 1.2) continue; const x = r.a.x - P.x, z = r.a.z - P.z, d = hypot(x, z); if (d < FEEL.touch && d > .12 && (x * dx + z * dz) / (d * L) > .5) return FEEL.thin; }
      return 1;
    },
    /** somebody here who can ring 112 (life/callers.js): the staff first, then the calm ones. Nobody who fights, hides, lies or has their hands full */
    caller(p, see, c) {
      let best = null, bs = 1e9;
      for (const r of people.values()) {
        if (r.stamp !== stamp || busy(r) || apart(r) || r.q.driver || ageOf(r.a) < 13 || r.q.task || r.q.mode === 'walk' || c.tried?.has(r) || abs(r.a._gy - p.y) > 3) continue;
        const d = hypot(r.a.x - p.x, r.a.z - p.z); if (d > see) continue; const s = d + (staff(r) ? -4 : 0) + (r.ph === 'film' ? 3 : 0) + (d < 1.6 ? 4 : 0) + 5 * one(r.a.hs0, 9); if (s < bs) { bs = s; best = r; }
      }
      if (!best) return null; const r = best; (c.tried ||= new Set()).add(r); let job = null;
      return { key: r.q.npc?.uuid, name: r.q.npc?.displayName || r.q.npc?.name || '', a: r.a, ok: () => !!job && r.call === job && people.get(r.q) === r && r.stamp >= stamp - 1, ready: () => !!job && job.t > 1.4,
        // they stand still until they have told it
        phone(on, line, ends) { if (on) { clear(r); look(r, 12); r.call = job = { on: true, t: 0, line, ends }; r.q.held = true; } else if (job) { job.on = false; job = null; } } };
    },
  };
  return api;
}

/** The same in the running game. npc.js drawNear() calls frame() with everybody it has just placed, in the street too: that ends the room.
 *  st: the player's state, CA: life/casualties.js, find: who can ring from the street (life/callers.js) */
export function createRoomHost({ st, CA, G = () => globalThis.__game, bubble, deed, witness, find }) {
  const P = { x: 0, y: 0, z: 0, free: false, speed: 0 }; let bus = null, bx = 0, bz = 0;
  // on their own feet: not in a chair, a lift or a driver's cab, not lying down, no window open
  const staying = () => !!st.stay?.crew && !st.stay.pose && !st.stay.led, inAir = () => !!st.hallEye && st.mode === 'walk' && !!G()?.streamer?.collider?.airport?.inside;
  const onFeet = () => {
    if (st.mode !== 'walk' || CA.of('player') || globalThis.document?.body.classList.contains('ui-modal')) return false;
    if (st.stay) return staying(); // on their own feet in an emergency room or a police station, not in bed and not led along
    const t = st.metro; if (t) return !(t.ride ? t.ride.seated || t.ride.cab || !t.ride.inside : t.lift || t.cross || t.alighting);
    return bus ? !bus.spot?.seated : st.seat ? !!st.seat.walks?.() : inAir();
  };
  const room = createRoom({
    me: () => P, hp: () => CA.hp('player'), quiet: () => globalThis.__koopFight?.since ?? 99, hurt: (h, x, z) => globalThis.__koopFight?.hurt(h, x, z, { blunt: 0 }), bubble, deed,
    thud: (x, z, v) => globalThis.__koopSfx?.impact?.('person', min(3, v * .6), x, z),
    bars: (P, a) => !!st.stay?.barred?.(P, a),
  });
  // People a street module keeps in place out of doors: sellers at their stalls, the queue of a shop, an audience (collider.outdoorVisitors)
  const Y = { x: 0, y: 0, z: 0, free: false, speed: 0 }, yard = room.yard = createRoom({
    me: () => Y, hp: () => CA.hp('player'), quiet: () => globalThis.__koopFight?.since ?? 99, hurt: (h, x, z, a) => noWall(a, Y, Y.y) && globalThis.__koopFight?.hurt(h, x, z), bubble, deed, CA,
    thud: (x, z, v) => globalThis.__koopSfx?.impact?.('person', min(3, v * .6), x, z),
  });
  yard.offer = add => { if (yard.fists()) for (const p of yard.strikables()) add(Object.assign(p, { reach: REACH.counter })); }; // with a counter in between, leaning in over it (estimate)
  function outside(dt, pairs) {
    if (!pairs.length) { if (yard.kind) yard.end(); return; }
    Y.x = st.pos.x; Y.y = st.pos.y; Y.z = st.pos.z; Y.speed = G()?.cj?.pace || 0;
    Y.free = st.mode === 'walk' && !st.stay && (!st.seat || !!st.seat.walks?.()) && !st.metro && !CA.of('player') && !globalThis.document?.body.classList.contains('ui-modal'); yard.step(dt, 'yard', pairs);
  }
  // Paramedics and the police come in (room-help.js), loaded the first time somebody lies on the floor or the player is wanted inside
  let asked = null, placed = '', came = 0; const wantedIn = () => (G()?.traffic?.wanted?.level || 0) > 0;
  function help(dt, place) {
    // the stars they came in with: help is loaded only once there is a reason, so it may miss the moment
    if (place !== placed) { placed = place; came = G()?.traffic?.wanted?.level || 0; }
    if (room.help) return room.help.step(dt, place, () => (place === 'airport' ? G()?.streamer?.collider?.airport : st.metro || bus || st.stay || st.seat)?.indoor?.() || null, came);
    if (asked || !G()?.THREE || !wantedIn() && ![...room.people.values()].some(r => r.ph === 'down')) return;
    asked = import('./room-help.js').then(m => { globalThis.__koopRoomHelp = room.help = m.createHelp({ room, st, P: () => P, G }); }).catch(e => console.warn('[room-help]', e));
  }
  const call = (p, see, c) => c.kind === 'assault' ? room.caller(st.pos, see, c) : bus ? find(p, see, c) : null;
  /** metro: the visitors of a station or a train. indoors: a room that is all there is to see (shop, hall). Neither: the street, or a bus on it */
  room.frame = (dt, metro, indoors, pairs, open = false) => {
    const g = G(), trip = g?.traffic?.busTrip, was = bus; bus = !metro && !indoors && trip?.cabinInside && trip.spot ? trip : null;
    const homely = pairs[0]?.inside === 'home', place = metro ? st.metro?.ride ? 'train' : 'station' : bus ? 'bus' : st.stay?.crew ? 'stay' : homely ? 'home' : pairs.length && (indoors || st.home && st.seat?.walks) ? st.home ? 'hall' : 'shop' : inAir() && pairs.length ? 'airport' : '';
    // and everybody made one by one who stands here: npc/anybody.js. A bus, a train and a home hold only their own
    const others = !metro && !bus && !homely && !!st.pos; if (others) gather(pairs, st.pos, dt); else release();
    try { frame(dt, place, was, g, pairs, open || others && !indoors); } finally { if (others) apply(); }
  };
  function frame(dt, place, was, g, pairs, open) {
    if (!place) { placed = ''; if (room.kind) room.end(); if (room.help?.busy) room.help.street(dt); if (open) outside(dt, pairs); else if (yard.kind) yard.end(); return; }
    if (yard.kind) yard.end();
    P.x = st.pos.x; P.y = st.pos.y; P.z = st.pos.z; P.free = onFeet();
    if (bus) { const { x, z } = bus.spot; P.speed = was === bus && dt > 0 ? P.speed + (hypot(x - bx, z - bz) / dt - P.speed) * min(1, dt * 12) : 0; bx = x; bz = z; } else P.speed = g?.cj?.pace || 0;
    room.step(dt, place, pairs); help(dt, place); witness.watch(call);
  }
  return room;
}
