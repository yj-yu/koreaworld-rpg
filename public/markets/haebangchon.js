// The lane of Sinheung Market (신흥시장, Haebangchon) in the city itself, under "Cloud", its roof of clear film: shop fronts, merchants, guests at the tables, warm bulbs at night,
//   and the doors of three play rooms (places/haebangchon-market.js). places/haebangchon.js loads this file when somebody comes near and drops it when they leave.
//   Two draws: the solid lane (its picture sheet is made in Blender) and the film. Plan, sources and estimates: haebangchon-plan.js.
import { nightOf } from '../places/haebangchon-art.js';
import { shape, buildFilm } from './haebangchon-cloud.js';
import { buildLane } from './haebangchon-lane.js';
import { TAKEN } from './haebangchon-outside.js';
import { ring, people, walkway, open, fronts, ROOMS, BENCH, MIDDLE } from './haebangchon-plan.js';
const { hypot, sin, cos, min, atan2, PI } = Math, KEY = 'market-haebangchon';
const OLD = ['저 지붕이 구름 같지? 비 오면 소리가 참 좋아', '옛날엔 슬레이트 지붕이라 낮에도 캄캄했어', '여긴 피란민들이 판잣집 짓고 시작한 동네야', '젊은 사람들이 와서 골목이 다시 환해졌지'];
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h ^ h >>> 13) >>> 0; };

/** the picture sheet of the lane and what shines on it at night */
function skin(K) {
  const T = K.THREE, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, alphaTest: .45, emissive: '#ffffff', emissiveIntensity: 0 });
  if (typeof Image !== 'undefined') for (const [name, key] of [['haebangchon_lane.webp', 'map'], ['haebangchon_lane_glow.webp', 'emissiveMap']]) {
    const pic = new Image(); pic.crossOrigin = 'anonymous'; pic.onload = () => { if (K.closed || m.userData.gone) return; const t = new T.Texture(pic); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; m[key] = t; m.needsUpdate = true; };
    pic.src = K.g.assetUrl?.('textures/' + name) || 'textures/' + name;
  }
  return m;
}

export function createMarket(K, { room, told = {} }) {
  const T = K.THREE, H = shape((x, z) => K.ground(x, z)), still = skin(K), lane = buildLane(K, still, H), film = buildFilm(T, H), R = ring(), F = fronts();
  lane.mesh.userData.place = film.userData.place = 'haebangchon'; K.add(lane.mesh); K.add(film);
  const solids = K.solid(lane.solids), way = walkway(lane.solids), plan = people(), coll = K.coll();
  const y = q => K.ground(q.x, q.z);

  // ---- people. merchants.js of all markets keeps the one list of the crowd; without it nobody stands here
  let M = null, men = null, dead = false, wait = 0, guests = [];
  const bench = { id: 'hbc-old', uid: 'hbc-old', age: 78, sex: '남자', x: BENCH[0] + cos(BENCH[2]) * .36, z: BENCH[1] - sin(BENCH[2]) * .36, yaw: BENCH[2], mode: 'sit', seatHeight: .43, p: .4 }; bench.floor = y(bench);
  const mine = new Set(['seat-3-1', 'seat-6-1', 'seat-2-1']); // kept free for the player, with room behind for the camera
  // the city's own awnings, tubs and boards keep off the fronts that stand here now; its shops elsewhere on the lane stay
  let off = null; import('./floor.js').then(m => { if (dead) return; const own = F.map(f => m.strip([-1, 1].map(s => [f.x + cos(f.yaw) * f.w * .42 * s, f.z - sin(f.yaw) * f.w * .42 * s]), 2, f.i < 24 ? 5 : 9)).concat(TAKEN.map(([a, b, c, d]) => m.strip([[a, b], [c, d]], 1.6, 5.2))); off = m.holdFloor(K.g.scene, (x, z, h) => own.some(t => t(x, z, h))); }, () => {});
  import('./merchants.js').then(m => {
    if (dead) return; M = m; men = m.merchants({ L: K.tr }, { most: K.low ? 4 : 6, seen: 26, prefix: 'haebangchon' });
    men.set(plan.men.map(q => ({ ...q, y: y(q) })));
    guests = [bench, ...plan.seats.filter(q => !mine.has(q.id)).map(q => ({ id: 'hbc-' + q.id, uid: 'hbc-' + q.id, seat: 1, age: 21 + hash(q.id) % 34, x: q.x, z: q.z, floor: y(q), yaw: q.yaw, mode: 'sit', seatHeight: .45, tableYaw: 0, p: (hash(q.id) % 100) / 100, sex: hash(q.id + 's') % 2 ? '여자' : '남자' })),
      ...Array.from({ length: 5 }, (_, i) => ({ id: 'hbc-walk-' + i, uid: 'hbc-walk-' + i, walk: i, age: 20 + i * 9, sex: i % 2 ? '남자' : '여자', x: 0, z: 0, yaw: 0, mode: 'walk', p: i / 5 }))];
    for (const q of guests) q.y = -1e4;
  }).catch(() => {});
  /** Who is here at this hour: the same for every player of a channel (ids and the clock decide) */
  const full = h => !open(h) ? 0 : h < 13 ? .35 : h < 17 ? .5 : h < 21.5 ? .9 : .6;
  function folk(dt, h, P) {
    const L = R.length, now = Date.now() / 1e3;
    for (const q of guests) if (q.walk != null && q.on) {
      const dir = q.walk % 2 ? 1 : -1, v = .62 + q.walk * .06, s = (q.walk * L / 5 + dir * v * now) % L, spot = s => { const [x, z, ux, uz] = R.at(s), o = way(s); return [x + uz * o, z - ux * o]; }, a = spot(s), b = spot(s + dir * .5), near = hypot(a[0] - P.x, a[1] - P.z) < .8;
      if (near) { q.mode = 'stand'; continue; } // waits for the player and catches up
      const far = hypot(a[0] - q.x, a[1] - q.z), k = far > 6 || !q.x ? 1 : min(1, dt * 2.2); q.x += (a[0] - q.x) * k; q.z += (a[1] - q.z) * k; q.mode = 'walk'; q.yaw = atan2(b[0] - a[0], b[1] - a[1]); q.y = K.ground(q.x, q.z);
    }
    if ((wait -= dt) > 0) return; wait = .5;
    const f = full(h), want = q => q.walk != null ? f > .3 && q.walk < (K.low ? 2 : f > .7 ? 5 : 3) : q === bench ? h > 10 && h < 20.5 : hash(q.id + (h * 2 | 0)) % 100 < f * 100;
    const c = guests.filter(want).map(q => [q.walk != null && q.on ? hypot(q.x - P.x, q.z - P.z) - 4 : hypot((q.walk != null ? MIDDLE[0] : q.x) - P.x, (q.walk != null ? MIDDLE[1] : q.z) - P.z), q]).filter(a => a[0] < 32).sort((a, b) => a[0] - b[0]).slice(0, K.low ? 4 : 8), here = new Set(c.map(a => a[1]));
    const ok = M.join(coll, guests, here.size > 0);
    for (const q of guests) { const on = ok && here.has(q); if (!on) q.y = -1e4; else if (q.walk == null) q.y = q.floor; else if (!q.on) q.x = q.z = 0; q.on = on; }
  }

  // ---- light: rows of the street light map while the shops are open and it is dark
  let lit = null;
  const lamps = on => { const l = K.g.streetlights; if (!l || lit === (on ? l : null)) return; lit = on ? l : null; if (on) (l.areaFronts ||= new Map()).set(KEY, lane.glow); else l.areaFronts?.delete(KEY); };

  // ---- things to do
  const P = [], g = K.g; let sat = null, line = 0;
  for (const f of F) if (ROOMS[f.kind]) {
    const [id, icon, label] = ROOMS[f.kind];
    const door = { x: f.x + f.nx * .75, z: f.z + f.nz * .75, r: 1.7, icon, label, id, run: () => room(id, door) };
    P.push(door);
  }
  const sit = (q, o, turn = PI) => { sat = K.hold({ x: q.x, y: y(q), z: q.z, yaw: q.yaw }, { focusY: 1.15, ...o, onStop: () => { sat = null; } }); g.st.camYaw = q.yaw + turn; return sat; };
  const eat = (id, won, label, icon, key, words) => {
    const q = plan.seats.find(s => s.id === id), shop = men => { let b = null, d = 9; for (const m of men?.list || []) { const e = hypot(m.x - q.x, m.z - q.z); if (e < d) b = m, d = e; } return b; };
    P.push({ x: q.x, z: q.z, r: 1.5, icon, label, ok: () => !sat && open(K.hour()), run: async () => { if (!await K.pay(won) || K.closed || dead) return; K.cue('card_pay', .3); const s = sit(q, { seat: .45, doing: key === 'lane-tea' ? 'sip' : 'table' }); men?.say(shop(men), words); setTimeout(() => { if (s.on) K.reward(key, 20, { fx: 'eat', icon }); }, 6000); } });
  };
  eat('seat-2-1', 4500, '유자차 마시기 (4,500원)', '🍵', 'lane-tea', '유자차 나왔습니다. 천천히 드세요');
  eat('seat-6-1', 6500, '버터 토스트 먹기 (6,500원)', '🍞', 'lane-toast', '토스트 나왔어요. 뜨거우니 조심하세요');
  eat('seat-3-1', 14000, '닭구이 한 접시 먹기 (14,000원)', '🍢', 'lane-grill', '닭구이 나왔습니다. 맛있게 드세요');
  const side = { x: BENCH[0] - cos(BENCH[2]) * .36, z: BENCH[1] + sin(BENCH[2]) * .36, yaw: BENCH[2] };
  P.push({ ...side, r: 1.5, icon: '🪑', label: '골목 벤치에 앉기', ok: () => !sat, run: () => { const s = sit(side, { seat: .43 }, .7) /* a wall behind: seen from the lane */, talk = () => { if (s.on && bench.on) men?.say(bench, OLD[line++ % 4], 7); }; talk(); setTimeout(() => { talk(); if (s.on) K.reward('old', 20, { fx: 'talk', icon: '🪑' }); }, 7500); } });

  let hello = false, dark = nightOf(K); const m = film.material;
  return {
    near(x, z, out) { if (hypot(x - MIDDLE[0], z - MIDDLE[1]) < 40) for (const q of P) K.prompt(out, q); },
    tick(dt) {
      const p = K.p, d = hypot(p.x - MIDDLE[0], p.z - MIDDLE[1]), h = K.hour(), n = nightOf(K); dark += (n - dark) * min(1, dt);
      lamps(n > .3 && open(h)); { const e = still.emissiveMap ? (open(h) ? .34 + dark * 1.0 : dark * .12) : 0; if (Math.abs(still.emissiveIntensity - e) > .004) still.emissiveIntensity = e, still.color.setScalar(1.35 - dark * .35); } m.opacity = .4 - dark * .16; m.emissive.setRGB(.8 + dark * .2, .87 - dark * .2, .92 - dark * .5); m.emissiveIntensity = .2 - dark * .06;
      if (M && !g.st.home?.active) { men.step(dt, open(h) && d < 70); folk(dt, h, p); }
      if (!hello && d < 24 && p.y < y(p) + 2) { const s = near(p); if (s) { hello = true; if (!told.hall) K.toast('구름 지붕 아래 신흥시장이에요. 오락실, 편직 공방, 옷장 속 보드게임 방이 있어요'); K.reward('market', 20); } }
    },
    test: { lane, film, H, way, plan, P, solids, get guests() { return guests; }, get men() { return men; } },
    dispose() { dead = true; off?.(); sat?.stop(); lamps(false); men?.clear(); if (M) M.join(coll, guests, false); guests = []; K.unsolid(solids); still.userData.gone = 1; still.map?.dispose(); still.emissiveMap?.dispose(); K.drop(lane.mesh); K.drop(film); },
  };
  /** inside the ring, not merely beside the block */
  function near(p) { for (let s = 0; s < R.length; s += 2) { const q = R.at(s); if (hypot(q[0] - p.x, q[1] - p.z) < 2.2) return true; } return false; }
}
