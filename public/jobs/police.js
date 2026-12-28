// 경찰관 근무(번들 밖, jobs/duty.js가 부른다): 달아나는 차를 쫓아 세우고, 날치기를 뒤쫓고, 다툼을 말린다.
// 붙잡아 제압하고 수갑을 채워 순찰차에 태울 때까지가 한 건이다. 길거리 순찰차(traffic-ext/dispatch.js)도 같은 신고에 함께 온다.
// 쫓는 차는 길거리 교통의 차 한 대다: 사이렌 켠 차처럼 신호와 밀린 줄을 지나가되(ag.sr) 다른 차는 비켜 주지 않는다(ag.em.flee, src/traffic/index.js).
// 신고의 갈래와 비율, 달아날 확률, 힘, 압박이 쌓이는 빠르기는 놀이를 위한 추정이다. 경찰봉, 권총, 테이저건은 쓰지 않는다.
// 함께하기에서 신고의 자리와 갈래는 같지만, 달아나는 차와 사람은 저마다의 화면에서 따로 움직인다(교통은 서버가 나누지 않는다).
import { createCrew } from '../traffic-ext/emergency-crew.js';
import { citizenWear, officerWear, policeWear } from '../npc/citizen-double.js';
import { openCar, readyDoors } from '../traffic-ext/car-door.js';
import { panel } from '../traffic-ext/subdue.js';
import { card } from '../life/carried.js';
import { hold } from './hold.js';
import { RIGHTS, spoken } from '../life/rights.js';
import { choose } from './roles.js';
import { worth, SEC } from './pay.js';

const { sin, cos, atan2, hypot, min, max, abs, PI, ceil } = Math;
const G = () => globalThis.__game;
export const RULE = {
  kinds: [['hitrun', 30], ['drunk', 15], ['snatch', 30], ['quarrel', 25]], // 신고의 갈래
  near: 18, mid: 38, fast: .075, slow: .03, ease: .02,                     // 뒤에 붙은 거리(m)와 초마다 쌓이거나 풀리는 압박
  bump: .05, box: .4, mate: .03,                                            // 들이받은 속도 1 m/s마다, 앞을 막아 세웠을 때, 순찰차가 함께 쫓을 때
  lost: 420, gone: 130,                                                     // 차와 사람을 놓치는 거리(m)
  jam: 5,                                                                   // 밀린 줄에 이만큼(초) 갇히면 차를 버린다
  bolts: { hitrun: .65, drunk: .2, snatch: .85, quarrel: 1 },               // 잡히기 전에 뛰어 달아날 확률
  run: [4.8, 2.7, .09],                                                     // 달아나는 빠르기: 처음, 지친 뒤(m/s), 1초마다 줄어드는 몫. 플레이어는 5 m/s
  reach: 2.1, start: .42, press: .085, pull: .3, helper: .13, again: .08,   // 제압: 손 닿는 거리, 처음 우세, 한 번 누를 때, 1초에 밀리는 몫, 동료 한 사람이 덜어 주는 몫, 놓칠 때마다 상대가 지치는 몫
};
const NAMES = {
  hitrun: ['뺑소니 차량 도주 중', '사람을 치고 달아난 차를 세우세요'], drunk: ['음주 운전 의심 차량', '비틀거리며 달리는 차를 세우세요'],
  snatch: ['날치기 신고', '가방을 채어 달아난 사람이 근처에 있습니다'], quarrel: ['길거리 다툼 신고', '두 사람이 크게 다투고 있습니다'],
};
/** 압박: 1초에 얼마나 쌓이나. d 쫓는 차와의 거리, v 달아나는 차의 속도, siren, mate 함께 쫓는 순찰차 */
export const pressure = (d, v, siren, mate) => (d < RULE.near ? RULE.fast : d < RULE.mid ? RULE.slow : -RULE.ease) * (d < RULE.mid && !siren ? .5 : 1) + (d < 12 && v < 1 ? RULE.box : 0) + (mate ? RULE.mate : 0);
export const pace = t => max(RULE.run[1], RULE.run[0] - RULE.run[2] * t);
// 다툼 말리기: [경찰의 말, 가라앉는 정도]. 앞이 가장 나은 말이고, 보일 때는 신고마다 순서를 섞는다
export const TALK = [
  [['두 분 잠깐 떨어져서, 한 분씩 말씀해 주세요', 1], ['시끄럽다고 신고가 들어왔으니 그만하세요', 0], ['누가 먼저 시작했는지부터 따집시다', -1]],
  [['서로 사과하시면 여기서 마무리하겠습니다', 1], ['계속하시면 두 분 다 지구대로 가셔야 합니다', 0], ['저는 이쪽 분 말씀이 맞는 것 같네요', -1]],
];
const ORDINARY = new Set(['sedan', 'hatch', 'sedan_l', 'suv', 'suv_mid', 'kcar_box', 'ev']);

export function create(c, D) {
  const { THREE, scene, st, dispatch, agents } = c, crew = createCrew(c); const tails = [], leavers = []; /* 마무리를 이어 가는 동료, 제 갈 길을 가는 사람 */ let J = null, clock = 0, serial = 0, words = [], said = 0; /* 체포하며 알리는 말(life/rights.js) */
  const me = D.me, dist = (x, z) => { const p = me(); return hypot(p.x - x, p.z - z); };
  const title = k => NAMES[k][0], wall = m => crew.env.test(m.y, .3, crew.env.cars(m.x, m.z, 30));

  // ---- 신고 고르기 ----
  function suspectCar(x, z) {
    let best = null, bd = Infinity; const p = me();
    for (const a of agents) {
      if (!ORDINARY.has(a.kind) || !a.active || !a.edge || a.off || a.em || a.home || a.sr || a.skid || a.condition === 0 || a.hl || a.vacant || a.towed || a === G()?.traffic?.riding?.agent) continue;
      const m = a.motion, near = hypot(m[4] - p.x, m[6] - p.z); if (near < 70 || near > 380 || m[1] < 2) continue;
      const d = hypot(m[4] - x, m[6] - z); if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  /** 길가의 빈자리. 없으면 null */
  function kerb(x, z, off = 1.7) {
    const r = G()?.streamer?.nearestRoad?.(x, z, 220); if (!r) return null; const nx = -r.dz, nz = r.dx, w = (r.w || 8) / 2 + off, y0 = c.ground(r.x, r.z), free = crew.env.test(y0, .45, []);
    for (const k of [0, 6, -6, 14, -14, 25, -25]) for (const s of [1, -1]) { const a = r.x + r.dx * k + nx * w * s, b = r.z + r.dz * k + nz * w * s; if (!free(a, b)) return { x: a, z: b, y: c.surf(a, b, y0 + 1), dx: r.dx, dz: r.dz }; }
    return null;
  }
  function offer(k) {
    let kind = choose(RULE.kinds, k.roll()); const far = dist(k.x, k.z);
    if (kind === 'hitrun' || kind === 'drunk') { const near = st.mode === 'drive' || mine() && dist(st.car.pos.x, st.car.pos.z) < 60, ag = near && suspectCar(k.x, k.z); /* 걸어서는 차를 쫓을 수 없다 */ if (ag) return { kind, ag, spawn: ag.spawnN, title: title(kind), line: NAMES[kind][1], x: ag.motion[4], z: ag.motion[6] }; kind = 'snatch'; }
    if (far > 650) return null;
    const at = kerb(k.x, k.z); return at && { kind, at, title: title(kind), line: NAMES[kind][1], x: at.x, z: at.z };
  }

  // ---- 이야기 도구: yield마다 한 프레임 ----
  const wait = function* (j, s) { for (let t = 0; t < s; t += j.dt) yield; };
  const until = function* (j, f, s = 1e9) { for (let t = 0; t < s; t += j.dt) { if (f()) return true; yield; } return false; };
  const add = (j, o) => { const m = crew.add(o); j.all.push(m); return m; };
  const show = (j, line, x, z, acts = []) => D.show({ name: title(j.kind), line, x, z, acts: [...acts, ['drop', '포기', () => { quit(); D.lost('다른 순찰차에 넘겼습니다'); }]] });
  let asked = '';
  const ask = (key, o) => { if (asked === key) return; asked = key; o ? card.show(o) : card.hide(); };
  const aim = (j, x, z) => { j.x = x; j.z = z; D.move(x, z); };

  // 내 순찰차로 쫓기 시작하면 사이렌이 저절로 켜진다: 휴대폰에는 L 키가 없다. 한 건에 한 번뿐이라 끄면 꺼진 채로 둔다
  const wail = j => { const F = G()?.fleet; if (j.wail || st.mode !== 'drive' || F?.currentId !== 'police_ev') return; j.wail = true; F.siren?.(true); };

  // ---- 함께 오는 순찰차 ----
  function backup(j) {
    if (j.run || j.cops.length || j.sent > 3 || clock < (j.next || 0)) return; j.next = clock + 7;
    const run = dispatch.call({ kind: 'police', x: j.x, z: j.z, y: c.ground(j.x, j.z), along: 7, min: 5, reach: 140, early: true, onStop: r => land(j, r), onEnd: r => { if (j.run === r) { j.run = null; for (const m of j.cops) m.remove(); j.cops.length = 0; } } });
    if (run) { j.run = run; j.sent++; } else j.sent += .25;
  }
  function land(j, r) {
    if (j.end) return void r.release({ siren: false });
    const [x, z] = r.place(0, 0); if (j.driving && hypot(x - j.x, z - j.z) > 60) { j.hop = clock + .5; return; } // 달아나는 차는 이미 저만치 갔다: 다시 쫓는다
    if (j.cops.length) return;
    const m = r.ag.motion; for (const s of [1, -1]) { const [a, b] = r.place(s * 1.5, .3); j.cops.push(crew.add({ id: `police-foot-${r.ag.slot}${s > 0 ? 'l' : 'r'}`, dress: officerWear, x: a, z: b, y: m[5], yaw: m[9] })); }
    globalThis.__koopSfx?.cue?.('door_open', .35, x, z);
  }
  function chasing(j) { // 순찰차가 쫓는 자리를 새로 잡는다
    const r = j.run; if (!r) return backup(j);
    if (r.state === 'there' && j.driving && clock > (j.hop || 0) && !j.cops.length) { j.hop = clock + 5; r.goTo({ x: j.x, z: j.z }, { along: 7, min: 5, reach: 140, siren: true, onStop: q => land(j, q), onFail: () => {} }); }
    else if (r.state === 'drive' && clock > (j.aimed || 0)) { j.aimed = clock + 4; r.aim(j.x, j.z); }
  }
  function release(j) { const r = j.run; j.run = null; for (const m of j.cops) m.remove(); j.cops.length = 0; r?.release({ siren: false }); }

  // ---- 달아나는 차 ----
  const car = j => j.ag?.active && j.ag.spawnN === j.spawn && j.ag.respawn !== 3;
  function* chase(j) {
    const { ag } = j; if (!car(j)) return D.lost('용의 차량을 놓쳤습니다');
    readyDoors(); j.driving = true; j.press = 0; j.tok = ag.em = { flee: true }; ag.sr = true; ag.quiet = true; ag.hl = null; globalThis.__koopAfterCrash?.held?.add(ag);
    if (ag.motion[2] > 0) ag.motion[2] = .01; let far = 0, jam = 0, told = '';
    while (j.press < 1) {
      if (!car(j) || ag.em !== j.tok) return D.lost('용의 차량을 놓쳤습니다');
      const m = ag.motion, d = dist(m[4], m[6]); aim(j, m[4], m[6]); chasing(j); wail(j); ag.sr = true;
      far = d > RULE.lost ? far + j.dt : 0; if (far > 6) return D.lost('용의 차량을 놓쳤습니다');
      if (ag.condition === 0) break;
      jam = m[1] < .5 && d < 70 ? jam + j.dt : 0; if (jam > RULE.jam) { j.fled = true; break; } // 막힌 길: 차를 버리고 뛴다
      const r = j.run, mate = r && !r.away && r.state !== 'end' && hypot(r.ag.motion[4] - m[4], r.ag.motion[6] - m[6]) < 30;
      j.press = max(0, min(1, j.press + pressure(d, m[1], !!G()?.fleet?.sirenOn && st.mode === 'drive', mate) * j.dt));
      const line = d > RULE.mid ? '따라붙어 차를 세우세요' : !G()?.fleet?.sirenOn && st.mode === 'drive' ? D.keys('사이렌(L)을 켜고 뒤에 바짝 붙으세요', '사이렌을 켜고 뒤에 바짝 붙으세요') : '바짝 붙거나 앞을 막으세요', p = ceil(j.press * 10) * 10, s = `${line} (${p}%)`;
      if (s !== told) { told = s; show(j, s, m[4], m[6]); }
      yield;
    }
    // 세운다: 길가가 아니어도 그 자리에 선다
    j.tok.state = 'there'; ag.sr = false; ag.sig = 3; ag.hz = j; j.driving = false; D.say(j.fled ? '운전자가 차를 버리고 뛰어 달아납니다' : '차를 세웠습니다. 내려서 붙잡으세요');
    show(j, '차에서 내려 운전자를 붙잡으세요', j.x, j.z); yield* until(j, () => !car(j) || ag.motion[1] < .1 && !ag.skid, 12); if (!car(j)) return D.lost('용의 차량을 놓쳤습니다');
    const m = ag.motion; m[1] = 0; m[2] = 1e6; aim(j, m[4], m[6]);
    const s = (ag.wid || 1.85) / 2 + .55, x = m[4] + m[7] * .15 + m[8] * s, z = m[6] + m[8] * .15 - m[7] * s, id = `driver-${ag.model}-${ag.slot}-${ag.edge?.id}`;
    const who = add(j, { id, dress: citizenWear(id), x, z, y: m[5], yaw: m[9] + PI / 2, color: 0x4a5568 }); who.o.visible = false; yield* until(j, () => who.ready, 10);
    if (ag.im?.rIM?.geometry?.attributes?.aSig && !ag.im.riderSlots) try { j.door = openCar(THREE, scene, ag, c.veil); } catch (e) { console.warn('[police]', e); }
    ag.vacant = j; globalThis.__koopSfx?.cue?.('door_open', .35, x, z); for (let t = 0; t < .5; t += j.dt) { j.door?.swing(t / .5); yield; } j.door?.swing(1); who.o.visible = true;
    yield* arrest(j, who);
  }

  // ---- 발로 쫓기, 제압, 수갑 ----
  function dodge(j, m) { // 쫓는 사람들에게서 멀고 앞이 트인 쪽
    const shut = wall(m), foes = [me(), ...j.cops.filter(q => q.ready)]; let best = null, top = -Infinity;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 2 * PI, dx = sin(a), dz = cos(a); let free = 0; for (let r = 1; r <= 12; r++) { if (shut(m.x + dx * r, m.z + dz * r)) break; free = r; }
      if (free < 2) continue; const x = m.x + dx * free, z = m.z + dz * free, k = free * .8 + min(...foes.map(f => hypot(f.x - x, f.z - z) - .5 * hypot(f.x - m.x, f.z - m.z))) + cos(a - m.yaw) * 2;
      if (k > top) { top = k; best = [x, z]; }
    }
    return best;
  }
  // 플레이어가 그 자리에서 붙들고 있다. to: 조금 옮겨 설 자리 [x, z] (누운 사람 곁)
  const seize = (m, to = null) => hold(st, () => clock, m, to);
  function* arrest(j, m) {
    j.who = m; m.mortal = 'citizen'; const roll = j.roll(); let bolts = j.fled || roll < RULE.bolts[j.kind], tired = 0, broke = 0, told = '';
    for (;;) {
      // 달아나거나 서 있는 사람을 따라잡는다
      let next = 0, caught = null, far = 0;
      m.act(null); if (!bolts) m.face([me().x, me().z]);
      while (!caught) {
        if (m.away) return D.lost('용의자가 병원으로 실려 갔습니다'); aim(j, m.x, m.z); if (!j.cops.length) chasing(j);
        const d = dist(m.x, m.z), afoot = st.mode === 'walk' && !st.seat, dy = abs(st.pos.y - m.y); far = d > RULE.gone ? far + j.dt : 0; if (far > 5) return D.lost('용의자를 놓쳤습니다');
        if (bolts && !m.down) { tired += j.dt; next -= j.dt; if (next <= 0 || m.at) { next = 1.3; const q = dodge(j, m); if (q) m.go(q[0], q[1], { speed: pace(tired), near: .8 }); } }
        const line = m.down ? '용의자가 쓰러졌습니다' : bolts ? '달아나는 용의자를 붙잡으세요' : '용의자에게 다가가세요'; if (line !== told) { told = line; show(j, line, m.x, m.z); }
        for (const q of j.cops) if (q.ready && !q.down) { q.go(m.x, m.z, { speed: 4.3, near: .9, face: [m.x, m.z] }); if (hypot(q.x - m.x, q.z - m.z) < 1.15 && !m.down) caught = q; }
        const can = afoot && d < RULE.reach && dy < 1.6 && !m.down; ask(can ? 'grab' : '', can ? { title: '용의자가 눈앞에 있습니다', button: '붙잡기', onPress: () => { j.grab = true; } } : null);
        if (can && j.grab) caught = st; j.grab = false; yield;
      }
      ask('', null); m.stop(); j.hands = true;
      const down = caught === st ? yield* struggle(j, m, broke, tired) : yield* mate(j, m, caught); j.hands = false;
      if (down) break; broke++; bolts = true; told = ''; D.say('용의자가 뿌리치고 달아납니다');
      const a = m.yaw; m.hold = null; m.go(m.x + sin(a) * 5, m.z + cos(a) * 5, { speed: 4.6, near: .8 }); yield* wait(j, .9);
    }
    yield* cuff(j, m); yield* handOver(j, m);
  }
  function* struggle(j, m, broke, tired) {
    const S = j.seat = seize(m), [x, z] = S.at(); let k = RULE.start; m.hold = { x, z, yaw: S.yaw, v: 0 };
    let press = 0; const key = what => { if (what === 'pull') press++; else press = -99; };
    for (let t = 0; ; t += j.dt) {
      const mates = j.cops.filter(q => q.ready && hypot(q.x - m.x, q.z - m.z) < 1.9).length; k += press * RULE.press - max(.06, RULE.pull - RULE.helper * mates - RULE.again * broke - .004 * tired) * j.dt; if (press < 0) k = 0; press = 0;
      S.do('restrain', { p: [0, 1.18, .66] }); m.act('struggle', { arg: { k: min(1, .4 + (1 - k) * .6) } });
      for (const q of j.cops) if (q.ready) q.go(m.x + cos(S.yaw) * .8, m.z - sin(S.yaw) * .8, { speed: 4, near: .5, face: [m.x, m.z] });
      panel({ title: '용의자와 몸싸움 중', line: mates ? '동료가 거들고 있습니다. 빠르게 눌러 제압하세요' : '빠르게 눌러 제압하세요', k, onKey: key, keys: ['제압하기', '놓기'] });
      if (k <= 0 || st.seat !== S.seat) { panel(null); S.free(); j.seat = null; m.act(null); m.hold = null; return false; }
      if (k >= 1) break; yield;
    }
    panel(null); return true;
  }
  function* mate(j, m, q) { // 동료 순찰대원이 먼저 붙잡았다
    m.hold = { x: m.x, z: m.z, yaw: m.yaw, v: 0 }; q.stop(); q.face([m.x, m.z]); D.say('동료 경찰관이 용의자를 붙잡았습니다');
    for (let t = 0; t < 1.6; t += j.dt) { q.act('restrain', { arg: { p: q.local(m.x, m.y + 1.15, m.z) } }); m.act('struggle', { arg: { k: 1 - t / 1.6 } }); yield; } q.act(null); return true;
  }
  function* cuff(j, m) {
    const S = j.seat; const yaw = S ? S.yaw : m.yaw; let h = m.hold; h.yaw = yaw;
    for (let t = 0; t < 1.1; t += j.dt) { m.act('pinned', { arg: { k: min(1, t / 1.1), c: 0 } }); yield; }
    S?.free(); j.seat = null; let ok = false; show(j, '수갑을 채우세요', m.x, m.z);
    for (let t = 0; !ok; t += j.dt) {
      m.act('pinned', { arg: { k: 1, c: 0 } }); const can = st.mode === 'walk' && !st.seat && dist(m.x, m.z) < 2.6; aim(j, m.x, m.z);
      ask(can ? 'cuff' : '', can ? { title: '용의자를 제압했습니다', button: '수갑 채우기', onPress: () => { j.cuff = true; } } : null);
      if (can && j.cuff || t > 25 && j.cops.length) ok = true; yield;                                    // 오래 비우면 동료가 채운다
    }
    ask('', null); if (j.cuff) { const s = (st.pos.x - m.x) * cos(yaw) - (st.pos.z - m.z) * sin(yaw) < 0 ? -1 : 1, T = j.seat = seize(m, [m.x + cos(yaw) * .58 * s, m.z - sin(yaw) * .58 * s]); T.do('tend', { p: [0, .24, .56] }); }
    for (let t = 0; t < 1.5; t += j.dt) { m.act('pinned', { arg: { k: 1, c: t / 1.5 } }); yield; }
    words = RIGHTS(''); said = 0; globalThis.__koopSfx?.cue?.('suit_clink', .4, m.x, m.z);
    for (let t = 0; t < 1.6; t += j.dt) { m.act('pinned', { arg: { k: 1 - t / 1.6, c: 1 } }); yield; }
    j.seat?.free(); j.seat = null; m.hold = null; m.act('cuffed_back');
  }

  // ---- 순찰차에 태우기: 함께 온 순찰차에 넘기거나, 내 순찰차로 데려간다 ----
  const mine = () => { const C = st.car; return G()?.fleet?.currentId === 'police_ev' && !C.wrecked ? C : null; };
  const rear = C => { const s = sin(C.yaw), k = cos(C.yaw); return [C.pos.x + k * 1.5 + s * .6, C.pos.z - s * 1.5 + k * .6]; }; // 오른쪽 뒷문 곁
  function* handOver(j, m) {
    let told = '', alone = 0; j.held = true; j.sent = min(j.sent, 2); // 두 번까지 더 부른다
    for (;;) {
      aim(j, m.x, m.z); if (m.away) return D.lost('용의자가 병원으로 실려 갔습니다'); m.act('cuffed_back'); if (!j.cops.length) chasing(j);
      const C = mine(), [rx, rz] = C ? rear(C) : [0, 0], by = C && hypot(rx - m.x, rz - m.z) < 2.4 && st.mode === 'walk', ready = j.cops.filter(q => q.ready && !q.down), run = j.run;
      if (ready.length && run?.state === 'there') { ask('', null); const T = { dt: 0, cops: j.cops, run, m }; T.tale = led(T, m, ready, run); tails.push(T); j.cops = []; j.run = null; j.all = j.all.filter(x => x !== m); D.say('동료가 용의자를 데려갑니다'); return finish(j, 0); } // 데려가는 일은 동료가 이어서 한다
      const none = !j.run && !j.cops.length && j.sent > 3; alone = none && !C ? alone + j.dt : 0; // 이 골목에는 순찰차가 들어올 길이 없다
      if (alone > 5) { m.remove(); D.say('지구대에서 걸어온 동료가 용의자를 데려갔습니다'); return finish(j, 0); }
      const line = none && C ? '내 순찰차로 데려가세요' : C ? '내 순찰차로 데려가거나 순찰차를 기다리세요' : '순찰차가 오고 있습니다'; if (line !== told) { told = line; show(j, line, m.x, m.z); }
      const p = st.pos; if (st.mode === 'walk' && dist(m.x, m.z) < 14) { if (by) m.go(rx, rz, { speed: 1.5, near: .3 }); else if (dist(m.x, m.z) > 1.3) m.go(p.x + cos(st.yaw) * .75, p.z - sin(st.yaw) * .75, { speed: min(3, 1.3 + dist(m.x, m.z) * .3), near: .35 }); }
      ask(by ? 'load' : '', by ? { title: '순찰차 뒷자리', button: '태우기', onPress: () => { j.load = true; } } : null);
      if (by && j.load) { ask('', null); globalThis.__koopSfx?.cue?.('door_close', .4, m.x, m.z); m.remove(); return yield* escort(j); }
      j.load = false; yield;
    }
  }
  function* led(j, m, cops, run) {
    const [a, b] = cops;
    yield* until(j, () => a.go(m.x + cos(m.yaw) * .5, m.z - sin(m.yaw) * .5, { speed: 3, near: .35, face: m.yaw }), 12);
    const to = run.place(-1.55, -.7); b?.go(...run.place(1.55, .3), { speed: 1.8, near: .4 });
    yield* until(j, () => { const done = m.go(to[0], to[1], { speed: 1.25, near: .4 }), x = m.x + cos(m.yaw) * .5 - sin(m.yaw) * .16, z = m.z - sin(m.yaw) * .5 - cos(m.yaw) * .16, q = min(1, j.dt * 6); a.hold = { x: a.x + (x - a.x) * q, z: a.z + (z - a.z) * q, yaw: m.yaw, v: m.v }; a.act('lead_by_arm', { side: 'R', arg: { p: a.local(m.x + cos(m.yaw) * .21, m.y + 1.2, m.z - sin(m.yaw) * .21) } }); return done; }, 60);
    globalThis.__koopSfx?.cue?.('door_close', .4, m.x, m.z); a.hold = null; a.act(null); m.remove(); yield* wait(j, .8);
  }
  function tailEnd(t) { tails.splice(tails.indexOf(t), 1); t.m.remove(); for (const q of t.cops) q.remove(); t.run.release({ siren: false }); }
  function* escort(j) {
    release(j); const p = me(), base = dispatch.nearest?.('police', p.x, p.z, 60000); if (!base) return finish(j, 0);
    j.haul = true; const far = dist(base.x, base.z); show(j, `${base.name}로 데려가세요`, base.x, base.z); let still = 0;
    for (;;) { const C = st.car, d = hypot(C.pos.x - base.x, C.pos.z - base.z); if (!mine()) return D.lost('용의자를 다른 순찰차에 넘겼습니다'); still = d < 60 && st.mode === 'drive' && abs(C.speed) < 1 ? still + j.dt : 0; if (still > 1.2) break; yield; }
    return finish(j, 0, far);
  }
  function finish(j, tip, far = 0) { const kind = j.kind; quit(); D.done({ base: worth('police', SEC[kind]() + SEC.escort(far)), xp: 260, tip, text: `🚓 ${title(kind)} 해결` }); }

  // ---- 날치기 ----
  function* snatch(j) {
    show(j, NAMES.snatch[1], j.x, j.z); yield* until(j, () => { backup(j); return dist(j.x, j.z) < 130; });
    const at = j.at, id = `suspect-${j.id}`, m = add(j, { id, dress: citizenWear(id), x: at.x, z: at.z, y: c.surf(at.x, at.z, at.y + 1), yaw: atan2(at.dx, at.dz), color: 0x3a3f4a }); j.who = m; yield* until(j, () => m.ready, 10);
    // 모르는 척 걷다가, 경찰이 가까워지거나 사이렌이 들리면 뛴다
    let next = 0; yield* until(j, () => { aim(j, m.x, m.z); if ((next -= j.dt) <= 0 || m.at) { next = 6; const q = dodge(j, m); if (q) m.go(q[0], q[1], { speed: 1.5, near: .6 }); } return dist(m.x, m.z) < (G()?.fleet?.sirenOn && st.mode === 'drive' ? 45 : 15); }, 90);
    globalThis.__koopStreetEvents?.post?.('chase', m.x, m.z, { y: m.y, power: .6 }); yield* arrest(j, m);
  }

  // ---- 다툼 ----
  function* quarrel(j) {
    show(j, NAMES.quarrel[1], j.x, j.z); yield* until(j, () => dist(j.x, j.z) < 130);
    const at = j.at, two = [0, 1].map(i => { const s = i ? .62 : -.62, id = `quarrel-${j.id}-${i}`; return add(j, { id, dress: citizenWear(id), x: at.x + at.dx * s, z: at.z + at.dz * s, y: c.surf(at.x, at.z, at.y + 1), yaw: atan2(-at.dx * s, -at.dz * s), color: 0x55606e }); });
    yield* until(j, () => two.every(m => m.ready), 10); let calm = 0;
    const row = t => { two.forEach((m, i) => { m.face([two[1 - i].x, two[1 - i].z]); m.act((t % 4 < 2) === !i ? 'talk_both' : 'listen'); }); };
    const t0 = { t: 0 }, rowing = () => { t0.t += j.dt; row(t0.t); };
    for (const lines of TALK) {
      j.talk = false; yield* until(j, () => { rowing(); const can = st.mode === 'walk' && !st.seat && dist(at.x, at.z) < 3.6; ask(can ? 'talk' : '', can ? { title: '두 사람이 다투고 있습니다', button: '말리기', onPress: () => { j.talk = true; } } : null); return can && j.talk; });
      ask('', null); const order = [0, 1, 2].sort((a, b) => ((a * 7 + j.seed) % 3) - ((b * 7 + j.seed) % 3)); let got = null;
      import('../god/visit.js').then(v => v.sideCard(`<div class="k">${esc('경찰관')}</div><p class="t">${esc('어떻게 말할까요?')}</p>`, order.map(i => ({ t: tr(lines[i][0]) })), i => { got = lines[order[i]][1]; }, tr('지켜보기'))).then(el => { j.el = el; }, () => { got = 1; });
      yield* until(j, () => { rowing(); return got != null || j.el?.isConnected === false || dist(at.x, at.z) > 12; }, 22); j.el?.remove(); j.el = null; calm += got ?? -1; j.seed++;
      yield* until(j, () => { rowing(); return false; }, 1.6);
    }
    if (calm < 0) { // 말이 어긋나 한 사람이 밀치고 달아난다
      const [a, b] = two; D.say('한 사람이 상대를 밀치고 달아납니다'); a.act(null); b.act(null); a.n.d?.acts?.start?.('hit'); b.n.d?.acts?.start?.('hit'); yield* wait(j, .5); return yield* arrest(j, a);
    }
    for (const m of two) { m.act(null); m.face([st.pos.x, st.pos.z]); m.n.d?.acts?.start?.('bow', { side: 'R' }); } yield* wait(j, 2);
    two.forEach((m, i) => { const s = i ? 1 : -1; m.go(at.x + at.dx * s * 14, at.z + at.dz * s * 14, { speed: 1.4 }); j.all = j.all.filter(x => x !== m); leavers.push({ m, t: 0 }); }); yield* wait(j, .5); finish(j, calm > 1 ? 800 : 0);
  }
  const tr = s => globalThis.__i18n?.tr?.(s) ?? s, esc = s => tr(s).replace(/[&<>]/g, x => `&#${x.charCodeAt(0)};`);

  // ---- 끝 ----
  function quit() {
    const j = J; if (!j) return; J = null; j.end = true; ask('', null); asked = ''; panel(null); j.seat?.free(); j.el?.remove(); release(j); if (j.wail) G()?.fleet?.siren?.(false);
    if (j.ag) { const { ag } = j; globalThis.__koopAfterCrash?.held?.delete(ag); if (ag.hz === j) ag.hz = null; if (ag.vacant === j) ag.vacant = null; j.door?.dispose(); if (ag.em === j.tok) { ag.em = null; ag.sr = ag.quiet = false; ag.sig = 0; if (ag.motion[2] > 1e5) ag.motion[2] = 4; } } // 빈 차는 잠시 뒤 치운 것으로 친다(단순화)
    for (const m of j.all) m.remove();
  }
  const hit = e => { const j = J, d = e.detail; if (j?.driving && d?.ag === j.ag) j.press = min(1, j.press + d.closing * RULE.bump); };
  globalThis.addEventListener?.('koop:crash', hit);

  return {
    wear: policeWear, crew, get job() { return J; }, offer, quit, holding: () => !!J && (J.hands || J.held || J.haul),
    begin(k) {
      const j = J = { ...k, dt: 0, cops: [], all: [], sent: 0, run: null, seed: ++serial, who: null };
      j.tale = k.kind === 'quarrel' ? quarrel(j) : k.kind === 'snatch' ? snatch(j) : chase(j);
    },
    away(k) { if (k.at) dispatch.call({ kind: 'police', x: k.x, z: k.z, y: c.ground(k.x, k.z), along: 6, reach: 140, onStop: r => setTimeout(() => r.release({ siren: false }), 15000) }); }, // 넘긴 신고에는 다른 순찰차가 간다
    frame(dt, now, addOb) {
      clock = now; if (!dt) return; const j = J; if (words.length && now > said) { const w = words.shift(); D.say(w); said = now + spoken(w); }
      if (j) { j.dt = dt; j.door?.step?.(); if (j.seat && (st.mode !== 'walk' || st.seat !== j.seat.seat)) { const s = j.seat; j.seat = null; s.free(); } try { if (j.tale.next().done && J === j) quit(); } catch (e) { console.warn('[police]', e); quit(); D.lost('신고를 마쳤습니다'); } }
      for (const t of [...tails]) { t.dt = dt; if (t.run.state !== 'there' || t.tale.next().done) tailEnd(t); }
      for (const l of [...leavers]) if ((l.t += dt) > 40 || l.t > 8 && dist(l.m.x, l.m.z) > 45) { l.m.remove(); leavers.splice(leavers.indexOf(l), 1); }
      crew.frame(dt, addOb);
    },
    stop() { quit(); for (const t of [...tails]) tailEnd(t); leavers.length = 0; globalThis.removeEventListener?.('koop:crash', hit); crew.dispose(); },
  };
}
