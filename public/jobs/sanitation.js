import { rideWithDriver } from './sanitation-rider.js';
import { createCrew } from './sanitation-crew.js';
import { buildDepot, depotFor } from './refuse-depot.js';
import { loader, TRUCK_CAPACITY } from '../traffic-ext/collection.js';
import { works } from './wear.js';
import { worth, SEC } from './pay.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const near = (a, b, r) => distance(a, b) <= r && Math.abs(a.y - b.y) < 1.2;
const size = { w: .49, h: .42, d: .45, bag: true };
const counts = ['야간 수거 0/3', '야간 수거 1/3', '야간 수거 2/3'];
const patrol = '밤에 수거차로 골목을 돌아보세요';

function truck(T, fleet, model, curb, cargo, credit, recruit) {
  const root = new T.Group();
  root.rotation.y = Math.PI;
  fleet.root.add(root);
  const hopper = loader(T, root, curb.bagSource());
  const crew = model && createCrew(root, model, curb, cargo, credit, recruit);
  return {
    model, curb, crew,
    draw(lift, first, dump) {
      root.visible = !first || !!crew?.outside;
      hopper.draw(cargo, Math.max(lift, crew?.lift || 0), crew?.carried(0), dump, crew?.carried(1));
    },
    dispose() { crew?.dispose(); hopper.dispose(); root.removeFromParent(); }
  };
}

export function create({ THREE: T, scene, st, hireCrew }, D) {
  const g = globalThis.__game, car = st.car, cargo = [];
  const mine = () => g.fleet?.isSanitationTruck && !car.wrecked;
  let partner;
  const rear = () => partner ? partner.point(0, -2.65) : ({ x: car.pos.x + Math.sin(car.yaw) * 2.65, y: car.pos.y, z: car.pos.z + Math.cos(car.yaw) * 2.65 });
  const parked = () => partner ? !!partner.ticket.motion && partner.ticket.waiting : mine() && Math.abs(car.speed) < .2;
  const walking = () => st.mode === 'walk' && !st.seat && parked();
  let held, rig, target, last, busy = false, stopped = false, press = 0, scan = 0;
  let depot, removeDepot, unloading = 0, retry = 0;
  const count = () => partner ? partner.ticket.loaded : cargo.length;
  const full = () => count() >= TRUCK_CAPACITY;
  const title = () => full() ? '쓰레기 처리장 3/3' : counts[count()];
  const height = (x, z) => g.surfaceAt?.(x, z, g.heightAt(x, z) + .5, .2) ?? g.heightAt(x, z);
  const inBay = () => {
    if (!depot || st.mode !== 'drive' || !parked() || Math.abs(car.pos.y - height(depot.x, depot.z)) > 1.6) return false;
    const x = car.pos.x - depot.x, z = car.pos.z - depot.z;
    return Math.abs(x * depot.dx + z * depot.dz) <= 2.2 &&
      Math.abs(x * depot.dz - z * depot.dx) <= Math.max(2, depot.w / 2 - .6);
  };
  function empty() {
    if (!stopped && full() && !unloading && inBay()) unloading = .001;
  }
  function deliver(dt) {
    if (!depot && (retry -= dt) <= 0) {
      depot = depotFor(g, car.pos);
      retry = 2;
    }
    if (!depot) return show('처리장을 찾으려면 큰길로 이동하세요');
    if (unloading) {
      if (!inBay()) unloading = 0;
      else if ((unloading += dt / 2.4) >= 1) {
        cargo.length = 0;
        unloading = scan = retry = 0;
        last = target = null;
        D.say('수거차를 비웠어요. 다시 수거하러 가세요');
        return show(patrol);
      } else return show('비우는 동안 정차 상태를 유지하세요', depot);
    }
    if (inBay()) return show('반입구에 도착했어요', depot, ['empty', '수거차 비우기', empty]);
    if (st.mode !== 'drive') return show('가득 찼어요. 수거차에 타세요', car.pos);
    show(distance(car.pos, depot) < 12 ? '처리장 반입구 중앙에 정차하세요' : '처리장까지 수거차를 운전하세요', depot);
  }
  function credit(bag) {
    if (!partner) cargo.push(bag);
    last = target = null; scan = 0;
    D.done({ base: worth('sanitation', SEC.sanitation()), xp: 70, text: '쓰레기봉투 적재 완료' });
  }
  function finish(item, loaded) {
    if (held !== item) return;
    held = null;
    if (g.loose.load === item.mesh) g.loose.letGo();
    item.mesh.removeFromParent(); item.mesh.dispose();
    if (loaded && item.ticket) loaded = item.ticket === partner?.ticket && item.ticket.add(item.bag);
    if (!loaded || !item.ticket) item.curb.release(item.bag, loaded);
    if (loaded) { press = 1; credit(item.bag); }
    last = target = null;
  }
  const free = () => g.loose && !g.loose.busy && !g.loose.load && !g.loose.held;
  const canPick = b => walking() && free() && near(st.pos, b, 1.65) && near(partner ? partner.point(0, 0) : car.pos, b, 16) && (!partner || partner.joined);
  async function pick() {
    const curb = scene.userData.curbBags, bag = target;
    if (busy || stopped || rig?.crew?.outside || full() || held || !bag || bag.player || !canPick(bag) || !curb?.take(bag)) return;
    busy = true;
    const source = curb.bagSource(), mesh = new T.InstancedMesh(source.geometry, source.material, 1);
    mesh.setColorAt(0, bag.color);
    mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(0, -size.h / 2, 0).scale(new T.Vector3(bag.s, bag.sy, bag.s)));
    mesh.position.set(bag.x, bag.y + size.h / 2, bag.z); scene.add(mesh);
    const item = held = { bag, mesh, curb, ticket: partner?.ticket };
    try {
      await g.loose.lift(mesh, size);
    } finally {
      busy = false;
      if (stopped || !walking() || g.loose.load !== mesh) finish(item, false);
      if (stopped && g.loose.load === mesh) g.loose.letGo();
    }
  }
  const canLoad = () => walking() && near(st.pos, rear(), 1.85);
  async function load() {
    if (stopped || busy || full() || !held || !canLoad() || g.loose.busy || g.loose.load !== held.mesh) return;
    const item = held, at = rear();
    busy = true;
    try {
      await g.loose.put({ ...at, y: at.y + .98 }, partner ? partner.yaw : car.yaw);
      if (!stopped && canLoad() && item.curb.held.has(item.bag.id) && !g.loose.load) finish(item, true);
    } finally {
      busy = false;
      if (held === item) finish(item, false);
    }
  }
  function join() {
    if (stopped || partner || held || busy || cargo.length || !parked() || rig?.crew?.outside || !free()) return;
    const ticket = scene.userData.curbBags?.route?.reserve?.();
    if (!ticket) return D.say('야간 수거차를 기다려 주세요');
    if (st.mode === 'drive') g.setMode('walk');
    partner = rideWithDriver(g, ticket);
    last = target = null; scan = 0;
  }
  function leave() {
    if (held) finish(held, false);
    partner?.leave(); partner = last = target = null; scan = 0;
  }
  function show(line, at, action) {
    const acts = action ? [action] : [];
    if (partner && !busy && !held && !partner.climbing) {
      if (!partner.riding) {
        const foot = partner.point(.94, -3.46);
        if (foot && free() && st.pos.distanceTo(foot) <= 2.1)
          acts.push(['board', '발판 올라타기', () => { if (!held && !busy && free()) partner?.board(); }]);
        acts.push(['leave', '동승 종료', leave]);
      }
    } else if (!partner && !held && !busy && !cargo.length && !rig?.crew?.outside && parked() &&
        g.setMode && scene.userData.curbBags?.available.size && scene.userData.curbBags.route?.reserve && free()) acts.push(['join', '동승 근무', join]);
    const key = [line, count(), ...acts.map(a => a[0])].join('|');
    if (key === last) { if (at) D.move(at.x, at.z); return; }
    last = key;
    D.show({ name: title(), line, x: at?.x, z: at?.z, acts });
  }
  function street() {
    const { ticket } = partner, foot = partner.point(.94, -3.46);
    if (!foot) return show('야간 수거차를 기다려 주세요');
    if (partner.climbing) return show('발판을 오르내리는 중');
    if (partner.riding) {
      if (ticket.waiting) return show('정차했어요. 내려서 수거하세요', null, ['down', '발판에서 내리기', partner.down]);
      if (full() || ticket.transferring) return show('처리장으로 이동 중이에요');
      return show('봉투가 보이면 기사가 정차해요', null, ['halt', '정차 요청', () => ticket.stop()]);
    }
    if (!partner.joined || full() || !target || !near(partner.point(0, 0), target, 16))
      return show('기사님이 기다려요. 왼쪽 뒷발판으로 가세요', foot);
    return pickupHint();
  }
  function pickupHint() {
    if (!free()) return show('먼저 양손을 비우세요', target);
    if (!canPick(target)) return show('길가의 봉투로 걸어가세요', target);
    show('봉투를 집어 수거차로 가져가세요', target, ['pick', '봉투 집기', pick]);
  }
  function step(dt) {
    if (stopped) return;
    // The hand animation temporarily owns st.seat while lifting and loading.
    if (partner && (!partner.ticket.valid || st.mode !== 'walk' || g.traffic?.riding || (!busy && st.seat && !partner.riding))) leave();
    if (busy) return show('봉투를 옮기는 중');
    const curb = scene.userData.curbBags;
    if (held && (!walking() || held.curb !== curb || !curb.held.has(held.bag.id) || g.loose.load !== held.mesh)) finish(held, false);
    if (unloading && !mine()) unloading = 0;
    if (!partner && !mine()) return show('수거차가 없어요. 퇴근 후 다시 출근하세요');
    if (rig?.crew?.outside) return show(rig.crew.collecting ? '동료가 수거 중이에요. 잠시 기다리세요' : '동료가 다시 타고 있어요');
    if (!partner && full()) return deliver(dt);
    if (held) return canLoad() ? show('뒤쪽 적재대에 실으세요', rear(), ['load', '수거차에 싣기', load])
      : show('봉투를 들고 수거차 뒤로 가세요', rear());
    if (!curb) return show(patrol);
    const p = D.me();
    scan -= dt;
    if (scan <= 0 || (target && curb.available.get(target.id) !== target)) {
      scan = .45;
      let best = Infinity;
      target = null;
      for (const b of curb.available.values()) {
        if (b.player || Math.abs(b.y - p.y) > 5) continue;
        const d = distance(p, b);
        if (d < best) { best = d; target = b; }
      }
    }
    if (partner) return street();
    if (!target) return show(patrol);
    if (!near(car.pos, target, 16)) return show('수거차를 몰고 배출 장소로 가세요', target);
    if (!walking()) return show(rig?.crew?.ready ? '봉투 옆에 정차하면 동료가 수거해요' : '수거차를 세우고 내리세요', target);
    pickupHint();
  }
  return {
    get crewOutside() { return !!rig?.crew?.outside; },
    wear: works({ cloth: '#145446', vest: '#b4de49', gloves: '#e6e2cf', boots: true }),
    rest: () => ({ name: title(), line: patrol }), step,
    frame(dt) {
      if (depot) {
        const d = distance(D.me(), depot);
        if (!removeDepot && d < 110) removeDepot = buildDepot(T, scene, depot, height, g.streamer.collider.extra);
        if (d > 145 && removeDepot) { removeDepot(); removeDepot = null; }
        if (!full() && d > 145) depot = null;
      }
      const curb = scene.userData.curbBags;
      if (partner || !mine() || !curb || !g.fleet.root) { rig?.dispose(); rig = null; return; }
      const model = g.fleet.root.children.find(o => o.userData.sanitation);
      if (rig && (rig.model !== model || rig.curb !== curb)) { rig.dispose(); rig = null; }
      rig ??= truck(T, g.fleet, model, curb, cargo, credit, hireCrew);
      rig.crew?.update(dt, car, st.mode === 'drive' && parked() && !busy && !held && !full() && !unloading);
      press = Math.max(0, press - dt);
      rig.draw(Math.sin(Math.PI * (unloading || press)), !!g.cj?.fp, unloading);
    },
    stop() { stopped = true; removeDepot?.(); leave(); rig?.dispose(); }
  };
}
