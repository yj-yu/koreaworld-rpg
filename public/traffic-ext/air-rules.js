// 응급헬기의 판단 (번들 밖 모듈, 화면과 THREE를 쓰지 않는다): 뜰 수 있는 날씨인가, 구급차보다 빠른가, 어디에 내릴 수 있나. air-ambulance.js가 부른다.
// 닥터헬기: 병원에 배치된 8곳, 일출부터 일몰까지 뜨고 아주대병원만 24시간, 반경 130 km (보건복지부 2019-09, 단국대병원 2026-07 보도). 그 밖의 큰 병원은 옥상이나 마당에 헬기장이 있어 119 헬기가 환자를 데려간다.
// 단순화: 119 헬기는 실제로 소방 항공대에서 뜬다. 여기서는 데려갈 병원 쪽에서 온다. 밤의 호이스트는 다른 길이 없을 때만 한다. 바람과 비의 한도, 아래의 시간은 추정이다.
const { min, max, abs, hypot, sin, cos, atan2, PI, ceil } = Math;
export const RANGE = 130000, SPEED = 72;          // 반경(m), 순항 속도(m/s, 시속 259 km: 게임 헬기와 같은 급)
export const SHOW = 700, AWAY = 20;               // 이 거리(m)에서부터 실제로 날아온다. 그보다 먼 구간은 최대 AWAY초로 줄인다(구급차와 같은 단순화)
export const FLEET = 10, APART = 20;               // 한꺼번에 떠 있을 수 있는 응급헬기, 두 헬기가 내리거나 떠 있는 자리 사이(m)
export const PATIENT = 180, PREP = 60;            // 구급차가 이 시간(초) 안에 환자에게 못 닿으면 헬기를 보낸다. 헬기가 뜰 준비와 내려앉는 시간(초, 추정)
const MARGIN = 60;                                // 이만큼(초)은 빨라야 헬기를 보낸다(띄우는 준비)
export const CLEAR = 9, NEAR = 11, FAR = 45;      // 내릴 자리의 반지름, 환자에게서 떨어진 거리(m). 로터 반지름은 5.4 m
export const HOVER = [28, 62];                    // 호이스트 높이(m): 가장 낮게, 가장 높게
const WIND = 14, RAIN = 8;                        // 뜨지 않는 바람(m/s)과 비(mm/h)

/** 뜰 수 없는 까닭: 'fog' | 'snow' | 'rain' | 'wind' | '' */
export function grounded(w) {
  if (!w) return ''; const live = w.liveData?.live ? w.liveData : null;
  if (w.foggy) return 'fog'; if (w.mode === 'snow') return 'snow';
  if (w.mode === 'rain' && !(live && live.precipMm < RAIN)) return 'rain';
  if (w.mode === 'wind' && !(live && live.windSpeedMs < WIND)) return 'wind';
  return '';
}
/** 밤에도 뜨는 헬기인가. 119 헬기는 밤에 내릴 자리가 있을 때만(다른 길이 없으면 줄로도) */
export const flies = (row, night) => !night || row.kind === '119' || !!row.all;
/** 신고부터 병원까지 걸리는 시간(초). d: 병원까지 곧은 거리(m). 구급차는 길로 1.35배, 신호를 지나쳐 달려 평균 시속 45 km (게임 안 교통에서 잰 값) */
export const byRoad = d => 70 + 45 + d * 1.35 / 12.5;
/** 구급차, 헬기가 환자에게 닿기까지 실제로 걸릴 시간(초). 게임에서는 먼 구간을 줄이지만 어느 쪽을 보낼지는 줄이지 않은 시간으로 정한다. d: 곧은 거리(m) */
export const arrival = d => 15 + d * 1.35 / 12.5;
export const reach = d => PREP + d / SPEED;
export const byAir = (d, hoist = false) => min(AWAY, max(0, d - SHOW) / SPEED) + 28 + 45 + (hoist ? 15 : 12) + d / 62 + 22;
export const sooner = (air, hoist, road) => byAir(air, hoist) + MARGIN < road;

/**
 * 환자 둘레에서 헬기가 내릴 자리를 가까운 것부터 찾는 생성기(yield마다 쉰다) -> { x, z, y, yaw } 또는 null
 * env: open(x, z, r) 건물, 소품, 차가 없다.  road(x, z) 차도다.  cover(x, z) 1 숲 3 물.  ground(x, z) 바닥 높이.  way(from, to) 걸어갈 길을 찾는 생성기 -> 참
 * 기체의 왼쪽 문이 환자를 본다
 */
export function* landing(p, env) {
  let n = 0;
  for (let d = NEAR; d <= FAR; d += 4) for (let i = 0, k = ceil(2 * PI * d / 7); i < k; i++) {
    if (++n % 6 === 0) yield;
    const a = i / k * 2 * PI, x = p.x + sin(a) * d, z = p.z + cos(a) * d, y = env.ground(x, z);
    if (abs(y - p.y) > 4 || !env.open(x, z, CLEAR)) continue;
    let ok = !env.road(x, z) && env.cover(x, z) !== 3 && env.cover(x, z) !== 1;
    for (const r of [4, CLEAR]) for (let j = 0; j < 8 && ok; j++) {
      const u = x + sin(j * PI / 4) * r, v = z + cos(j * PI / 4) * r, c = env.cover(u, v);
      ok = c !== 1 && c !== 3 && !env.road(u, v) && abs(env.ground(u, v) - y) < (r < 5 ? .35 : 1);
    }
    if (!ok) continue;
    const ux = (p.x - x) / d, uz = (p.z - z) / d;
    if (yield* env.way([x + ux * 4, z + uz * 4], [p.x, p.z])) { // 비탈에서는 썰매가 땅에 묻히지 않게 네 끝 가운데 높은 데에 맞춘다
      const yaw = atan2(-uz, ux), s = sin(yaw), c = cos(yaw); let top = y; for (const a of [-1.1, 1.1]) for (const b of [-1.6, 1.9]) top = max(top, env.ground(x + c * a + s * b, z - s * a + c * b)); return { x, z, y: top, yaw };
    }
  }
  return null;
}
/**
 * 내릴 데가 없을 때 줄로 끌어올릴 자리 -> { hover 바닥에서 떠 있을 높이, load: [x, z] 들것이 내려올 자리, side } 또는 null
 * env: roof(x, z) 지붕 높이나 -Infinity.  over(x, z) 머리 위의 길(고가, 다리) 높이.  free(x, z) 사람이 설 수 있다.  ground
 */
export function hoistSpot(p, env) {
  const hx = -sin(p.yaw), hz = -cos(p.yaw), up = y => y > p.y + 1.2;
  for (let i = 0; i < 9; i++) { const r = i ? 2.2 : 0, x = p.x + sin(i * PI / 4) * r, z = p.z + cos(i * PI / 4) * r; if (up(env.roof(x, z)) || up(env.over(x, z))) return null; } // 처마 밑, 고가 밑, 실내
  let top = p.y; for (const r of [6, 11, 16]) for (let i = 0; i < 12; i++) top = max(top, env.roof(p.x + sin(i * PI / 6) * r, p.z + cos(i * PI / 6) * r));
  const hover = max(HOVER[0], top - p.y + 9); if (hover > HOVER[1]) return null;
  for (const side of [1, -1]) { const x = p.x + hz * 1.05 * side, z = p.z - hx * 1.05 * side; if (env.free(x, z) && env.free(x + hz * .8 * side, z - hx * .8 * side) && abs(env.ground(x, z) - p.y) < .6) return { hover, load: [x, z], side }; }
  return null;
}
