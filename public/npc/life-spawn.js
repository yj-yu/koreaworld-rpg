// 깃든 몸을 그 시각 일과가 말하는 자리에 둔다 (12차 비평: 근무 시간에 깃들었는데 몸이 직장에서 9 ~ 14 km 떨어진 거리에 있었다).
//   머무는 일과(일, 집에서 쉬기와 잠, 카페, 식사, 장보기, 여가): 그 일과 장소(HUD 목표와 같은 자리) 둘레의 보도.
//   출퇴근길: 경로가 있으면 현재 이동 단계에서 가까운 정류장이나 역 출구, 자료가 없으면 두 일과 장소 사이의 보도.
//   보도: 실제 청크 충돌의 바닥 종류가 보도(2)이고 건물에 걸리지 않으며 차로가 아닌 곳. 80 m 안에 없으면 차도와 건물만 피한 곳.
import { commutePosition } from './commute.js';
import { PARK_ACT, parkFor, parksReady } from './leisure-places.js';
export const STAY = 150; // 이 거리 안이면 '그 자리에 있음'으로 본다 (비평 기준)

// 시각 h의 일과 목표 (위도, 경도): lifeStep과 같은 규칙으로 여가 대체 자리(nearLeisure)를 쓴다
export function spotAt(n, h, near, trip) {
  const plan = n?.plan || [], i = plan.findIndex(r => h >= r[0] && h < r[1]), b = plan[i] || plan[0];
  if (!b) return null;
  const A = n.anchors || {}, home = A.home, at = r => (r && (near?.(n, r[2], A[r[3]], null, null) || A[r[3]])) || home;
  const to = at(b);
  if (!to) return null;
  if (b[2] !== 'commute_transit') return { lat: to.lat, lon: to.lon, b, f: 1 };
  const from = at(plan[i - 1]) || home, f = Math.min(1, Math.max(0, (h - b[0]) / Math.max(.01, b[1] - b[0])));
  const atStop = commutePosition(trip, h * 60)?.at;
  if (atStop) return { lat: atStop.lat, lon: atStop.lon, b, f };
  return { lat: from.lat + (to.lat - from.lat) * f, lon: from.lon + (to.lon - from.lon) * f, b, f };
}

// (x, z) 둘레에서 서 있을 보도 한 점. 충돌 칸이 아직 없으면 null
//   wet(u, v): water (cover 3). Ground there is the river bed, so the loose fallback never stands on it (a Banpo Han park
//   anchor put the possessed body in the river, swimming).
export function sidewalkNear(col, x, z, R = 80, hAt, wet) {
  if (!col?.kindAt) return null;
  const free = (u, v) => !col.push?.({ x: u, z: v }, .4) && !col.inTrafficLane?.(u, v, Math.max(col.sidewalkAt?.(u, v) ?? -Infinity, hAt?.(u, v) ?? 0));
  let loose = null;
  for (let r = 0; r <= R; r += r < 12 ? 2 : 4) {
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
export async function placeAt(g, x, z) {
  if (!g?.teleport) return null;
  const P = g.st?.pos, far = P && Math.hypot(x - P.x, z - P.z) > 2e4;
  await (far && g.safeTeleport ? g.safeTeleport(x, z) : g.teleport(x, z)); // 다른 지역(전국 시민)은 그 지역 청크부터
  const col = g.streamer?.collider;
  // 청크 자료가 와서 도로 충돌 칸이 만들어질 때까지 (최대 약 6초)
  const C = v => Math.floor(v / 500), wait = () => new Promise(r => setTimeout(r, 100));
  for (let k = 0; k < 40 && col?.hasRoad && !col.hasRoad(C(x), C(z)); k++) await wait();
  for (let k = 0; k < 20 && col?.roadReady?.(x, z, 90) === false; k++) await wait();
  const wet = g.coverAt && ((u, v) => g.coverAt(u, v) === 3);
  // Nothing dry within 80 m (an anchor out on the river): look further before standing on the anchor itself.
  const s = sidewalkNear(col, x, z, 80, g.heightAt, wet) || (wet?.(x, z) ? sidewalkNear(col, x, z, 300, g.heightAt, wet) : null);
  if (s && (s.r > .5)) await g.teleport(s.x, s.z);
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
