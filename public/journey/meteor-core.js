// 별똥별 보기 (DOM 없음, three 없음, node 테스트 가능): 실제 날짜,시각,자리에서 한 시간에 보일 별똥별 수(HR)를 셈.
// - 유성우: IMO 유성우 달력(국제유성기구, 2024~2026 판의 대표값, 추정)의 극대 태양 황경 LMAX, 천정 시간당 수 ZHR, 오르내림 B(도마다 10^-B),
//   복사점 적경,적위, 집단 지수 r. 활동 ZHR(λ) = ZHR x 10^(-B |λ - LMAX|) (오를 때와 내릴 때 B 가 다름)
// - 보이는 수 HR = ZHR(λ) x sin(복사점 고도) x r^(LM - 6.5) (복사점이 지평선 밑이면 0), 산발 유성은 SPOR_HR x SPOR_R^(LM - 6.5)
// - 한계 등급 LM = 6.5 - LP_MAG x 빛 공해(night-sky lightPollution, 0..1) - 연무 HAZE_MAG - 달(밝기 x MOON_MAG, 떠 있을 때만)
// - 태양 황경,항성시: 천문 연감 근사식(0.01도 안), 달: 삭망월로 위상, 남중을 위상만큼 늦춰 떠 있는지(적위 무시, 추정)
// 놀이: 하늘 보기 중에 HR 대로(포아송) 별똥별이 지나가고, WISH_S 초 안에 '소원 빌기'면 소원 1개. 처음 소원 +FIRST_XP, 유성우마다 처음 소원 +SHOWER_XP.
// saved.meteor = { wishes: 소원 수, seen: 본 수, showers: { 'GEM2026': 소원 수, ... } }
export const SHOWERS = [
  // [id, 이름, LMAX, ZHR, B 오름, B 내림, 적경, 적위, r]
  ['QUA', '사분의자리 유성우', 283.15, 110, 2.5, 2.5, 230, 49, 2.1],
  ['LYR', '거문고자리 유성우', 32.32, 18, .9, .9, 271, 34, 2.1],
  ['ETA', '물병자리 에타 유성우', 45.5, 50, .08, .08, 338, -1, 2.4],
  ['PER', '페르세우스자리 유성우', 140.0, 100, .2, .4, 48, 58, 2.2],
  ['ORI', '오리온자리 유성우', 208, 20, .12, .12, 95, 16, 2.5],
  ['LEO', '사자자리 유성우', 235.27, 15, .39, .39, 152, 22, 2.5],
  ['GEM', '쌍둥이자리 유성우', 262.2, 150, .39, .81, 112, 33, 2.6],
  ['URS', '작은곰자리 유성우', 270.7, 10, .6, .6, 217, 76, 3.0],
];
export const SPOR_HR = 10, SPOR_R = 3.0, LP_MAG = 2.5, HAZE_MAG = 1, MOON_MAG = 1.5, MIN_ZHR = 2;
// STILL_M: 하늘 보기 동안 이만큼 넘게 움직이면 그만 봄
export const WISH_S = 1.2, FIRST_XP = 10, SHOWER_XP = 20, STILL_M = 1.5;
const RAD = Math.PI / 180, SYN = 29.530588853, NEW0 = Date.UTC(2000, 0, 6, 18, 14) / 864e5;
const days = ms => ms / 864e5 + 2440587.5 - 2451545.0;
const wrap = a => ((a % 360) + 360) % 360, dl = a => ((a + 540) % 360) - 180;

// 태양 겉보기 황경(도)
export function solarLon(ms) { const n = days(ms), L = 280.460 + .9856474 * n, g = (357.528 + .9856003 * n) * RAD; return wrap(L + 1.915 * Math.sin(g) + .020 * Math.sin(2 * g)); }
// 지방 항성시(도)
export const lst = (ms, lon) => wrap(280.46061837 + 360.98564736629 * days(ms) + lon);
// 적경,적위(도) 의 고도(도)
export function altOf(ra, dec, ms, lat, lon) {
  const H = (lst(ms, lon) - ra) * RAD, f = lat * RAD, d = dec * RAD;
  return Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H)) / RAD;
}
// 방위각(도, 북 0, 동 90)
export function azOf(ra, dec, ms, lat, lon) {
  const H = (lst(ms, lon) - ra) * RAD, f = lat * RAD, d = dec * RAD;
  return wrap(Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(d) * Math.cos(f)) / RAD + 180);
}
// 게임 방향 벡터(x 동, y 위, z 남)
export const skyVec = (az, alt) => [Math.cos(alt * RAD) * Math.sin(az * RAD), Math.sin(alt * RAD), -Math.cos(alt * RAD) * Math.cos(az * RAD)];
// 달: 위상(0 삭, .5 망), 밝은 비율, 떠 있는지(남중 = 지방 정오 + 위상 x 24 시간, 그 앞뒤 6 시간)
export function moon(ms, lon) {
  const age = (((ms / 864e5 - NEW0) % SYN) + SYN) % SYN, ph = age / SYN, lit = (1 - Math.cos(2 * Math.PI * ph)) / 2;
  const solarH = ((ms / 36e5 + lon / 15) % 24 + 24) % 24, ha = ((solarH - 12 - ph * 24) % 24 + 36) % 24 - 12;
  return { ph, lit, up: Math.abs(ha) < 6 };
}
// 한계 등급: lp 빛 공해(0..1), haze 연무
export function limitMag(ms, lon, lp, haze = false) { const m = moon(ms, lon); return 6.5 - LP_MAG * lp - (haze ? HAZE_MAG : 0) - (m.up ? MOON_MAG * m.lit : 0); }
// 지금 활동하는 유성우(ZHR >= MIN_ZHR)와 그 ZHR
export function activeShowers(ms) {
  const lam = solarLon(ms), out = [];
  for (const [id, name, lmax, zhr, b1, b2, ra, dec, r] of SHOWERS) { const d = dl(lam - lmax), z = zhr * 10 ** (-(d < 0 ? b1 : b2) * Math.abs(d)); if (z >= MIN_ZHR) out.push({ id, name, zhr: z, ra, dec, r, dl: d }); }
  return out;
}
// 한 시간에 보일 수: { total, parts: [{ id, name, hr, alt }], lm }
export function hourlyRate(ms, lat, lon, lm) {
  const parts = [{ id: 'SPO', name: '산발 유성', hr: SPOR_HR * SPOR_R ** (lm - 6.5), alt: 90 }];
  for (const s of activeShowers(ms)) { const alt = altOf(s.ra, s.dec, ms, lat, lon); parts.push({ id: s.id, name: s.name, alt, az: azOf(s.ra, s.dec, ms, lat, lon), hr: alt > 0 ? s.zhr * Math.sin(alt * RAD) * s.r ** (lm - 6.5) : 0 }); }
  return { total: parts.reduce((a, p) => a + p.hr, 0), parts, lm };
}
// 유성우 이름에 붙일 해(극대가 1월 초인 사분의자리는 12월 말에도 그 다음 해)
export const showerKey = (id, ms) => { const d = new Date(ms + 9 * 36e5), y = d.getUTCFullYear(); return id + (id === 'QUA' && d.getUTCMonth() === 11 ? y + 1 : y); };

export function createMeteors(saved, rnd = () => Math.random()) {
  if (!saved.meteor || typeof saved.meteor !== 'object' || Array.isArray(saved.meteor)) saved.meteor = {};
  const S = saved.meteor;
  for (const k of ['wishes', 'seen']) if (!Number.isInteger(S[k]) || S[k] < 0) S[k] = 0;
  if (!S.showers || typeof S.showers !== 'object' || Array.isArray(S.showers)) S.showers = {};
  for (const k of Object.keys(S.showers)) if (!/^[A-Z]{3}\d{4}$/.test(k) || !Number.isInteger(S.showers[k]) || S.showers[k] < 1) delete S.showers[k];
  let w = null;
  return {
    get watch() { return w; },
    saved: S,
    start(now) { if (w) return null; w = { t0: now, seen: 0, wishes: 0, cur: null }; return w; },
    stop() { const r = w; w = null; return r; },
    // dt 초, rate = hourlyRate 결과. 새 별똥별: { id, name, t, dir: 0..1 난수 3개 }
    step(dt, rate, now) {
      if (!w || !(dt > 0)) return null;
      if (w.cur && now - w.cur.t > WISH_S * 1000) w.cur = null;
      if (rnd() >= 1 - Math.exp(-rate.total / 3600 * dt)) return null;
      let u = rnd() * rate.total, p = rate.parts[0]; for (const q of rate.parts) { if (u < q.hr) { p = q; break; } u -= q.hr; }
      w.seen++; S.seen++;
      return (w.cur = { id: p.id, name: p.name, t: now, dir: [rnd(), rnd(), rnd()], wished: false });
    },
    // 소원: 지나간 지 WISH_S 초 안. 돌려줌 { ok, first, shower: 처음인 유성우 키 }
    wish(now) {
      const c = w?.cur; if (!c || c.wished || now - c.t > WISH_S * 1000) return { ok: false };
      c.wished = true; w.wishes++; const first = S.wishes === 0; S.wishes++;
      let shower = null; if (c.id !== 'SPO') { const k = showerKey(c.id, c.t); if (!S.showers[k]) shower = k; S.showers[k] = (S.showers[k] || 0) + 1; }
      return { ok: true, first, shower, name: c.name };
    },
  };
}
