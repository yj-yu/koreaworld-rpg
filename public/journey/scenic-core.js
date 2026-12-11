// 지방 도시 사진 명소와 엽서 앨범 (DOM 없음, node 테스트 가능)
// 명소: city-data.js 도시 도장 명소 중 종류 l(명소), p(공원)만, 광역시(사진 명소 photo-data.js 가 따로 있음) 밖. 관청,상가,전시장 같은 이름은 뺌(SKIP).
// 이미 사진 명소나 정상 전망 지점과 300 m 안이면 그쪽이 맡으므로 뺌. 바깥 그림 없음: 장면은 게임 화면 그대로.
// 구도: 사진 모드를 켜는 순간 명소 쪽을 바라보게 카메라 방향(camYaw)과 기울기(camPitch)를 맞춤. src/main.js 카메라 앞 방향 = (-sin yaw, -cos yaw), 기울기 + 는 내려다봄.
// 앨범: 저장 객체 .album = { 장소 id: { p: 장소 이름, k: 아이콘, t: 처음 시각, l: 마지막 시각, n: 횟수 } }
export const SCENE_R = 350, AVOID_M = 300, SCENE_REWARD = [25, 250], SUBJECT_H = 18, EYE_H = 1.7;
export const KINDS = ['l', 'p'];
export const SKIP = /(청사|상가|시청|킨텍스|KINTEX|미사강변)/;

export function scenicSpots(cities, toXZ, { skipCities = [], avoid = [] } = {}) {
  const out = [];
  for (const c of cities) {
    if (skipCities.includes(c.id)) continue;
    for (const [name, kind, la, lo] of c.spots) {
      if (!KINDS.includes(kind) || SKIP.test(name)) continue;
      const [x, z] = toXZ(la, lo);
      if (avoid.some(a => Math.hypot(a.x - x, a.z - z) < AVOID_M)) continue;
      out.push({ id: `${c.id}/${name}`, city: c.id, cityName: c.name, name, kind, x, z });
    }
  }
  return out;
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
