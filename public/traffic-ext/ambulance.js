// 119 구급대: 쓰러진 사람(life/casualties.js)에게 구급차를 보내 치료하고 병원으로 옮긴다 (번들 밖 모듈, dispatch.js가 부른다)
// 1) 목록에 새로 쓰러진 사람이 있으면 구급차를 부른다. 환자를 7 m쯤 지나 서서 뒷문이 환자를 향한다.
// 2) 구급대원 둘이 내린다. 한 사람은 가방을 들고 곧장 환자에게, 한 사람은 뒷문을 열고 들것을 꺼내 뒤따른다.
// 3) 곁에 앉아 응급처치를 하고, 들것에 옮겨 싣고, 밀고 돌아와 태우고, 문을 닫고 사이렌을 켠 채 떠난다.
// 4) 구급차는 119안전센터나 응급실 병원에서 온다(dispatch.js). 가까운 응급실을 아는 곳에서는 플레이어도 실려 간다: 들것에 누운 채 병원까지 가서(life/carried.js, 건너뛸 수 있다) 응급실(life/er-room.js)에서 치료받는다.
// 5) 구급차가 3분(air-rules.js PATIENT) 안에 환자에게 못 닿으면 누구에게든 큰 병원의 응급헬기가 온다. 여럿이 쓰러지면 구급차도 헬기도 여러 대가 온다.
//    플레이어에게는 큰 병원의 응급헬기(air-ambulance.js)가 더 빠르면 헬기가 온다. 내리면 여기의 순서를 그대로 쓰고(kit: 뒷문 대신 왼쪽 문), 못 내리면 줄로 끌어올린다.
//    병원이 없는 섬이거나 구급차가 못 오면 멀어도 헬기가 온다. 날씨나 자리 때문에 헬기도 못 오면 119 구조대가 걸어온다(rescue-team.js, kit.foot).
//    그마저 닿지 못하면 의식을 잃고 병원에서 깨어난다(life/blackout.js). 플레이어가 혼자 일어나는 일은 없다.
// 6) 병원에 닿으면 대원 둘이 내려 뒷문을 열고 들것을 꺼내 병원 문 앞(life/building-door.js)까지 밀고 간다. 거기서 응급실로 이어진다. 헬기는 옥상 헬기장에서 내린다.
// 실제 현장 처치는 10분 안팎이 걸린다. 여기서는 몇십 초로 줄였다.
import { createCrew, createWalker } from './emergency-crew.js';
import { witness } from '../life/witness.js';
import { doorway } from '../life/building-door.js';
import { wayIn, trim } from './drive-in.js';
import { PATIENT } from './air-rules.js';
import { openVan, createStretcher, createBag, createGear, BED, FLOOR, GRIP } from './ambulance-kit.js';

const { sin, cos, atan2, hypot, min, max, PI } = Math;
const WATCH = 500;                                  // 이 안에서 쓰러진 사람을 돌본다(m)
const TRIES = 8, PAUSE = 2.5, GIVE_UP = 90;         // 길을 못 찾으면 몇 번, 몇 초 간격으로 다시, 얼마 동안 포기하나
const HIGH = .84, LOW = .34, ABOARD = .30;          // 들것 높이: 밀 때, 옮겨 실을 때, 차 안
const CARE = 7, CARE_ME = 11;                       // 들것이 온 뒤의 처치(초), 플레이어의 처치(초)
const OUT = -(2.42 + .75 + BED / 2), IN = -1.16;    // 차 가운데에서 잰 들것 자리: 꺼낸 자리, 실은 자리
const WALK = 3.3, HURRY = 4.2, ROLL = 2.9;         // 뛰는 빠르기(m/s, 추정): 장비를 들고, 환자에게, 들것을 밀며. 2.6을 넘으면 뛰는 걸음이 된다(people/actor.js)
const ROLL_IN = 32, PAD_WALK = 3.6;                   // 병원 문까지 들것을 미는 시간의 한도(초): 문이 더 멀면 그쯤에서 화면을 덮는다. 옥상 헬기장에서 미는 거리(m)
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;

/** 119 구급대원: 짙은 남색 옷에 주황 조끼와 반사 띠, 등판 119. 색과 모양은 추정이고 실제 표장은 넣지 않는다 */
export function medicWear(look, id, { shirt = '#1b2537', cloth = '#161d2b', vest = '#d2480f' } = {}) {
  const f = look.hashOf(id) & 256, p = look.archAvatar({ uuid: id, age: 27 + look.hashOf(id) % 20 }, f ? 'kr-office-f' : 'kr-office-m');
  delete p.trim;
  Object.assign(p, f ? { top: 'f-worker-top', legs: 'f-worker-legs', feet: 'f-worker-feet' } : { hair: 'm-crop', top: 'm-worker-top', legs: 'm-worker-legs', feet: 'm-worker-feet' });
  Object.assign(p.colors, { top: shirt, bottom: cloth, shoes: '#17181b' });
  return { profile: p, opts: { id, age: 30, gear: { gloves: '#3d6ea5', chest: ['name', 'radio', 'rescue', ['belt', '#141518']], sleeve: shirt,
    dye: { top: { [f ? 'White' : 'LightBrown']: shirt, Worker_Vest: vest, Worker_Yellow: '#dfe5e8' }, legs: { Brown: cloth, Brown_02: cloth, Brown2: '#11161f' } } } } };
}

/** 닥터헬기의 의사와 간호사: 빨간 비행복(추정) */
const flightWear = (look, id) => medicWear(look, id, { shirt: '#a3231d', cloth: '#8f1f1a' });
/** 응급헬기 조종사: 짙은 비행복(추정) */
const pilotWear = (look, id) => medicWear(look, id, { shirt: '#26352f', cloth: '#212e29', vest: '#2c3d36' });
const PATIENCE = [100, 130]; // 구급차가 모두 나가 있을 때 이만큼(초) 기다리고 헬기를, 그다음 걸어오는 구조대를 부른다
const SAIL = 35;              // 병원이 없는 섬에서 구급차를 타고 가는 장면의 길이(초)
const WOUNDED = 40; // 응급실에 닿을 때 플레이어의 체력(추정)

export function createService(c) {
  const { THREE, scene, st, dispatch, toast } = c, jobs = [], refused = new Map();
  const list = () => globalThis.__koopCasualties;
  const crew = createCrew(c, { blows: () => 'citizen' }), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
  let look = 0, serial = 0;

  // 병원 이름, 실려 가기, 응급실은 필요할 때 받는다
  let ER = null, CR = null, ride = null; const er = () => ER ||= import('../life/er-room.js').then(m => m.createEr({ dispatch, toast })).catch(e => { ER = null; console.warn('[er]', e); });
  const carrying = () => CR ||= import('../life/carried.js').then(m => { ride = m.carry; }).catch(e => { CR = null; console.warn('[carried]', e); });
  // 응급헬기: 플레이어가 처음 쓰러졌을 때 받는다. 받지 못하면 구급차만 온다
  let AIR = null, air = null, airT = 0; const wings = () => AIR ||= import('./air-ambulance.js').then(m => { air = m.createAir({ ...c, crew, pilotWear }); }).catch(e => { console.warn('[air]', e); });
  const byAir = (e, now, o) => { if (!air) { wings(); airT ||= now; return now - airT < 4 ? 'wait' : null; } return air.propose(e, o); };
  // 걸어오는 구조대와 의식을 잃는 화면
  let TEAM = null, team = null; const walkers = () => TEAM ||= import('./rescue-team.js').then(m => { const v = new THREE.Vector3(); team = m.createTeam(c, air.env, () => { const q = globalThis.__game?.camera?.getWorldDirection?.(v); return q ? [q.x, q.z] : null; }); }).catch(e => { TEAM = null; console.warn('[team]', e); });
  let DARK = null; const dark = () => DARK ||= import('../life/blackout.js').catch(e => { DARK = null; console.warn('[blackout]', e); });
  // 플레이어를 구하러 갔다가 못 구한 횟수와 그 방법. 놓아줄 때마다 센다
  const fails = new Map(); let ears = null;
  function listen(C) {
    if (ears?.C === C) return; ears?.off(); ears = { C, off: C.on((k, e) => {
      if (e.who !== 'player') return;
      if (k === 'released') { const f = fails.get(e.id) || { n: 0 }; f.n++; if (e.means) f[e.means] = true; if (fails.size > 20) fails.clear(); fails.set(e.id, f); }
      if (k === 'released' || k === 'down') e.means = null; if (k === 'unrescued') pass(e);
    }) };
  }
  const passing = new Set();
  function pass(e) { // 아무도 닿지 못했다
    if (police()) { dispatch.custody.job.skip = true; return; } // 체포된 사람은 병원이 아니라 유치장에서 깨어난다
    if (passing.has(e.id)) return; passing.add(e.id);
    Promise.all([dark(), er()]).then(([b, room]) => b?.faint(e, { er: room, base: anywhere(e.x, e.z), toast })).finally(() => passing.delete(e.id));
  }
  /** 섬 밖까지 쳐서 가장 가까운 응급실 */
  const anywhere = (x, z) => [...(dispatch.bases?.('hospital') || []), ...(air?.rows || []).map(r => r.hospital)].sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0] || null;
  /** 길로 갈 수 있는 병원이 없는 자리(다리 없는 섬). 병원 자료가 아직 없으면 모르는 것이니 false */
  const cutOff = e => !!dispatch.bases?.('hospital')?.length && !dispatch.nearest?.('hospital', e.x, e.z, 60000);
  // 이 자리에서 치료를 마치는 사람: 데려갈 병원을 모르는 곳의 플레이어
  const onSpot = job => job.e.who === 'player' && !job.ride;
  // 경찰이 지키는 환자(custody-ambulance.js): job.held.base 경찰서로 간다. 태우는 순서는 병원으로 갈 때와 같다
  const police = () => !!dispatch.custody?.job?.down;

  // ---- 부르기 ----
  // 곁의 시민이 보고 전화한다(life/witness.js). 아무도 없으면 조금 뒤에 안 보이는 사람이 신고한 것으로 친다(추정). 신고 목록이 멈춰도 LATE초 뒤에는 간다
  const since = new Map(), LATE = 30;
  function reported(e, now) {
    if (!since.has(e.id)) { if (since.size > 60) since.clear(); since.set(e.id, now); }
    if (e.who === 'player' && police()) return true; // 경찰관이 무전으로 부른다
    const c = witness.call({ id: 'fallen:' + e.id, kind: 'fallen', to: 119, at: () => e, see: 45, near: 30, alone: e.who === 'player' ? 9 : 14 });
    return c.state === 'done' || now - since.get(e.id) > LATE;
  }
  function watch(now) {
    const C = list(); if (!C) return;
    listen(C); const P = st.pos, D = C.down().filter(e => hypot(e.x - P.x, e.z - P.z) < WATCH && !((refused.get(e.id)?.until ?? 0) > now));
    D.sort((a, b) => (b.who === 'player') - (a.who === 'player') || a.t - b.t);
    for (const job of [...jobs]) hasten(job, now);
    let asked = 0;
    for (const e of D) {
      if (e.who === 'player' && C.forPolice(e) && dispatch.custody?.coming) continue; // 경찰관이 때려눕힌 사람은 경찰관이 바로 데려간다(custody.js)
      if (!reported(e, now)) continue;
      const mine = e.who === 'player', f = fails.get(e.id) || { n: 0 }, late = now - since.get(e.id), noRoad = (refused.get(e.id)?.n || 0) >= 2, stuck = noRoad || f.n > 0;
      if (mine && (f.foot || f.n > 2)) { pass(e); continue; }
      const eta = noRoad || !dispatch.free('ambulance') ? Infinity : dispatch.eta?.('ambulance', e.x, e.z) || 0, slow = eta > PATIENT ? eta : 0; // 구급차가 실제로 걸릴 시간(초)
      const held = mine && (police() || !!dispatch.custody?.coming), must = stuck || late > PATIENCE[0] || !held && cutOff(e), fly = (mine ? !f.air && (must || !held) : slow) ? byAir(e, now, { must: mine && must, late: slow }) : null; // 경찰이 지키거나 쫓던 사람은 구급차가 먼저다: 순찰차를 따라 경찰서로 간다
      let afoot = null; if (fly === 'wait') continue;
      if (mine && !fly && (stuck || late > PATIENCE[1])) {
        if (!team) { if (air && walkers()) continue; pass(e); continue; }
        afoot = team.propose(e); if (afoot === 'wait') continue; if (!afoot) { pass(e); continue; }
      }
      if (!fly && !afoot && !dispatch.free('ambulance')) continue;
      if (launch(e, now, fly, afoot)) { look = .1; return; } // 여럿이면 한 번에 한 대씩, 잇달아 보낸다
      if (++asked > 3) return;
    }
  }
  /** 떠난 구급차가 길에 막혀 신고 뒤 3분 안에 못 닿는다: 헬기가 갈 수 있으면 바꾼다 */
  function hasten(job, now) {
    const { run, e } = job, left = job.t + run.left / 9; if (job.kit || job.held || run.state !== 'drive' || run.away || job.t < 45 || left < PATIENT || e.who === 'player' && (police() || fails.get(e.id)?.air)) return;
    const fly = byAir(e, now, { late: left - job.t }); if (!fly || fly === 'wait') return;
    run.cancel(); launch(e, now, fly);
  }
  let saidAir = -99, saidOff = -99;
  /** 한 대를 보낸다: 헬기(fly), 걸어서(afoot), 구급차. 못 보내면 null */
  function launch(e, now, fly, afoot) {
    const C = list(), mine = e.who === 'player', job = { id: 'amb' + ++serial, e, x: e.x, z: e.z, y: e.y, end: false, dt: 0, t: 0, people: [], scripts: [] };
    const back = { onStop: () => arrived(job), onEnd: (r, why) => over(job, why) };
    const run = fly ? air.call(e, fly, back) : afoot ? team.call(e, afoot, back) : dispatch.call({ kind: 'ambulance', x: e.x, z: e.z, y: e.y, along: -7, min: 3.2, reach: 170, early: true, ...back });
    if (!run) {
      if (fly) return null; // 그사이 다른 환자에게 갔다: 다음에 다시 묻는다
      const q = refused.get(e.id) || { n: 0 }; q.n += dispatch.why === 'road' ? 1 : 0; q.k = (q.k || 0) + 1; q.until = now + (q.n >= TRIES ? GIVE_UP : min(20, PAUSE * (1 + q.k / 3))); if (q.n >= TRIES) q.n = 0; refused.set(e.id, q);
      return null;
    }
    refused.delete(e.id); job.run = run; job.kit = run.kit || null; jobs.push(job);
    if (!C.claim(e.id, job.id)) { run.cancel(); return null; }
    e.means = fly ? 'air' : afoot ? 'foot' : 'road'; job.far = mine && !fly && cutOff(e);
    job.base = hospital(job); job.ride = e.who === 'player' && !!job.base && !!run.goTo; if (job.ride) { er(); carrying(); }
    job.told = !!job.kit; if (!mine) { if (fly && now - saidAir > 30) { saidAir = now; toast?.('🚁 구급차가 3분 안에 올 수 없어 응급헬기가 출동했습니다'); } } else if (afoot) toast?.(/fog|snow|rain|wind/.test(air?.why) ? '🚑 날씨가 나빠 헬기가 뜰 수 없어 119 구조대가 걸어서 가고 있습니다' : '🚑 구급차도 헬기도 댈 수 없는 곳이라 119 구조대가 걸어서 가고 있습니다'); else if (job.kit) toast?.(fly.mode === 'land' ? '🚁 큰 병원에서 응급헬기가 출동했습니다. 가까운 빈터에 내립니다' : '🚁 큰 병원에서 응급헬기가 출동했습니다. 줄로 끌어올려 태웁니다');
    return job;
  }
  /** 환자를 데려갈 응급실: 병원에서 온 구급차면 그 병원, 119안전센터에서 왔으면 환자에게서 가장 가까운 곳. 길로 갈 수 있는 곳이 없으면(다리 없는 섬) 플레이어는 섬 밖 병원, 다른 사람은 null */
  const hospital = job => job.held && !job.kit ? job.held.base : job.run?.base?.kind === 'hospital' ? job.run.base : job.to ||= dispatch.nearest?.('hospital', job.e.x, job.e.z, 60000) || (job.e.who === 'player' ? anywhere(job.e.x, job.e.z) : null);
  const alive = job => !job.end && list()?.of(job.e.key) === job.e && job.e.by === job.id;
  // 끝: 사람과 도구를 치운다. 실려 있던 환자는 병원으로 간 것으로 친다
  function over(job, why) {
    if (job.end) return;
    job.end = true; if (job.trip && !job.trip.over) { job.trip.end(why === 'stuck' ? 'stuck' : 'lost'); }
    const C = list(); if (C && C.of(job.e.key) === job.e && job.e.by === job.id) job.loaded ? C.finish(job.e.id, job.id, { away: !onSpot(job) && job.e.who !== 'player' }) : C.release(job.e.id, job.id);
    for (const m of job.people) m.remove();
    job.gear?.dispose(); job.van?.dispose(); job.bed?.dispose(); job.bag?.dispose();
    const i = jobs.indexOf(job); if (i >= 0) jobs.splice(i, 1);
    if (why === 'stuck' && job.e.who === 'player' && !job.done) toast?.('🚑 길이 막혀 구급차가 돌아갔습니다. 다시 부릅니다');
  }
  // 차를 연다: 뒷문, 들것, 가방
  function unpack(job) {
    const { run, kit } = job, m = run.ag.motion; job.seats = null;
    job.van = kit ? kit.open() : openVan(THREE, scene, run.ag, mat, c.veil); job.bed = createStretcher(THREE, mat); job.bag ||= createBag(THREE, mat); job.gear = createGear(THREE, scene, mat, job.van, [job.bed.o, job.bag.o]);
    // 들것은 차 안에 접혀 있다. 좌표: b.x, b.z 가운데, b.y 바닥, b.yaw 머리 쪽, h 받침 높이, tuck 다리를 접은 정도
    job.b = Object.assign(createWalker(crew.env, { r: .42, wide: .8, turnRate: 2.6, turnMax: 2.4, sweep: d => around(job, d) }), { h: ABOARD, tuck: 1, inside: true });
    if (kit?.foot) { Object.assign(job.b, { x: m[4], z: m[6], y: m[5], yaw: m[9], h: HIGH, tuck: 0, inside: false }); job.bedOut = true; } else aboard(job, kit?.inn ?? IN);
    job.bag.o.visible = false; job.bed.o.visible = !!kit?.foot;
  }
  function arrived(job) {
    const { run, kit } = job, m = run.ag.motion, dress = wearOf(job), medicId = job.id + '-b-' + (serial * 6131 % 991);
    if (!kit) { run.out = () => job.people.filter(p => !p.gone); run.give = m => crew.give(m); } // 차를 빼앗기면 내려 있던 대원은 남는다(stranded.js)
    if (!kit && run.tuck && !job.m) { // 길가에 자리가 없다: 한 사람이 먼저 내려 환자에게 가고, 차는 자리가 나는 대로 길가로 붙는다
      list()?.near?.(job.e.id, job.id); job.early = true; job.bag = createBag(THREE, mat); job.bag.o.visible = false; const [x, z] = run.place(...SEATS(job)[1]);
      job.m = crew.add({ id: medicId, dress, x, z, y: m[5], yaw: m[9] }); job.people = [job.m]; job.scripts = [medic(job)]; return;
    }
    if (!job.early) list()?.near?.(job.e.id, job.id); else if (job.kneel != null && alive(job)) list().treat(job.e.id, job.id); /* 들것은 이제 나선다: 옮길 시간을 다시 센다 */ unpack(job);
    const [[ax, az], [bx, bz]] = SEATS(job).map(q => run.place(...q)), yaw = m[9];
    if (kit?.scripts) { // 줄로 내려오는 한 사람
      job.m = crew.add({ id: job.id + '-b-' + (serial * 6131 % 991), dress, x: bx, z: bz, y: m[5], yaw }); job.people = [job.m];
      job.scripts = [kit.scripts(job, { alive, board, onBed, body, beside, walk, ready, bagDown, bagUp, treat: j => { list().treat(j.e.id, j.id); if (j.e.who === 'player') toast?.('🚁 구급대원이 응급처치를 하고 있습니다'); }, gone: sent, place: (j, p) => list().place(j.e.id, j.id, p), stow: closed })]; return;
    }
    job.a = crew.add({ id: job.id + '-a-' + (serial * 7919 % 997), dress, x: ax, z: az, y: m[5], yaw });
    if (!job.early) job.m = crew.add({ id: medicId, dress, x: bx, z: bz, y: m[5], yaw });
    { const [ox, oz] = run.place(0, 0), sy = sin(yaw), cy = cos(yaw); // 들것이 나오는 자리는 돌아서 간다
      job.m.avoid = (x, z) => { const u = (x - ox) * sy + (z - oz) * cy, v = (x - ox) * cy - (z - oz) * sy; return u < -2.2 && u > -6.2 && Math.abs(v) < .7; }; }
    if (kit?.foot) job.m.avoid = null;
    job.people = [job.a, job.m];
    job.scripts = [kit?.foot ? onFoot(job) : helper(job), job.early ? job.scripts[0] : medic(job)]; job.early = false;
  }

  const wearOf = job => job.kit?.wear === 'doctor' ? flightWear : medicWear;

  // ---- 자리 ----
  // 대원이 내리고 타는 자리. 길가 쪽 문 앞이 울타리나 벽이면 차에 더 붙고, 그것도 안 되면 길 쪽으로 내린다
  const SEATS = job => job.kit?.seats || (job.seats ||= [[1.45, .75], [[-1.45, .75], [-1.24, .75], [-1.24, -.4], [1.45, -.5]].find(q => { const { run } = job, y = run.ag.motion[5], p = run.place(...q); return !crew.env.test(y, .28, [])(...p) && crew.env.open(run.place(Math.sign(q[0]) * .95, q[1]), p, y); }) || [1.45, -.5]]);
  const facing = job => job.run.ag.motion[9];
  // 차 축 위의 들것 자리(ahead: 차 가운데에서 앞으로 m)
  function aboard(job, ahead) {
    const { b, run, kit } = job, m = run.ag.motion, turn = kit ? ease(ahead - kit.inn + 1) : 0, /* 마지막 1 m에서 안쪽으로 돌아 눕는다 */ [x, z] = run.place(turn * (kit?.slip || 0), ahead), k = max(0, min(1, (ahead - OUT) / 1.0)); // 뒤 문턱에 걸리면서 다리가 접힌다
    b.x = x; b.z = z; b.yaw = facing(job) + turn * PI / 2; b.turned = turn > .02; b.v = 0; b.at = true; b.goal = null; b.ahead = ahead;
    const out = crew.env.height(x, z, m[5]), road = Number.isFinite(out) && Math.abs(out - m[5]) < 1 ? out : m[5];
    b.h = mix(HIGH, ABOARD, ease(k)); b.tuck = ease(k * 1.15); b.y = mix(road, m[5] + (kit?.floor ?? FLOOR), ease(k)); b.inside = k > 0;
  }
  // 환자 몸의 축: 발에서 머리 쪽 방향과 가슴 자리. e.x, e.z는 허리께다
  const body = e => { const hx = -sin(e.yaw), hz = -cos(e.yaw); return { hx, hz, x: e.x, y: e.y, z: e.z, cx: e.x + hx * .38, cz: e.z + hz * .38, head: atan2(hx, hz) }; };
  // 구급대원이 앉을 자리 { s, off, along }: 벽이나 울타리가 없고, 환자와 같은 쪽이며, 차에서 가까운 데. 양옆이 막혔으면 다리 쪽이나 머리맡
  const KNEEL = [[.56, .38], [.56, 0], [.6, -.4], [0, 1.15]];
  function sides(job, from) {
    const q = body(job.e), shut = crew.env.test(q.y, .3, crew.env.cars(q.x, q.z, 12)); let best = null, low = Infinity;
    for (const s of [1, -1]) KNEEL.forEach(([off, along], k) => {
      const p = beside(q, s, off, along), v = hypot(p[0] - from.x, p[1] - from.z) + k * 3 + (shut(...p) ? 30 : 0) + (crew.env.open([q.x, q.z], p, q.y) ? 0 : 60);
      if (v < low) { low = v; best = { s, off, along }; }
    });
    return best;
  }
  // 들것을 댈 자리 { x, z, yaw, s }: 들것과 미는 사람까지 울타리에 걸치지 않게 환자 곁, 안 되면 조금 돌려서, 그래도 안 되면 머리나 발 앞에
  function dock(job) {
    const q = body(job.e), side = job.side ?? sides(job, job.a).s, narrow = crew.env.test(q.y, 1.1, []);
    const shut = crew.env.test(q.y, .3, crew.env.cars(q.x, q.z, 12)), L = []; let best = null, low = Infinity;
    for (const turn of [0, .35, -.35, .7, -.7, 1.1, -1.1]) for (const s of [-side, side]) L.push([turn, s, .82 + Math.abs(sin(turn)) * .75, .05, s === side ? 3 : 0]);
    for (const turn of [0, .5, -.5]) for (const along of [2, -2]) L.push([turn, -side, 0, along, 2]);
    for (const [turn, s, off, along, extra] of L) {
      const [x, z] = beside(q, s, off, along), yaw = q.head + turn, hx = sin(yaw), hz = cos(yaw); let v = Math.abs(turn) + extra;
      for (const k of [.9, .45, 0, -.45, -.9, -1.55]) if (shut(x + hx * k, z + hz * k)) v += 10;
      if (v < low && narrow(x, z)) v += 2.5; // 회전할 공간이 있는 곳을 우선하되 좁은 자리도 후보로 둔다.
      if (v < low && !crew.env.open([q.x, q.z], [x, z], q.y)) v += 40;
      if (v < low) { low = v; best = { x, z, yaw, s }; }
    }
    return best;
  }
  // 들것을 돌릴 방향: 짧은 쪽으로 돌면 미는 사람이 울타리나 벽을 뚫고 지나가면 반대로 크게 돈다
  function around(job, d) {
    if (Math.abs(d) < .3) { job.arc = null; return d; }
    const { b, arc } = job, other = d - Math.sign(d) * 2 * PI;
    // 제자리에서 같은 방향으로 돌 때는 이미 확인한 회전 경로를 따른다.
    // 매번 다른 각도에서 다시 재면 봉의 가장자리에 스칠 때 좌우로 떨린다.
    if (arc && b.x === arc.x && b.z === arc.z && Math.abs(b.y - arc.y) < .05) {
      if (Math.abs(b.yaw + other - arc.end) < .001) return other;
      if (Math.abs(b.yaw + d - arc.end) < .001) return d;
    }
    job.arc = null;
    const wall = crew.env.test(b.y, .1, []);
    function hits(a) {
      const side = Math.sign(a);
      for (let k = .15; k < Math.abs(a); k += .15) {
        const y = b.yaw + side * k, x = sin(y), z = cos(y);
        if (wall(b.x - x * 1.55, b.z - z * 1.55) || wall(b.x - x * .95, b.z - z * .95) ||
            wall(b.x + x * .95, b.z + z * .95)) return true;
      }
      return false;
    }
    if (!hits(d)) { job.shift = 0; return d; }
    if (!hits(other)) { job.arc = { x: b.x, y: b.y, z: b.z, end: b.yaw + other }; return other; }
    // 어느 쪽으로도 못 돈다: 2초까지는 막은 것에서 물러나며 자리를 만든다. 그래도 좁으면 그냥 돌린다
    const p = { x: b.x, z: b.z }; crew.env.push(p, 1.7, b.y); const w = hypot(p.x - b.x, p.z - b.z), k = min(1, .9 * job.dt / (w || 1));
    if (w < .04 || (job.shift = (job.shift || 0) + job.dt) > 2) return d;
    b.x += (p.x - b.x) * k; b.z += (p.z - b.z) * k; crew.env.push(b, b.r * .9, b.y); b.stuck = 0; return 0;
  }
  // 밀고 가는 들것 곁에서 걸을 자리: 옆이 막혔으면 반대쪽, 둘 다 막혔으면 미는 사람 뒤
  function flank(b, s, ahead, bag = false) { // 들것이 오른쪽에 있으면 든 가방이 끼지 않게 더 떨어진다
    const h = sin(b.yaw), k = cos(b.yaw), shut = crew.env.test(b.y, .28, []);
    for (const q of [s, -s]) { const w = (bag && q > 0 ? .95 : .73) * q, p = [b.x + k * w + h * ahead, b.z - h * w + k * ahead]; if (!shut(...p) && crew.env.open([b.x, b.z], p, b.y)) return p; }
    return [b.x - h * 2.3, b.z - k * 2.3];
  }
  const beside = (q, s, off, along = .38) => [q.x + q.hx * along + q.hz * off * s, q.z + q.hz * along - q.hx * off * s];

  // ---- 두 사람이 할 일. yield마다 한 프레임 ----
  const wait = function* (job, sec) { for (let t = 0; t < sec; t += job.dt) yield; };
  const walk = function* (job, m, x, z, o, limit = 45) { for (let t = 0; t < limit; t += job.dt) { if (m.go(x, z, o) && !m.down) return !m.lost; yield; } m.stop(); return false; };
  const ready = function* (m) { while (!m.ready || m.down) yield; };

  // 환자에게 먼저 가는 사람
  function* medic(job) {
    const { m, e } = job; yield* ready(m); yield* wait(job, .5);
    job.carry = true;
    const spot = sides(job, m); job.side = spot.s; let q = body(e);
    while (alive(job)) { // 환자가 밀려나면 따라간다
      q = body(e); const [x, z] = beside(q, spot.s, spot.off, spot.along);
      if (m.go(x, z, { speed: HURRY, near: .1, face: [q.cx, q.cz] }) && !m.down) break;
      yield;
    }
    if (alive(job)) {
      const far = hypot(m.x - q.cx, m.z - q.cz);
      if (far > 3.5) { job.away = true; if (e.who === 'player') toast?.('🚑 구급대원이 닿을 수 없는 곳입니다'); }
      else {
        list().treat(e.id, job.id); job.kneel = 0; if (e.who === 'player') toast?.('🚑 구급대원이 응급처치를 하고 있습니다');
        yield* bagDown(job, q);
        const me = onSpot(job);
        while (alive(job) && !(me ? job.kneel > CARE_ME : job.go)) {
          yield; if (m.down) { m.act(null); continue; }
          q = body(e); job.kneel += job.dt; m.face([q.cx, q.cz]);
          m.act('tend', { arg: { p: m.local(q.cx, q.y + .17, q.cz), press: job.kneel % 9 > 5.5 } });
        }
        m.act(null);
        if (me && alive(job)) { job.done = true; list().finish(e.id, job.id); toast?.('🚑 응급처치가 끝났습니다. 조심해서 움직이세요'); }
        else if (alive(job) && !job.loaded) yield* lift(job);
      }
    }
    yield* bagUp(job); job.left = true;
    // 들것 곁을 따라 돌아와 뒷문을 닫는 것을 돕고 옆문으로 탄다
    while (job.b && !job.b.inside && !job.stowed && !job.end) {
      if (job.bedOut) m.go(...flank(job.b, -job.side, .5, true), { speed: ROLL + .5, near: .5 }); else break;
      yield;
    }
    const [x, z] = job.run.place(...SEATS(job)[1]);
    yield* walk(job, m, x, z, { speed: WALK, near: .5, face: facing(job) });
    while (!job.stowed) yield;
    job.bag.o.visible = false; m.remove(); job.people.splice(job.people.indexOf(m), 1);
  }
  // 가방을 오른손 옆 땅에 내려놓는다. 손이 땅까지 가는 동안은 손에 들려 있다
  function* bagDown(job, q) {
    const { m, bag } = job, yaw = atan2(q.cx - m.x, q.cz - m.z), s = sin(yaw), k = cos(yaw), shut = crew.env.test(m.y, .2, []);
    let [x, z] = [m.x - k * .42 + s * .12, m.z + s * .42 + k * .12]; if (shut(x, z)) [x, z] = [m.x + q.hx * .62, m.z + q.hz * .62];
    const y = crew.env.height(x, z, m.y), at = [x, Number.isFinite(y) ? y : m.y, z]; m.face([q.cx, q.cz]);
    for (let t = 0; t < .8 && !job.end && !m.down; t += job.dt) { m.act('pick_up', { arg: { point: m.local(x, at[1] + GRIP - .04, z), k: t / .7 } }); yield; }
    job.carry = false; bag.o.position.set(...at); bag.o.rotation.y = yaw - PI / 2; m.act(null);
  }
  // 놓아둔 가방을 다시 든다. 멀면 다가가서
  function* bagUp(job) {
    const { m, bag } = job, p = bag.o.position; if (job.carry || job.end) return;
    if (hypot(p.x - m.x, p.z - m.z) > .7) yield* walk(job, m, p.x, p.z, { speed: WALK, near: .5, face: [p.x, p.z] }, 4);
    for (let t = 0; t < 1 && !job.end && !m.down; t += job.dt) { if (t > .45) job.carry = true; m.act('pick_up', { arg: { point: m.local(p.x, crew.env.height(p.x, p.z, m.y) + GRIP - .04, p.z), k: t < .5 ? t / .4 : (1 - t) / .5 } }); yield; }
    job.carry = true; m.act(null);
  }
  // 대원이 다 움직인 뒤에 가방을 손에 맞춘다. 몸이 아직 안 보이면 가방도 안 보인다. 차에 치이면 그 자리에 떨어진다
  const palm = [0, 0, 0];
  function hang(job) {
    const { m, bag: { o } } = job, held = job.carry && !m.gone && !m.down; if (m.gone) return; m.carry(held);
    if (held) { const g = m.grip(palm), s = sin(m.yaw), k = cos(m.yaw); o.visible = !!g; if (g) { o.position.set(g[0] - k * .03, g[1] - GRIP, g[2] + s * .03); o.rotation.y = m.yaw - PI / 2; } }
    else if (job.carry) { const y = crew.env.height(o.position.x, o.position.z, m.y); if (Number.isFinite(y)) o.position.y = y; }
  }
  // 땅에서 들것으로: 두 사람이 양쪽에서 들어 옮기고 받침을 올린다
  function* lift(job) {
    const { a, m, b, e } = job, from = { x: e.x, y: e.y, z: e.z, yaw: e.yaw }, C = list(), m0 = [m.x, m.z]; job.lifting = true;
    for (let t = 0; t < 1.5 && alive(job); t += job.dt) {
      const k = ease(t / 1.5), up = sin(PI * min(1, t / 1.5)) * .10, to = onBed(job), yaw = from.yaw + atan2(sin(to.yaw - from.yaw), cos(to.yaw - from.yaw)) * k; // 들것이 돌아서 있으면 몸도 함께 돌린다
      C.place(e.id, job.id, { x: mix(from.x, to.x, k), y: mix(from.y, to.y, k) + up, z: mix(from.z, to.z, k), yaw });
      { const q = body({ ...to, yaw }), p = beside(q, job.side, .74, .2), [x, z] = crew.env.open([to.x, to.z], p, e.y) ? p : m0; m.hold = { x: mix(m0[0], x, k), z: mix(m0[1], z, k), yaw: atan2(q.cx - x, q.cz - z), v: 0 }; } // 받치고 함께 다가간다
      for (const p of [a, m]) p.act('push_bed', { arg: { p: p.local(mix(from.x, to.x, k), mix(from.y, to.y, k) + up + .12, mix(from.z, to.z, k)), wide: .26 } });
      yield;
    }
    if (alive(job)) { list().treat(job.e.id, job.id); /* 실었다: 먼 차까지 밀고 갈 시간을 다시 센다 */ job.loaded = true; job.lifting = false; click(job.b); }
    m.hold = null; m.act(null); a.act(null);
  }
  const onBed = job => { const b = job.b; return { x: b.x, y: b.y + b.h + .035, z: b.z, yaw: b.yaw + PI }; };

  // 곁에 댄 들것을 낮추고, 옮겨 싣고, 다시 올린다. 끝나면 job.loaded
  function* take(job, q, s) {
    const { a, b, e } = job; if (hypot(b.x - q.x, b.z - q.z) >= 2.4) { job.go = true; job.away = true; return; } // 바로 곁까지 못 왔다: 들어서 옮긴다
    for (let t = 0; t < 1.1; t += job.dt) { b.h = mix(HIGH, LOW, ease(t / 1.1)); push(job); yield; }
    a.hold = null; const w = beside(body(e), s, 1.42, .25), [x, z] = crew.env.open([b.x, b.z], w, b.y) ? w : foot(b); yield* walk(job, a, x, z, { speed: WALK, near: .3, face: [q.cx, q.cz] }, 8);
    const t0 = job.kneel || 0; while (alive(job) && !((job.kneel || 0) > t0 + CARE)) yield;
    for (let t = 0; t < 40 && alive(job) && e.who === 'player' && !job.held && dispatch.custody?.coming; t += job.dt) yield; // 다 온 경찰을 기다린다
    job.go = true; while (alive(job) && !job.loaded) yield;
    a.act(null); const [fx, fz] = foot(b); yield* walk(job, a, fx, fz, { speed: WALK, near: .25, face: b.yaw }, 8);
    for (let t = 0; t < 1.2; t += job.dt) { b.h = mix(LOW, HIGH, ease(t / 1.2)); push(job); yield; }
  }
  // 들것 없이 부축해 태운다: 잠깐 어두워진 사이 차 안에 누워 있다(단순화)
  function* aided(job) {
    dark().then(b => { if (!job.end) b?.shade(true); }); yield* wait(job, 1.2); if (alive(job)) { job.loaded = job.go = true; } yield* wait(job, .4); dark().then(b => b?.shade(false));
  }
  // 걸어온 구조대의 들것 담당: 밀고 와서, 싣고, 온 쪽으로 밀고 간다. 거기서 병원으로 넘어간다
  function* onFoot(job) {
    const { a, b, e, run } = job; yield* ready(a);
    for (let t = 0; job.side == null && t < 5; t += job.dt) yield;
    const q = body(e), { x: tx, z: tz, yaw: ty, s } = dock(job); yield* roll(job, tx, tz, ty, () => alive(job) && !job.away);
    if (alive(job) && !job.away) {
      if (hypot(b.x - q.x, b.z - q.z) < 2.4) yield* take(job, q, s);
      else { while (alive(job) && !job.away && !((job.kneel || 0) > CARE)) yield; if (alive(job) && !job.away) { yield* aided(job); b.h = HIGH; } } // 들것이 못 간 데까지는 안아 옮긴다
    }
    if (job.loaded && alive(job)) board(job); else if (alive(job)) list().release(e.id, job.id);
    const on = () => !job.end && !(job.trip?.over), [ox, oz] = run.place(0, 0); yield* roll(job, ox, oz, facing(job) + PI, on);
    if (job.trip && !job.trip.over) job.trip.end('there'); else if (!job.end) run.release();
  }
  // 뒷문을 열고 들것을 다루는 사람
  function* helper(job) {
    const { a, b, e, van, run } = job, y = facing(job); yield* ready(a); yield* wait(job, .3);
    const [rx, rz] = run.place(.55, -3.15);
    yield* walk(job, a, rx, rz, { speed: HURRY, near: .3, face: y });
    a.act('open_door', { side: 'R' }); yield* doors(job, 1);
    job.bed.o.visible = true; a.act(null);
    // 뒤에 선 차 때문에 꺼낼 자리가 없으면 들것 없이 간다
    let room = false; for (let t = 0; t < 12 && !room; t += job.dt) { room = free(job); if (!room) yield; }
    if (room && !job.away) {
      yield* slide(job, job.kit?.inn ?? IN, OUT, 1.9);
      job.bedOut = true;
      const q = body(e);
      if (alive(job)) {
        const { x: tx, z: tz, yaw: ty, s } = dock(job); yield* roll(job, tx, tz, ty, () => alive(job) && !job.away);
        if (alive(job) && !onSpot(job) && !job.away) {
          yield* take(job, q, s);
        } else if (onSpot(job)) while (alive(job) && !job.done && !job.away) { push(job); yield; }
      }
      yield* loadBed(job, y); job.bedOut = false;
    } else if (!onSpot(job)) { const t0 = job.t; while (alive(job) && !job.away && !((job.kneel || 0) > CARE + 4) && job.t < t0 + 70) yield; }
    a.hold = null; a.act(null);
    if (!job.loaded && alive(job) && !onSpot(job)) {
      if (e.who === 'player' && job.kneel > 0) yield* aided(job); // 들것을 댈 수 없었다: 부축해 태운다
      else { job.kneel > 0 ? list().finish(e.id, job.id) : list().release(e.id, job.id); job.away = true; } // 시민은 현장에서 치료를 마친다. 닿지 못했으면 놓아준다
    }
    { const [x, z] = run.place(.55, -3.15); yield* walk(job, a, x, z, { speed: WALK, near: .3, face: y }, 10); }
    a.act('open_door', { side: 'R' }); yield* doors(job, 0); a.act(null);
    job.bed.o.visible = false;
    if (job.ride && job.loaded && alive(job)) board(job); else if (job.loaded && alive(job)) sent(job);
    { const [x, z] = run.place(...SEATS(job)[0]); yield* walk(job, a, x, z, { speed: WALK, near: .5, face: y }, 15); }
    a.remove(); job.people.splice(job.people.indexOf(a), 1); job.stowed = true;
    while (job.people.length) yield;
    yield* wait(job, .6); closed(job);
  }
  /** 시민을 태웠다: 목록에서 빠지고 그 병원 응급실에 눕는다 */
  function sent(job) {
    const { e, run } = job, [x, z] = run.place(0, 0); list().finish(e.id, job.id, { away: true }); er().then(q => q?.admit(e, hospital(job)));
    if (hypot(x - st.pos.x, z - st.pos.z) < 60 && !(dispatch.now - saidOff < 20)) { saidOff = dispatch.now; toast?.('🚑 환자를 태우고 병원으로 출발합니다'); }
  }
  // 모두 타고 문을 닫았다: 떠난다
  function closed(job) {
    const { run } = job; job.done = true; job.van.dispose(); job.van = null; for (const k of ['gear', 'bed', 'bag']) { job[k].dispose(); } if (job.trip && !job.trip.over) return leave(job);
    const to = job.loaded && hospital(job); run.release(to && to !== run.base ? { siren: true, home: to } : { siren: !!job.loaded });
  }
  // ---- 플레이어를 태우고 병원까지 ----
  // 문을 닫은 때부터 병원 앞에 설 때까지. 차 안의 몸은 보이지 않고 카메라는 차를 따라간다
  function board(job) {
    const { run, e } = job, C = list(); job.base = hospital(job); /* 보낸 곳은 길을 찾은 뒤에 정해진다 */ C.finish(e.id, job.id, { away: true }); C.setHp('player', WOUNDED); if (job.held) job.far = false;
    job.trip = ride?.({
      id: job.id, ag: run.ag, title: job.held?.title || job.kit?.title || (job.far ? '섬 밖 병원으로 옮기고 있어요' : '구급차로 응급실에 가고 있어요'), locked: !!job.held, to: job.base, dist: job.kit?.dist || 9, air: job.kit?.by === 'heli',
      pose: function () { if (job.unload) return { ...onBed(job), cam: job.kit ? facing(job) + .7 : job.b.yaw, visible: true, doing: { do: 'on_stretcher', still: true, lie: true, off: true } }; if (job.kit?.foot) return { ...onBed(job), visible: true, doing: { do: 'on_stretcher', still: true, lie: true, off: true } }; if (job.kit) return job.kit.pose(); const [x, z] = run.place(0, IN), m = run.ag.motion; return { x, y: m[5] + FLOOR + ABOARD, z, yaw: m[9], visible: false, doing: { do: 'on_stretcher', still: true, lie: true, off: true } }; },
      onEnd: why => arriveAt(job, why),
    }) || null;
    if (job.held) { job.held.boarded(job); if (!job.kit) job.trip?.free(false); } job.trip?.line(job.base.name); if (!job.trip) arriveAt(job, 'skip');
  }
  function leave(job) {
    if (job.pend = !!job.held && !job.held.ready()) return; // 앞장설 순찰차가 나올 때까지 기다린다
    if (job.held) job.trip?.free(true);
    const skip = () => { if (job.trip && !job.trip.over) job.trip.end('stuck'); };
    if (job.far) { job.sail = SAIL; if (!job.run.base || job.run.goTo(job.run.base, { along: 0, siren: true, onStop: skip, onFail: skip }) === false) skip(); return; } // 배로 갈아타는 장면은 보여 주지 않는다(단순화)
    if (job.run.goTo(job.base, { along: 0, siren: true, onStop: () => { if (job.kit?.foot) job.trip?.end('there'); else if (job.kit) unload(job); else job.scripts = [driveIn(job)]; }, onFail: skip }) === false) skip();
  }
  // ---- 병원 앞에서 내리기 ----
  // 문이 길에서 멀면 경내로 들어간다. 차를 연 뒤가 아니라서 step이 따로 돌린다
  function* driveIn(job) {
    for (let t = 0; t < 40 && job.held?.wait?.(); t += job.dt) yield; // 앞장선 순찰차가 먼저 들어간다
    const { run } = job, it = wayIn(c, run.ag, doorway(job.base, true) || job.base); let r, there = false; while (!(r = it.next()).done) yield;
    const room = job.held?.room?.() || 0, line = r.value && room ? trim(r.value, room) : r.value; // 앞장선 차가 문 앞에 서 있으면 그 뒤에 선다
    if (line?.length > 1 && run.enter(line, () => { there = true; })) { job.trip?.left(false); for (let t = 0; t < 70 && !there; t += job.dt) yield; }
    unload(job);
  }
  function unload(job) {
    const { run, kit } = job, m = run.ag.motion, dress = wearOf(job); if (!job.trip || job.trip.over) return; if (job.held) return job.trip.end('there');
    unpack(job); job.unload = { t: 0, done: false }; job.carry = false; job.bed.o.visible = true; job.trip.title('병원에 도착했습니다'); job.trip.left(false); st.camDist = kit ? 9 : 6.5; // 옥상에서는 헬기 문 바깥에서 본다
    const [p, q] = SEATS(job).map(s => run.place(...s)), put = (k, [x, z]) => crew.add({ id: `${job.id}-${k}-in`, dress, x, z, y: m[5], yaw: m[9] });
    job.a = put('a', p); job.m = put('b', q); job.people = [job.a, job.m];
    if (kit) for (const w of [...job.people, job.b]) w.settle = () => {}; // 헬기장은 납작하다: 지붕 자료의 높이로 내려앉지 않게
    job.scripts = [wheel(job), follow(job)];
  }
  // 뒷문을 열고 들것을 꺼내 병원 문까지 민다
  function* wheel(job) {
    const { a, b, run, kit } = job, y = facing(job); yield* until(job, () => a.ready && !a.down, 6); yield* wait(job, .3);
    { const [x, z] = run.place(.55, -3.15); yield* walk(job, a, x, z, { speed: WALK, near: .3, face: y }, 12); }
    a.act('open_door', { side: 'R' }); yield* doors(job, 1); a.act(null); yield* until(job, () => free(job), 5);
    yield* slide(job, kit?.inn ?? IN, OUT, 2.1); job.bedOut = true; job.trip?.title('응급실로 들어가는 중');
    const gate = kit ? null : doorway(job.base) || job.base, way = kit ? run.place(0, OUT - PAD_WALK) : gate ? [gate.x, gate.z] : null, to = way && atan2(way[0] - b.x, way[1] - b.z);
    if (way && hypot(way[0] - b.x, way[1] - b.z) > 1) { const t0 = job.t; yield* roll(job, way[0], way[1], gate?.yaw != null ? gate.yaw + PI : to, () => job.t - t0 < ROLL_IN && !(b.at && b.goal)); } // 닿을 길이 없으면 갈 수 있는 데까지
    b.v = 0; if (a.hold) a.hold.v = 0; job.unload.done = true; hand(job); while (!job.end) yield;
  }
  // 들것 곁을 걷는 사람
  function* follow(job) {
    const { m, b, run } = job; yield* until(job, () => m.ready && !m.down, 6);
    { const [x, z] = run.place(-1.25, -3.6); yield* walk(job, m, x, z, { speed: WALK, near: .3, face: [b.x, b.z] }, 12); }
    while (!job.bedOut) { m.face([b.x, b.z]); yield; }
    while (!job.end) { m.go(...flank(b, 1, .35), { speed: ROLL + .5, near: .3, face: job.unload.done ? [b.x, b.z] : b.yaw }); yield; }
  }
  const until = function* (job, f, sec) { for (let t = 0; t < sec; t += job.dt) { if (f()) return true; yield; } return false; };
  // 문 앞이다. 화면이 가려질 때까지 들것에 누워 있다가 응급실에서 이어진다
  function hand(job) {
    const { base, b, kit } = job; if (job.trip.over) return; if (kit) return job.trip.end('there');
    const covered = () => { job.handed = true; if (!job.trip.over) job.trip.end('there'); };
    er().then(q => q?.arrive({ base, at: [b.x, b.z], by: 'ambulance', covered })).then(ok => { if (!ok && !job.handed && !job.trip.over) job.trip.end('there'); });
  }

  // 'there' 병원 앞에 섰다, 'skip' 건너뛰었다, 'stuck' 길이 막혔다, 'lost' 플레이어가 떠났거나 차가 없어졌다
  function arriveAt(job, why) {
    const { run, base } = job, at = why === 'there' && !job.kit ? run.place(-2.1, -1) : null; // 내리는 자리: 차 오른쪽, 길가
    if (at && job.held && !job.van) { [st.pos.x, st.pos.z] = at; job.held.arrived(why, run); return; } // 경찰이 내려 준 뒤에 떠난다
    if (run.state !== 'end' && (job.unload || !job.van || job.kit?.foot)) run.release({ siren: false }); else if (run.state !== 'end') job.loaded = false; // 아직 문을 닫는 중이면 대원들이 마저 하고 떠난다
    if (job.held) { job.held.arrived(why); return; }
    if (why === 'lost' || job.handed) return;
    if (job.far || job.kit?.foot) toast?.(dispatch.island?.(run.ag.motion[4], run.ag.motion[6]) ? `🚢 섬에서 길로 갈 수 있는 응급실이 없어 해양경찰 배로 ${base.name}까지 옮겼습니다` : `🚑 119 구조대가 ${base.name}까지 옮겼습니다`);
    er().then(q => q ? q.arrive({ base, at, by: job.kit?.by || 'ambulance' }) : st.mode === 'walk' && list()?.setHp('player', 80));
  }
  // 들것 바퀴가 구르는 소리와 걸쇠 소리
  const rolling = (b, v) => { if (v > .15) globalThis.__koopSfx?.hold?.('bed_roll', .34 * min(1, v / 1.6), b.x, b.z, { rate: .8 + .25 * min(1, v / 2), far: 45 }); }, click = (b, g = .4) => globalThis.__koopSfx?.cue?.('latch', g, b.x, b.z, { late: true });
  function* doors(job, to) { const from = job.van.open, m = job.run.ag.motion; if (!job.kit) globalThis.__koopSfx?.cue?.(to ? 'door_open' : 'door_close', .5, m[4], m[6], { rate: .85, delay: to ? 0 : .7 }); for (let t = 0; t < 1.1; t += job.dt) { job.van.swing(mix(from, to, t / 1.1)); yield; } job.van.swing(to); }
  // 들것을 밀고 당기는 손: 발 쪽 손잡이
  const foot = b => [b.x - sin(b.yaw) * (BED / 2 + .17 + .50), b.z - cos(b.yaw) * (BED / 2 + .17 + .50)];
  function push(job, back = 1) {
    const { a, b } = job; if (a.down) { a.hold = null; return; }
    const [x, z] = foot(b), hx = b.x - sin(b.yaw) * (BED / 2 + .17), hz = b.z - cos(b.yaw) * (BED / 2 + .17);
    a.hold = { x, z, yaw: b.yaw, v: b.v * back }; a.act('push_bed', { arg: { p: a.local(hx, (b.inside ? a.y + max(.70, b.h + b.y - a.y) : b.y + b.h) + .08, hz) } });
  }
  function free(job) {
    const [x, z] = job.run.place(0, OUT), mine = job.run.ag.motion;
    const cars = crew.env.cars(x, z, 12).filter(q => hypot(q[0] - mine[4], q[1] - mine[6]) > .5), t = crew.env.test(mine[5], .35, cars), f = [sin(mine[9]), cos(mine[9])];
    return ![-.7, 0, .5].some(k => t(x + f[0] * k, z + f[1] * k));
  }
  // 환자를 옮기는 사이 뒷문 앞에 차가 서면 잠시 기다렸다가 길을 한 번 더 찾는다.
  function* loadBed(job, yaw) {
    const { a, b, run } = job, [x, z] = run.place(0, OUT), inside = job.kit?.inn ?? IN;
    const canLoad = () => b.at && hypot(x - b.x, z - b.z) < 1 && crew.env.open([b.x, b.z], [x, z], b.y) && free(job);
    yield* roll(job, x, z, yaw, () => true);
    let room = canLoad();
    if (!room && job.loaded && alive(job)) {
      b.stop(); push(job); yield* wait(job, 1);
      const until = job.t + 6;
      yield* roll(job, x, z, yaw, () => job.t < until);
      room = canLoad();
    }
    if (!room) {
      // 닿지 못하면 환자를 벽 너머로 옮기지 않고 helper의 현장 치료나 부축으로 이어진다.
      job.loaded = false; job.bed.o.visible = false; aboard(job, inside); return;
    }
    // 길 찾기가 끝나는 지점에서 문턱까지 남은 거리를 초속 1 m로 맞춘다.
    const ox = b.x, oz = b.z, gap = hypot(x - ox, z - oz);
    for (let t = job.dt; t < gap; t += job.dt) {
      if (a.down) yield* ready(a);
      b.x = mix(ox, x, t / gap); b.z = mix(oz, z, t / gap); b.v = 1; push(job); rolling(b, b.v); yield;
    }
    yield* slide(job, OUT, inside, 2.1);
  }
  function* slide(job, from, to, sec) {
    const { a, b } = job;
    aboard(job, from);
    // 손잡이를 쥐고 있는 대원은 매 프레임 들것을 따라가며 보행 목표가 지워진다.
    // 꺼낼 때나 손잡이를 놓쳤을 때만 걸어서 자리를 잡는다.
    if (to < from || !a.hold || a.down) {
      a.hold = null;
      const [sx, sz] = from < to ? foot(b) : job.run.place(...(job.kit?.pull || [0, -3.5]));
      yield* walk(job, a, sx, sz, { speed: WALK, near: .25, face: facing(job) }, 8);
    }
    const x0 = a.x, z0 = a.z;
    for (let t = 0; t < sec; t += job.dt) {
      const k = ease(t / sec), was = b.ahead; aboard(job, mix(from, to, k)); b.v = 0; const sp = (b.ahead - was) / max(1e-3, job.dt); b.v = Math.abs(sp); rolling(b, Math.abs(sp)); if (b.turned) { if (a.hold) a.hold.v = 0; } else push(job, 1); // 안에서 돌아가는 들것은 받침이 돌린다
      if (a.hold && !b.turned) { // 안쪽 깊이 있을 때는 문턱 밖에 서서 팔만 뻗는다
        const m = job.run.ag.motion, d = (a.hold.x - m[4]) * m[7] + (a.hold.z - m[6]) * m[8], over = d + 3.05;
        if (over > 0) { a.hold.x -= m[7] * over; a.hold.z -= m[8] * over; a.hold.v = 0; }
        const s = min(1, t / .4); a.hold.x = mix(x0, a.hold.x, s); a.hold.z = mix(z0, a.hold.z, s);
      }
      yield;
    }
    aboard(job, to);
  }
  // 벽 앞에서 들것 중심은 지나가도 꺾는 순간 머리나 발 쪽이 걸릴 수 있다.
  const ends = [.90, -.90, .53, -.53], tip = { x: 0, z: 0 };
  function clearEnds(b, dt) {
    const hx = sin(b.yaw), hz = cos(b.yaw);
    for (const d of ends) {
      const x = tip.x = b.x + hx * d, z = tip.z = b.z + hz * d;
      if (!crew.env.push(tip, .22, b.y)) continue;
      const dx = tip.x - x, dz = tip.z - z;
      const k = min(1, ROLL * dt / (hypot(dx, dz) || 1));
      b.x += dx * k; b.z += dz * k; crew.env.push(b, b.r * .9, b.y);
      break;
    }
  }
  // 들것을 목표까지 민다: 들것이 길을 찾아 가고 사람은 발 쪽에 붙어 걷는다. 다 와서 방향을 맞춘다
  function* roll(job, x, z, yaw, on) {
    const { b } = job; b.inside = false; b.h = HIGH; b.tuck = 0; job.arc = null; job.shift = 0;
    let aligned = !job.loaded;
    for (let t = 0; t < 60 && on(); t += job.dt) {
      if (job.a.down) { b.v = 0; yield; continue; }
      const before = b.yaw;
      // 환자가 타면 처음에 들것의 긴 쪽을 길에 맞춘다. 막혀도 5초 뒤에는 보행기의 우회를 쓴다.
      b.go(x, z, { speed: aligned || t > 5 ? ROLL : 0, near: .22, face: yaw }); b.step(job.dt);
      if (!aligned && b.path?.length) {
        const [px, pz] = b.path[0];
        aligned = cos(atan2(px - b.x, pz - b.z) - b.yaw) > cos(.3);
      }
      // 곧게 속도가 붙었을 때는 이미 길을 확인했다. 제동하거나 돌 때만 양끝을 더 본다.
      if (b.v < ROLL * .9 || Math.abs(b.yaw - before) > .25 * job.dt) clearEnds(b, job.dt);
      push(job); rolling(b, b.v);
      if (b.at && Math.abs(atan2(sin(yaw - b.yaw), cos(yaw - b.yaw))) < .06) break;
      yield;
    }
    b.v = 0;
  }

  // ---- 한 프레임 ----
  function step(job, dt, addOb) {
    job.dt = dt; job.t += dt;
    const { run, e } = job;
    if (!job.told && !run.job && (run.plan || !run.away)) { // 어디서 오는지 정해지면 알린다
      job.told = true; const from = run.base?.name, by = witness.calls.get('fallen:' + e.id)?.by;
      if (e.who === 'player') toast?.(police() && !by ? '🚑 경찰이 무전으로 구급차를 불렀습니다' : by ? from ? `🚑 지나가던 시민이 119에 신고해 ${from}에서 구급차가 출동했습니다. 잠시만 기다리세요` : '🚑 지나가던 시민이 119에 신고해 구급차가 출동했습니다. 잠시만 기다리세요'
        : from ? `🚑 ${from}에서 구급차가 출동했습니다. 잠시만 기다리세요` : '🚑 119 구급차가 출동했습니다. 잠시만 기다리세요');
    }
    if (job.trip) { if (!job.trip.over) { list()?.setHp('player', WOUNDED); job.trip.step(dt); if (job.sail && (job.sail -= dt) <= 0 && !job.trip.over) job.trip.end('stuck'); if (run.left > 0 && !job.van && !job.unload && !job.far) job.trip.left?.(run.left); if (job.pend) leave(job); } if (!job.van) { if (run.state === 'there' || run.state === 'enter') job.scripts[0]?.next(); return; } }
    if (run.state === 'drive') { // 환자가 일어나거나 사라졌으면 돌아간다
      if (!alive(job)) { job.end = true; jobs.splice(jobs.indexOf(job), 1); run.release(); return; }
      if (hypot(e.x - job.x, e.z - job.z) > 4) run.aim(job.x = e.x, job.z = e.z);
    }
    // 뒤따르던 차가 들것을 꺼낼 자리를 남기고 서게 한다
    if (!job.kit && (run.state === 'there' || run.left < 45)) { const [x, z] = run.place(0, -6.6); addOb?.(x, run.ag.motion[5], z, 1, 1, run); }
    if (job.early) { // 차가 자리를 잡았거나 들것이 필요해지면 나머지 한 사람이 내린다
      if (!run.tuck || (!alive(job) || (job.kneel || 0) > CARE * .5 || job.away) && run.settle()) arrived(job);
      else { job.scripts[0].next(); return; }
    }
    if (!job.b) return;
    for (const s of job.scripts) if (!job.end) s.next();
    if (job.end || !job.van) return; const { b, bed, van } = job;
    bed.set(b.h, b.tuck); bed.o.position.set(b.x, b.y, b.z); bed.o.rotation.set(0, b.yaw, 0);
    if (job.bedOut && !b.inside) addOb?.(b.x, b.y, b.z, .8, 1, run);
    if (job.loaded && alive(job)) list().place(e.id, job.id, onBed(job));
    van.step();
  }
  /** 이 출동의 환자를 경찰이 맡는다: held는 custody-ambulance.js 참고 */
  const holdFor = (job, held) => { job.held = held; if (job.run.goTo && !job.loaded) { job.ride = true; carrying(); } };
  let room = null, roomT = 6; // 병원 자료가 있는 지역에서는 응급실에 걸어서도 들어간다
  const api = {
    jobs, crew, hold: holdFor, get air() { return air; }, get er() { return room; },
    frame(dt, now, addOb) {
      if (room) room.frame(); else if ((roomT -= dt) <= 0) { roomT = 5; if (ER || dispatch.bases?.('hospital')?.length) er().then(q => { room = q || null; }); }
      if ((look -= dt) <= 0) { look = 1; watch(now); mat.emissive.setRGB(1, .95, .86); mat.emissiveIntensity = .20 * (c.night?.() || 0); }
      for (const job of [...jobs]) { try { step(job, dt, addOb); } catch (err) { console.warn('[ambulance]', err); job.run.cancel(); } }
      air?.frame(dt); team?.frame(dt); crew.frame(dt, addOb);
      for (const job of jobs) if (job.van || job.early) { if (job.m) hang(job); job.gear?.step(); }
    },
    dispose() { for (const job of [...jobs]) over(job, 'cancel'); ears?.off(); team?.dispose(); air?.dispose(); crew.dispose(); mat.dispose(); },
  };
  dispatch.rescue = api;
  return api;
}
