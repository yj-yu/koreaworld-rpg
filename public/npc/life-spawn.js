// 깃든 몸을 그 시각 일과가 말하는 자리에 둔다 (12차 비평: 근무 시간에 깃들었는데 몸이 직장에서 9 ~ 14 km 떨어진 거리에 있었다).
//   머무는 일과(일, 집에서 쉬기와 잠, 카페, 식사, 장보기, 여가): 그 일과 장소(HUD 목표와 같은 자리) 둘레의 보도.
//   출퇴근길: 앞 일과 장소에서 이 일과 장소까지 지난 시간 비율만큼 간 곳에서 가까운 역 출구 (실제 경로는 아님, onTheWay).
//   보도: 실제 청크 충돌의 바닥 종류가 보도(2)이고 건물에 걸리지 않으며 차로가 아닌 곳. 80 m 안에 없으면 차도와 건물만 피한 곳.
import { PARK_ACT, parkFor, parksReady } from './leisure-places.js';
export const STAY = 150; // 이 거리 안이면 '그 자리에 있음'으로 본다 (비평 기준)

// 시각 h의 일과 목표 (위도, 경도): lifeStep과 같은 규칙으로 여가 대체 자리(nearLeisure)를 쓴다
export function spotAt(n, h, near) {
  const plan = n?.plan || [], i = plan.findIndex(r => h >= r[0] && h < r[1]), b = plan[i] || plan[0];
  if (!b) return null;
  const A = n.anchors || {}, home = A.home, at = r => (r && (near?.(n, r[2], A[r[3]], null, null) || A[r[3]])) || home;
  const to = at(b);
  if (!to) return null;
  if (b[2] !== 'commute_transit') return { lat: to.lat, lon: to.lon, b, f: 1 };
  const from = at(plan[i - 1]) || home, f = Math.min(1, Math.max(0, (h - b[0]) / Math.max(.01, b[1] - b[0])));
  return { lat: from.lat + (to.lat - from.lat) * f, lon: from.lon + (to.lon - from.lon) * f, b, f, from, to };
}

/** 출퇴근길에 깃들면 두 곳을 이은 직선 위였다. 그 선은 산과 강도 지나서 아무도 없는 산비탈에서 첫날이 시작되기도 했다.
 *  실제로는 역을 지나다닌다: 그 자리에서 가까운 역이 가는 길에서 크게 벗어나지 않으면 그 출구, 역이 없으면 두 끝 가운데 가까운 쪽. 좌표는 모두 m.
 *  exits: 역 출구 [{ x, z }]. 돌려주는 값 { x, z, exit } */
export const DETOUR = 1.5, SLACK = 1200, REACH = 2500;
export function onTheWay(p, from, to, f, exits = []) {
  const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); let e = null, bd = REACH;
  for (const q of exits) { const r = d(p, q); if (r < bd) { bd = r; e = q; } }
  if (e && d(from, e) + d(e, to) <= d(from, to) * DETOUR + SLACK) return { x: e.x, z: e.z, exit: true };
  return { ...(f < .5 ? from : to), exit: false };
}
let EX = null; // 역 출구 [위도, 경도] (지하철과 지도가 이미 받는 파일)
const exitsOf = O => (EX ||= fetch('data/subway-stations.json').then(r => r.json()).then(j => j.stations.flatMap(s => s.exits?.length ? s.exits : [[s.lat, s.lon]])).catch(() => { EX = null; return []; }))
  .then(l => l.map(e => ({ x: (e[1] - O.lon) * O.kx, z: (O.lat - e[0]) * O.kz })));

// (x, z) 둘레에서 서 있을 보도 한 점. 충돌 칸이 아직 없으면 null
//   wet(u, v): water (cover 3). Ground there is the river bed, so the loose fallback never stands on it (a Banpo Han park
//   anchor put the possessed body in the river, swimming).
//   r0: 이 거리부터 찾는다 (역 출구 지붕 안에 서지 않게)
export function sidewalkNear(col, x, z, R = 80, hAt, wet, r0 = 0) {
  if (!col?.kindAt) return null;
  const free = (u, v) => !col.push?.({ x: u, z: v }, .4) && !col.inTrafficLane?.(u, v, Math.max(col.sidewalkAt?.(u, v) ?? -Infinity, hAt?.(u, v) ?? 0));
  let loose = null;
  for (let r = r0; r <= R; r += r < 12 ? 2 : 4) {
    const k = r ? Math.max(8, Math.round(r / 2)) : 1;
    for (let j = 0; j < k; j++) {
      const a = j / k * Math.PI * 2, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r, kind = col.kindAt(u, v, true);
      if (kind === 2 && free(u, v)) return { x: u, z: v, r, kind };
      if (!loose && kind === 0 && !wet?.(u, v) && free(u, v) && [0, 1, 2, 3].every(q => col.kindAt(u + Math.sin(q * 1.571) * 1.2, v + Math.cos(q * 1.571) * 1.2, true) !== 1)) loose = { x: u, z: v, r, kind };
    }
  }
  return loose;
}

// 몸을 옮긴다: 목표 둘레로 먼저 옮겨 청크를 받은 뒤 보도로. { x, z, r(목표에서 m), kind } 또는 null
export async function placeAt(g, x, z, way) {
  if (!g?.teleport) return null;
  let end = null, r0 = 0;
  if (way) { // 출퇴근길 { from, to, f }: 역 출구에서 시작한다
    const O = g.manifest?.origin, e = onTheWay({ x, z }, way.from, way.to, way.f, O ? await exitsOf(O) : []); if (e.exit) { ({ x, z } = e); r0 = 8; } else end = e;
  }
  const P = g.st?.pos, far = P && Math.hypot(x - P.x, z - P.z) > 2e4;
  const tp = far && g.safeTeleport ? g.safeTeleport(x, z) : g.teleport(x, z); // 다른 지역(전국 시민)은 그 지역 청크부터
  // 27차 비평: 가까운 자리도 teleport가 구역, 표지물 모듈을 다 받을 때까지 기다려, SwiftShader에서 로딩 화면이 걷힌 뒤 36초 동안
  //   몸이 묶여 있었다. 가까우면 몸은 이미 옮겨졌으니 아래 도로 충돌 칸만 기다린다 (표지물은 뒤에서 계속 온다)
  if (far) await tp; else Promise.resolve(tp).catch(() => {});
  const x0 = P?.x, z0 = P?.z;
  const col = g.streamer?.collider;
  // 청크 자료가 와서 도로 충돌 칸이 만들어질 때까지 (최대 약 6초)
  //   27차: 횟수(40 + 20번)가 아니라 실제 시간으로 센다. 느린 기기(SwiftShader 약 1 fps)에서는 100 ms 기다림 한 번이 프레임 하나라 60초가 됐다
  // Frames show the tiles that have come in and build that grid. Behind the start screen none is drawn yet, so without a push here the
  // wait ran out its 4 or 6 s.
  const covered = !!globalThis.document?.getElementById?.('loading')?.isConnected && document.getElementById('loading').style.display !== 'none';
  const C = v => Math.floor(v / 500), wait = () => new Promise(r => setTimeout(r, covered ? 25 : 100)), t0 = performance.now(), within = ms => performance.now() - t0 < ms;
  while (within(4e3) && col?.hasRoad && !col.hasRoad(C(x), C(z))) { if (covered) g.streamer.flushCommits?.(8); await wait(); }
  while (within(6e3) && col?.roadReady?.(x, z, 90) === false) { if (covered) col.warm?.(8, x, z); await wait(); }
  const wet = g.coverAt && ((u, v) => g.coverAt(u, v) === 3);
  // Nothing dry within 80 m (an anchor out on the river): look further before standing on the anchor itself.
  const s = sidewalkNear(col, x, z, 80, g.heightAt, wet, r0) || (wet?.(x, z) ? sidewalkNear(col, x, z, 300, g.heightAt, wet) : null);
  // 기다리는 동안 플레이어가 걸어갔으면 보도로 되돌려 세우지 않는다
  if (P && Math.hypot(P.x - x0, P.z - z0) > 6) return { x: P.x, z: P.z, r: Math.hypot(P.x - x, P.z - z), kind: -1 };
  if (end && s?.kind !== 2) return placeAt(g, end.x, end.z); // 역도 보도도 없는 산길이면 가까운 끝에서
  if (s && (s.r > .5)) { const t = g.teleport(s.x, s.z); if (far) await t; else Promise.resolve(t).catch(() => {}); } // 보도로 옮기는 것도 같다: 몸은 바로 서고 표지물은 뒤에서
  return s || { x, z, r: 0, kind: col?.kindAt?.(x, z, true) ?? -1 };
}

// A slow avatar or street tile must not hold the walking controls behind
// another round trip. Only resources are shared, never the chosen person.
let controls;
export function prepareLifeControls() {
  return controls ||= Promise.all([
    import(/* @vite-ignore */ new URL('npc/npc-life.js', globalThis.document.baseURI).href),
    import(/* @vite-ignore */ new URL('nav/nav.js', globalThis.document.baseURI).href),
    fetch('data/npc/life.json').then(r => r.json())
  ]).catch(error => { controls = null; throw error; });
}

// 10차 비평: 동네 산책, 카페, 이웃 만나기 같은 가까운 여가는 멀리 가지 않는다 (75세 이상 1 km, 그 밖 2 km, 추정 단순화).
//   기록된 여가 장소가 더 멀면 집(집에서 멀리 나와 있으면 지금 자리)에서 그쪽으로 그 거리만큼 간 동네 자리를 그 일과 동안 쓴다
// NEARA와 nearLim은 굽기(scripts/bake-npc-routines.mjs의 닿을 수 있는 외출)와 측정(scripts/measure-routine-rules.mjs)도 가져다 쓴다: 한 곳에서만 고친다
export const NEARA = /^(?:park_leisure|cafe_break|social_chat|dog_walk|night_fountain|exercise_run)$/;
export const nearLim = n => (n.age >= 65 ? 1000 : 2000);
// 가까운 자리로 당겨 오는 일과인가: 가까운 여가, 그리고 65세 이상 일 없는 사람의 끼니와 장보기 (19차 비평)
export const nearAct = (n, act) => NEARA.test(act) || n.age >= 65 && !n.anchors?.work && /^(?:lunch_local|errand_shop)$/.test(act);
const mll = (a, b) => Math.hypot((a.lat - b.lat) * 111e3, (a.lon - b.lon) * 88.4e3);
export function nearLeisure(n, act, a, here, memo) {
  const h = n?.anchors?.home;
  // 19차 비평: 일 없는 69세가 점심, 저녁마다 9.4 km 떨어진 여의도를 오갔다. 65세 이상 일 없는 사람의 끼니와 장보기도 집 둘레 1 km (추정 단순화)
  if (!a || !h || a === h || !nearAct(n, act)) return a;
  // 75세 이상은 늘 집 둘레 (11차 비평: 집에서 먼 곳에 있으면 지금 자리를 기준으로 해 더 멀리 걷게 됨)
  const lim = nearLim(n), base = here && n.age < 75 && mll(here, h) > lim ? here : h, d = mll(base, a);
  if (d <= lim) return a;
  const park = PARK_ACT.test(act) && parksReady();
  const key = act + (base === h ? 'h' : 'p') + (park ? 'P' : '');
  if (memo?.key === key && memo.src === a) return memo.a;
  if (park) {
    const place = parkFor(base, lim, n.uuid || n.displayName || '', act);
    if (place) {
      if (memo) Object.assign(memo, { key, src: a, a: place });
      return place;
    }
  }
  // The stand-in sits on the line toward the far place; across the Han that line runs over the river, so step back toward
  // the base until the point is dry (cover 3 is water).
  const g = globalThis.__game, O = g?.manifest?.origin, wet = (la, lo) => !!O && g.coverAt?.((lo - O.lon) * O.kx, (O.lat - la) * O.kz) === 3;
  let f = lim * .9 / d;
  for (let k = 0; k < 18 && f > 0 && wet(base.lat + (a.lat - base.lat) * f, base.lon + (a.lon - base.lon) * f); k++) f = Math.max(0, f - .05);
  const lbl = base === h ? String(h.label || '').replace(/\s*\d+층.*$/, '') : '';
  const c = { lat: base.lat + (a.lat - base.lat) * f, lon: base.lon + (a.lon - base.lon) * f, label: (lbl || here?.label) ? (lbl || here.label) + ' 동네' : '이 동네', est: 1 };
  if (memo) Object.assign(memo, { key, src: a, a: c });
  return c;
}
