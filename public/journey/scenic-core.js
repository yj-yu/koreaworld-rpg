// 지방 도시 사진 명소와 엽서 앨범 (DOM 없음, node 테스트 가능)
// 명소: city-data.js 도시 도장 명소 중 종류 l(명소), p(공원)만, 광역시(사진 명소 photo-data.js 가 따로 있음) 밖. 관청,상가,전시장 같은 이름은 뺌(SKIP).
// 이미 사진 명소나 정상 전망 지점과 300 m 안이면 그쪽이 맡으므로 뺌. 바깥 그림 없음: 장면은 게임 화면 그대로.
// 구도: 사진 모드를 켜는 순간 명소 쪽을 바라보게 카메라 방향(camYaw)과 기울기(camPitch)를 맞춤. src/main.js 카메라 앞 방향 = (-sin yaw, -cos yaw), 기울기 + 는 내려다봄.
// 앨범: 저장 객체 .album = { 장소 id: { p: 장소 이름, k: 아이콘, t: 처음 시각, l: 마지막 시각, n: 횟수 } }
import { walkPhotoRows } from './walk-photo-data.js';
import { tourPhotoRows } from './photo-tour.js';
import { regionalPhotoRows } from './photo-data.js';

export const SCENE_R = 350, AVOID_M = 300, SCENE_REWARD = [25, 250], SUBJECT_H = 18, EYE_H = 1.7;
export const KINDS = ['l', 'p'];
export const SKIP = /(청사|상가|시청|킨텍스|KINTEX|미사강변)/;

// Keep source order for ties. A photo-mode poll never allocates a candidate
// array. Album navigation also visits each point at most once.
export function nearestScenic(spots, x, z, radius = SCENE_R, accept = null) {
  let best = null, limit = radius * radius;
  for (const spot of spots) {
    const dx = spot.x - x;
    if (dx * dx >= limit) continue;
    const dz = spot.z - z, distance = dx * dx + dz * dz;
    if (distance < limit && (!accept || accept(spot))) {
      limit = distance;
      best = spot;
    }
  }
  return best;
}

export function scenicSpots(cities, toXZ, { skipCities = [], avoid = [], projected = null, includeTours = true, includeWalks = includeTours } = {}) {
  const out = [];
  for (let i = 0; i < cities.length; i++) {
    const c = cities[i];
    if (skipCities.includes(c.id)) continue;
    // city-core has already projected these coordinates and built the same
    // album keys. Share its immutable locations instead of copying them.
    const spots = projected?.[i]?.id === c.id ? projected[i].spots : c.spots;
    if (spots.length && !Array.isArray(spots[0])) {
      for (const s of spots) {
        if (KINDS.includes(s.kind) && !SKIP.test(s.name) && !nearestScenic(avoid, s.x, s.z, AVOID_M)) out.push(s);
      }
      continue;
    }
    for (const [name, kind, la, lo] of c.spots) {
      if (!KINDS.includes(kind) || SKIP.test(name)) continue;
      const [x, z] = toXZ(la, lo);
      if (nearestScenic(avoid, x, z, AVOID_M)) continue;
      out.push({ id: `${c.id}/${name}`, city: c.id, cityName: c.name, name, kind, x, z });
    }
  }
  // Supplemental records have immutable source keys. Label corrections
  // must not reset the first-photo reward or invalidate a saved postcard.
  const byId = new Map(cities.map(c => [c.id, c]));
  function append(rows) {
    for (const [city, id, name, kind, la, lo] of rows) {
      const c = byId.get(city);
      if (!c || skipCities.includes(city)) continue;
      const [x, z] = toXZ(la, lo);
      if (!nearestScenic(avoid, x, z, AVOID_M)) out.push({ id, city, cityName: c.name, name, kind, x, z });
    }
  }
  append(regionalPhotoRows());
  if (includeTours) append(tourPhotoRows());
  if (includeWalks) append(walkPhotoRows());
  return out;
}

// One pass preserves source order at equal distance. Only nearby candidates
// need the full distance calculation while the player is moving.
export function closestScene(sites, x, z, radius = SCENE_R, exclude) {
  return nearestScenic(sites, x, z, radius, exclude ? spot => !exclude(spot) : null);
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// 서 있는 곳 p 에서 명소 t 를 담는 카메라: 명소 땅 높이 + SUBJECT_H 쯤을 화면 가운데 조금 위로
export function frame(p, t, heightAt) {
  const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
  const yaw = Math.atan2(-dx, -dz);
  let hp = 0, ht = 0;
  try { hp = heightAt?.(p.x, p.z) ?? 0; ht = heightAt?.(t.x, t.z) ?? 0; } catch {}
  if (!Number.isFinite(hp)) hp = 0; if (!Number.isFinite(ht)) ht = 0;
  const pitch = clamp(Math.atan2(hp + EYE_H - (ht + SUBJECT_H), Math.max(d, 30)) + 0.06, -0.3, 0.45);
  return { yaw, pitch, d };
}

// 가까운 가림막 피하기: src/main.js 카메라는 머리 T 에서 (sin yaw cos p, sin p, cos yaw cos p) 쪽으로 dist 뒤에 서서 T 를 봄.
// 화면에 걸친 광선 격자(src/lazy-entry.js shotClear 부채꼴을 촘촘히: 가로 9줄 화면 끝까지, 세로 5줄 화면 반까지)를 카메라에서 CLEAR_M 까지 STEP_M 마다 보고,
// 가운데 광선은 T 까지(사람 0.5 m 앞) 봄. blockedAt(x, y, z) 가 참이면 막힘(건물 지붕 아래, 담,벽). 가운데 광선만 땅(ground) 밑도 막힘.
// 막히면 카메라를 올리고(기울기 + PITCH_STEP) 거리를 바꿔(가까이, 멀리) 맑은 첫 자리를 고름. 없으면 가장 멀리까지 맑은 자리.
export const CLEAR_M = 6, PITCH_STEP = 0.08, PITCH_MAX = 1.2, MIN_DIST = 2.5, STEP_M = 0.5;
// 광선: [가로(시야 반 단위, -1 왼쪽 끝 .. 1 오른쪽 끝), 세로(시야 반 단위), 길이, 가운데]. 가로 9줄 x 세로 5줄(위아래는 화면 반까지), 가운데는 사람까지
const RAYS = d => { const r = [[0, 0, Math.max(CLEAR_M, d - 0.5), true]]; for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) if (i || j) r.push([i / 4, j / 4]); return r; };
export function clearShot(T, yaw, pitch, dist, blockedAt, { fov = 65, aspect = 16 / 9, ground = null } = {}) {
  if (typeof blockedAt !== 'function') return { pitch, dist, clear: true, steps: 0, free: Infinity };
  const vf = fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
  const firstHit = (p, d) => {
    const cp = Math.cos(p), C = { x: T.x + Math.sin(yaw) * cp * d, y: T.y + Math.sin(p) * d, z: T.z + Math.cos(yaw) * cp * d };
    let free = Infinity;
    for (const [kh, kv, len = CLEAR_M, center = false] of RAYS(d)) {
      const a = yaw + kh * hf / 2, e = p + kv * vf / 2, ce = Math.cos(e), dx = -Math.sin(a) * ce, dy = -Math.sin(e), dz = -Math.cos(a) * ce;
      for (let s = STEP_M; s <= len + 1e-9; s += STEP_M) {
        const x = C.x + dx * s, y = C.y + dy * s, z = C.z + dz * s;
        let g = -Infinity; try { g = ground?.(x, z) ?? -Infinity; } catch {}
        // 땅 밑: 가운데 광선(사람까지)은 막힘, 가장자리 광선은 화면 아래 땅일 뿐이라 거기서 멈춤
        if (y < g) { if (center) free = Math.min(free, s); break; }
        if (blockedAt(x, y, z)) { free = Math.min(free, s); break; }
      }
    }
    // 카메라 자리 자체가 건물 안이면 막힘
    if (blockedAt(C.x, C.y, C.z)) free = 0;
    return free;
  };
  const ds = [dist, dist - 1.5, dist - 3, dist + 3, dist + 6].filter(d => d >= MIN_DIST);
  let best = null, steps = 0;
  for (let k = 0; pitch + k * PITCH_STEP <= PITCH_MAX + 1e-9; k++) {
    const p = pitch + k * PITCH_STEP;
    for (const d of ds) {
      const free = firstHit(p, d); steps++;
      if (free === Infinity) return { pitch: p, dist: d, clear: true, steps, free };
      if (!best || free > best.free) best = { pitch: p, dist: d, clear: false, steps, free };
    }
  }
  return { ...best, steps };
}

export function createAlbum(saved) {
  if (!saved.album || typeof saved.album !== 'object' || Array.isArray(saved.album)) saved.album = {};
  const A = saved.album;
  for (const k of Object.keys(A)) if (!A[k] || typeof A[k] !== 'object' || typeof A[k].p !== 'string') delete A[k];
  function add(id, place, kind, now = Date.now()) {
    const e = A[id], first = !e;
    A[id] = first ? { p: place, k: kind, t: now, l: now, n: 1 } : { ...e, l: now, n: (e.n || 1) + 1 };
    return { first, entry: A[id], count: Object.keys(A).length };
  }
  const list = () => Object.entries(A).map(([id, e]) => ({ id, ...e })).sort((a, b) => b.l - a.l || a.id.localeCompare(b.id));
  return { add, list, has: id => !!A[id], count: () => Object.keys(A).length, get saved() { return A; } };
}
