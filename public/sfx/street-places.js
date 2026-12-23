// 장소마다 다른 거리 소리의 계산: 건물이 소리를 가리는 정도, 벽에 되울리는 정도, 시장, 학교 쉬는 시간, 지하철 출입구, 골목 실외기,
// 서울 밖 음향신호기 추정, 분수와 폭포의 크기. 그리는 것도 소리 내는 것도 없다(street.js 가 부른다). 수치에 '추정'이라 적은 것은 잰 값이 아니다.
const { hypot, abs, min, max, floor, ceil, sin, cos, PI, imul } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));

// ---- 벽 ----
// 그 자리 건물의 꼭대기 높이. 충돌 판정이 기억하는 마지막 지붕(lastRoof)은 그대로 돌려 둔다
const topAt = (coll, x, z) => { const keep = coll.lastRoof, y = coll.roofAt(x, z, Infinity, 0); coll.lastRoof = keep; return y; };
// 귀와 소리 사이를 건물이 막는 정도 0..1. 3 m 마다(많아야 16곳) 살핀다. 모서리만 스치면 돌아 들려 덜 막히고, 두꺼우면 더 막힌다. 양 끝 1.5 m 는 처마와 차체라 뺀다
export function blocked(coll, ear, x, y, z) {
  if (!coll?.roofAt) return 0;
  const dx = x - ear.x, dy = y - ear.y, dz = z - ear.z, d = hypot(dx, dz); if (d < 4) return 0;
  const n = min(16, ceil((d - 3) / 3)), a = 1.5 / d, s = (1 - 2 * a) / n; let hit = 0;
  for (let i = 0; i < n; i++) { const t = a + (i + .5) * s; if (topAt(coll, ear.x + dx * t, ear.z + dz * t) > ear.y + dy * t + .4) hit++; }
  return hit ? clamp(.45 + .55 * (hit * s * d) / 12) : 0;
}
// 가려진 소리: 크기 배율과 남는 높은 소리(Hz). 모퉁이를 돌아온 낮은 소리만 남는다(추정)
export const behind = (occ, lp) => ({ gain: 1 - .72 * occ, lp: occ > 0 ? min(lp, 4200 * (1 - occ) + 700) : lp });
// 둘레의 벽: 여덟 방향으로 20 m 까지. echo 는 되울림 0..1, alley 는 양쪽 벽이 가까이 마주 보는 좁은 길 0..1, side 는 더 가까운 벽의 자리
const RINGS = [3, 5.5, 9, 14, 20];
export function surround(coll, x, y, z) {
  const near = [], out = { echo: 0, alley: 0, side: null, deck: false }; if (!coll?.roofAt) return out;
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; let r = Infinity; for (const q of RINGS) if (topAt(coll, x + q * cos(a), z + q * sin(a)) > y + 3) { r = q; break; } near.push(r); }
  let best = Infinity, sum = 0, gap = Infinity;
  near.forEach((r, i) => { if (r < 21) sum += 1 - r / 40; if (r < best) { best = r; out.side = { x: x + r * cos(i * PI / 4), z: z + r * sin(i * PI / 4), d: r }; } if (i < 4) gap = min(gap, r + near[i + 4]); });
  out.echo = clamp((sum - 1.5) / 4.5); out.alley = clamp((15 - gap) / 5);
  const c = coll.roadCeilAt?.(x, z, y + 1.7, y + 12) ?? Infinity; out.deck = c > y + 1.7 && c < y + 12;
  return out;
}
// 되울림 파형(왼쪽, 오른쪽): 처음 몇 번은 벽에서 또렷이, 뒤는 잡음처럼 줄어든다. sec 은 60 dB 줄어드는 시간. 거리 .6 초, 다리 밑과 터널 1.7 초(추정)
export function echoWave(rate, sec, seed) {
  const n = floor(rate * sec), d = new Float32Array(n); let s = seed | 0 || 1, low = 0;
  const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 2 ** 31 - 1; };
  for (let i = floor(rate * .012); i < n; i++) { const t = i / rate, k = .25 + .6 * (1 - t / sec); low += (r() - low) * k; d[i] = low * 10 ** (-3 * t / sec) * .5; }
  for (let i = 0; i < 6; i++) { const at = floor(rate * (.018 + i * .021 + abs(r()) * .009)); if (at < n) d[at] += (i % 2 ? -1 : 1) * .8 * .72 ** i; }
  let e = 0; for (const v of d) e += v * v; e = 1 / Math.sqrt(e || 1); for (let i = 0; i < n; i++) d[i] *= e;
  return d;
}

// ---- 시장 ----
// 전통시장: 시장 자리 40 m 안에서 가장 크고 110 m 밖에서는 없다. 아침 7시부터 붐비고 저녁 9시면 닫는다(추정)
export const marketHour = h => clamp((h - 7) / 2.5) * clamp((21 - h) / 2);
export const marketLevel = (d, h) => clamp((110 - d) / 70) * marketHour(h);

// ---- 학교 ----
// 운동장 아이들 0..1: 평일, 초등학교 40분 수업과 10분 쉬는 시간, 점심, 하교 뒤. 9시에 시작하는 시간표로 어림했다. 여름, 겨울 방학은 7월 25일 ~ 8월 20일, 1월과 2월(추정)
const PLAY = [[8.5, 8.92, .5], [9.67, 9.83, .7], [10.5, 10.67, .8], [11.33, 11.5, .7], [12.25, 13, 1], [14.5, 16.3, .45]];
export function playTime(h, wd, month, day = 15) {
  if (!(wd >= 1 && wd <= 5) || month < 3 || (month === 7 && day >= 25) || (month === 8 && day <= 20)) return 0;
  let k = 0; for (const [a, b, v] of PLAY) k = max(k, v * clamp((h - a) / .03) * clamp((b - h) / .03));
  return k;
}
// 학교 네모 [x, z, ux, uz, 반길이, 반너비](school-zones.json)의 가장 가까운 점까지
export function zoneDist(q, x, z) {
  const dx = x - q[0], dz = z - q[1], u = dx * q[2] + dz * q[3], v = dz * q[2] - dx * q[3], cu = clamp(u, -q[4] + 18, q[4] - 18), cv = clamp(v, -q[5] + 18, q[5] - 18);
  return { d: hypot(u - cu, v - cv), x: q[0] + cu * q[2] - cv * q[3], z: q[1] + cu * q[3] + cv * q[2] };
}

// ---- 지하철 출입구 ---- 첫차 5시 반 ~ 막차 뒤 0시 반
export const metroOpen = h => h >= 5.5 || h < .5;

// ---- 골목 실외기 ----
// 60 Hz 전동기의 웅웅거림(118 Hz 와 배음)과 날개 바람. 여름 냉방에 가장 많이, 겨울 난방에 다음으로 돈다(추정)
export function fanWave(rate) {
  const n = rate * 2, d = new Float32Array(n); let s = 0x51f15e, low = 0, b = 0;
  for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; low += ((s >>> 0) / 2 ** 31 - 1 - low) * .09; b += (low - b) * .012; const t = i / rate; d[i] = (low - b) * .75 * (1 + .12 * sin(2 * PI * 9 * t)) + .05 * sin(2 * PI * 118 * t) + .026 * sin(2 * PI * 236 * t) + .012 * sin(2 * PI * 354 * t); }
  const f = floor(rate * .15), a = d.slice(0, f); for (let i = 0; i < f; i++) d[n - f + i] = d[n - f + i] * cos(i / f * PI / 2) + a[i] * sin(i / f * PI / 2); // 끝이 머리로 이어지게
  return d.slice(f);
}
export const fanShare = (month, hour, tempC) => (Number.isFinite(tempC) ? clamp((tempC - 23) / 5) + .5 * clamp((8 - tempC) / 8) : month >= 6 && month <= 9 ? .9 : month === 12 || month <= 2 ? .45 : .1) * (hour >= 8 && hour < 23 ? 1 : .4);

// ---- 서울 밖 음향신호기 ----
// 2021년 전국 34 %, 세종 74 %, 대구 8 %, 울산 8 %(국정감사 자료를 옮긴 기사). 다른 시도의 값은 찾지 못해 서울(66 %)을 뺀 나머지를 28 %로 둔 추정. 어느 교차로에 있는지도 추정이다
export function signalRate(x, z) {
  const lon = 126.978 + x / 88237.38, lat = 37.5665 - z / 110950;
  if (lat > 38.62 || (lat > 38.2 && lon < 128.2) || (lat > 37.95 && lon < 126.7)) return 0; // 북녘은 자료가 없다
  if (abs(lat - 36.52) < .1 && abs(lon - 127.27) < .09) return .74;
  if ((abs(lat - 35.85) < .14 && abs(lon - 128.57) < .17) || (abs(lat - 35.55) < .13 && abs(lon - 129.28) < .17)) return .08;
  return .28;
}
export const hasSignal = (cx, cz) => { let h = imul(floor(cx) ^ 0x5bd1e995, 73856093) ^ imul(floor(cz), 19349663); h = imul(h ^ h >>> 15, 0x85ebca6b); return ((h ^ h >>> 13) >>> 0) / 2 ** 32 < signalRate(cx, cz); };
// 녹색 안내 말. 신호기 표준 안내 문장(길 이름은 뺐다)
export const GREEN_SAY = '횡단보도에 녹색불이 켜졌습니다. 건너가도 좋습니다.';

// ---- 분수와 폭포 ----
// 화면에서 물이 움직이는 분수(app-ext/fountains.js 가 globalThis.__koopJets 에 적는다) 가운데 가장 크게 들리는 분수와 폭포. flow: 물줄기 높이의 합(m)
export const jetLevel = flow => clamp(.3 + .3 * Math.log10(max(.1, flow)));
export function nearestJets(list, x, z) {
  const out = { jets: null, fall: null };
  if (list) for (const { mesh, spots } of list) {
    if (!mesh.visible || !mesh.parent) continue;
    const e = mesh.matrixWorld.elements;
    for (const s of spots) {
      const wx = e[0] * s.x + e[4] * s.y + e[8] * s.z + e[12], wz = e[2] * s.x + e[6] * s.y + e[10] * s.z + e[14], d = max(1, hypot(wx - x, wz - z) - s.r), k = jetLevel(s.flow) / max(1, d / 6);
      if (d < 90 && !(out[s.kind]?.k >= k)) out[s.kind] = { x: wx, y: e[1] * s.x + e[5] * s.y + e[9] * s.z + e[13], z: wz, d, k, level: jetLevel(s.flow) };
    }
  }
  return out;
}
