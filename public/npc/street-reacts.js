// What the near citizens of npc.js do when something happens in the street (street-events.js): duck, run off with their company, help,
// call, film or look on, then calm down, say something about it and walk on from where their own path passes.
// npc.js asks step() once a frame for everybody while the list has something in it or somebody still reacts, and moves nobody itself
// while step() answers. No THREE and no DOM: tests/street-reacts.mjs runs whole scenes on a flat street.
// Every time, distance and share here is an estimate.
import { respond, away, KINDS, reachesLevel } from './street-events.js';
import { REACH } from '../life/blow.js';
import { fightOf, join, keep, lastWord, nextLine, placeOf, rages, roomFor, turn } from './step-in.js';
const { min, max, abs, sin, cos, atan2, hypot, floor, PI } = Math;
const cl = (x, a, b) => x < a ? a : x > b ? b : x, wrap = r => atan2(sin(r), cos(r));

// Korean first, English in public/i18n/en.json. One speaks, another answers.
const SAY = {
  blast: [['깜짝이야! 방금 뭐가 터진 거예요?', '차가 폭발했나 봐요. 다친 사람 없겠죠?'], ['심장 떨어지는 줄 알았어요.', '저도요. 가까이 가지 마세요.'], ['귀가 아직도 먹먹하네...', '신고는 누가 했대요?']],
  danger: [['아니, 인도로 차가 왜 올라와요!', '그러게요. 큰일 날 뻔했네요.'], ['운전을 저렇게 하면 어떡해!', '번호판 보셨어요?'], ['진짜 치일 뻔했어...', '괜찮으세요? 저도 놀랐어요.']],
  hit: [['어떡해, 많이 다친 거 아니에요?', '구급차 불렀대요. 금방 올 거예요.'], ['차가 너무 빨리 오더라고요.', '저도 봤어요. 아찔했어요.']],
  crash: [['어우, 소리 엄청 크게 났죠?', '네, 다친 사람은 없어야 할 텐데.'], ['또 사고네. 여기 자주 나요.', '그러니까요. 조심해야지.']],
  chase: [['뭐야, 경찰이 누구 쫓는 거야?', '글쎄요, 무슨 일이래요?']],
  ill: [['어떡해, 갑자기 푹 쓰러지셨어요.', '구급차 불렀대요. 금방 올 거예요.'], ['걷다가 그냥 쓰러지시던데요.', '숨은 쉬고 계시대요. 자리 좀 비켜 드려요.']],
  slip: [['어르신이 크게 넘어지셨어요.', '구급차 불렀대요. 금방 올 거예요.'], ['못 일어나시는 것 같아요.', '억지로 일으키면 안 된대요.']],
  blow: [['어떡해, 많이 맞은 것 같아요.', '구급차 불렀대요. 금방 올 거예요.'], ['말리다가 늦었어요.', '경찰도 온대요. 좀 떨어져 있죠.']],
  shock: [['방금 봤어요? 무슨 일이래요?', '모르겠어요. 좀 떨어져 있죠.']],
};
// somebody the player has hit: what they shout, and what they say when they have had enough
const BACK = ['뭐 하는 거야!', '어디서 주먹질이야!', '너 오늘 잘 걸렸다!', '한번 해보자는 거야?'], ENOUGH = ['그만, 그만해요!', '됐어, 경찰 부를 거야!'], RUN = ['왜 이러세요!', '사람 살려!', '때리지 마세요!', '누가 경찰 좀 불러 줘요!'];
SAY.theft = [['지금 저 사람이 차 뺏은 거 맞죠?', '네, 운전자를 끌어내렸어요. 경찰 불러야겠어요.'], ['세상에, 대낮에 차를 뺏어 가네.', '번호 봤어요? 저 무서워서 못 봤어요.']];
SAY.pursuit = [['와, 경찰차가 몇 대야?', '무슨 큰일 났나 봐요.'], ['영화 찍는 줄 알았네.', '차도 쪽으로 가지 마세요. 위험해요.']];
// somebody steps in to stop a fight: on the way and beside them, once it is over, and to those who fight on
const PART = ['그만하세요! 말로 하세요!', '두 분 다 진정하세요!', '아이고, 왜들 이러세요. 떨어지세요!', '경찰 오기 전에 그만해요!'], PARTED = ['이제 그만하고 가세요.', '다들 다친 데 없죠? 그만 가요.'];
SAY.fire = [['저 차 불난 거 맞죠?', '네, 더 가까이 가지 마세요.']];
const CALL = { blast: '119죠? 여기 차가 폭발했어요!', fire: '119죠? 길에 세운 차에 불이 났어요!', hit: '119죠? 사람이 차에 치였어요. 빨리 와 주세요!', crash: '112죠? 여기 교통사고 났어요.', ill: '119죠? 길에서 사람이 갑자기 쓰러졌어요!', slip: '119죠? 어르신이 넘어져서 못 일어나세요!', blow: '119죠? 사람이 맞아서 쓰러졌어요!' };
const topic = e => e.kind === 'hit' && e.who?.fell?.why || e.kind; // why somebody lies there (life/casualties.js)
const HOLD = ['이리 와! 손 꼭 잡아!', '뛰어! 손 놓지 마!'], SOOTHE = ['괜찮아, 이제 괜찮아.', '많이 놀랐지? 다 끝났어.'];
const ASK = ['괜찮으세요? 움직이지 마세요.', '제 말 들리세요? 구급차 불렀어요.'], UP = ['네... 이제 괜찮은 것 같아요.', '아야... 다리가 좀 아프네요.'], TOGETHER = ['뛰어! 이쪽이야!', '빨리, 이쪽으로!'];
export const LINES = [...Object.values(SAY).flat(2), ...Object.values(CALL), ...HOLD, ...SOOTHE, ...ASK, ...UP, ...TOGETHER, ...BACK, ...ENOUGH, ...RUN, ...PART, ...PARTED];
export { BACK, ENOUGH, RUN, GUARD, PART, PARTED }; // the same people indoors (room-reacts.js) and the far crowd (ambient-fight.js)
// Whether somebody hits back: grown and not old, more often the outgoing, less often the gentle and the anxious. About a third of all
export function brave(seed, age = 35, b5 = null) { const [, , E = 0, A = 0, N = 0] = b5 || []; return age >= 19 && age < 62 && one(seed, 77, 21) < .34 + .14 * E - .16 * A - .10 * N; }
// Whether somebody steps in when people hit each other: a grown-up in their best years, more often the gentle and outgoing: about one in three.
// In CCTV footage of public quarrels somebody stepped in nine times out of ten (Philpot et al. 2020), so with a few people about it is the usual thing. The share per person is an estimate
export function steps(seed, id, age = 35, b5 = null) { const [, , E = 0, A = 0, N = 0] = b5 || []; return age >= 24 && age < 66 && one(seed, id, 41) < .32 + .12 * A + .08 * E - .1 * N; }
// what somebody keeps away from: the player who once hurt them (dread.js). last: it does not end by itself
const DREAD = { r: 30, run: 6, ring: 12, life: 30, fear: .4 };
const COVER = { name: 'cover_head', hold: true, two: true, side: 'R', arg: {}, cover: true };
const GUARD = { name: 'guard', hold: true, two: true, side: 'R', arg: { k: 0 }, fight: true };

const FAN = [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4, 1.9, -1.9];
const kid = a => (a.npc?.age ?? 30) < 13;
const one = (seed, id, k) => { let h = Math.imul(seed ^ Math.imul(id + k * 101, 2654435761), 1597334677); h = Math.imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };

// env: ok(x, z, a) somebody on foot may stand there (never a carriageway), solid(x, z) a pole or wall is there, turn(a, dx, dz, dt) -> share
// of the step (gait.js turnStride), steer(a, fx, fz, v, dt) -> { fx, fz, scale } round other people, free(a) gives up a bench,
// join(a) back to the nearest path when their own is out of reach, witness(a) saw the player run somebody over,
// rival() a walker of the far crowd who fights the player { x, z, hold() } or null (ambient-fight.js)
export function createReacts(street, env, clock = () => performance.now() / 1000) {
  const OUT = { mv: false, lx: 0, lz: 0, lk: 0 }, dir = { x: 0, z: 0 }, roles = new Map(); let all = [], now = 0, count = 0, foe = null, dreads = 0;
  const still = (lx = 0, lz = 0, lk = 0) => { OUT.mv = false; OUT.lx = lx; OUT.lz = lz; OUT.lk = lk; return OUT; };
  const roleOf = e => { let r = roles.get(e.id); if (!r) { if (roles.size > 24) roles.delete(roles.keys().next().value); roles.set(e.id, r = { help: 0, call: 0, film: 0, said: 0, hold: 0 }); } return r; };
  const say = (a, line, s = 2.6) => { a.gm = now + s; a.gl = line; };
  const live = e => clock() - e.last < e.K.life;
  const place = e => { const w = e.kind === 'hit' && e.who; if (w?.kdT > 0) { e.x = w.x; e.z = w.z; } return e; };
  // standing in a queue, waiting for a bus, playing music: they come back to that very spot
  const fixed = a => a.wt > 99 || a._rd || a._np || a.xg || a.pts !== a.ch?.p;
  // staff at a stall and people who sit at a table stay where they are
  const handsFull = a => a.strl || (a.carry || a.snack) && (a.sbg || a.trl || a._dog || a.activity === 'dog_walk');
  const tied = a => !!(a.stall || a._cp || a.rehearsal || a.ch?.sky || a.ch?.wy || a.sit && !a.st?.trail);

  function start(a, e, act, r, d) {
    if (a.act?.fight || a.act?.cover) a.act = undefined;
    const R = { e, act, ph: 'startle', t: 0, wait: r.delay, dur: r.dur, ring: r.ring, speed: r.speed, v: a.gaitMode > 0 ? a.gaitSpeed || 0 : 0, d0: d,
      x0: a.x, z0: a.z, k0: null, out: null, outT: 0, look2: 0, px: a.x, pz: a.z, yaw0: a.yaw, fix: fixed(a), stay: tied(a), tr: [a.x, a.z], hx: 0, hz: 0, probe: 0, blk: 0, gone: 0, tx: a.x, tz: a.z,
      pose: null, look: true, hot: true, kid: null, slow: 9, mate: null, line: 0, ph0: a.ph, wv0: a.wv };
    if (R.fix && a.re) { R.x0 = a.re.x0; R.z0 = a.re.z0; R.yaw0 = a.re.yaw0; R.tr = a.re.tr; R.ph0 = a.re.ph0; R.wv0 = a.re.wv0; }
    if (!a.re) count++;
    a.re = R; a.talkT = 0; a.kdash = 0; a.wsT = 0; if (act !== 'glance') a.wv = a.ph = a.smk = 0;
    if (a.st && !a.sit && !R.stay && act !== 'glance') { env.free(a); a.st = 0; if (!R.fix) a.wt = 0; }
    else if (!a.st && !(a.wt > 99) && act !== 'glance') a.wt = 0;
    if (R.stay && (act === 'flee' || act === 'help' || act === 'part')) R.act = 'watch';
    return R;
  }
  const set = (R, ph) => { R.ph = ph; R.t = 0; R.blk = 0; R.probe = 0; R.pose = null; };
  function finish(a) {
    if (a.re) count--; if (a.act?.fight || a.act?.cover) a.act = undefined;
    const R = a.re; a.re = null; a.reU = now + 5; a._tv = -1; a._su = a._sk = 0; a.wsT = 0;
    if (!R || R.ph === 'glance') return;
    if (a.wt > 99) { a.restYaw ??= R.yaw0; a.ph = R.ph0; a.wv = R.wv0; } else if (!a.sit) { a.restYaw = null; if (!a.st) a.wt = 0; }
  }

  // the event this person has not dealt with yet and that frightens them most here
  function pick(a) {
    let best = null, bw = .04;
    for (const e of street.live()) {
      const again = e.kind === 'danger' || e.kind === 'chase';
      if (again ? clock() - e.last > .8 || e.kind === 'chase' && e.id === a.reN && !(now > a.reU) : e.id === a.reN || e.id === a.reM) continue;
      if (!reachesLevel(e, a.y)) continue;
      const d = hypot(a.x - e.x, a.z - e.z), r = e.K.r * (.5 + .5 * e.power); if (d > r) continue;
      const w = e.K.fear * (1 - d / r); if (w > bw) { bw = w; best = e; }
    }
    return best;
  }
  function notice(a) {
    const e = pick(a), R = a.re; if (!e) return;
    // somebody already busy changes their mind only for something clearly worse
    if (R && R.ph !== 'glance' && !(e !== R.e && (e.K.fear > R.e.K.fear + .2 || e.kind === 'blast' && (R.e.kind !== 'blast' || !/startle|flee|duck|fetch/.test(R.ph))) || e.kind === 'danger' && !/startle|flee|duck|fetch/.test(R.ph))) return;
    place(e); if (a === e.who) return;
    const dx = a.x - e.x, dz = a.z - e.z, v = hypot(e.vx, e.vz), q = one(a.hs0, e.id, 9), role = roleOf(e), age = a.npc?.age ?? 35, grown = age >= 15 && age < 72;
    let d = hypot(dx, dz), hurry = 0;
    if (e.kind === 'danger' && v > 2) {
      const along = (dx * e.vx + dz * e.vz) / v, side = abs(dx * e.vz - dz * e.vx) / v;
      if (along < -2) d = max(d, e.K.run + 6); else if (side < 3.4 && along < v * 3.2 + 4) { d = min(d, 5); hurry = 1; } else if (side > 6) d = max(d, e.K.run + 2);
    }
    // whoever comes by later finds a wreck, not a blast; nobody runs from a person on the ground
    if (e.kind === 'hit' || e.kind !== 'danger' && clock() - e.at > 3.5) d = max(d, e.K.run * 1.3 + .1);
    const mine = e.kind === 'hit' && e.who && (e.who.npc?.uuid && (a.cmp || a.npc?.guardianUuid) === e.who.npc.uuid || a.npc?.uuid && (e.who.cmp || e.who.npc?.guardianUuid) === a.npc.uuid);
    // a car they have already looked at matters again only when it comes for them
    if (e.id === a.reN && !(now > a.reU) && d >= e.K.run) return;
    if (e.id !== a.reN) { a.reM = a.reN; a.reN = e.id; } a.reU = now + 5;
    let r = respond(e, a.hs0, d, age, a.b5);
    if (mine) r = { act: grown ? 'help' : 'watch', delay: .25, dur: 22, ring: 1.3, speed: 3.2 };
    else if (e.kind === 'hit' && grown && d < 16 && !a.strl && !a._escort && !role.help && q < .6) r = { act: 'help', delay: .5 + .5 * q, dur: 20, ring: 1.1, speed: 2.5 };
    else if (r && /hit|crash|blast|fire/.test(e.kind) && grown && !role.call && role.help && d < 30 && r.act !== 'flee' && r.act !== 'duck') r = { ...r, act: 'call', dur: max(9, r.dur), ring: max(r.ring, e.K.ring * .8), speed: 1.4 };
    // nobody steps over somebody on the ground
    if (e.kind === 'hit' && d < 14 && (!r || r.act === 'glance')) r = { act: 'watch', delay: .4 + .6 * q, dur: 5 + 5 * q, ring: 2.6 + 2 * q, speed: 1.4 };
    // fists: now and then somebody comes between them, unless the police are at it already
    if (rages(e, foe, () => street.live().some(o => o.kind === 'chase')) && roomFor(e) && d < 20 && !a.strl && !a._escort && !a.cmp && steps(a.hs0, e.id, age, a.b5)) r = { act: 'part', delay: .8 + 1.2 * q, dur: 30, ring: 1, speed: 3 };
    // the timid keep their distance from somebody hurt, they do not run
    if (r?.act === 'flee' && d > e.K.run) r = { ...r, act: 'watch', dur: 4 + 4 * q, ring: e.K.ring * 1.6, speed: 1.4 };
    if (!r) return;
    let act = r.act; if (a.st?.h) { act = 'glance'; r = { ...r, act, dur: 2 }; }
    if (act === 'help' && (e.kind !== 'hit' || a.strl || !mine && role.help > 1)) act = role.call ? 'watch' : 'call';
    if (act === 'film' && role.film > 2 || act === 'call' && role.call > 1) act = 'watch';
    if (act === 'film' && e.kind === 'hit' && role.film > 0) act = 'watch';
    // A bystander with both hands full cannot raise the telephone.
    if ((act === 'call' || act === 'film') && (tied(a) || handsFull(a))) act = 'watch';
    if (e.kind === 'hit' && e.player && act !== 'glance') env.witness?.(a);
    // in the middle of a crossing or hailed by the player: no scene, only a faster step
    if (a._crossWalk && !env.ok(a.x, a.z, a)) { if (act === 'flee' || act === 'duck') a.rushT = now + 4; act = 'glance'; r = { ...r, act, dur: 1.5 }; }
    const n = start(a, e, act, r, d);
    // A crossing can turn any role into a glance. Somebody tied to a
    // stall stays there even if they were the first to volunteer.
    if (n.act in role) role[n.act]++;
    if (n.act === 'part') join(e, a, () => a.re === n && n.act === 'part' && /startle|part/.test(n.ph));
    if (hurry) n.wait = min(n.wait, .12 + .22 * q);
    if (act === 'glance') { n.ph = 'glance'; n.hot = false; return; }
    if (act === 'flee' && e.K.fear < .6) { n.dur = min(n.dur, 2.2 + 2 * q); n.ring = e.K.ring + 3 * q; }
    if (e.kind === 'blast' && act !== 'watch') n.dur *= cl(1.25 - .7 * d / max(1, e.K.run), .5, 1.25);
  }

  // ---- moving
  // a helper also steps off the kerb for somebody lying just beside it
  const free = (a, x, z) => (env.ok(x, z, a) || a.re?.ph === 'help' && a.re.e.who && hypot(x - a.re.e.who.x, z - a.re.e.who.z) < 3) && !env.solid(x, z, a);
  // the nearest walkable place, for somebody who comes to in the road
  function ashore(a) { for (let r = 1; r < 9; r += 1) for (let k = 0; k < 12; k++) { const x = a.x + sin(k * PI / 6) * r, z = a.z + cos(k * PI / 6) * r; if (free(a, x, z)) return [a.x + sin(k * PI / 6) * (r + .4), a.z + cos(k * PI / 6) * (r + .4)]; } return null; }
  function reach(a, dx, dz, far) { let L = 0; for (let s = .7; s <= far; s += s < 2 ? .7 : 1.1) { if (!(s < 2.2 ? free(a, a.x + dx * s, a.z + dz * s) : env.ok(a.x + dx * s, a.z + dz * s, a))) break; L = s; } return L; }
  // the open way closest to where fear points; the way they already run counts for more, so nobody wavers
  function heading(a, R, x, z) {
    const base = atan2(x, z), had = R.hx || R.hz ? atan2(R.hx, R.hz) : null; let best = -1, bx = 0, bz = 0;
    if (had != null && abs(wrap(had - base)) < 1.5 && reach(a, R.hx, R.hz, 4.2) > 3.5) return true;
    for (const o of FAN) {
      const w = base + (a.hs0 & 1 ? o : -o), dx = sin(w), dz = cos(w), L = reach(a, dx, dz, 5); if (L < .7) continue;
      const s = L * (.55 + .45 * cos(o)) + (had == null ? 0 : .8 * cos(w - had)); if (s > best) { best = s; bx = dx; bz = dz; } if (abs(o) < .8 && L > 4) break;
    }
    if (best < 0) return false; R.hx = bx; R.hz = bz; return true;
  }
  function go(a, R, x, z, v, dt, stop = 0) {
    R.v += cl(v - R.v, -9 * dt, 6.5 * dt); let fx = x, fz = z, scale = 1;
    const s = env.steer?.(a, x, z, max(.5, R.v), dt); if (s && s.fx * x + s.fz * z > .2) { fx = s.fx; fz = s.fz; scale = max(.45, s.scale); }
    let step = R.v * dt * scale; if (stop) step = min(step, stop); step *= env.turn(a, fx, fz, dt);
    if (step > 0 && !free(a, a.x + fx * max(step, .12), a.z + fz * max(step, .12))) { fx = x; fz = z; if (!free(a, a.x + fx * max(step, .12), a.z + fz * max(step, .12)) && free(a, a.x, a.z)) { R.blk += dt; R.probe = 0; R.v *= .8; return still(); } }
    a.x += fx * step; a.z += fz * step; R.gone += step; if (step > dt * .3) R.blk = max(0, R.blk - dt); else if (R.t > .8) R.blk += dt * .5;
    const n = R.tr.length; if (n < 80 && R.ph !== 'back' && hypot(a.x - R.tr[n - 2], a.z - R.tr[n - 1]) > 1.6) R.tr.push(a.x, a.z);
    OUT.mv = step > 0; OUT.lx = fx; OUT.lz = fz; OUT.lk = 0; a._pace = R.v; return OUT;
  }
  const toward = (a, R, x, z, v, dt) => { const dx = x - a.x, dz = z - a.z, d = hypot(dx, dz) || 1; return go(a, R, dx / d, dz / d, min(v, .5 + d * 2), dt, d); };
  const face = (a, x, z, k = 4) => still(x - a.x, z - a.z, k);
  function clear(a, x, z) { const dx = x - a.x, dz = z - a.z, d = hypot(dx, dz), n = Math.ceil(d / .7); for (let i = 1; i <= n; i++) if (!free(a, a.x + dx * i / n, a.z + dz * i / n)) return false; return true; }

  // a place on the ring round the event on this person's side of it that they can walk to, apart from the others
  function spot(a, R) {
    const e = place(R.e), base = atan2(a.x - e.x, a.z - e.z), d = hypot(a.x - e.x, a.z - e.z); if (d <= R.ring && d > R.ring * .6) return false;
    for (const o of FAN) {
      const w = base + o; let x = e.x + sin(w) * R.ring, z = e.z + cos(w) * R.ring; if (!env.ok(x, z, a) || all.some(b => b !== a && b.re && hypot((b.re.tx ?? b.x) - x, (b.re.tz ?? b.z) - z) < .85)) continue;
      if (clear(a, x, z)) { R.tx = x; R.tz = z; return true; }
    }
    // no way right up to it (it lies on the road): only as near as the pavement goes, and not for the sake of a step or two
    const L = reach(a, (e.x - a.x) / d, (e.z - a.z) / d, min(5, d - R.ring)); if (d <= R.ring || L < 1.5) return false;
    R.tx = a.x + (e.x - a.x) / d * (L - .5); R.tz = a.z + (e.z - a.z) / d * (L - .5); return true;
  }
  // beside the chest of somebody lying on their back
  function beside(a, w, R, role) {
    const s = sin(w.yaw), c = cos(w.yaw), x = w.x - s * .35, z = w.z - c * .35;
    // A companion can arrive after somebody else has knelt at the
    // chest. Leave the first helper room without crossing the patient.
    if (!R.flank) {
      const side = (a.x - x) * c - (a.z - z) * s >= 0 ? 1 : -1;
      const first = side > 0 ? 1 : 2;
      R.flank = side * .72;
      R.along = 0;
      if (role.sides & first) {
        const step = (a.x - x) * s + (a.z - z) * c >= 0 ? 1 : -1;
        for (const d of [step, -step]) {
          const bit = first * (d > 0 ? 4 : 16);
          if (role.sides & bit) continue;
          for (const offset of [.72, 1.32]) {
            const px = x + c * side * offset + s * d, pz = z - s * side * offset + c * d;
            if (env.ok(px, pz, a) && clear(a, px, pz)) {
              role.sides |= bit; R.along = d; R.flank = side * offset; break;
            }
          }
          if (R.along) break;
        }
        if (!R.along) return null;
      } else role.sides |= first;
    }
    return [x + c * R.flank + s * R.along, z - s * R.flank + c * R.along, x, z];
  }

  function calm(a, R) {
    if (R.phone) return phoning(R);
    set(R, 'calm'); R.v = 0; R.dur = 1.6 + 2.6 * one(a.hs0, R.e.id, 11); const age = a.npc?.age ?? 35;
    if (R.gone > 14 && age >= 13 && !a.strl && !R.kid && one(a.hs0, R.e.id, 12) < .45) { R.pose = 'puff'; R.dur += 1.4; }
    if (R.kid) { say(a, SOOTHE[a.hs0 & 1]); R.dur = max(R.dur, 3); }
  }
  // witness.js chose this person to report it: they stand where they are and stay on the telephone until they are told to stop
  function phoning(R) { set(R, 'watch'); R.v = 0; R.act2 = 'call'; R.told = 0; R.dur = 60; R.kid = null; }
  // The call and the conversation have separate lines, even when the
  // same person speaks twice. Start both turns with their own cue.
  function talkLine(R, mate, line, at) {
    set(R, 'talk'); R.mate = mate; R.line = line; R.at = at; R.told = 0; R.dur = mate ? 5.6 : 2.4;
  }
  // afterwards: a few words with whoever stands next to them
  function talk(a, R) {
    const role = roleOf(R.e), L = SAY[topic(R.e)]; if (!L || kid(a) || role.said > 3) return false;
    let b = null, bd = 4.2;
    for (const p of all) {
      const q = p.re;
      if (p === a || !q || q.e !== R.e || q.mate || q.stay || kid(p) || !/calm|watch/.test(q.ph) || q.pose === 'squat') continue;
      // A call starts half a second before the phone reaches the ear.
      if (q.phone || q.pose === 'call' || q.ph === 'watch' && (q.act2 || q.act) === 'call') continue;
      // Two walkers can still overlap after a rush. Leave half a metre
      // between them, and do not talk across different street levels.
      if (abs(p.y - a.y) >= 1.05) continue;
      const d = hypot(p.x - a.x, p.z - a.z); if (d >= .5 && d < bd) { bd = d; b = p; }
    }
    if (!b && one(a.hs0, R.e.id, 13) > .3) return false;
    const pair = L[(role.said++ + R.e.id) % L.length];
    talkLine(R, b, pair[0], .3);
    if (b) talkLine(b.re, a, pair[1], 2.7);
    return true;
  }
  // may they go back to where they were, or does it still burn there?
  function safe(x, z) { for (const e of street.live()) if (hypot(x - e.x, z - e.z) < e.K.ring * .6 && (e.kind === 'fire' || e.kind === 'danger' && clock() - e.last < 2 || e.kind === 'blast' && clock() - e.at < 14)) return false; return true; }

  // the nearest place of the own path they can walk straight to; where it leads them past the danger, they turn round
  function path(a, R) {
    const P = a.pts, n = P?.length >> 1; if (n < 2) return false; let bd = 1 / 0, bi = 1, bx = 0, bz = 0;
    for (let i = 1; i < n; i++) {
      const x = P[i * 2 - 2], z = P[i * 2 - 1], dx = P[i * 2] - x, dz = P[i * 2 + 1] - z, t = cl(((a.x - x) * dx + (a.z - z) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = hypot(x + dx * t - a.x, z + dz * t - a.z);
      if (d < bd) { bd = d; bi = i; bx = x + dx * t; bz = z + dz * t; }
    }
    if (bd > 9 || bd > .6 && !clear(a, bx, bz)) return false;
    const e = R.e, vx = P[bi * 2] - P[bi * 2 - 2], vz = P[bi * 2 + 1] - P[bi * 2 - 1];
    if (live(e) && e.kind !== 'danger' && e.kind !== 'chase' && R.act !== 'glance') { const s = vx * (e.x - bx) + vz * (e.z - bz); if (s * (a.d || 1) > 0 && hypot(e.x - bx, e.z - bz) < 45 && (R.act === 'flee' || R.act === 'duck')) a.d = s > 0 ? -1 : 1; }
    a.vi = (a.d || 1) > 0 ? bi : bi - 1; a._tv = -1; R.tx = bx; R.tz = bz; return true;
  }
  function home(a, R, dt) {
    const v = max(1.1, a.spd || 1.2);
    if (R.stay || R.t > 45) { if (R.t > 45 && !R.stay && !R.fix) env.join?.(a); finish(a); return null; }
    if (R.fix) {
      const d = hypot(R.x0 - a.x, R.z0 - a.z);
      if (d > .12) { if (!(R.probe > 0)) { R.probe = .5; R.straight = d < 1 || clear(a, R.x0, R.z0); } R.probe -= dt; if (R.straight) return toward(a, R, R.x0, R.z0, v, dt); return crumbs(a, R, v, dt); }
      // on the spot again, facing the way they did
      if (abs(wrap(R.yaw0 - a.yaw)) > .08 && R.t < 40) return still(sin(R.yaw0), cos(R.yaw0), 4); a.x = R.x0; a.z = R.z0; finish(a); return null;
    }
    if (!(R.probe > 0)) { R.probe = .6; R.straight = R.straight && R.blk < .5 || path(a, R); } R.probe -= dt;
    if (R.straight) { if (hypot(R.tx - a.x, R.tz - a.z) > .4) return toward(a, R, R.tx, R.tz, v, dt); finish(a); return null; }
    return crumbs(a, R, v, dt);
  }
  // back the way they came, one remembered point after the other
  function crumbs(a, R, v, dt) {
    const T = R.tr; while (T.length > 2 && hypot(T.at(-2) - a.x, T.at(-1) - a.z) < .5) T.length -= 2;
    const x = T.at(-2), z = T.at(-1);
    if (R.blk > 1.2 || T.length <= 2 && hypot(x - a.x, z - a.z) < .5) { if (R.fix) { if (hypot(R.x0 - a.x, R.z0 - a.z) < .5) { R.straight = true; return still(); } if (T.length > 2) { T.length -= 2; R.blk = 0; return still(); } if (R.blk > 6) { finish(a); return null; } return toward(a, R, R.x0, R.z0, v, dt); } env.join?.(a); finish(a); return null; }
    return toward(a, R, x, z, v, dt);
  }

  // A child, a friend or a partner does what the one they walk with does, at their side. tx, tz: their place in npc.js.
  function follow(a, g, dt, tx, tz) {
    const L = g.re; let R = a.re; if (!R || R.ph !== 'with') { if (R?.ph === 'help' || R && R.e.who === g) return undefined; R = start(a, L.e, 'with', { delay: 0, dur: 99, ring: 0, speed: 0 }, 0); R.ph = 'with'; R.fix = false; }
    a.reN = L.e.id; a.reU = now + 5; R.hot = L.hot; R.pose = L.pose === 'duck' ? 'duck' : null; const d = hypot(tx - a.x, tz - a.z), top = kid(a) ? 3.1 : (a.npc?.age ?? 35) >= 70 ? 2 : 4;
    if (R.stay) return still();
    if (kid(a) && !L.kid) L.kid = a; L.slow = min(L.slow, d > 1.6 ? top * .55 : top * .93);
    if (L.ph === 'fetch' && kid(a)) return face(a, g.x, g.z, 6);
    if (L.v > .3 || d > .9) { if (d > .12) return toward(a, R, tx, tz, min(top, L.v + max(0, d - .1) * 2.6 + .3), dt); if (L.v > .3) return still(sin(g.yaw), cos(g.yaw), 6); }
    return L.ph === 'calm' && kid(a) ? face(a, g.x, g.z) : face(a, L.e.x, L.e.z);
  }

  // One person, one frame. Returns null when npc.js should go on as always.
  // Keep the per-pedestrian idle check small. The event list changes in
  // place, including events posted by somebody else in this same frame.
  const events = street.list;
  function step(a, dt, g, tx, tz) {
    if (!a.re && !(events ? events.length : street.any)) return null;
    return respondToStreet(a, dt, g, tx, tz);
  }
  function respondToStreet(a, dt, g = null, tx = 0, tz = 0) {
    if (g && (g.ab || hypot(g.x - a.x, g.z - a.z) > 14)) g = null;
    if (g?.re && g.re.ph !== 'glance' && g.re.ph !== 'up') { const f = follow(a, g, dt, tx, tz); if (f !== undefined) return f; }
    else if (a.re?.ph === 'with') { finish(a); return null; }
    if (!(a.reT > now)) { a.reT = now + .18 + (a.hs0 & 7) * .012; if (!g || pick(a)?.who === g) notice(a); }
    const R = a.re; if (!R) return null;
    if (R.ph !== 'glance' && a.st?.h || hypot(a.x - R.px, a.z - R.pz) > 4) { finish(a); return null; }          // their bus is here, or npc.js gave them a new place out of sight
    R.px = a.x; R.pz = a.z; R.t += dt; const e = place(R.e), d = hypot(a.x - e.x, a.z - e.z);
    // thrown or dodged off the kerb: out of the traffic before anything else
    if (!R.stay && !R.fix && !a.sit && !a.st && !a._crossWalk && /flee|calm|talk|watch|up/.test(R.ph) && R.t > (R.ph === 'up' ? 1.2 : 0)) {
      if (!R.out && !(R.look2 > now)) { R.look2 = now + .5; if (!env.ok(a.x, a.z, a)) { R.out = ashore(a); if (R.out) R.outT = now + 9; else R.look2 = now + 4; } }
      if (R.out) { if (hypot(R.out[0] - a.x, R.out[1] - a.z) < .3 || R.blk > 1.5 || now > R.outT) { R.look2 = R.blk > 1.5 ? now + 6 : now + .5; R.out = null; R.blk = 0; } else { R.pose = null; if (R.ph !== 'flee') R.t -= dt; return toward(a, R, R.out[0], R.out[1], R.ph === 'flee' ? 3 : R.ph === 'up' ? 1.2 : 1.8, dt); } }
    }
    switch (R.ph) {
      case 'glance': if (R.t > R.wait + R.dur) finish(a); return null;
      case 'startle': {
        if (a.sit && (a.st?.trail || a.st && R.up) && /flee|duck|help|part/.test(R.act)) { R.hot = false; if (a.wt > .6) a.wt = .6; return null; }          // the bench lets go of them first (stepBench)
        if (a.st?.trail && !a.sit && a.wt > 0) return null; if (a.st && !R.stay) { env.free(a); a.st = 0; } R.hot = true;
        R.v = max(0, R.v - 7 * dt); if (R.t < R.wait) { if (R.v > .2 && !R.stay) return go(a, R, sin(a.yaw), cos(a.yaw), 0, dt); return R.t > R.wait * .4 && !a.sit ? face(a, e.x, e.z, R.act === 'flee' ? 1.5 : 5) : still(); }
        if (R.act === 'duck') { set(R, 'duck'); R.pose = 'duck'; R.len = min(2.6, R.dur); R.dur = 4 + 5 * one(a.hs0, e.id, 3); return still(); }
        if (R.act === 'flee') { set(R, R.kid && hypot(R.kid.x - a.x, R.kid.z - a.z) > 1.4 ? 'fetch' : 'flee'); if (R.kid) say(a, HOLD[a.hs0 & 1], 1.8); else if (a._escort && a.hs0 & 1) say(a, TOGETHER[a.hs0 >> 1 & 1], 1.6); return still(); }
        if (R.act === 'help' || R.act === 'part') { set(R, R.act); return still(); }
        set(R, !R.stay && !a.sit && e.kind !== 'pursuit' && spot(a, R) ? 'go' : 'watch'); return still();
      }
      case 'cower': R.hot = true; R.v = 0; if (R.t < R.dur || foe?.on() && foe.quiet() < 3 && R.t < 20) return a.sit ? still() : face(a, e.x, e.z, 3); a.act = undefined; finish(a); return null;
      case 'duck': R.pose = 'duck'; R.v = 0; if (R.t < R.len) return still();
        if (R.stay) { set(R, 'watch'); R.dur = 6; return still(); } set(R, R.kid && hypot(R.kid.x - a.x, R.kid.z - a.z) > 1.4 ? 'fetch' : 'flee'); if (R.kid) say(a, HOLD[a.hs0 & 1], 1.8); return still();
      case 'fetch': { const k = R.kid; if (R.t > 4 || hypot(k.x - a.x, k.z - a.z) < 1) { set(R, 'flee'); return still(); } return toward(a, R, k.x, k.z, 3.6, dt); }
      case 'flee': {
        const v = hypot(e.vx, e.vz), old = clock() - e.last, danger = e.kind === 'danger', past = danger && (old > 1 || v > 1 && ((a.x - e.x) * e.vx + (a.z - e.z) * e.vz < 0 && d > 5 || abs((a.x - e.x) * e.vz - (a.z - e.z) * e.vx) / v > 5.5));
        if (danger ? past && R.t > .7 : R.t > R.dur || d > R.ring) { calm(a, R); return still(); }
        if ((R.probe -= dt) <= 0) { R.probe = .22; away(e, a.x, a.z, dir); if (!heading(a, R, dir.x, dir.z)) { R.v = 0; R.pose = 'duck'; if (R.t > 2.5) calm(a, R); return face(a, a.x + dir.x, a.z + dir.z); } R.pose = null; }
        if (R.blk > .9) { R.hx = R.hz = 0; R.blk = 0; R.probe = 0; if (R.t > 3) { calm(a, R); return still(); } }
        const top = min(R.speed * (a.strl ? .72 : a.trl ? .85 : 1), R.slow); R.slow = 9; return go(a, R, R.hx, R.hz, top, dt);
      }
      case 'calm': {
        if (R.t < R.dur) return R.pose ? still() : R.kid && R.t > 1.2 ? face(a, R.kid.x, R.kid.z) : face(a, e.x, e.z);
        R.pose = null;
        if (!R.looked && (e.kind === 'blast' || e.kind === 'fire') && !R.kid && one(a.hs0, e.id, 14) < .4) {
          R.looked = 1;
          const role = roleOf(e), q = one(a.hs0, e.id, 15);
          set(R, 'watch'); R.dur = 6 + 8 * q;
          R.act2 = kid(a) || R.stay || handsFull(a) ? 'watch' : !role.call ? 'call' : q < .5 && role.film < 3 ? 'film' : 'watch';
          if (R.act2 in role) role[R.act2]++;
          return still();
        }
        if (!R.said && (R.said = 1, talk(a, R))) return still(); if (R.fix && !safe(R.x0, R.z0) && R.t < 60) return face(a, e.x, e.z); set(R, 'back'); return still();
      }
      case 'go': { const r = hypot(R.tx - a.x, R.tz - a.z); if (r < .15 || R.blk > .8 || R.t > 14) { R.v = 0; set(R, 'watch'); return still(); } return toward(a, R, R.tx, R.tz, R.speed, dt); }
      case 'watch': {
        // The helper may have noticed late, or nobody went over. Let the
        // first free witness who comes to rest make the missing call.
        if (R.t > .5 && R.t <= dt + .5 && R.act === 'watch' && !R.act2 && e.kind === 'hit' &&
            e.who?.kdT > 1 && !e.who.ab && !e.who.fell?.bed && e.who.fell?.state !== 'treating' &&
            d < 30 && !R.stay && !a.sit && !a._escort && !handsFull(a)) {
          const role = roleOf(e), age = a.npc?.age ?? 35;
          if (!role.call && age >= 15 && age < 72) {
            R.act2 = 'call'; role.call++; R.dur = max(R.dur, 9);
          }
        }
        const what = R.act2 || R.act; R.pose = R.t > .5 && !a.sit && /film|call/.test(what) ? what : null; R.hot = what === 'call' && R.t < 6; R.v = 0;
        if (what === 'call' && !R.told && R.t > 1.6) { R.told = 1; if (R.phone) { a.gm = 0; say(a, R.phone, 4.5); } else if (CALL[topic(e)]) say(a, CALL[topic(e)], 3.2); }
        // they make room when it comes closer
        if (!a.sit && !R.stay && !R.phone && e.kind !== 'hit' && e.kind !== 'crash' && d < e.K.ring * .28 && live(e)) { away(e, a.x, a.z, dir); if ((R.probe -= dt) > 0 || (R.probe = .3, heading(a, R, dir.x, dir.z))) return go(a, R, R.hx, R.hz, 1.8, dt); }
        const over = e.kind === 'hit' && e.who && !(e.who.kdT > 0) && R.t > 3;
        if (R.phone && R.t < R.dur) return face(a, e.x, e.z);
        if (R.t > R.dur || over && R.t > 4 + (a.hs0 & 3) || !live(e) && R.t > 2) { if (a.sit) { finish(a); return null; } if (!R.said && (R.said = 1, talk(a, R))) return still(); set(R, 'back'); return still(); }
        return a.sit ? null : face(a, e.x, e.z);
      }
      case 'fight': {          // fists up, follows, strikes when near enough and leaves off when it hurts or the other one is gone
        const F = R.foe, dx = F.x - a.x, dz = F.z - a.z, L = hypot(dx, dz) || 1, end = !F.on() || L > 16 || R.t > 45 || F.hp(a) < R.limit || F.quiet() > 9;
        if (end) { a.act = undefined; if (F.on() && F.hp(a) < R.limit) { say(a, ENOUGH[a.hs0 & 1], 2.4); R.ring = 26; R.dur = 6; set(R, 'flee'); } else calm(a, R); return still(); }
        // somebody stands between them: they hold back, and leave off when the other one does too
        const held = now - (R.held ?? -9) < .4; R.cool = held && F.quiet() > 1.5 ? (R.cool || 0) + dt : 0;
        if (R.cool > 2.6) { a.act = undefined; say(a, ENOUGH[a.hs0 & 1], 2.4); R.ring = 14; R.dur = 5; R.speed = 1.7; set(R, 'flee'); return still(); }
        a.wt = 0; R.hot = true; if (R.stun > 0) { R.stun -= dt; R.v = 0; R.beat = max(R.beat, .35); return face(a, F.x, F.z, 8); }
        if (R.blow != null) {
          R.v = 0; R.blow += dt; if (!R.hit && R.blow > R.land) { R.hit = true; if (L < REACH.fist) F.hit(7 + 3 * one(a.hs0, R.n, 31), dx / L, dz / L, a); } if (R.blow > R.len) { R.blow = null; a.act = GUARD; }
          return face(a, F.x, F.z, 10);
        }
        R.beat -= dt; if (L > 1) return toward(a, R, F.x - dx / L, F.z - dz / L, L > 3 ? 4 : 1.9, dt);
        R.v = 0; if (R.beat <= 0 && !(held && F.quiet() > .8)) { const side = (R.n = (R.n || 0) + 1) % 2 ? 'L' : 'R'; a.act = { name: side === 'L' ? 'jab' : 'cross', two: true, side, fight: true }; R.blow = 0; R.hit = false; R.land = side === 'L' ? .16 : .22; R.len = .55; R.beat = .7 + .9 * one(a.hs0, R.n, 32); }
        return face(a, F.x, F.z, 10);
      }
      case 'part': {          // comes up to the two, palms out, and talks to them until it is over
        const { F, M, on, over } = fightOf(e, foe, () => fighter(a) || env.rival?.() || null, dt) || { F: e, on: false }, L = hypot(F.x - a.x, F.z - a.z);
        if (!on || L > 22 || R.t > 40 || over) { R.pose = null; a.gm = 0; if (R.there && on && L < 6 && lastWord(e)) say(a, nextLine(e, PARTED), 2.6); calm(a, R); return still(); }
        // beside the middle of the two, on the side they come from. With only the player there: before them
        let p = placeOf(e, a, a.x, a.z, F, M); if (!free(a, p.x, p.z)) p = placeOf(e, a, a.x, a.z, F, M, true); const { x, z, cx, cz } = p;
        const far = hypot(x - a.x, z - a.z), near = hypot(cx - a.x, cz - a.z) < 2.6; if (near) R.there = (R.there || 0) + dt; keep(e, a, M, near);
        const mine = turn(e, a, dt); if (mine && !(R.word > now) && L < 12) { R.word = now + 3.4; say(a, nextLine(e, PART), 2.6); }
        if (far > (near ? .5 : .2) && R.blk < 1.2) { R.pose = null; return toward(a, R, x, z, far > 3 ? R.speed : 1.8, dt); }
        R.v = 0; R.blk = max(0, R.blk - dt * .3); R.pose = 'part'; return face(a, cx, cz, 7);
      }
      case 'help': {
        const w = e.who, role = roleOf(e); if (!w) { R.act = 'watch'; set(R, spot(a, R) ? 'go' : 'watch'); return still(); }
        // somebody who cannot get up waits for the ambulance (life/casualties.js): the helper stays with them until the crew takes over, then makes room
        if (w.ab || R.down > 90) { R.pose = null; set(R, 'back'); return still(); }
        if (w.fell && (w.fell.bed || w.fell.state === 'treating')) { R.pose = null; R.act = 'watch'; R.t = 0; R.dur = 14; R.ring = e.K.ring; set(R, spot(a, R) ? 'go' : 'watch'); return still(); }
        if (w.kdT > 0) {
          const target = beside(a, w, R, role);
          if (!target) { R.act = 'watch'; set(R, 'watch'); return still(); }
          const [x, z, cx, cz] = target, r = hypot(x - a.x, z - a.z);
          // the one on the ground waits for a helper who is nearly there, and does not jump up while they are being looked after
          if (!w.kdA && role.hold < 13 && (R.down || 0) < 4.5) { role.hold += dt; w.kdT = max(w.kdT, 1.4); }
          if (w.kdA || r > (R.down ? .56 : .22)) {
            // Wait for a landing. A second impact can move a patient
            // who already had someone beside them.
            R.down = 0; R.pose = null;
            if (w.kdA && r < .8) { R.v = 0; return face(a, cx, cz); }
            if (R.blk > 1.5 || r < 2.5 && !free(a, x, z)) { R.act = 'watch'; set(R, 'watch'); return still(); }
            return toward(a, R, x, z, R.speed, dt);
          }
          R.v = 0; R.down = (R.down || 0) + dt; R.pose = 'squat'; if (!R.told && R.down > .8) { R.told = 1; say(a, ASK[a.hs0 & 1], 3.2); } return face(a, cx, cz, 5);
        }
        R.pose = null;
        if ((R.up = (R.up || 0) + dt) < 4.2) {
          // Make room without turning our back. At zero separation
          // take the first small step directly behind the helper.
          const dx = w.x - a.x, dz = w.z - a.z, k = hypot(dx, dz), gap = .9 - k;
          const out = k > .001 ? face(a, w.x, w.z) : still();
          if (gap > .001 && dt > 0) {
            const step = min(gap, dt * min(.7, R.v + 3.5 * dt, Math.sqrt(5 * gap)));
            const x = a.x - step * (k > .001 ? dx / k : sin(a.yaw));
            const z = a.z - step * (k > .001 ? dz / k : cos(a.yaw));
            if (env.ok(x, z, a) && !env.solid(x, z, a)) {
              a.x = x; a.z = z; R.v = step / dt; out.mv = true;
              return out;
            }
          }
          R.v = 0;
          return out;
        }
        set(R, 'back'); return still();
      }
      case 'up': { const h = R.friend; if (!R.told && R.t > 1.1) { R.told = 1; say(a, UP[a.hs0 & 1], 3); } if (R.t < R.dur) return h ? face(a, h.x, h.z) : still(); set(R, 'back'); return still(); }
      case 'talk': { const m = R.mate; if (!R.told && R.t > R.at) { R.told = 1; say(a, R.line, 2.5); } if (R.t < R.dur && (!m || m.re?.mate === a)) return m ? face(a, m.x, m.z) : face(a, e.x, e.z); R.mate = null; if (R.fix && !safe(R.x0, R.z0)) { set(R, 'calm'); R.dur = 3; return still(); } set(R, 'back'); return still(); }
      case 'back': R.hot = false; R.look = false; return home(a, R, dt);
    }
    return null;
  }

  // who fights the player here, besides a
  function fighter(a) { const b = foe && all.find(b => b !== a && b.re?.ph === 'fight' && hypot(b.x - foe.x, b.z - foe.z) < 5); return b ? { x: b.x, z: b.z, hold() { if (b.re) b.re.held = now; } } : null; }
  function hitBack(a, foe) {
    const R0 = a.re; if (R0?.ph === 'fight') { R0.stun = .38; if (R0.blow != null && !R0.hit) { R0.blow = null; a.act = GUARD; } return; }
    if (R0?.punched && /flee|startle|cower/.test(R0.ph)) return;
    const e = street.post('shock', foe.x, foe.z, { y: a.y ?? 0, who: 'fist-fight' }), age = a.npc?.age ?? 35, up = !tied(a) && !a.strl && !a._escort && brave(a.hs0, age, a.b5), q = one(a.hs0, e.id, 22);
    const R = start(a, e, up ? 'fight' : 'flee', { delay: .3, dur: 6 + 4 * q, ring: 30, speed: age >= 70 ? 1.9 : 3.8 }, 0); R.punched = true;
    // from a bench they get up and run. Behind a stall, at a table or on a set they cannot: arms over the head until it is over
    if (R.stay && a.sit && a.st && !(a.stall || a._cp || a.st.tableYaw != null || a.spoon || a.cup || a.rehearsal || a.ch?.sky)) { R.stay = false; R.up = true; R.act = 'flee'; }
    else if (R.stay) { set(R, 'cower'); R.dur = 4; a.act = COVER; } a.reM = a.reN; a.reN = e.id; a.reU = now + 20; a.gm = 0;
    say(a, (up ? BACK : RUN)[(a.hs0 >> 2) % 4], 2.4); if (up && R.act === 'fight') { set(R, 'fight'); R.foe = foe; R.limit = q < .5 ? 34 : 0; R.stun = .45; R.beat = .4; a.act = GUARD; }
  }
  return {
    step, finish, fighter: () => fighter(null),
    // once a frame before anybody steps
    frame(list, simT) { all = list; now = simT; if (count) { count = 0; for (const a of list) if (a.re) count++; } if (!street.any && !count && roles.size) roles.clear(); },
    get busy() { return count > 0; },
    // For life/callers.js. busyness: metres added to the distance when the caller is chosen; who already has the telephone at the ear comes first
    canCall: a => !a.re || !/with|help|up|talk|fetch|fight|part|cower/.test(a.re.ph) && a.re.act !== 'part' && !a.re.punched && !a.re.phone && !a.re.stay && !a.re.kid,
    busyness(a) {
      // Let a willing helper reach the patient when another witness
      // can report it. Keep the sole witness eligible even with bags.
      const R = a.re;
      if (handsFull(a) || R?.ph === 'startle' && R.act === 'help') return 25;
      return !R ? 0 : R.pose === 'call' ? -20 : /startle|flee|duck/.test(R.ph) && /flee|duck/.test(R.act) ? 25 : R.ph === 'watch' ? -6 : 0;
    },
    phone(a, p, line, otherDeck) {
      let R = a.re; const runs = R && /startle|flee|duck/.test(R.ph) && /flee|duck/.test(R.act);
      if (!runs) {
        const here = e => !otherDeck?.(e.y) && hypot(e.x - p.x, e.z - p.z) < 8;
        const e = R && here(R.e) ? R.e : street.live().find(q => !q.K.brief && here(q)) || { id: 0, kind: 'crash', x: p.x, y: p.y ?? 0, z: p.z, vx: 0, vz: 0, who: null, power: 1, at: clock(), last: Infinity, K: KINDS.crash };
        const beside = /fire|blast/.test(e.kind) && hypot(e.x - a.x, e.z - a.z) < e.K.run + 1; // first out of the heat
        R = start(a, e, beside ? 'flee' : 'call', { delay: .3, dur: 4, ring: e.K.ring, speed: 3.2 }, 0); if (e.id) { a.reN = e.id; a.reU = now + 60; roleOf(e).call++; } if (!beside) phoning(R);
      }
      R.phone = line;
      return { on: () => a.re === R && !!R.phone, ready: () => a.re === R && R.ph === 'watch' && R.pose === 'call' && R.t > .9, stop() { if (a.re !== R) return; R.phone = ''; if (R.ph === 'watch') { R.act2 = 'watch'; R.dur = R.t + 2 + (a.hs0 & 3); } } };
    },
    // The player's fist has landed (npc.js strike). foe: { x, z, on() still there to fight, hp(a), quiet() seconds since the last blow, hit(harm, nx, nz) }
    struck(a, by) {
      foe = by; hitBack(a, by);
    },
    /** a fight with somebody who is no citizen of the street (a driver, an officer) also has the player in it (npc.js) */
    set foe(f) { foe = f; },
    // Keep away from the player who once hurt them (dread.js). run: as fast as they can, else at a brisk walk. false: they are busy or tied to their place
    avoid(a, from, { run = false, line = '' } = {}) {
      if (a.re && a.re.ph !== 'glance' || tied(a) || fixed(a) || a.sit || a.st || a.strl || a._crossWalk || a.npc?.guardianUuid) return false;
      const id = --dreads, e = { id, kind: 'dread', get x() { return from.x; }, get z() { return from.z; }, y: a.y ?? 0, vx: 0, vz: 0, who: null, power: 1, at: clock(), last: Infinity, K: DREAD }, old = (a.npc?.age ?? 35) >= 70;
      const R = start(a, e, 'flee', { delay: .2 + .4 * one(a.hs0, id, 1), dur: 5 + 3 * one(a.hs0, id, 2), ring: run ? 24 : 16, speed: run ? 3.5 : old ? 1.5 : 1.9 }, hypot(from.x - a.x, from.z - a.z)); R.said = 1; a.gm = 0; if (line) say(a, line, 2.6); return true;
    },
    // run over: whatever they were doing ends, and once they are up again they need a moment
    fallen(a) {
      const e = street.live().find(q => q.kind === 'hit' && q.who === a); if (a.re?.ph === 'up' || !e) return;
      const R = start(a, e, 'up', { delay: 0, dur: 3.6 + (a.hs0 & 3) * .5, ring: 0, speed: 0 }, 0); set(R, 'up'); a.reN = e.id; a.reU = now + 12; R.look = false; R.v = 0;
      let bd = 3; for (const p of all) if (p.re?.ph === 'help' && p.re.e === e) { const d = hypot(p.x - a.x, p.z - a.z); if (d < bd) { bd = d; R.friend = p; } }
    },
    // where the head turns: the event, or the one they talk with. null: npc.js decides
    gaze(a) {
      const R = a.re; if (!R || !R.look && !R.mate) return null; if (R.mate) return R.mate; if (R.ph === 'glance' && R.t < R.wait || R.pose === 'duck' || R.pose === 'puff') return null;
      return R.ph === 'flee' || R.ph === 'with' && a.gaitMode > 0 ? ((now * .4 + (a.hs0 & 15) / 16) % 1 < .3 ? R.e : null) : R.e;          // on the run only a look back now and then
    },
  };
}
