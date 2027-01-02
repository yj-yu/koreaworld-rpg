import { snowFleet, winterSize } from '../traffic-ext/snow-truck.js';
import { crewSnow } from '../traffic-ext/night-services.js';
import '../people/snow-worker.js'; // the same two-handed push_snow gesture
import { works } from './wear.js';
import { worth, SEC } from './pay.js';

// Fleet faces -Z, the municipal model faces +Z. The fleet turns this group
// around and handles cab transforms, collisions and driving as for other trucks.
export function makePlough(T) {
  const model = new T.Group(), batch = snowFleet(T, model), identity = new T.Matrix4().elements;
  const pose = { player: true, tyre: 0, rotor: 0, clock: 0, lift: .16, load: 0 };
  model.userData.fleetId = 'snowplow';
  model.userData.seats = [[.61, 1.56, 1.28], [-.61, 1.56, 1.28]];
  model.userData.wheelContact = { front: 1.39, rear: -2.24, track: 1.95, r: .49 };
  model.plough = {
    dispose: batch.dispose,
    update(dt, speed, down, load, distance) {
      pose.clock += dt;
      pose.tyre = (pose.tyre + speed * dt / .49) % (2 * Math.PI);
      pose.lift = down ? Math.max(0, Math.abs(pose.lift) - dt * .5) : Math.min(.16, Math.abs(pose.lift) + dt * .5);
      if (speed < .1) pose.lift = -Math.abs(pose.lift);
      if (!pose.lift && speed > .3) pose.rotor = (pose.rotor + dt * 17) % (2 * Math.PI);
      pose.load = load;
      batch.begin();
      batch.add(pose, identity, 0, distance ** 2, 24 ** 2, 65 ** 2);
      return !pose.lift;
    }
  };
  model.plough.update(0, 0, false, 0, 0);
  return model;
}

// Keep a local history past eviction of short visual strips and clocking out.
// A new layer of falling snow can be worked again. Heights separate overpasses.
const history = new WeakMap();
function freshStrip({ marks, fall }, x, y, z, radius) {
  const i = Math.floor(x / 2), j = Math.floor(z / 2);
  for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) {
    const bucket = marks.get(u + ':' + v);
    if (!bucket) continue;
    for (const p of bucket) if (fall - p.fall < 90 && Math.abs(y - p.y) < 1.2 &&
        (x - p.x) ** 2 + (z - p.z) ** 2 < p.radius ** 2) return false;
  }
  const key = i + ':' + j;
  if (!marks.has(key)) {
    if (marks.size >= 2048) marks.delete(marks.keys().next().value);
    marks.set(key, []);
  }
  const bucket = marks.get(key);
  while (bucket.length && fall - bucket[0].fall >= 90) bucket.shift();
  bucket.push({ x, y, z, radius, fall });
  return true;
}

function push(tool, x, y, z, u, v, distance) {
  const list = tool.passes;
  let a = list.at(-1);
  if (!a || a !== tool.pushing || a.front + distance > 10 || u * a.u + v * a.v < .99 ||
      Math.abs((x - a.ax) * a.v - (z - a.az) * a.u) > .13) {
    const ax = x - u * distance, az = z - v * distance;
    a = { ax, az, x: ax + 5 * u, z: az + 5 * v, u, v, heights: Array(11).fill(y), front: 0 };
    if (list.length >= 3) list.shift();
    list.push(a);
  }
  a.age = 0;
  a.time = tool.time;
  a.front = Math.min(10, Math.max(a.front, (x - a.ax) * a.u + (z - a.az) * a.v));
  a.heights[Math.ceil(a.front)] = y;
  tool.pushing = a;
}

export function create({ st, scene, coll }, D) {
  const g = globalThis.__game, { car } = st;
  g.fleet.preparePlough(winterSize, makePlough);
  if (!history.has(scene)) history.set(scene, { marks: new Map(), fall: 0 });
  const ledger = history.get(scene);
  const driver = { ns: {} }, tool = { pos: st.pos, time: 0 };
  const pose = { do: 'push_snow', arg: { y: 1.03, z: .42, turn: 0 } };
  const ground = g.streamer.collider || coll;
  let down = true, shovelling = true, progress = 0, last, load = 0, shown, trail = 0;
  // Measure continuous forward travel, sampling the actual cutting edge at
  // fixed intervals. 1 m in the truck or 20 cm on foot earns one unit.
  function measure(x, y, z, u, v, forward, drive) {
    const unit = drive ? 1 : .2;
    trail += forward;
    while (trail + 1e-7 >= unit) {
      trail -= unit;
      if (!freshStrip(ledger, x - u * trail, y, z - v * trail, unit * .94)) continue;
      if (++progress === 60) {
        progress = 0;
        D.done({ base: worth('snow', SEC.snow()), xp: 30, text: '제설 구간 완료' });
        shown = null;
      }
    }
  }
  const hand = () => st.mode === 'walk' && st.onGround && !st.bike && !st.seat && !st.stay &&
    !g.traffic?.riding && !g.loose?.held && (!st.doing || st.doing === pose);
  function putAway() {
    if (st.doing === pose) st.doing = null;
    tool.held = false;
    tool.pushing = null;
  }
  function toggleBlade() { down = !down; last = shown = null; }
  function toggleShovel() { shovelling = !shovelling; if (!shovelling) putAway(); last = shown = null; }
  function change() {
    if (st.mode === 'drive' && Math.abs(car.speed) < .3) { shovelling = true; g.toggleCar(); }
    else if (hand()) { putAway(); g.toggleCar(st.pos.distanceTo(car.pos) > 9); }
    last = shown = null;
  }
  function panel(line) {
    const drive = st.mode === 'drive', parked = Math.abs(car.speed) < .3;
    const name = drive ? `차도 ${Math.floor(progress)}/60m` : `보도 ${Math.floor(progress / 5)}/12m`;
    const key = [name, line, parked, down, shovelling, hand(), !!g.fleet.plough].join('/');
    if (key === shown) return;
    shown = key;
    const acts = [];
    if (drive && g.fleet.plough) {
      acts.push(['blade', down ? '제설날 올리기' : '제설날 내리기', toggleBlade]);
      if (parked) acts.push(['walk', '내려서 눈삽 들기', change]);
    } else if (hand()) {
      acts.push(['shovel', shovelling ? '눈삽 내려놓기' : '눈삽 들기', toggleShovel]);
      if (g.fleet.plough) acts.push(['truck', '제설차 타기', change]);
    }
    D.show({ title: D.keys('제설 작업자 근무', drive ? '제설차' : '눈삽'), name, line, acts });
  }
  function step(dt) {
    const w = g.weather, cover = w?.lying ?? w?.snowCover ?? 0;
    const truck = g.fleet.plough, drive = st.mode === 'drive', moving = drive && !!truck && !car.wrecked;
    const snow = crewSnow(w);
    const held = snow && shovelling && hand();
    const work = moving && snow && down && car.speed > .3 && !car.ai && !car.impactAir;
    const p = drive ? car.pos : st.pos;
    const yaw = drive ? car.yaw + Math.PI : st.yaw, u = Math.sin(yaw), v = Math.cos(yaw);
    const ready = truck?.update(dt, moving ? car.speed : 0, work, load, g.camera?.position.distanceTo(car.pos) ?? 0);
    if (!snow) ledger.marks.clear();
    if (w?.mode === 'snow') ledger.fall += dt;
    if (!held) putAway();
    else {
      st.doing = pose;
      tool.held = true;
      tool.yaw = yaw;
      tool.reach = .9;
      tool.lift = .13;
      Object.assign(pose.arg, { y: 1.16, z: .42, turn: 1 });
    }
    load = 0;
    if (!held && !(ready && work)) {
      trail = 0; last = driver.ns.run = null;
      return panel(!snow ? '길에 눈이 쌓이면 작업할 수 있어요' :
        drive ? !moving ? '근무용 제설차가 필요해요' : down ? '눈 쌓인 골목으로 전진하세요' : '제설날을 내려 주세요'
          : shovelling ? '보도로 나와 주세요' : '눈삽을 들고 보도를 걸어 보세요');
    }
    const reach = drive ? winterSize.blade : .97;
    const x = p.x + u * reach, z = p.z + v * reach;
    const y = drive ? ground.roadAt(x, z, p.y + 1.2, p.y) : ground.sidewalkAt(x, z);
    const valid = Math.abs(y - p.y) < (drive ? 1.2 : .35) && ground.kindAt(x, z, true, y) === (drive ? 1 : 2);
    if (!valid) {
      trail = 0; last = tool.pushing = driver.ns.run = null;
      return panel(drive ? '눈 쌓인 골목으로 전진하세요' : '눈 덮인 보도를 따라 걸으세요');
    }
    if (held) {
      tool.lift = y - p.y;
      Object.assign(pose.arg, { y: 1.03 + tool.lift, turn: 0 });
    }
    const prev = last;
    last = { x: p.x, z: p.z, drive };
    const dx = prev ? p.x - prev.x : 0, dz = prev ? p.z - prev.z : 0;
    const d = Math.hypot(dx, dz), forward = dx * u + dz * v;
    if (!prev || prev.drive !== drive || forward < .001 || forward < d * .7 || d > (drive ? 22 : 7) * dt + .04) {
      trail = 0; tool.pushing = driver.ns.run = null;
      return panel(drive ? '눈 쌓인 골목으로 전진하세요' : '눈 덮인 보도를 따라 걸으세요');
    }
    const ahead = .14, ax = x + u * ahead, az = z + v * ahead;
    const surface = w.winter?.at(ax, y, az);
    if (surface?.clean || surface?.snow < .04 || ground.clearedAt({ x: ax, y, z: az })) {
      trail = 0; tool.pushing = driver.ns.run = null;
      return panel(drive ? '이미 치운 길이에요. 골목을 찾아보세요' : '눈 덮인 보도를 따라 걸으세요');
    }
    if (drive) {
      if (!g.traffic?.nightServices?.clearLane(driver, car, u, v, y)) return panel('눈 쌓인 골목으로 전진하세요');
      load = Math.min(1, car.speed / 4, cover * 2.2);
    } else {
      if (!tool.passes) return panel('눈삽을 준비하고 있어요');
      tool.time += dt;
      push(tool, x, y, z, u, v, forward);
    }
    measure(x, y, z, u, v, forward, drive);
    panel(drive ? '제설차로 눈을 밀고 있어요' : '눈삽으로 눈을 밀고 있어요');
  }
  return {
    wear: works({ cloth: '#25334a', vest: '#fc791e', hat: ['helmet', '#e7ac22'], boots: true }),
    start() { scene.userData.snowShovel = tool; },
    rest: () => ({ line: '눈 쌓인 골목으로 전진하세요' }),
    step,
    stop() { putAway(); delete scene.userData.snowShovel; }
  };
}
