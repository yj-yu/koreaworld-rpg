// 해의 실제 고도, 방위 (디지털 트윈 패널 핵심 모듈(twin-core.js)의 sunPosition과 같은 NOAA, SunCalc 식. 패널을 번들에 넣지 않으려고 작게 따로 둔다).
// 시간대 프리셋(아침, 정오, 노을)의 해 방향을 오늘 날짜와 플레이어 위도, 경도에 맞춘다: 겨울 정오 해는 낮고(서울 약 29도), 여름은 높다(약 76도).
const RAD = Math.PI / 180, DAY = 864e5, J1970 = 2440588, J2000 = 2451545, OBL = RAD * 23.4397;
export function sunPosition(date, lat, lon) {
  const d = date.valueOf() / DAY - 0.5 + J1970 - J2000, lw = -lon * RAD, phi = lat * RAD, M = RAD * (357.5291 + 0.98560028 * d);
  const L = M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI;
  const dec = Math.asin(Math.sin(OBL) * Math.sin(L)), H = RAD * (280.16 + 360.9856235 * d) - lw - Math.atan2(Math.sin(L) * Math.cos(OBL), Math.cos(L));
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
  return { alt: alt / RAD, az: ((az / RAD + 180) % 360 + 360) % 360 };
}
// KST 오늘(t의 날짜) h시의 Date
const atKst = (t, h) => { const k = new Date(t + 9 * 36e5); return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - 9 * 36e5 + h * 36e5); };
// 프리셋 id -> 장면 구면 좌표 {phi, theta} (도). 세계 좌표는 x 동쪽, z 남쪽이라 theta = 180 - 방위.
// 아침 8.3시, 정오 12.5시(regional.js TOD_HOUR와 같은 시각)의 실제 해. 아침은 그림이 깨지지 않게 고도 8~35도로 묶는다(단순화).
// 노을은 프리셋 고도(골든아워)를 두고 방위만 오늘 해가 그 고도로 내려가는 곳으로. 밤(달빛)은 그대로.
export function presetSun(id, lat, lon, t = Date.now(), alt0 = 8) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const S = (alt, az) => ({ phi: +(90 - alt).toFixed(2), theta: +(((180 - az) % 360 + 360) % 360).toFixed(2), alt, az });
  if (id === 'noon') { const s = sunPosition(atKst(t, 12.5), lat, lon); return S(s.alt, s.az); }
  if (id === 'morning') { const s = sunPosition(atKst(t, 8.3), lat, lon); return S(Math.min(35, Math.max(8, s.alt)), s.az); }
  if (id === 'sunset') {
    for (let h = 14; h < 22; h += 1 / 12) { const s = sunPosition(atKst(t, h), lat, lon); if (s.alt <= alt0) return S(alt0, s.az); }
  }
  return null;
}
