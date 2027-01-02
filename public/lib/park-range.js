// Activities and scenery share their geographic anchors. The last number
// here is the activity radius. Scenery must cover the most distant prop.
import { followNearby } from './nearby.js';

export const PARKS = {
  banpo: [37.5112, 126.9955, 700], mulbit: [37.5312, 126.9284, 700], sixtythree: [37.51981, 126.94028, 260], 'hyundai-seoul': [37.5259, 126.9284, 260],
  seonyudo: [37.5434, 126.8998, 700], ttukseom: [37.5296, 127.0690, 800], seoulsup: [37.5444, 127.0374, 800], seouldal: [37.5253, 126.9225, 700], insecthouse: [37.54143, 127.03935, 260],
  windhill: [37.5426, 127.0329, 400], jamsu: [37.5148, 126.9962, 620],
  forestpath: [37.54631, 126.94322, 760],
};

// Entry distance in metres includes room to prepare the first visible site.
// Banpo includes the downstream docks. Leave a second margin on departure.
export const scenery = {
  banpo: [1280, () => import('../nature/banpo.js')],
  'banpo-far': [1700, () => import('../nature/banpo-far.js'), 'banpo'],
  mulbit: [700, () => import('../nature/mulbit.js')],
  sixtythree: [490, () => import('../nature/sixtythree.js')],
  'hyundai-seoul': [400, () => import('../nature/hyundai-seoul.js')],
  seonyudo: [700, () => import('../nature/seonyudo.js')],
  ttukseom: [1100, () => import('../nature/ttukseom.js')],
  seoulsup: [890, () => import('../nature/seoulsup.js')],
  // The low-detail stands share the Seoul Forest anchor. The grove
  // at the edge of the park can still be visible 1,982 m from it on approach,
  // and the waterworks museum 2,341 m.
  'seoulsup-far': [2390, () => import('../nature/seoulsup-far.js'), 'seoulsup'],
  // Community centre, lakeside toilets, waterworks museum and two shelters
  'seoulsup-halls': [1130, () => import('../nature/seoulsup-halls.js'), 'seoulsup'],
  seouldal: [780, () => import('../nature/seouldal.js')],
  insecthouse: [430, () => import('../nature/insecthouse.js')],
  windhill: [600, () => import('../nature/windhill.js')],
  jamsu: [830, () => import('../nature/jamsu.js')],
  // 경의선숲길 through Sinsu, Daeheung and Yeomni, 1.2 km long
  forestpath: [840, () => import('../nature/forestpath.js')],
};

// Ground of new estates: places without an activity of their own, so the anchor stands here instead of in PARKS.
export const estates = {
  // 래미안라그란데, 이문아이파크자이, 휘경자이디센시아
  'imun-estates': [1700, () => import('../nature/imun-estates.js'), [37.59742, 127.06186]],
  // 힐스테이트 메디알레 (대조1구역)
  'daejo-estate': [1700, () => import('../nature/daejo-estate.js'), [37.6112, 126.9242]],
  // 힐스테이트 등촌역 (등촌1구역): the ground, and the outer walls of its blocks
  'deungchon-estate': [1700, () => import('../nature/deungchon-estate.js'), [37.5489, 126.8598]],
  'deungchon-walls': [1000, () => import('../nature/deungchon-walls.js'), [37.5489, 126.8598]],
  // 성동자이 리버뷰 (용답동 재개발)
  'yongdap-estate': [1700, () => import('../nature/yongdap-estate.js'), [37.5669, 127.04999]],
  // 라체르보 푸르지오 써밋 (행당7구역)
  'haengdang-estate': [1700, () => import('../nature/haengdang-estate.js'), [37.55708, 127.03706]],
  // 래미안 트리니원 (반포주공1단지 3주구)
  'trinione-estate': [1700, () => import('../nature/trinione-estate.js'), [37.50045, 126.98852]],
};

// Rows along the cycle paths of the river parks: a rose walk and its poplars, the blocks at Ichon, poplars at Banpo. First number: half the length of
// the stretch and 200 m more than its sites are drawn from.
const row = (group, R) => () => import('../nature/river-rows.js').then(m => m.rows(group, R));
export const rowsBeside = {
  'rows-rose': [700, row('rose', 65), [37.5506, 127.12167]], 'rows-trees': [1250, row('trees', 650), [37.5506, 127.12158]],
  'rows-ichon': [830, row('ichon', 160), [37.51604, 126.97586]], 'rows-banpo': [870, row('banpo', 650), [37.50649, 126.98877]],
};

// One shared file for the courts, plazas, parking and riverside furniture.
// Follow the bends of the river one 500 m tile column at a time.
// Starting at x = -15500, pairs give southward z limits in hundreds of
// metres including approach room. A zero pair is a gap between parks.
// tests/park-range.mjs derives the limits from the real site footprints.
const banks = [
  -39,-25,-39,-19,-34,-16,-28,-13,-34,-11,-34,-9,-18,-9,0,0,0,0,-14,-5,
  -14,-1,-13,4,-11,20,-7,22,-2,26,1,29,4,34,9,38,12,39,18,41,
  31,41,31,44,33,48,35,54,32,57,32,59,32,59,37,56,45,59,48,61,
  49,61,52,71,52,71,52,71,53,69,48,67,42,63,36,58,32,51,32,45,
  32,40,28,36,28,38,28,39,30,42,32,56,34,57,36,57,36,59,38,59,
  39,59,44,57,38,56,29,52,20,45,6,38,0,33,-3,23,-4,9,-4,4,
];
export function nearBank({ x, z }, margin = 0) {
  const first = Math.max(0, Math.floor((x - margin) / 500) + 31);
  const last = Math.min(banks.length / 2 - 1, Math.floor((x + margin) / 500) + 31);
  for (let i = first * 2; i <= last * 2; i += 2) {
    const lo = banks[i], hi = banks[i + 1];
    if (lo < hi && z >= lo * 100 - margin && z <= hi * 100 + margin) return true;
  }
  return false;
}

// catalog: id -> [R, load, anchor], where the anchor is a key of PARKS or [x, z] in metres of the world
export function followParks(scene, env, attach, failed, refresh, catalog = scenery) {
  const parks = Object.entries(catalog === scenery ? { ...scenery, ...estates, ...rowsBeside } : catalog).map(([id, [R, load, anchor = id]]) => ({ id, anchor, R, load, visit: null, retry: 0 }));
  if (catalog === scenery) parks.push({ id: 'han-park', load: () => import('../nature/han-park.js'), retry: 0, bank: true });
  const inside = (p, pos, margin) => p.bank ? nearBank(pos, margin) : (pos.x - p.x) ** 2 + (pos.z - p.z) ** 2 <= (p.R + margin) ** 2;
  function leave(p) {
    const v = p.visit;
    p.visit = null;
    v.controller.abort();
    return v.release?.();
  }
  async function enter(p) {
    const v = p.visit = { controller: new AbortController() };
    const { signal } = v.controller;
    const current = () => {
      const st = globalThis.__game?.st;
      return !signal.aborted && !st?.metro && st?.pos && inside(p, st.pos, 120);
    };
    try {
      const m = await p.load();
      if (!current()) { if (p.visit === v) leave(p); return; }
      const data = await m.load?.(Object.assign(Object.create(env), { scene, signal, json: (file, s = signal) => env.json(file, s) }));
      if (!current()) { if (p.visit === v) leave(p); return; }
      v.release = attach(m, data, current);
    } catch (err) {
      if (p.visit !== v) return;
      leave(p);
      p.retry = performance.now() + 15000;
      failed(p.id, err);
    }
  }
  function scan(P, below) {
    let live = false, changed = false;
    if (!below && !globalThis.__game?.manifest?.origin) return false;
    for (const p of parks) {
      if (!below && !p.bank && p.x == null) {
        const a = p.anchor; // the name of a park, [latitude, longitude], or { x, z } in world metres
        [p.x, p.z] = a.x == null ? env.xz(...(PARKS[a] || a)) : [a.x, a.z];
      }
      if (below || !inside(p, P, p.visit ? 120 : 0)) {
        if (p.visit && leave(p)) changed = true;
      } else {
        if (!p.visit && performance.now() >= p.retry) enter(p);
        live = true;
      }
    }
    if (changed) refresh(P);
    return live;
  }
  const stop = followNearby(scene, { period: .5, scan });
  return () => { stop(); for (const p of parks) if (p.visit) leave(p); };
}
