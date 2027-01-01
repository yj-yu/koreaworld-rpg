// Haebangchon (해방촌), the village on the south-west foot of Namsan: the 108 steps with their inclined lift, Sinheung Market under its
//   cloud of film, and a roof terrace to watch the city light up.
//   Things to do: run up the 108 steps against the clock, ride the lift with a grandmother and carry her bundle home, sit on the top step,
//   ask the map board the way, and in the market an old arcade, a knitting machine, a board game den and a cafe (haebangchon-market.js).
//   Facts and sources of the shapes: haebangchon-stairs.js, haebangchon-market.js. The people, their words and the records are invented.
import { visitor } from '../lib/visitor.js';
import { streetSheets, nightOf } from './haebangchon-art.js';
import { buildStairs, buildMovers, createLift, STOPZ, toW, toL, U, YAW } from './haebangchon-stairs.js';
import { buildRoof } from './haebangchon-roof.js';
import { loadPerson, releaseCitizen } from '../npc/citizen-double.js';
import { speak, bubble } from '../street/encounters.js';
const { hypot, max, min, abs, sin, cos, atan2, PI } = Math, D = document;
const KEY = 'seoulworld-rpg.haebangchon.v1', KID = 11.5, GATE = { x: 609.6, z: 2338.8 }; // the market's gate on Sinheung-ro

export async function create(K) {
  const g = K.g, T = K.THREE, coll = K.coll();
  const sheets = streetSheets(T), mk = o => new T.MeshStandardMaterial({ vertexColors: true, map: sheets.map, emissiveMap: sheets.glow, emissive: '#ffffff', emissiveIntensity: 0, roughness: .86, ...o });
  const mats = { still: mk({ alphaTest: .5 }), move: mk({ transparent: true, side: T.DoubleSide, roughness: .5 }) };
  const save = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })(), keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
  // wall beside the steps: metres from the middle line, or null
  const at = { x: 0, z: 0 }, hits = (x, z) => { [at.x, at.z] = toW(x, z); return coll.hits(at, .04, null); };
  const wallAt = (s, z) => { for (let d = 3.1; d < 9; d += .04) if (hits(s * d, z)) return d; return null; };
  // the walls come in with their chunk
  for (; !K.closed && wallAt(1, 20) == null;) await new Promise(r => setTimeout(r, 250));
  if (K.closed) return { dispose() {} };
  const P = buildStairs(K, mats, wallAt), mv = buildMovers(K, mats, P), lift = createLift(K, P, mv);
  const roof = buildRoof(K, mats), w0 = (x, z) => { const q = toW(x, z); return { x: q[0], z: q[1] }; };
  // cars look for places to park along the lane that these steps really are
  const ud = K.scene.userData, park = ud.noPark; ud.noPark = (x, z) => { const l = toL(x, z); return abs(l[0]) < 4.5 && l[1] > -5.5 && l[1] < 54 || !!park?.(x, z); };
  const rail = ud.railNear, railTrack = rail?.track; if (railTrack) rail.track = function (x, z, r) { return ud.noPark?.(x, z) || railTrack.call(this, x, z, r); };

  // ---------------------------------------------------------------- running up the 108 steps
  let run = null, chip = null;
  const show = t => { if (!chip) { chip = D.createElement('div'); chip.id = 'hbc-chip'; chip.translate = false; chip.setAttribute('role', 'status'); chip.style.cssText = 'position:fixed;left:50%;top:118px;transform:translateX(-50%);z-index:5;padding:8px 18px;border-radius:16px;background:rgba(16,20,26,.78);color:#fff;font:700 20px/1.25 system-ui,sans-serif;font-variant-numeric:tabular-nums;pointer-events:none;text-align:center;white-space:pre'; D.body.append(chip); } if (chip.textContent !== t) chip.textContent = t; };
  const hide = () => { chip?.remove(); chip = null; };
  const secs = t => t.toFixed(1);
  function begin() {
    const [x, z] = toW(-2.1, -3.95); g.st.pos.set(x, K.ground(x, z), z); g.st.yaw = YAW; g.st.camYaw = YAW + PI; g.st.camPitch = .1;
    run = { t: -3, last: 4, n: 0 }; K.toast('셋, 둘, 하나에 출발! 뛰려면 Shift를 눌러요');
  }
  function stepRun(dt) {
    const p = K.p, l = toL(p.x, p.z), R = run; R.t += dt;
    if (R.t < 0) { const k = Math.ceil(-R.t); if (k !== R.last) { R.last = k; K.cue('race_beep', .4); } show(String(k)); if (l[1] > -3.3) { R.t = -3; R.last = 4; const [x, z] = toW(-2.1, -3.95); p.set(x, K.ground(x, z), z); K.toast('앗, 너무 빨랐어요. 다시!'); } return; }
    if (R.last) { R.last = 0; K.cue('race_go', .45); }
    if (g.st.mode !== 'walk' || abs(l[0]) > 6 || l[1] < -8 || R.t > 90 || lift.inside(p) || g.st.seat) { run = null; hide(); K.toast(lift.inside(p) ? '승강기는 반칙이에요!' : '도전을 멈췄어요'); return; }
    const n = min(108, Math.floor(P.steps(l[1]) + .02)); if (n > R.n) { if (((n / 27) | 0) > ((R.n / 27) | 0) && n < 108) K.cue('race_cp', .3); R.n = n; }
    show(R.n + ' / 108\n' + secs(R.t));
    if (R.n >= 108) finish(R.t);
  }
  async function finish(t) {
    run = null; const old = save.best, best = !old || t < old; if (best) { save.best = +t.toFixed(2); keep(); }
    show('108 / 108\n' + secs(t)); setTimeout(() => { if (!run) hide(); }, 4500); K.cue('race_fanfare', .4); g.hands?.react?.('lean_knees', { seconds: 3 });
    K.say(best && old ? '{t}초! 내 기록을 {d}초 줄였어요' : best ? '108계단을 {t}초에 올랐어요. 첫 기록!' : '{t}초. 내 최고는 {b}초예요', { t: secs(t), d: secs((old || 0) - t), b: secs(save.best) });
    if (t < KID && !save.kid) { save.kid = 1; keep(); setTimeout(() => K.toast('동네 꼬마 기록까지 깼어요!'), 3800); }
    const r = await K.reward('run', 40, { fx: 'fit', icon: '🏃' }); if (r.first) dispatchEvent(new CustomEvent('koop:log', { detail: { k: 'haebangchon-run' } }));
  }

  // ---------------------------------------------------------------- the grandmother and her bundle
  const HOME = P.gate ? [P.gate.x, P.gate.z] : [2.4, 51.5];
  let gran = null, granT = 0, coming = false; const carryAt = () => { const p = K.p, y = g.st.yaw; mv.set('bundle', p.x + sin(y) * .36, p.y + .84, p.z + cos(y) * .36, y); };
  const noBundle = () => mv.set('bundle', P.mesh.position.x, -500, P.mesh.position.z, 0);
  async function callGran() {
    if (coming || gran) return; coming = true; const [x, z] = toW(1.9, -4.75), A = { o: new T.Group(), pose: { gesture: 'none', yaw: 0 }, x, z, y: K.ground(x, z), yaw: YAW + PI * .8, v: 0, way: null, s: 'wait', t: 0 };
    A.o.name = 'haebangchon-gran';
    try { await loadPerson(A, look => ({ profile: look.archAvatar({ uuid: 'haebangchon-gran', age: 77, sex: 'f' }, 'kr-senior-f', { heightM: 1.52 }), opts: { id: 'haebangchon-gran', age: 77 } }), g); } catch {}
    coming = false; if (!A.d || K.closed || K.away(A) > 60) { releaseCitizen(A); return; }
    A.o.position.set(A.x, A.y, A.z); g.scene.add(A.o); gran = A; mv.set('bundle', ...at3(1.45, -4.9), YAW + .3);
  }
  const at3 = (x, z) => { const [a, b] = toW(x, z); return [a, K.ground(a, b), b]; };
  function dropGran() { if (!gran) return; if (gran.held) g.hands?.carry?.(null); gran.el?.remove(); releaseCitizen(gran); gran = null; noBundle(); }
  const says = (t, s = 6) => { if (gran) speak(gran, K.tr(t), s); };
  const TALK = ['무릎이 이래서 이 승강기 없으면 못 살아', '예전엔 이 동네 집집마다 요코 기계 소리가 났어', '밤새 스웨터 짜서 새벽에 남대문으로 날랐지', '저기 봐요, 서울역까지 훤히 보이지?'];
  async function takeBundle() {
    const A = gran; if (!A || A.s !== 'wait') return; A.s = 'take'; const b = toW(1.45, -4.9);
    await g.hands?.do?.('pick_up', { x: b[0], y: K.ground(...b) + .2, z: b[1] }, { away: .42, arg: { two: true, wide: .2 }, reach: .5, back: .5, hold: .1, touch: d => { d.arg.got = true; if (gran === A) A.held = 1; } });
    if (gran !== A) return; A.held = 1; g.hands?.carry?.('carry_thing', { arg: { two: true, wide: .2 } }); K.cue('note', .3);
    says('아이고 고마워라. 같이 타고 올라가요'); A.s = 'board'; A.t = 0; A.k = 0; lift.call(0);
  }
  const L3 = [.34, -.3], walkTo = (A, pts) => { A.way = pts; }; // where she stands in the cabin
  function stepGran(dt) {
    const A = gran, p = K.p; A.t += dt; const lp = toL(p.x, p.z), la = toL(A.x, A.z);
    if (A.held) carryAt();
    if (K.away(A) > (A.s === 'wait' ? 60 : 90)) { if (A.held) K.toast('할머니 짐을 돌려드렸어요'); dropGran(); granT = 60; return; }
    if (A.s === 'wait') { A.face = K.away(A) < 9; if (A.face && !(A.sayT > 0) && A.t > 7) { A.t = 0; says('짐이 무거워서 어쩌나', 4); } }
    if (A.s === 'board') {
      if (lift.at === 0 && lift.open > .9) { if (!A.way && !A.in) walkTo(A, [toW(1.75, STOPZ[0]), toW(...[L3[0], STOPZ[0] + L3[1]])]); } else if (!A.in) { A.way = null; if (lift.at > 0) lift.call(0); }
      if (A.in && lift.inside(p)) { A.s = 'ride'; A.t = 0; A.k = 0; lift.call(3); } else if (A.in) { lift.hold(1); if (A.t > 12) { A.t = 0; says('얼른 타요', 3); } }
    }
    if (A.s === 'ride') {
      if (lift.moving && A.t > 8 && A.k < TALK.length) { says(TALK[A.k++], 7); A.t = 0; }
      if (lift.at === 3 && lift.open > .9) { A.s = 'home'; A.t = 0; walkTo(A, [toW(1.8, STOPZ[3]), toW(2.0, HOME[1] > STOPZ[3] ? HOME[1] - .4 : STOPZ[3] + .2), toW(...HOME)]); A.in = 0; says('우리 집은 바로 저기예요', 6); lift.hold(6); }
      else if (lift.at >= 0 && lift.at < 3 && lift.open > .9) lift.call(3);
    }
    if (A.in) { const [x, z] = toW(L3[0], lift.z + L3[1]); A.x = x; A.z = z; A.y = lift.y; A.v = 0; }
    else if (A.way) {
      const q = A.way[0], dx = q[0] - A.x, dz = q[1] - A.z, d = hypot(dx, dz);
      if (d < .12) { A.way.shift(); if (!A.way.length) { A.way = null; if (A.s === 'board') A.in = 1; else if (A.s === 'home') { A.s = 'door'; A.t = 0; } } }
      else { const v = min(.85, max(.3, d * 2)); A.v += (v - A.v) * min(1, dt * 5); A.x += dx / d * A.v * dt; A.z += dz / d * A.v * dt; turn(A, atan2(dx, dz), dt); }
    } else A.v = max(0, A.v - dt * 3);
    if (!A.way) { if (A.face || A.s !== 'wait') turn(A, A.in && lift.moving ? YAW + PI : atan2(p.x - A.x, p.z - A.z), dt); }
    if (!A.in) { const y = K.ground(A.x, A.z, A.y); A.y += (y - A.y) * min(1, dt * 12); }
    A.o.position.set(A.x, A.y, A.z); A.o.rotation.y = A.yaw; A.pose.yaw = A.yaw; A.d.step(dt, A.v, undefined, A.pose); bubble(A, dt);
    if (A.s === 'bye' && A.t > 6 || A.s === 'gone') { dropGran(); granT = 600; }
  }
  const turn = (A, to, dt) => { A.yaw += atan2(sin(to - A.yaw), cos(to - A.yaw)) * min(1, dt * 5); };
  async function giveBundle() {
    const A = gran; if (!A || A.s !== 'door') return; A.s = 'bye'; A.t = 0; A.held = 0; g.hands?.carry?.(null); g.hands?.react?.('give', { seconds: 1.4 }); A.d?.acts?.start('take', { side: 'R' });
    mv.set('bundle', A.x + sin(A.yaw) * .32, A.y + .02, A.z + cos(A.yaw) * .32, A.yaw); says('덕분에 살았네. 귤 하나 가져가요', 6); K.cue('home_door', .4);
    await K.reward('gran', 50, { fx: 'jeong', icon: '🍊' }); K.toast('할머니가 귤을 쥐여 주셨어요');
  }

  // ---------------------------------------------------------------- the lift for everybody
  const pr = [], add = q => (pr.push(q), q);
  STOPZ.forEach((z, i) => { for (const s of [1, -1]) add({ ...w0(s * 1.75, z), r: 1.5, icon: '🛗', label: '승강기 부르기', ok: () => lift.at !== i && lift.to !== i, run: () => { g.hands?.react?.('press', { seconds: 1 }); K.cue('kiosk_tap', .35); lift.call(i); K.toast('승강기가 오고 있어요'); } }); });
  const ride = { r: 2, icon: '🛗', label: '', run: () => { g.hands?.react?.('press', { seconds: 1 }); K.cue('kiosk_tap', .35); lift.call(ride.to); rideLog = 1; } }; let rideLog = 0;
  add({ ...w0(-2.1, -4.3), r: 2.3, icon: '🏃', label: '108계단 뛰어오르기', ok: () => !run && !gran?.held, run: begin });
  let sat = null; const seats = [-2.1, 2.1].map(x => ({ ...w0(x, 45.2), y: P.y1 - P.r * 4, yaw: YAW + PI }));
  seats.forEach(q => add({
    x: q.x, z: q.z, r: 1.7, icon: '🪑', label: '계단에 앉아 동네 보기', ok: () => !run && !sat?.on,
    run() {
      if (run || sat?.on) return;
      let timer;
      const view = K.hold({ x: q.x - U[0] * .55, y: q.y, z: q.z - U[1] * .55, yaw: q.yaw }, {
        seat: P.r * 4 + .02, doing: 'lean_knees', focusY: 1.1,
        onStop() { clearTimeout(timer); if (sat === view) sat = null; }
      });
      if (!view.on) return;
      sat = view;
      g.st.camYaw = YAW; g.st.camPitch = .12;
      timer = setTimeout(() => {
        if (sat === view && view.on) K.reward('sit', 20, { fx: 'reststop', icon: '🌇' });
      }, 6000);
    }
  }));
  const MAP = [['신흥시장', GATE], ['108계단', w0(0, -5)], ['옥상 달빛 루프탑', roof.door]];
  for (const [x, z] of [[P.board0[0], P.board0[1] - .9], [-2.2, 51]]) add({ ...w0(x, z), r: 1.5, icon: '🗺️', label: '마을 지도 보기', run: async () => { const i = await K.ask('해방촌 마을 지도', '어디로 가 볼까요?', MAP.map(m => m[0])); const m = MAP[i]; if (m && !K.closed && g.map) { g.map.dest = { x: m[1].x, z: m[1].z, label: K.tr(m[0]) }; K.say('지도에 {p} 가는 길을 표시했어요', { p: K.tr(m[0]) }); } } });
  const help = { r: 2.2, icon: '🧺', label: '할머니 짐 들어 드리기', x: 0, z: 0, ok: () => gran?.s === 'wait', run: takeBundle }, give = { r: 1.9, icon: '🧺', label: '짐 건네 드리기', x: 0, z: 0, ok: () => gran?.s === 'door' && gran.held, run: giveBundle };
  let entering = false;
  async function enterRoom(id, door) {
    if (entering) return;
    const current = visitor({ G: () => g, signal: K.signal });
    entering = true;
    try {
      const m = await import('./haebangchon-market.js');
      if (K.closed || !current() || !K.onFoot() || door && K.away(door) >= door.r) return;
      await m.enter(K, save, keep, id);
    } catch (e) { console.warn('[haebangchon]', e); }
    finally { entering = false; }
  }
  // the lane of the market: comes and goes with the distance, its files too
  let lane = null, laneT = 0, laneWait = false; const told = {};
  const market = dt => {
    const d = hypot(K.p.x - GATE.x, K.p.z - GATE.z);
    if (lane && d > 230) { lane.dispose(); lane = null; } else if (!lane && !laneWait && d < 170 && (laneT -= dt) < 0) {
      laneT = 1; if (![[620, 2334], [620, 2367], [636, 2368]].every(q => Number.isFinite(coll.roofAt(...q, 1e5)))) return; // its houses are not in yet
      laneWait = true; import('../markets/haebangchon.js').then(m => { if (!K.closed) lane = m.createMarket(K, { room: enterRoom, told }); }).catch(e => { laneT = 30; console.warn('[haebangchon]', e); }).finally(() => { laneWait = false; });
    }
    lane?.tick(dt);
  };
  const roofP = roof.prompts;

  noBundle(); let far = false, glow = nightOf(K);
  return {
    near(x, z, out) {
      if (!K.onFoot()) return; const p = K.p, l = toL(x, z);
      if (l[1] > -14 && l[1] < 62 && abs(l[0]) < 14) {
        if (lift.at >= 0 && lift.inside(p) && !gran?.held && !run) { ride.x = x; ride.z = z; ride.to = lift.at === 3 ? 0 : 3; ride.label = lift.at === 3 ? '아래로 내려가기' : '꼭대기로 올라가기'; K.prompt(out, ride); return; }
        if (gran) { help.x = give.x = gran.x; help.z = give.z = gran.z; if (abs(gran.y - p.y) < 2) { K.prompt(out, help); K.prompt(out, give); } }
        else if (granT <= 0 && !run && l[1] < 6 && !sat) callGran();
      }
      for (const q of pr) K.prompt(out, q); roofP(out); lane?.near(x, z, out);
    },
    tick(dt) {
      const p = K.p, l = toL(p.x, p.z), d = hypot(l[0], l[1] - 22), dk = glow += (nightOf(K) - glow) * min(1, dt * .8); far = d > 260;
      P.mesh.visible = !far; mv.mesh.visible = d < 115; const e = .06 + dk * 1.05; if (abs(mats.still.emissiveIntensity - e) > .004) mats.still.emissiveIntensity = mats.move.emissiveIntensity = e;
      if (d < 120) { const I = lift.inside(p), edge = !I && abs(l[1] - lift.z) < 1 && abs(l[0]) < 1.25 && abs(p.y - lift.y) < 1; lift.tick(min(dt, .1), edge); if (rideLog && I && lift.at >= 0 && !lift.moving && rideLog === 2) { rideLog = 0; K.reward('ride', 20, { icon: '🛗' }); } else if (rideLog === 1 && lift.moving) rideLog = 2; }
      if (granT > 0) granT -= dt; if (gran) stepGran(min(dt, .1)); if (run) stepRun(dt); roof.tick(dt, d); market(dt);
    },
    test: { get lane() { return lane; }, enterRoom, P, lift, save, toW, toL, roof, get gran() { return gran; }, get run() { return run; }, callGran, begin },
    dispose() { lane?.dispose(); lane = null; hide(); dropGran(); sat?.stop(); roof.dispose(); lift.dispose(); P.dispose(); if (park) ud.noPark = park; else delete ud.noPark; if (railTrack) rail.track = railTrack; },
  };
}
