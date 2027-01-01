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
    let p = null;
    for (let h = 14; h < 22; h += 1 / 12) {
      const s = sunPosition(atKst(t, h), lat, lon);
      if (s.alt <= alt0) {
        const f = p && p.alt > s.alt ? (p.alt - alt0) / (p.alt - s.alt) : 1;
        return S(alt0, p ? ((p.az + (((s.az - p.az + 540) % 360) - 180) * f) % 360 + 360) % 360 : s.az);
      }
      p = s;
    }
  }
  return null;
}
// KST(UTC+9, 135E 기준) 실제 남중 시각(시): 경도 차((135 - lon) / 15)와 균시차 포함 (서울 약 12.5시, 부산 약 12.4시)
// 낮(정오 프리셋) 동안 게임 시각 h(KST)의 실제 해: 시간이 가면 해가 동쪽에서 서쪽으로 옮겨 가고 그림자가 돈다. 정오 프리셋 빛과
//   어울리게 고도는 minAlt 아래로 내리지 않는다(단순화). 반환은 presetSun과 같은 꼴
export function daySun(lat, lon, t = Date.now(), h = 12.5, minAlt = 15, maxAlt = 90) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(h)) return null;
  const s = sunPosition(atKst(t, h), lat, lon), alt = Math.min(maxAlt, Math.max(minAlt, s.alt));
  return { phi: +(90 - alt).toFixed(2), theta: +(((180 - s.az) % 360 + 360) % 360).toFixed(2), alt, az: s.az };
}
export function solarNoonKst(lon, t = Date.now()) {
  if (!Number.isFinite(lon)) return null;
  const d = atKst(t, 12).valueOf() / DAY - 0.5 + J1970 - J2000, M = RAD * (357.5291 + 0.98560028 * d);
  const L = M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI;
  const H = (RAD * (280.16 + 360.9856235 * d) + lon * RAD - Math.atan2(Math.sin(L) * Math.cos(OBL), Math.cos(L))) / RAD;
  return 12 - (((H % 360) + 540) % 360 - 180) / 15;
}

// 달의 고도, 방위와 밝은 부분 비율 (SunCalc 식: 달 황경, 황위 주항만 쓴 근사, 고도 오차 1도 안팎)
const toD = date => date.valueOf() / DAY - 0.5 + J1970 - J2000;
const raOf = (l, b) => Math.atan2(Math.sin(l) * Math.cos(OBL) - Math.tan(b) * Math.sin(OBL), Math.cos(l));
const decOf = (l, b) => Math.asin(Math.sin(b) * Math.cos(OBL) + Math.cos(b) * Math.sin(OBL) * Math.sin(l));
function moonCoords(d) {
  const L = RAD * (218.316 + 13.176396 * d), M = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.22935 * d);
  const l = L + RAD * 6.289 * Math.sin(M), b = RAD * 5.128 * Math.sin(F);
  return { ra: raOf(l, b), dec: decOf(l, b), dist: 385001 - 20905 * Math.cos(M) };
}
export function moonPosition(date, lat, lon) {
  const d = toD(date), c = moonCoords(d), phi = lat * RAD, H = RAD * (280.16 + 360.9856235 * d) + lon * RAD - c.ra;
  const alt = Math.asin(Math.sin(phi) * Math.sin(c.dec) + Math.cos(phi) * Math.cos(c.dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(c.dec) * Math.cos(phi));
  return { alt: alt / RAD, az: ((az / RAD + 180) % 360 + 360) % 360 };
}
export function moonFraction(date) {
  const d = toD(date), M = RAD * (357.5291 + 0.98560028 * d);
  const L = M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI;
  const s = { ra: raOf(L, 0), dec: decOf(L, 0) }, m = moonCoords(d), sd = 149598000;
  const p = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(sd * Math.sin(p), m.dist - sd * Math.cos(p));
  return (1 + Math.cos(inc)) / 2;
}
// 밤 프리셋(20:12, regional.js TOD_HOUR와 같은 시각)의 달빛: 달이 떠 있으면 그 방향(고도 12~70도로 묶음), 밝기 k = 0.4 + 0.6 x 밝은 비율. 달이 지평선 아래면 프리셋 방향에 0.4
//   h를 주면 그 시각(게임 시계)의 달. 0~6시는 그 밤이 시작된 날 저녁에 이어지는 새벽으로 봄(다음 날 h시)
export function nightMoon(lat, lon, t = Date.now(), h = 20.2) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (!Number.isFinite(h)) h = 20.2;
  const at = atKst(t, h < 6 && (t + 9 * 36e5) % 864e5 >= 12 * 36e5 ? h + 24 : h), m = moonPosition(at, lat, lon), f = moonFraction(at), up = m.alt > 3, s = sunPosition(at, lat, lon);
  return { up, alt: m.alt, az: m.az, frac: f, sunAlt: s.alt, sunAz: s.az, at: +at, k: +(up ? .4 + .6 * f : .4).toFixed(3),
    lightPhi: up ? +(90 - Math.min(70, Math.max(12, m.alt))).toFixed(2) : null, theta: up ? +(((180 - m.az) % 360 + 360) % 360).toFixed(2) : null };
}
