// One dam, weir or barrage while the player is near: waits for the ground, builds the work in small steps, moves its gates and its water with the weather, warns
//   before a release and answers the E key. A visit of public/visit: create(K) -> { near, step, dispose }.
//   Two draw calls: the body with its gates (the mesh of public/industry/pool.js) and the water with the face of the notice board (water.js).
import { createPool } from '../industry/pool.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { fieldWalk, walkSites } from './field-walk.js';
import { createAxis } from './axis.js';
import { drawBoard, facts, fill } from './board.js';
import { fitWork, footprint, moved } from './fit.js';
import { raise } from './gates.js';
import { build, crestSpot, findSpot } from './model.js';
import { seedOf } from './palette.js';
import { SIREN, createRelease, discharge, rainOf, turbines, wanted } from './rules.js';
import { chime, createRoar, siren } from './sound.js';
import { centreOf, offerStamp } from './stamps.js';
import { createTide } from './tide.js';
import { createWater } from './water.js';

const { hypot, floor, min } = Math;
const SLICE = 2; // ms of building in one frame
const LOOK = .5; // seconds between two looks at weather and ground
const HEARD = 900; // metres within which the notice of a release is given

// Limit the optional game import to works with a surveyed roadside target.
const waterGames = new Set([
  'andong', 'imha', 'hapcheon', 'miryang',
  'unmun', 'yeongcheon', 'bohyeonsan', 'gunwi', 'buhang',
  'yongdam', 'seomjingang', 'juam', 'sangsa', 'jangseong', 'boryeong',
  'cheongpyeong', 'chuncheon', 'peace', 'doam', 'yeongju', 'seongdeok',
]);
const weirGames = new Set([
  'gangcheon', 'yeoju', 'ipo', 'sangju', 'nakdan',
  'chilgok', 'gangjeong', 'dalseong', 'hapchang', 'haman',
  'sejong', 'gongju', 'seungchon', 'juksan',
]);

const files = new Map();
let course = [];
function figures(file) {
  if (!files.has(file)) files.set(file, fetch(new URL(`../data/waterworks/${file}.json`, import.meta.url)).then(r => { if (!r.ok) throw new Error(`${file}.json ${r.status}`); return r.json(); }).then(data => {
    if (file === 'dams') course = walkSites(data.works);
    return data;
  }));
  const got = files.get(file);
  got.catch(() => files.delete(file));
  return got;
}
export const open = (file, id) => ({
  async create(K) {
    const { works } = await figures(file);
    const work = works.find(w => w.id === id);
    const tide = work.type === 'barrage' ? await createTide(work.at) : null;
    let offerWater;
    if ((file === 'dams' && waterGames.has(id)) || (file === 'weirs' && weirGames.has(id))) {
      // A missing game should not prevent the structure itself from appearing.
      try { ({ offerWater } = await import('../grounds/dams/water-visit.js')); }
      catch (error) { console.warn('[water game]', error); }
    }
    return createWork(K, work, tide, offerWater);
  },
});

/** Height of a mapped road that runs along the crest, or null: most of nine places on the axis have to lie on it */
export function roadAlong(streamer, axis) {
  const found = [];
  for (let i = 1; i <= 9; i++) {
    for (const d of [0, 4, -4, 8, -8]) {
      const y = streamer.collider.roadAt(...axis.world(axis.L * i / 10, d));
      if (Number.isFinite(y)) { found.push(y); break; }
    }
  }
  return found.length >= 6 ? min(...found) - .15 : null;
}

export function createWork(K, work, tide = null, offerWater) {
  const { THREE, G, scene } = K;
  const axis = createAxis(work, K.xz);
  const seed = seedOf(work.id);
  const count = min(24, (work.gates || []).reduce((n, g) => n + g.n, 0) || (work.spill === 'free' ? 1 : 5));
  const roar = createRoar();
  const walk = course.includes(work) ? fieldWalk(K, work, course) : null;
  const amounts = [];
  const offset = [0, 0, 0, 0, 0, 0];
  let job = null;
  let made = null;
  let wait = 0;
  let share = 0;
  let far = 1e9; // metres from the player to the crest line
  let line = -1;
  let hush = null;
  let release = null;

  const low = () => !!G().mobile?.lowSpecActive || G().env?.quality === 'low';
  const H = (x, z) => G().heightAt(x, z);
  const cover = (x, z) => G().coverAt(x, z);
  const spot = { x: 0, z: 0 };
  function free(x, z) {
    const { streamer } = G();
    spot.x = x;
    spot.z = z;
    return cover(x, z) !== 3 && !streamer.collider.kindAt(x, z) && !streamer.collider.hits(spot, 1.5) && !Number.isFinite(streamer.collider.roadAt(x, z));
  }
  function ready() {
    const { streamer } = G();
    if (!streamer?.roadsOfChunk || !streamer.collider?.extra) return false;
    for (const s of [0, axis.L / 2, axis.L]) {
      const [x, z] = axis.world(s);
      if (streamer.roadsOfChunk(floor(x / 500), floor(z / 500), true) === null) return false;
    }
    return streamer.collider.warmAt?.(...axis.mid, 3) !== false;
  }

  function* prepare() {
    const env = { H, cover };
    const fit = fitWork(work, axis, { ...env, deck: a => roadAlong(G().streamer, a) });
    const first = work.fish?.[0] === 'left' ? 1 : 0;
    const sign = findSpot(axis, H, free, { first }) || crestSpot(work, axis, fit);
    yield;
    const own = centreOf(work.id);
    const stamp = own && !own[3] ? findSpot(axis, H, free, { first, avoid: sign }) || crestSpot(work, axis, fit, 1) : null; // some booths already stand as models
    yield;
    const plan = yield* build({ work, axis, fit, seed, low: low(), spots: { sign, stamp }, env });
    const pool = createPool(THREE);
    const parts = [{ g: plan.body, x: axis.mid[0], y: 0, z: axis.mid[1], yaw: 0, slot: 0 }, ...plan.leaves.map((l, i) => ({ ...l, slot: i + 1 }))];
    const corners = yield* pool.fill(parts, ...axis.mid);
    const water = createWater(THREE, plan.flow.lists(), axis.mid, sign && drawBoard(work, document.createElement('canvas')));
    return { fit, sign, stamp, plan, pool, water, corners, ground: footprint(fit, axis), solids: [], walks: [] };
  }
  function put(next) {
    takeDown();
    made = next;
    scene.add(next.pool.mesh, next.water.mesh);
    next.water.mesh.updateMatrixWorld();
    for (const { pts, top } of next.plan.blocks) {
      const [X, Z] = [pts.map(p => p[0]), pts.map(p => p[1])];
      next.solids.push({ pts: new Float32Array(pts.flat()), x0: min(...X), z0: min(...Z), x1: Math.max(...X), z1: Math.max(...Z), top, visit: 1 });
    }
    G().streamer.collider.addExtra(next.solids);
    const walkable = solidsOf();
    for (const { parts, x, y, z, fx, fz } of next.plan.ways) {
      const w = walkable.add(parts);
      walkable.move(w, x, y, z, fx, fz);
      next.walks.push(w);
    }
    release ||= createRelease(next.plan.outlets.length, { running: share === 1 || seed % 2 === 0 });
    show();
  }
  function takeDown() {
    if (!made) return;
    G().streamer?.collider?.removeExtra(made.solids);
    for (const w of made.walks) solidsOf().remove(w);
    made.pool.dispose();
    made.water.dispose();
    made = null;
  }

  /** gates and water as they stand now */
  function show() {
    const { plan, pool, water } = made;
    const { at } = release;
    plan.leaves.forEach((l, i) => pool.place(i + 1, raise(l.kind, l.h, at[i], offset), l.x, l.z, l.yaw, ...axis.mid));
    amounts.length = 0;
    for (const v of at) amounts.push(v);
    if (plan.tail) amounts.push(.5 * turbines(work, K.hour(), rain()));
    water.set(amounts, 1);
  }
  const rain = () => rainOf(G().weather?.mode);
  function decide() {
    const now = K.kst();
    share = wanted(work, { rain: rain(), month: now.getUTCMonth() + 1, date: now.getUTCDate(), key: floor(now / 864e5), seed, ebb: tide ? tide.ebb(Date.now()) : 0 });
  }
  function tell(news) {
    if (work.open || far > HEARD) return;
    const name = K.L(work.name);
    if (news === 'notice') K.say('📢 {name}: 곧 수문을 엽니다. 하천에 있는 분은 밖으로 나와 주세요', { name });
    if (news === 'siren') { hush = siren(far, SIREN - 4); chime(far); K.say('🚨 {name}: 물을 내보냅니다. 하류의 물이 갑자기 불어납니다. 강가에서 멀리 떨어지세요', { name }); }
    if (news === 'open') K.say('🌊 {name} 수문이 열리고 있습니다', { name });
  }
  function look() {
    const { pos } = G().st;
    const place = axis.find(pos.x, pos.z);
    far = hypot(place.far, Math.max(0, -place.s, place.s - axis.L));
    decide();
    const lamp = G().streamer?.mats?.road?.emissive;
    if (made) {
      const glow = scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow?.value ?? 0;
      made.pool.U.uIndGlow.value = glow;
      if (lamp) { made.pool.U.uIndFill.value.copy(lamp); made.water.U.uFlowFill.value.copy(lamp).multiplyScalar(.12); }
      roar.set(release.share, far);
      if (walk && made.sign) walk.step(boardDistance(pos));
      if (!job && moved(made.ground, made.fit, axis)) job = prepare();
    } else if (!job && ready()) job = prepare();
  }

  function boardDistance(pos) {
    return hypot(pos.x - axis.mid[0] - made.sign.x, pos.z - axis.mid[1] - made.sign.z);
  }
  /** First what happens now, then the figures one by one. */
  function read() {
    const { pos, bike, activityTrip } = G().st;
    const bySign = made?.sign && K.onFoot() && !bike && boardDistance(pos) < 3;
    if (bySign && made.stamp && activityTrip?.id === K.place.id && activityTrip.close()) activityTrip.toStamp = true;
    const here = walk && bySign;
    const reward = here && walk.finish();
    if (reward) return reward;
    const all = facts(work);
    line = (line + 1) % (all.length + 1);
    const name = K.L(work.name);
    if (line) {
      const [key, values] = all[line - 1];
      let fact = fill(key, values, K.L);
      if (here && key === '상시만수위 해발 {e} m') fact = walk.readFull(fact);
      if (here && key === '홍수기 제한수위 해발 {e} m') fact = walk.readLimit(fact);
      return K.say('{name}: {fact}', { name, fact });
    }
    const q = discharge(made.plan.outlets, release.at, work.q);
    if (q > 1) return K.say('{name}: 지금 수문으로 초당 약 {q} m³를 내보내고 있어요 (추정)', { name, q: Math.round(q / 10) * 10 });
    const p = turbines(work, K.hour(), rain()) * (work.mw || (work.kw || 0) / 1000);
    if (p) return K.say('{name}: 수문은 닫혀 있고 발전 약 {p} MW만큼의 물이 흘러요 (추정)', { name, p: Math.round(p * 10) / 10 });
    return K.say('{name}: 수문이 닫혀 있고 하류에 필요한 물만 흘려보내요', { name });
  }

  return {
    get made() { return made; },
    get release() { return release; },
    destination() {
      if (!made?.sign || !K.onFoot()) return null;
      // The board can still be read while the pin points to the booth.
      // Both move as the finer terrain replaces the overview.
      const trip = G().st.activityTrip;
      if (made.stamp && trip?.toStamp && trip.id === K.place.id) {
        const { x, z, yaw } = made.stamp, [mx, mz] = axis.mid;
        return { x: mx + x + Math.sin(yaw), z: mz + z + Math.cos(yaw), r: 1.1,
          label: K.L('자전거길 인증 도장 찍기'), via: '자전거길 인증센터로', suggestion: true };
      }
      const { x, z, yaw } = made.sign, [mx, mz] = axis.mid;
      return { x: mx + x + Math.sin(yaw), z: mz + z + Math.cos(yaw), r: 2, label: K.L('안내판 읽기') };
    },
    near(x, z, out) {
      offerWater?.(K, work.id, x, z, out);
      if (!made || !K.onFoot()) return;
      const { sign, stamp } = made;
      const [mx, mz] = axis.mid;
      if (sign) {
        const [bx, bz] = [mx + sign.x, mz + sign.z];
        const far = hypot(x - bx, z - bz);
        if (far < 3) out.push({ kind: 'visit', x: bx, z: bz, d: far, r: 3, low: -2, icon: '📋', label: K.L('안내판 읽기'), run: read });
      }
      if (stamp) offerStamp(K, work.id, { x: mx + stamp.x, z: mz + stamp.z }, x, z, out);
      else if (centreOf(work.id)?.[3]) { const [, , , lat, lon] = centreOf(work.id); const [bx, bz] = K.xz(lat, lon); offerStamp(K, work.id, { x: bx, z: bz }, x, z, out); }
    },
    step(dt) {
      if ((wait -= dt) <= 0) { wait = LOOK; look(); }
      if (job) {
        const end = performance.now() + SLICE;
        let r;
        do r = job.next(); while (!r.done && performance.now() < end);
        if (r.done) { job = null; put(r.value); }
      }
      if (!made) return;
      const before = release.share;
      const news = release.step(dt, share);
      if (news) tell(news);
      if (release.share !== before || news) show();
    },
    dispose() {
      job = null;
      hush?.();
      roar.stop();
      takeDown();
    },
  };
}
